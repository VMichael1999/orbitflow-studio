import type { Column, Sprint, Task, TaskAttachment, TaskComment, TaskParticipant, TaskTag, User } from '../../domain/Kanban';

const now = Date.now();

export const KANBAN_COLUMNS: Column[] = [
  {
    id: 'POR_HACER',
    title: 'Por hacer',
    accentColor: '#4f8cff',
    accentSoftColor: 'rgba(79, 140, 255, 0.16)',
    emptyTitle: 'Todo listo para arrancar',
    emptyMessage: 'Arrastra una tarea aquí o crea una nueva para empezar el sprint.',
  },
  {
    id: 'EN_PROGRESO',
    title: 'En progreso',
    accentColor: '#ffb84d',
    accentSoftColor: 'rgba(255, 184, 77, 0.16)',
    emptyTitle: 'Nada en ejecución',
    emptyMessage: 'Mueve tareas activas a esta columna para visualizar el trabajo en curso.',
  },
  {
    id: 'EN_REVISION',
    title: 'En revisión',
    accentColor: '#a855f7',
    accentSoftColor: 'rgba(168, 85, 247, 0.16)',
    emptyTitle: 'Sin revisiones pendientes',
    emptyMessage: 'Envía tareas aquí cuando estén listas para QA o revisión de código.',
  },
  {
    id: 'COMPLETADA',
    title: 'Completadas',
    accentColor: '#34d399',
    accentSoftColor: 'rgba(52, 211, 153, 0.16)',
    emptyTitle: 'Aún no hay victorias',
    emptyMessage: 'Completa una tarea para empezar a medir el progreso del tablero.',
  },
];

export const MOCK_USERS: User[] = [
  { id: 'u1', name: 'Ana Silva', avatarUrl: 'https://i.pravatar.cc/150?u=u1' },
  { id: 'u2', name: 'Carlos Gómez', avatarUrl: 'https://i.pravatar.cc/150?u=u2' },
  { id: 'u3', name: 'Laura Ruiz', avatarUrl: 'https://i.pravatar.cc/150?u=u3' },
];

export const MOCK_TAGS: TaskTag[] = [
  { id: 'tag1', name: 'Frontend', color: '#3b82f6' },
  { id: 'tag2', name: 'Backend', color: '#10b981' },
  { id: 'tag3', name: 'Bug', color: '#ef4444' },
  { id: 'tag4', name: 'Diseño', color: '#8b5cf6' },
];

export const INITIAL_SPRINTS: Sprint[] = [
  {
    id: 'sprint-1',
    name: 'Sprint 1',
    goal: 'Consolidar la base técnica del tablero',
    status: 'ACTIVO',
    startedAt: new Date(now - 86400000 * 3).toISOString(),
  },
];

const MOCK_PARTICIPANTS_T1: TaskParticipant[] = [
  { user: MOCK_USERS[0], role: 'Tech Lead', hoursSpent: 13, totalHours: 16 },
  { user: MOCK_USERS[1], role: 'Desarrollador', hoursSpent: 11, totalHours: 16 },
];

const MOCK_COMMENTS_T1: TaskComment[] = [
  {
    id: 'c1',
    author: MOCK_USERS[0],
    body: 'Arquitectura definida con patrón feature-based. Listos para continuar.',
    createdAt: new Date(now - 86400000 * 3).toISOString(),
  },
  {
    id: 'c2',
    author: MOCK_USERS[1],
    body: 'Revisé la propuesta, está bien fundamentada. Aprobado para implementar.',
    createdAt: new Date(now - 86400000 * 2).toISOString(),
  },
];

const MOCK_ATTACHMENTS_T1: TaskAttachment[] = [
  {
    id: 'a1',
    name: 'arquitectura.docx',
    type: 'document',
    size: '84 KB',
    createdAt: new Date(now - 86400000 * 4).toISOString(),
  },
  {
    id: 'a2',
    name: 'diagrama.png',
    type: 'image',
    size: '210 KB',
    createdAt: new Date(now - 86400000 * 3).toISOString(),
  },
];

const MOCK_PARTICIPANTS_T2: TaskParticipant[] = [
  { user: MOCK_USERS[1], role: 'Desarrollador', hoursSpent: 9, totalHours: 12 },
  { user: MOCK_USERS[2], role: 'QA Tester', hoursSpent: 4, totalHours: 8 },
];

const MOCK_COMMENTS_T2: TaskComment[] = [
  {
    id: 'c3',
    author: MOCK_USERS[1],
    body: 'Configuración de Vite lista. Queda integrar ESLint con las reglas del equipo.',
    createdAt: new Date(now - 86400000 * 1).toISOString(),
  },
  {
    id: 'c4',
    author: MOCK_USERS[2],
    body: 'Revisé el entorno en local, funciona correctamente. Pendiente el lint.',
    createdAt: new Date(now - 3600000 * 14).toISOString(),
  },
];

const MOCK_PARTICIPANTS_T3: TaskParticipant[] = [
  { user: MOCK_USERS[2], role: 'Desarrollador', hoursSpent: 6, totalHours: 12 },
];

const MOCK_COMMENTS_T3: TaskComment[] = [
  {
    id: 'c5',
    author: MOCK_USERS[2],
    body: 'DnD entre columnas funciona. Ahora ajusto el reordenamiento dentro de la misma columna.',
    createdAt: new Date(now - 3600000 * 6).toISOString(),
  },
];

const MOCK_ATTACHMENTS_T2: TaskAttachment[] = [
  {
    id: 'a3',
    name: 'setup-config.docx',
    type: 'document',
    size: '42 KB',
    createdAt: new Date(now - 86400000 * 2).toISOString(),
  },
];

export const INITIAL_TASKS: Task[] = [
  {
    id: 't-1',
    title: 'Investigar arquitectura óptima',
    description: 'Analizar patrones de diseño sólidos para la nueva aplicación web y evitar componentes gigantes.',
    status: 'COMPLETADA',
    priority: 'ALTA',
    tags: [MOCK_TAGS[0], MOCK_TAGS[3]],
    assignee: MOCK_USERS[0],
    sprintId: 'sprint-1',
    dueDate: new Date(now - 86400000).toISOString(),
    createdAt: new Date(now - 86400000 * 5).toISOString(),
    updatedAt: new Date(now - 86400000 * 2).toISOString(),
    startedAt: new Date(now - 86400000 * 4).toISOString(),
    reviewStartedAt: new Date(now - 86400000 * 3).toISOString(),
    completedAt: new Date(now - 86400000 * 2).toISOString(),
    progress: 100,
    participants: MOCK_PARTICIPANTS_T1,
    comments: MOCK_COMMENTS_T1,
    attachments: MOCK_ATTACHMENTS_T1,
  },
  {
    id: 't-2',
    title: 'Configurar entorno con Vite y React',
    description: 'Instalar TypeScript, Vite y ESLint para dejar la base productiva estable.',
    status: 'EN_REVISION',
    priority: 'MEDIA',
    tags: [MOCK_TAGS[0], MOCK_TAGS[1]],
    assignee: MOCK_USERS[1],
    sprintId: 'sprint-1',
    dueDate: new Date(now + 86400000).toISOString(),
    createdAt: new Date(now - 86400000 * 4).toISOString(),
    updatedAt: new Date(now - 3600000 * 12).toISOString(),
    startedAt: new Date(now - 86400000 * 2).toISOString(),
    reviewStartedAt: new Date(now - 3600000 * 12).toISOString(),
    progress: 75,
    participants: MOCK_PARTICIPANTS_T2,
    comments: MOCK_COMMENTS_T2,
    attachments: MOCK_ATTACHMENTS_T2,
  },
  {
    id: 't-3',
    title: 'Implementar funcionalidad arrastrar y soltar',
    description: 'Utilizar @hello-pangea/dnd para mover tarjetas libremente entre columnas.',
    status: 'EN_PROGRESO',
    priority: 'ALTA',
    tags: [MOCK_TAGS[0]],
    assignee: MOCK_USERS[2],
    sprintId: 'sprint-1',
    dueDate: new Date(now + 86400000 * 2).toISOString(),
    createdAt: new Date(now - 86400000 * 3).toISOString(),
    updatedAt: new Date(now - 3600000 * 5).toISOString(),
    startedAt: new Date(now - 3600000 * 20).toISOString(),
    progress: 50,
    participants: MOCK_PARTICIPANTS_T3,
    comments: MOCK_COMMENTS_T3,
  },
  {
    id: 't-4',
    title: 'Resolver fuga de memoria en store',
    description: 'Optimizar el uso de selectores y controlar renders innecesarios.',
    status: 'POR_HACER',
    priority: 'ALTA',
    tags: [MOCK_TAGS[2]],
    assignee: MOCK_USERS[0],
    sprintId: 'sprint-1',
    dueDate: new Date(now + 86400000 * 3).toISOString(),
    createdAt: new Date(now - 86400000).toISOString(),
    updatedAt: new Date(now - 86400000).toISOString(),
    progress: 0,
  },
  {
    id: 't-5',
    title: 'Diseñar interfaz premium de workspace',
    description: 'Dar forma a una identidad visual más moderna para el producto.',
    status: 'POR_HACER',
    priority: 'BAJA',
    tags: [MOCK_TAGS[3]],
    dueDate: new Date(now + 86400000 * 5).toISOString(),
    createdAt: new Date(now - 3600000 * 8).toISOString(),
    updatedAt: new Date(now - 3600000 * 8).toISOString(),
    progress: 0,
  },
];
