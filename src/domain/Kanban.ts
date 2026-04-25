export type TaskStatus = 'POR_HACER' | 'EN_PROGRESO' | 'EN_REVISION' | 'COMPLETADA';
export type TaskPriority = 'ALTA' | 'MEDIA' | 'BAJA';
export type SprintStatus = 'ACTIVO' | 'CERRADO';

export interface TaskTag {
  id: string;
  name: string;
  color: string;
}

export interface User {
  id: string;
  name: string;
  avatarUrl: string;
}

export interface TaskComment {
  id: string;
  author: User;
  body: string;
  createdAt: string;
}

export interface TaskAttachment {
  id: string;
  name: string;
  type: 'image' | 'document';
  size: string;
  createdAt: string;
}

export interface TaskParticipant {
  user: User;
  role: string;
  hoursSpent: number;
  totalHours: number;
}

export interface Sprint {
  id: string;
  name: string;
  goal: string;
  status: SprintStatus;
  startedAt: string;
  completedAt?: string;
}

export interface Task {
  id: string;
  title: string;
  description: string;
  status: TaskStatus;
  priority: TaskPriority;
  tags: TaskTag[];
  assignee?: User;
  sprintId?: string;
  dueDate?: string;
  createdAt: string;
  updatedAt: string;
  startedAt?: string;
  reviewStartedAt?: string;
  completedAt?: string;
  progress?: number;
  comments?: TaskComment[];
  attachments?: TaskAttachment[];
  participants?: TaskParticipant[];
}

export interface Column {
  id: TaskStatus;
  title: string;
  accentColor?: string;
  accentSoftColor?: string;
  emptyTitle?: string;
  emptyMessage?: string;
}

export interface Board {
  tasks: Task[];
  columns: Column[];
  sprints: Sprint[];
  currentSprintId?: string;
}
