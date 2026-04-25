import { memo, useMemo, useState } from 'react';
import { Draggable } from '@hello-pangea/dnd';
import { CalendarDays, Check, CircleAlert, Pencil, Trash2, X } from 'lucide-react';
import type { Task } from '../../../domain/Kanban';
import { useKanbanStore } from '../../../store/kanbanStore';

interface TaskCardProps {
  task: Task;
  index: number;
  isDimmed?: boolean;
  onEdit: (task: Task) => void;
}

const formatAbsoluteDate = (dateString: string) =>
  new Intl.DateTimeFormat('es-PE', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(new Date(dateString));

const PRIORITY_COLORS: Record<string, string> = {
  ALTA: '#ef4444',
  MEDIA: '#f59e0b',
  BAJA: '#3b82f6',
};

const resolvedProgress = (task: Task): number => {
  if (task.progress !== undefined) return task.progress;
  if (task.status === 'COMPLETADA') return 100;
  if (task.status === 'EN_REVISION') return 75;
  if (task.status === 'EN_PROGRESO') return 50;
  return 0;
};

export const TaskCard = memo(({ task, index, isDimmed = false, onEdit }: TaskCardProps) => {
  const { deleteTask } = useKanbanStore();
  const [confirmDelete, setConfirmDelete] = useState(false);

  const issueKey = useMemo(() => `OF-${task.id.replace(/\D/g, '') || index + 1}`, [task.id, index]);
  const hasDueDate = Boolean(task.dueDate);
  const isOverdue = Boolean(task.dueDate) && new Date(task.dueDate!).getTime() < Date.now() && task.status !== 'COMPLETADA';
  const progress = resolvedProgress(task);

  const allParticipants = useMemo(() => {
    const seen = new Set<string>();
    const result: Array<{ id: string; name: string; avatarUrl: string }> = [];
    if (task.assignee) {
      seen.add(task.assignee.id);
      result.push(task.assignee);
    }
    task.participants?.forEach(p => {
      if (!seen.has(p.user.id)) {
        seen.add(p.user.id);
        result.push(p.user);
      }
    });
    return result.slice(0, 4);
  }, [task.assignee, task.participants]);

  const handleDeleteClick = () => {
    if (confirmDelete) {
      deleteTask(task.id);
    } else {
      setConfirmDelete(true);
    }
  };

  const handleCancelDelete = (event: React.MouseEvent) => {
    event.stopPropagation();
    setConfirmDelete(false);
  };

  const priorityColor = PRIORITY_COLORS[task.priority] ?? '#3b82f6';

  return (
    <Draggable draggableId={task.id} index={index}>
      {(provided, snapshot) => (
        <article
          ref={provided.innerRef}
          {...provided.draggableProps}
          {...provided.dragHandleProps}
          className={`task-card ${snapshot.isDragging ? 'is-dragging' : ''} ${isDimmed ? 'is-dimmed' : ''}`}
          style={{ ...provided.draggableProps.style }}
        >
          {/* Tag pills */}
          {task.tags.length > 0 && (
            <div className="task-tag-pills">
              {task.tags.map(tag => (
                <span
                  key={tag.id}
                  className="task-tag-pill"
                  style={{ backgroundColor: `${tag.color}22`, color: tag.color, borderColor: `${tag.color}44` }}
                >
                  {tag.name}
                </span>
              ))}
            </div>
          )}

          <div className="task-actions">
            <button type="button" className="action-btn edit-btn" onClick={() => onEdit(task)} title="Editar tarea">
              <Pencil size={14} />
            </button>

            {confirmDelete ? (
              <div className="delete-confirm">
                <button type="button" className="action-btn confirm-btn" onClick={handleDeleteClick} title="Confirmar eliminación">
                  <Check size={14} />
                </button>
                <button type="button" className="action-btn cancel-btn" onClick={handleCancelDelete} title="Cancelar">
                  <X size={14} />
                </button>
              </div>
            ) : (
              <button type="button" className="action-btn delete-btn" onClick={handleDeleteClick} title="Eliminar tarea">
                <Trash2 size={14} />
              </button>
            )}
          </div>

          <h4 className="task-title">{task.title}</h4>

          {progress > 0 && (
            <div className="task-progress">
              <div className="task-progress-track">
                <div
                  className="task-progress-bar"
                  style={{ width: `${progress}%`, backgroundColor: priorityColor }}
                />
              </div>
              <span className="task-progress-label">{progress}% completado</span>
            </div>
          )}

          <div className={`task-date-row ${isOverdue ? 'is-overdue' : ''}`}>
            {isOverdue ? <CircleAlert size={14} /> : <CalendarDays size={14} />}
            <span>{hasDueDate ? `Objetivo ${formatAbsoluteDate(task.dueDate!)}` : formatAbsoluteDate(task.createdAt)}</span>
          </div>

          {task.description && <p className="task-desc">{task.description}</p>}

          <div className="task-footer">
            <div className="task-issue">
              <span
                className="task-priority-dot"
                style={{ backgroundColor: priorityColor }}
                title={`Prioridad ${task.priority}`}
              />
              <span className="task-issue-key">{issueKey}</span>
            </div>

            <div className="task-footer-right">
              {/* Overlapping avatar stack */}
              <div className="task-avatar-stack">
                {allParticipants.map((user, i) => (
                  <img
                    key={user.id}
                    src={user.avatarUrl}
                    alt={user.name}
                    className="task-avatar-stacked"
                    title={user.name}
                    style={{ zIndex: allParticipants.length - i }}
                  />
                ))}
                {allParticipants.length === 0 && (
                  <div className="task-avatar-empty" title="Sin asignar">?</div>
                )}
              </div>
            </div>
          </div>
        </article>
      )}
    </Draggable>
  );
});

TaskCard.displayName = 'TaskCard';
