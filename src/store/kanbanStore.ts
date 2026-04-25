import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { Sprint, Task, TaskStatus } from '../domain/Kanban';
import { INITIAL_SPRINTS, INITIAL_TASKS } from '../features/kanban/constants';
import { generateId } from '../utils/id';

const API_DELAY_MS = 300;

const simulateApi = () => new Promise<void>(resolve => setTimeout(resolve, API_DELAY_MS));

function groupByStatus(tasks: Task[]): Record<string, Task[]> {
  return tasks.reduce<Record<string, Task[]>>((acc, task) => {
    (acc[task.status] ??= []).push(task);
    return acc;
  }, {});
}

function withStatusLifecycle(task: Task, nextStatus: TaskStatus): Task {
  const now = new Date().toISOString();
  const baseTask: Task = {
    ...task,
    status: nextStatus,
    updatedAt: now,
  };

  if (nextStatus === 'EN_PROGRESO') {
    baseTask.startedAt = task.startedAt ?? now;
  }

  if (nextStatus === 'EN_REVISION') {
    baseTask.startedAt = task.startedAt ?? now;
    baseTask.reviewStartedAt = now;
  }

  if (nextStatus === 'COMPLETADA') {
    baseTask.startedAt = task.startedAt ?? now;
    baseTask.reviewStartedAt = task.reviewStartedAt ?? now;
    baseTask.completedAt = now;
  }

  if (nextStatus !== 'COMPLETADA') {
    baseTask.completedAt = undefined;
  }

  if (nextStatus === 'POR_HACER') {
    baseTask.reviewStartedAt = undefined;
  }

  return baseTask;
}

function createSprint(name: string, goal: string): Sprint {
  return {
    id: generateId('sprint'),
    name,
    goal,
    status: 'ACTIVO',
    startedAt: new Date().toISOString(),
  };
}

interface CompleteSprintResult {
  completed: number;
  carriedOver: number;
  closedSprintId: string | null;
  newSprintId: string;
}

interface KanbanState {
  tasks: Task[];
  sprints: Sprint[];
  currentSprintId: string | null;
  isLoading: boolean;
  error: string | null;
  moveTask: (
    taskId: string,
    sourceStatus: TaskStatus,
    destStatus: TaskStatus,
    sourceIndex: number,
    destinationIndex: number
  ) => Promise<void>;
  addTask: (
    taskData: Omit<Task, 'id' | 'createdAt' | 'updatedAt' | 'startedAt' | 'reviewStartedAt' | 'completedAt'>
  ) => Promise<void>;
  updateTask: (taskId: string, updates: Partial<Task>) => Promise<void>;
  deleteTask: (taskId: string) => Promise<void>;
  assignTaskToSprint: (taskId: string, sprintId?: string) => Promise<void>;
  createNextSprint: (goal?: string) => Promise<void>;
  completeCurrentSprint: () => Promise<CompleteSprintResult | null>;
  clearError: () => void;
}

export const useKanbanStore = create<KanbanState>()(
  persist(
    (set, get) => ({
      tasks: INITIAL_TASKS,
      sprints: INITIAL_SPRINTS,
      currentSprintId: INITIAL_SPRINTS[0]?.id ?? null,
      isLoading: false,
      error: null,

      clearError: () => set({ error: null }),

      moveTask: async (taskId, sourceStatus, destStatus, sourceIndex, destinationIndex) => {
        const previousTasks = get().tasks;
        const taskToMove = previousTasks.find(task => task.id === taskId);
        if (!taskToMove) return;

        set({ isLoading: true, error: null });
        try {
          const grouped = groupByStatus(previousTasks);
          const movedTask = withStatusLifecycle(taskToMove, destStatus);

          if (sourceStatus === destStatus) {
            const columnTasks = [...(grouped[sourceStatus] ?? [])];
            columnTasks.splice(sourceIndex, 1);
            columnTasks.splice(destinationIndex, 0, movedTask);
            grouped[sourceStatus] = columnTasks;
          } else {
            const sourceTasks = [...(grouped[sourceStatus] ?? [])];
            const destinationTasks = [...(grouped[destStatus] ?? [])];
            sourceTasks.splice(sourceIndex, 1);
            destinationTasks.splice(destinationIndex, 0, movedTask);
            grouped[sourceStatus] = sourceTasks;
            grouped[destStatus] = destinationTasks;
          }

          set({ tasks: Object.values(grouped).flat() });
          await simulateApi();
          set({ isLoading: false });
        } catch {
          set({ tasks: previousTasks, error: 'Error al mover la tarea. Cambios revertidos.', isLoading: false });
        }
      },

      addTask: async taskData => {
        set({ isLoading: true, error: null });
        try {
          const now = new Date().toISOString();
          const newTask: Task = withStatusLifecycle(
            {
              ...taskData,
              id: generateId('task'),
              createdAt: now,
              updatedAt: now,
            },
            taskData.status
          );

          set(state => ({ tasks: [...state.tasks, newTask] }));
          await simulateApi();
          set({ isLoading: false });
        } catch {
          set({ error: 'Error al crear la tarea.', isLoading: false });
        }
      },

      updateTask: async (taskId, updates) => {
        const previousTasks = get().tasks;
        set({ isLoading: true, error: null });
        try {
          set(state => ({
            tasks: state.tasks.map(task => {
              if (task.id !== taskId) return task;
              const updatedTask = { ...task, ...updates, updatedAt: new Date().toISOString() };
              return updates.status ? withStatusLifecycle(updatedTask, updates.status) : updatedTask;
            }),
          }));
          await simulateApi();
          set({ isLoading: false });
        } catch {
          set({ tasks: previousTasks, error: 'Error al actualizar la tarea. Cambios revertidos.', isLoading: false });
        }
      },

      deleteTask: async taskId => {
        const previousTasks = get().tasks;
        set({ isLoading: true, error: null });
        try {
          set({ tasks: previousTasks.filter(task => task.id !== taskId) });
          await simulateApi();
          set({ isLoading: false });
        } catch {
          set({ tasks: previousTasks, error: 'Error al eliminar la tarea. Cambios revertidos.', isLoading: false });
        }
      },

      assignTaskToSprint: async (taskId, sprintId) => {
        const previousTasks = get().tasks;
        set({ isLoading: true, error: null });
        try {
          set(state => ({
            tasks: state.tasks.map(task =>
              task.id === taskId
                ? {
                    ...task,
                    sprintId,
                    updatedAt: new Date().toISOString(),
                  }
                : task
            ),
          }));
          await simulateApi();
          set({ isLoading: false });
        } catch {
          set({ tasks: previousTasks, error: 'Error al reasignar la tarea al sprint.', isLoading: false });
        }
      },

      createNextSprint: async (goal = 'Empujar el siguiente bloque de entrega') => {
        const previousSprints = get().sprints;
        const nextSprintName = `Sprint ${previousSprints.length + 1}`;
        const newSprint = createSprint(nextSprintName, goal);

        set({ isLoading: true, error: null });
        try {
          set(state => ({
            sprints: [...state.sprints, newSprint],
            currentSprintId: newSprint.id,
          }));
          await simulateApi();
          set({ isLoading: false });
        } catch {
          set({ sprints: previousSprints, error: 'Error al crear el siguiente sprint.', isLoading: false });
        }
      },

      completeCurrentSprint: async () => {
        const { currentSprintId, sprints, tasks } = get();
        if (!currentSprintId) return null;

        const previousSprints = sprints;
        const previousTasks = tasks;
        const activeSprint = sprints.find(sprint => sprint.id === currentSprintId);
        const nextSprint = createSprint(`Sprint ${sprints.length + 1}`, 'Continuar el siguiente ciclo de trabajo');
        const now = new Date().toISOString();

        const completed = tasks.filter(task => task.sprintId === currentSprintId && task.status === 'COMPLETADA').length;
        const carriedOver = tasks.filter(task => task.sprintId === currentSprintId && task.status !== 'COMPLETADA').length;

        set({ isLoading: true, error: null });
        try {
          set({
            sprints: sprints.map(sprint =>
              sprint.id === currentSprintId
                ? { ...sprint, status: 'CERRADO' as const, completedAt: now }
                : sprint
            ).concat(nextSprint),
            currentSprintId: nextSprint.id,
            tasks: tasks.map(task => {
              if (task.sprintId !== currentSprintId) return task;
              if (task.status === 'COMPLETADA') return task;

              return {
                ...withStatusLifecycle(task, 'POR_HACER'),
                sprintId: undefined,
              };
            }),
          });
          await simulateApi();
          set({ isLoading: false });

          return {
            completed,
            carriedOver,
            closedSprintId: activeSprint?.id ?? null,
            newSprintId: nextSprint.id,
          };
        } catch {
          set({
            sprints: previousSprints,
            tasks: previousTasks,
            currentSprintId,
            error: 'Error al cerrar el sprint. Cambios revertidos.',
            isLoading: false,
          });
          return null;
        }
      },
    }),
    { name: 'kanban-storage' }
  )
);
