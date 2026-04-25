import { memo } from 'react';
import { Droppable } from '@hello-pangea/dnd';
import { Plus } from 'lucide-react';
import type { Column as ColumnType, Task, TaskStatus } from '../../../domain/Kanban';
import { TaskCard } from './TaskCard';

interface ColumnProps {
  column: ColumnType;
  tasks: Task[];
  hasActiveFilters: boolean;
  taskMatchesFilters: (task: Task) => boolean;
  onAddTask: (status: TaskStatus) => void;
  onEditTask: (task: Task) => void;
}

export const KanbanColumn = memo(({ column, tasks, hasActiveFilters, taskMatchesFilters, onAddTask, onEditTask }: ColumnProps) => {
  const visibleCount = tasks.filter(taskMatchesFilters).length;

  return (
    <div className="kanban-column" style={{ ['--column-accent' as string]: column.accentColor }}>
      <div className="column-header">
        <div className="column-title-group">
          <h3 className="column-title">{column.title.toUpperCase()}</h3>
          <span className="column-count">{hasActiveFilters ? visibleCount : tasks.length}</span>
        </div>
        <button type="button" className="column-add-icon" onClick={() => onAddTask(column.id)} aria-label={`Crear en ${column.title}`}>
          <Plus size={16} />
        </button>
      </div>

      <Droppable droppableId={column.id}>
        {(provided, snapshot) => (
          <div
            className={`task-list ${snapshot.isDraggingOver ? 'is-dragging-over' : ''}`}
            ref={provided.innerRef}
            {...provided.droppableProps}
          >
            {tasks.length === 0 ? (
              <div className={`column-empty-state ${hasActiveFilters ? 'is-filtering' : ''}`}>
                <h4>{column.emptyTitle}</h4>
                <p>{column.emptyMessage}</p>
                <button type="button" className="empty-state-action" onClick={() => onAddTask(column.id)}>
                  <Plus size={14} />
                  Crear
                </button>
              </div>
            ) : (
              <>
                {tasks.map((task, index) => (
                  <TaskCard
                    key={task.id}
                    task={task}
                    index={index}
                    isDimmed={!taskMatchesFilters(task)}
                    onEdit={onEditTask}
                  />
                ))}
                <button type="button" className="column-create-link" onClick={() => onAddTask(column.id)}>
                  <Plus size={15} />
                  Crear
                </button>
              </>
            )}
            {provided.placeholder}
          </div>
        )}
      </Droppable>
    </div>
  );
});

KanbanColumn.displayName = 'KanbanColumn';
