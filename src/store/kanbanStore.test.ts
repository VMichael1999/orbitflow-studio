import { beforeEach, describe, expect, it } from 'vitest';
import { INITIAL_SPRINTS, INITIAL_TASKS } from '../features/kanban/constants';
import { useKanbanStore } from './kanbanStore';

const cloneTasks = () => INITIAL_TASKS.map(task => ({ ...task, tags: [...task.tags] }));
const cloneSprints = () => INITIAL_SPRINTS.map(sprint => ({ ...sprint }));

const reset = () =>
  useKanbanStore.setState({
    tasks: cloneTasks(),
    sprints: cloneSprints(),
    currentSprintId: INITIAL_SPRINTS[0]?.id ?? null,
    isLoading: false,
    error: null,
  });

describe('Kanban Store', () => {
  beforeEach(reset);

  it('inicializa con las tareas y sprint por defecto', () => {
    const state = useKanbanStore.getState();
    expect(state.tasks).toHaveLength(INITIAL_TASKS.length);
    expect(state.sprints).toHaveLength(INITIAL_SPRINTS.length);
    expect(state.currentSprintId).toBe(INITIAL_SPRINTS[0].id);
  });

  it('clearError elimina el mensaje de error', () => {
    useKanbanStore.setState({ error: 'algo salió mal' });
    useKanbanStore.getState().clearError();
    expect(useKanbanStore.getState().error).toBeNull();
  });

  it('addTask añade una nueva tarea con createdAt y updatedAt', async () => {
    await useKanbanStore.getState().addTask({
      title: 'Nueva tarea',
      description: 'Descripción',
      priority: 'ALTA',
      status: 'POR_HACER',
      tags: [],
      sprintId: undefined,
      dueDate: undefined,
    });

    const task = useKanbanStore.getState().tasks.at(-1)!;
    expect(task.title).toBe('Nueva tarea');
    expect(task.createdAt).toBeTruthy();
    expect(task.updatedAt).toBeTruthy();
  });

  it('addTask en progreso registra startedAt', async () => {
    await useKanbanStore.getState().addTask({
      title: 'Tarea activa',
      description: '',
      priority: 'MEDIA',
      status: 'EN_PROGRESO',
      tags: [],
      sprintId: INITIAL_SPRINTS[0].id,
      dueDate: undefined,
    });

    const task = useKanbanStore.getState().tasks.at(-1)!;
    expect(task.startedAt).toBeTruthy();
    expect(task.reviewStartedAt).toBeUndefined();
  });

  it('updateTask puede mover una tarea a revisión y registrar reviewStartedAt', async () => {
    const task = INITIAL_TASKS.find(item => item.status === 'EN_PROGRESO')!;
    await useKanbanStore.getState().updateTask(task.id, { status: 'EN_REVISION' });

    const updated = useKanbanStore.getState().tasks.find(item => item.id === task.id)!;
    expect(updated.status).toBe('EN_REVISION');
    expect(updated.reviewStartedAt).toBeTruthy();
  });

  it('deleteTask elimina la tarea por id', async () => {
    const targetId = INITIAL_TASKS[0].id;
    await useKanbanStore.getState().deleteTask(targetId);

    expect(useKanbanStore.getState().tasks.find(task => task.id === targetId)).toBeUndefined();
  });

  it('moveTask dentro de la misma columna reordena correctamente', async () => {
    const tasks = useKanbanStore.getState().tasks.filter(task => task.status === 'POR_HACER');
    const [first, second] = tasks;

    await useKanbanStore.getState().moveTask(first.id, 'POR_HACER', 'POR_HACER', 0, 1);

    const reordered = useKanbanStore.getState().tasks.filter(task => task.status === 'POR_HACER');
    expect(reordered[0].id).toBe(second.id);
    expect(reordered[1].id).toBe(first.id);
  });

  it('moveTask entre columnas cambia el status y registra completedAt al completar', async () => {
    const task = INITIAL_TASKS.find(item => item.status === 'EN_REVISION')!;
    await useKanbanStore.getState().moveTask(task.id, 'EN_REVISION', 'COMPLETADA', 0, 0);

    const updated = useKanbanStore.getState().tasks.find(item => item.id === task.id)!;
    expect(updated.status).toBe('COMPLETADA');
    expect(updated.completedAt).toBeTruthy();
  });

  it('assignTaskToSprint mueve una tarea al sprint indicado', async () => {
    const backlogTask = INITIAL_TASKS.find(task => !task.sprintId)!;
    await useKanbanStore.getState().assignTaskToSprint(backlogTask.id, INITIAL_SPRINTS[0].id);

    const updated = useKanbanStore.getState().tasks.find(task => task.id === backlogTask.id)!;
    expect(updated.sprintId).toBe(INITIAL_SPRINTS[0].id);
  });

  it('completeCurrentSprint cierra el sprint actual, crea uno nuevo y devuelve tareas incompletas al backlog', async () => {
    const result = await useKanbanStore.getState().completeCurrentSprint();
    const state = useKanbanStore.getState();

    expect(result).not.toBeNull();
    expect(state.sprints).toHaveLength(INITIAL_SPRINTS.length + 1);
    expect(state.currentSprintId).not.toBe(INITIAL_SPRINTS[0].id);

    const closedSprint = state.sprints.find(sprint => sprint.id === INITIAL_SPRINTS[0].id)!;
    expect(closedSprint.status).toBe('CERRADO');
    expect(closedSprint.completedAt).toBeTruthy();

    const carriedTask = state.tasks.find(task => task.id === 't-3')!;
    expect(carriedTask.sprintId).toBeUndefined();
    expect(carriedTask.status).toBe('POR_HACER');
  });

  it('isLoading vuelve a false tras las operaciones async', async () => {
    await useKanbanStore.getState().addTask({
      title: 'X',
      description: '',
      priority: 'BAJA',
      status: 'POR_HACER',
      tags: [],
      sprintId: undefined,
      dueDate: undefined,
    });
    expect(useKanbanStore.getState().isLoading).toBe(false);

    await useKanbanStore.getState().completeCurrentSprint();
    expect(useKanbanStore.getState().isLoading).toBe(false);
  });
});
