import { useCallback, useMemo } from 'react';
import { DragDropContext, type DropResult } from '@hello-pangea/dnd';
import type { Task, TaskPriority, TaskStatus } from '../../../domain/Kanban';
import { useKanbanStore } from '../../../store/kanbanStore';
import { KANBAN_COLUMNS } from '../constants';
import { KanbanColumn } from './Column';

interface KanbanBoardProps {
  tasks: Task[];
  searchQuery: string;
  selectedPriority: TaskPriority | 'TODAS';
  selectedTagId: string;
  onAddTask: (status: TaskStatus) => void;
  onEditTask: (task: Task) => void;
}

export const KanbanBoard = ({ tasks, searchQuery, selectedPriority, selectedTagId, onAddTask, onEditTask }: KanbanBoardProps) => {
  const { moveTask } = useKanbanStore();
  const normalizedQuery = searchQuery.trim().toLowerCase();
  const hasActiveFilters = normalizedQuery !== '' || selectedPriority !== 'TODAS' || selectedTagId !== 'TODAS';

  const taskMatchesFilters = useCallback((task: Task) => {
    const searchableText = [
      task.title,
      task.description,
      task.assignee?.name ?? '',
      ...task.tags.map(tag => tag.name),
    ]
      .join(' ')
      .toLowerCase();

    const matchesQuery = normalizedQuery === '' || searchableText.includes(normalizedQuery);
    const matchesPriority = selectedPriority === 'TODAS' || task.priority === selectedPriority;
    const matchesTag = selectedTagId === 'TODAS' || task.tags.some(tag => tag.id === selectedTagId);

    return matchesQuery && matchesPriority && matchesTag;
  }, [normalizedQuery, selectedPriority, selectedTagId]);

  const tasksByColumn = useMemo(() => {
    return KANBAN_COLUMNS.reduce<Record<string, Task[]>>((acc, column) => {
      acc[column.id] = tasks.filter(task => task.status === column.id);
      return acc;
    }, {});
  }, [tasks]);

  const onDragEnd = useCallback((result: DropResult) => {
    const { destination, source, draggableId } = result;
    if (!destination) return;
    if (destination.droppableId === source.droppableId && destination.index === source.index) return;

    moveTask(
      draggableId,
      source.droppableId as TaskStatus,
      destination.droppableId as TaskStatus,
      source.index,
      destination.index
    );
  }, [moveTask]);

  return (
    <DragDropContext onDragEnd={onDragEnd}>
      <div className="kanban-board">
        {KANBAN_COLUMNS.map(column => (
          <KanbanColumn
            key={column.id}
            column={column}
            tasks={tasksByColumn[column.id] ?? []}
            hasActiveFilters={hasActiveFilters}
            taskMatchesFilters={taskMatchesFilters}
            onAddTask={onAddTask}
            onEditTask={onEditTask}
          />
        ))}
      </div>
    </DragDropContext>
  );
};
