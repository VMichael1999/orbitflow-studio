import { useMemo, useState } from 'react';
import { Clock, FileText, Image, MessageSquare, Paperclip, Send, Users, X } from 'lucide-react';
import type { Task, TaskComment, TaskParticipant, TaskPriority, TaskStatus, TaskTag, User } from '../../../domain/Kanban';
import { useKanbanStore } from '../../../store/kanbanStore';
import { MOCK_TAGS, MOCK_USERS } from '../constants';
import { generateId } from '../../../utils/id';

type ModalTab = 'detalles' | 'participantes' | 'comentarios';

interface CreateMode {
  mode: 'create';
  initialStatus: TaskStatus;
}

interface EditMode {
  mode: 'edit';
  task: Task;
}

type TaskModalProps = (CreateMode | EditMode) & {
  onClose: () => void;
};

const toDateInputValue = (isoDate?: string) => (isoDate ? isoDate.slice(0, 10) : '');

const formatCommentDate = (isoDate: string) =>
  new Intl.DateTimeFormat('es-PE', { day: 'numeric', month: 'short', year: 'numeric' }).format(new Date(isoDate));

const ROLES = ['Tech Lead', 'Desarrollador', 'QA Tester', 'Diseñador', 'Product Owner'];

export const TaskModal = (props: TaskModalProps) => {
  const { addTask, currentSprintId, sprints, updateTask } = useKanbanStore();
  const isEdit = props.mode === 'edit';
  const existingTask = isEdit ? props.task : null;
  const initialStatus = props.mode === 'create' ? props.initialStatus : existingTask?.status ?? 'POR_HACER';

  const activeSprint = useMemo(
    () => sprints.find(sprint => sprint.id === currentSprintId) ?? null,
    [sprints, currentSprintId]
  );

  const [activeTab, setActiveTab] = useState<ModalTab>('detalles');
  const [title, setTitle] = useState(existingTask?.title ?? '');
  const [description, setDescription] = useState(existingTask?.description ?? '');
  const [priority, setPriority] = useState<TaskPriority>(existingTask?.priority ?? 'MEDIA');
  const [status, setStatus] = useState<TaskStatus>(initialStatus);
  const [dueDate, setDueDate] = useState(toDateInputValue(existingTask?.dueDate));
  const [selectedTags, setSelectedTags] = useState<TaskTag[]>(existingTask?.tags ?? []);
  const [assignee, setAssignee] = useState<User | undefined>(existingTask?.assignee);
  const [placement, setPlacement] = useState<'BACKLOG' | 'SPRINT'>(
    existingTask?.sprintId || initialStatus !== 'POR_HACER' ? 'SPRINT' : 'BACKLOG'
  );
  const [progress, setProgress] = useState(existingTask?.progress ?? 0);
  const [participants, setParticipants] = useState<TaskParticipant[]>(existingTask?.participants ?? []);
  const [comments, setComments] = useState<TaskComment[]>(existingTask?.comments ?? []);
  const [newComment, setNewComment] = useState('');
  const [addingParticipant, setAddingParticipant] = useState(false);
  const [newParticipantUserId, setNewParticipantUserId] = useState(MOCK_USERS[0].id);
  const [newParticipantRole, setNewParticipantRole] = useState(ROLES[1]);
  const [newParticipantHours, setNewParticipantHours] = useState(8);

  const toggleTag = (tag: TaskTag) => {
    setSelectedTags(prev =>
      prev.some(t => t.id === tag.id) ? prev.filter(t => t.id !== tag.id) : [...prev, tag]
    );
  };

  const handleAddComment = () => {
    if (!newComment.trim()) return;
    const currentUser = MOCK_USERS[0];
    setComments(prev => [
      ...prev,
      {
        id: generateId('comment'),
        author: currentUser,
        body: newComment.trim(),
        createdAt: new Date().toISOString(),
      },
    ]);
    setNewComment('');
  };

  const handleAddParticipant = () => {
    const user = MOCK_USERS.find(u => u.id === newParticipantUserId);
    if (!user) return;
    const alreadyAdded = participants.some(p => p.user.id === user.id);
    if (alreadyAdded) return;
    setParticipants(prev => [
      ...prev,
      { user, role: newParticipantRole, hoursSpent: 0, totalHours: newParticipantHours },
    ]);
    setAddingParticipant(false);
  };

  const handleRemoveParticipant = (userId: string) => {
    setParticipants(prev => prev.filter(p => p.user.id !== userId));
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!title.trim()) return;

    const sprintId = placement === 'SPRINT' ? currentSprintId ?? undefined : undefined;
    const normalizedDueDate = dueDate ? new Date(`${dueDate}T12:00:00`).toISOString() : undefined;

    if (isEdit && existingTask) {
      await updateTask(existingTask.id, {
        title,
        description,
        priority,
        status,
        tags: selectedTags,
        assignee,
        sprintId,
        dueDate: normalizedDueDate,
        progress,
        participants,
        comments,
        attachments: existingTask.attachments,
      });
    } else {
      await addTask({
        title,
        description,
        status,
        priority,
        tags: selectedTags,
        assignee,
        sprintId,
        dueDate: normalizedDueDate,
        progress,
        participants,
        comments,
      });
    }

    props.onClose();
  };

  const tabs: Array<{ id: ModalTab; label: string; icon: React.ReactNode }> = [
    { id: 'detalles', label: 'Detalles', icon: <FileText size={14} /> },
    { id: 'participantes', label: `Participantes (${participants.length})`, icon: <Users size={14} /> },
    { id: 'comentarios', label: `Comentarios (${comments.length})`, icon: <MessageSquare size={14} /> },
  ];

  return (
    <div className="modal-overlay" role="dialog" aria-modal="true" aria-labelledby="modal-title">
      <div className={`modal-content ${isEdit ? 'modal-content-wide' : ''}`}>
        <div className="modal-header">
          <div className="modal-header-meta">
            {isEdit && existingTask && (
              <>
                <span className="modal-project-badge">OrbitFlow Studio</span>
                <span className="modal-issue-type">
                  <span className="modal-issue-dot" />
                  Tarea
                </span>
              </>
            )}
          </div>
          <h2 className="modal-title" id="modal-title">
            {isEdit ? existingTask?.title ?? 'Editar tarea' : 'Nueva tarea'}
          </h2>
          <button className="modal-close" onClick={props.onClose} aria-label="Cerrar">
            <X size={24} />
          </button>
        </div>

        {/* Tabs — only in edit mode */}
        {isEdit && (
          <div className="modal-tabs">
            {tabs.map(tab => (
              <button
                key={tab.id}
                type="button"
                className={`modal-tab ${activeTab === tab.id ? 'is-active' : ''}`}
                onClick={() => setActiveTab(tab.id)}
              >
                {tab.icon}
                {tab.label}
              </button>
            ))}
          </div>
        )}

        <form onSubmit={handleSubmit}>
          {/* ---- DETALLES TAB (or create form) ---- */}
          {(activeTab === 'detalles' || !isEdit) && (
            <>
              {/* Tag pills in header */}
              {isEdit && selectedTags.length > 0 && (
                <div className="modal-tag-row">
                  {selectedTags.map(tag => (
                    <span
                      key={tag.id}
                      className="modal-tag-pill"
                      style={{ backgroundColor: `${tag.color}22`, color: tag.color, borderColor: `${tag.color}55` }}
                    >
                      {tag.name}
                    </span>
                  ))}
                </div>
              )}

              {/* Progress bar */}
              {isEdit && (
                <div className="modal-progress-section">
                  <div className="modal-progress-header">
                    <span>Progreso: Tarea al {progress}% completada</span>
                    <span className="modal-progress-pct">{progress}%</span>
                  </div>
                  <input
                    type="range"
                    className="modal-progress-slider"
                    min={0}
                    max={100}
                    step={5}
                    value={progress}
                    onChange={e => setProgress(Number(e.target.value))}
                  />
                  <div className="modal-progress-track">
                    <div className="modal-progress-fill" style={{ width: `${progress}%` }} />
                  </div>
                </div>
              )}

              <div className="form-group">
                <label className="form-label" htmlFor="task-title">{isEdit ? 'Título' : 'Título'}</label>
                <input
                  id="task-title"
                  type="text"
                  className="form-input"
                  value={title}
                  onChange={e => setTitle(e.target.value)}
                  placeholder="Ej. Integrar pasarela de pago"
                  required
                  autoFocus={!isEdit}
                />
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="task-desc">Descripción</label>
                <textarea
                  id="task-desc"
                  className="form-textarea"
                  value={description}
                  onChange={e => setDescription(e.target.value)}
                  placeholder="Detalles de la tarea..."
                />
              </div>

              <div className="form-grid">
                <div className="form-group">
                  <label className="form-label" htmlFor="task-status">Estado</label>
                  <select
                    id="task-status"
                    className="form-select"
                    value={status}
                    onChange={e => setStatus(e.target.value as TaskStatus)}
                  >
                    <option value="POR_HACER">Por hacer</option>
                    <option value="EN_PROGRESO">En progreso</option>
                    <option value="EN_REVISION">En revisión</option>
                    <option value="COMPLETADA">Completada</option>
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label" htmlFor="task-priority">Prioridad</label>
                  <select
                    id="task-priority"
                    className="form-select"
                    value={priority}
                    onChange={e => setPriority(e.target.value as TaskPriority)}
                  >
                    <option value="BAJA">Baja</option>
                    <option value="MEDIA">Media</option>
                    <option value="ALTA">Alta</option>
                  </select>
                </div>
              </div>

              <div className="form-grid">
                <div className="form-group">
                  <label className="form-label" htmlFor="task-due-date">Fecha objetivo</label>
                  <input
                    id="task-due-date"
                    type="date"
                    className="form-input"
                    value={dueDate}
                    onChange={e => setDueDate(e.target.value)}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label" htmlFor="task-placement">Ubicación</label>
                  <select
                    id="task-placement"
                    className="form-select"
                    value={placement}
                    onChange={e => setPlacement(e.target.value as 'BACKLOG' | 'SPRINT')}
                  >
                    <option value="BACKLOG">Backlog</option>
                    <option value="SPRINT" disabled={!activeSprint}>
                      {activeSprint ? `Sprint activo · ${activeSprint.name}` : 'Sin sprint activo'}
                    </option>
                  </select>
                </div>
              </div>

              {!isEdit && (
                <div className="form-group">
                  <label className="form-label">Progreso inicial</label>
                  <div className="progress-input-row">
                    <input
                      type="range"
                      className="modal-progress-slider"
                      min={0}
                      max={100}
                      step={5}
                      value={progress}
                      onChange={e => setProgress(Number(e.target.value))}
                    />
                    <span className="progress-pct-label">{progress}%</span>
                  </div>
                </div>
              )}

              <div className="form-group">
                <label className="form-label">Etiquetas</label>
                <div className="tag-selector">
                  {MOCK_TAGS.map(tag => {
                    const isSelected = selectedTags.some(t => t.id === tag.id);
                    return (
                      <button
                        key={tag.id}
                        type="button"
                        className={`tag-option ${isSelected ? 'tag-selected' : ''}`}
                        style={{
                          borderColor: tag.color,
                          color: isSelected ? '#fff' : tag.color,
                          backgroundColor: isSelected ? tag.color : `${tag.color}22`,
                        }}
                        onClick={() => toggleTag(tag)}
                      >
                        {tag.name}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Asignado a</label>
                <div className="assignee-selector">
                  <button
                    type="button"
                    className={`assignee-option ${!assignee ? 'assignee-selected' : ''}`}
                    onClick={() => setAssignee(undefined)}
                  >
                    Sin asignar
                  </button>
                  {MOCK_USERS.map(user => (
                    <button
                      key={user.id}
                      type="button"
                      className={`assignee-option ${assignee?.id === user.id ? 'assignee-selected' : ''}`}
                      onClick={() => setAssignee(user)}
                    >
                      <img src={user.avatarUrl} alt={user.name} className="assignee-avatar" />
                      {user.name}
                    </button>
                  ))}
                </div>
              </div>

              {/* Attachments display (edit mode) */}
              {isEdit && existingTask?.attachments && existingTask.attachments.length > 0 && (
                <div className="form-group">
                  <label className="form-label">
                    <Paperclip size={14} />
                    Adjuntos
                  </label>
                  <div className="modal-attachments">
                    {existingTask.attachments.map(attachment => (
                      <div key={attachment.id} className="modal-attachment-card">
                        <div className="attachment-icon">
                          {attachment.type === 'image' ? <Image size={20} /> : <FileText size={20} />}
                        </div>
                        <div className="attachment-info">
                          <strong>{attachment.name}</strong>
                          <span>{attachment.size} · {formatCommentDate(attachment.createdAt)}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}

          {/* ---- PARTICIPANTES TAB ---- */}
          {activeTab === 'participantes' && isEdit && (
            <div className="modal-tab-body">
              <table className="participants-table">
                <thead>
                  <tr>
                    <th>Participante</th>
                    <th>Perfil</th>
                    <th>
                      <Clock size={13} />
                      Tiempo en tarea
                    </th>
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {participants.length === 0 && (
                    <tr>
                      <td colSpan={4} className="participants-empty">
                        No hay participantes asignados aún.
                      </td>
                    </tr>
                  )}
                  {participants.map(p => (
                    <tr key={p.user.id}>
                      <td>
                        <div className="participant-user">
                          <img src={p.user.avatarUrl} alt={p.user.name} className="participant-avatar" />
                          {p.user.name}
                        </div>
                      </td>
                      <td className="participant-role">{p.role}</td>
                      <td className="participant-time">
                        {p.hoursSpent}h / {p.totalHours}h
                      </td>
                      <td>
                        <button
                          type="button"
                          className="action-btn delete-btn"
                          onClick={() => handleRemoveParticipant(p.user.id)}
                          title="Quitar participante"
                        >
                          <X size={14} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>

              {addingParticipant ? (
                <div className="add-participant-form">
                  <select
                    className="form-select"
                    value={newParticipantUserId}
                    onChange={e => setNewParticipantUserId(e.target.value)}
                  >
                    {MOCK_USERS.map(u => (
                      <option key={u.id} value={u.id}>{u.name}</option>
                    ))}
                  </select>
                  <select
                    className="form-select"
                    value={newParticipantRole}
                    onChange={e => setNewParticipantRole(e.target.value)}
                  >
                    {ROLES.map(role => (
                      <option key={role} value={role}>{role}</option>
                    ))}
                  </select>
                  <label className="form-label" style={{ flexShrink: 0 }}>
                    Horas
                    <input
                      type="number"
                      className="form-input"
                      value={newParticipantHours}
                      min={1}
                      max={200}
                      onChange={e => setNewParticipantHours(Number(e.target.value))}
                      style={{ width: 72, marginLeft: 8 }}
                    />
                  </label>
                  <div className="add-participant-actions">
                    <button type="button" className="btn btn-primary" onClick={handleAddParticipant}>
                      Agregar
                    </button>
                    <button type="button" className="btn btn-secondary" onClick={() => setAddingParticipant(false)}>
                      Cancelar
                    </button>
                  </div>
                </div>
              ) : (
                <button
                  type="button"
                  className="ghost-toolbar-btn"
                  style={{ marginTop: 12 }}
                  onClick={() => setAddingParticipant(true)}
                >
                  + Agregar participante
                </button>
              )}
            </div>
          )}

          {/* ---- COMENTARIOS TAB ---- */}
          {activeTab === 'comentarios' && isEdit && (
            <div className="modal-tab-body">
              <div className="comments-list">
                {comments.length === 0 && (
                  <p className="empty-inline-state">Sé el primero en comentar esta tarea.</p>
                )}
                {comments.map(comment => (
                  <div key={comment.id} className="comment-item">
                    <img
                      src={comment.author.avatarUrl}
                      alt={comment.author.name}
                      className="comment-avatar"
                    />
                    <div className="comment-body">
                      <div className="comment-meta">
                        <strong>{comment.author.name}</strong>
                        <span>{formatCommentDate(comment.createdAt)}</span>
                      </div>
                      <p>{comment.body}</p>
                    </div>
                  </div>
                ))}
              </div>

              <div className="comment-input-row">
                <img
                  src={MOCK_USERS[0].avatarUrl}
                  alt={MOCK_USERS[0].name}
                  className="comment-avatar"
                />
                <div className="comment-input-wrap">
                  <textarea
                    className="form-textarea"
                    placeholder="Agrega un comentario..."
                    value={newComment}
                    onChange={e => setNewComment(e.target.value)}
                    rows={2}
                    onKeyDown={e => {
                      if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) handleAddComment();
                    }}
                  />
                  <button
                    type="button"
                    className="btn btn-primary comment-send-btn"
                    onClick={handleAddComment}
                    disabled={!newComment.trim()}
                  >
                    <Send size={14} />
                  </button>
                </div>
              </div>
            </div>
          )}

          <div className="modal-actions">
            <button type="button" className="btn btn-secondary" onClick={props.onClose}>
              Cancelar
            </button>
            <button type="submit" className="btn btn-primary" disabled={!title.trim()}>
              {isEdit ? 'Guardar cambios' : 'Crear tarea'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
