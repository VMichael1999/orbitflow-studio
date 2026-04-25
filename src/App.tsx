import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  AlertCircle,
  AppWindow,
  BarChart3,
  Bell,
  Building2,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Copy,
  CreditCard,
  FolderKanban,
  GitBranch,
  Globe,
  ListTodo,
  LogOut,
  Moon,
  PanelLeft,
  PieChart,
  Plus,
  Puzzle,
  Search,
  Settings,
  Sparkles,
  Star,
  Sun,
  User,
  Users,
  X,
} from 'lucide-react';
import { ErrorBoundary } from './components/ErrorBoundary';
import { LoginPage } from './components/LoginPage';
import type { Sprint, Task, TaskPriority, TaskStatus } from './domain/Kanban';
import { MOCK_TAGS } from './features/kanban/constants';
import { KanbanBoard } from './features/kanban/components/Board';
import { TaskModal } from './features/kanban/components/TaskModal';
import { useKanbanStore } from './store/kanbanStore';

type WorkspaceView = 'RESUMEN' | 'BACKLOG' | 'TABLERO' | 'CODIGO';
type ThemeMode = 'light' | 'dark';
type ScopeFilter = 'TODAS' | 'SPRINT' | 'BACKLOG';
type DueFilter = 'TODAS' | 'VENCIDAS' | 'SEMANA';
type AssigneeFilter = 'TODOS' | 'SIN_ASIGNAR' | string;
type SettingsSectionId =
  | 'general'
  | 'notifications'
  | 'system'
  | 'apps'
  | 'space'
  | 'activities'
  | 'marketplace'
  | 'users'
  | 'billing';

type ModalState =
  | { type: 'create'; status: TaskStatus }
  | { type: 'edit'; task: Task }
  | null;

interface SprintReport {
  sprintName: string;
  completed: number;
  carryOver: number;
  generatedAt: string;
}

interface BacklogSectionProps {
  title: string;
  subtitle: string;
  count: number;
  collapsed: boolean;
  onToggle: () => void;
  children: React.ReactNode;
}

interface SettingsItem {
  id: SettingsSectionId;
  group: string;
  title: string;
  description: string;
  icon: React.ReactNode;
}

const DEFAULT_WIP_LIMIT = 3;
const STORAGE_THEME_KEY = 'orbitflow-theme';
const STORAGE_SETTINGS_KEY = 'orbitflow-workspace-settings';
const STORAGE_AUTH_KEY = 'orbitflow-auth';

const sidebarPrimaryItems = ['Para ti', 'Recientes', 'Marcados', 'Aplicaciones', 'Planes'] as const;

const projectTabs: Array<{ label: string; value: WorkspaceView }> = [
  { label: 'Resumen', value: 'RESUMEN' },
  { label: 'Backlog', value: 'BACKLOG' },
  { label: 'Tablero', value: 'TABLERO' },
  { label: 'Código', value: 'CODIGO' },
];

const settingsItems: SettingsItem[] = [
  {
    id: 'general',
    group: 'Configuración personal de OrbitFlow',
    title: 'Configuración general',
    description: 'Gestiona el tema visual, la zona de trabajo y preferencias personales.',
    icon: <User size={18} />,
  },
  {
    id: 'notifications',
    group: 'Configuración personal de OrbitFlow',
    title: 'Configuración de notificaciones',
    description: 'Administra alertas en la aplicación para vencimientos, revisión y WIP.',
    icon: <Bell size={18} />,
  },
  {
    id: 'system',
    group: 'Configuración de administración del workspace',
    title: 'Sistema',
    description: 'Ajusta el límite WIP, filtros y el comportamiento general del tablero.',
    icon: <Settings size={18} />,
  },
  {
    id: 'apps',
    group: 'Configuración de administración del workspace',
    title: 'Aplicaciones del workspace',
    description: 'Conecta la planificación del tablero con la vista técnica y el flujo de código.',
    icon: <AppWindow size={18} />,
  },
  {
    id: 'space',
    group: 'Configuración de administración del workspace',
    title: 'Espacio',
    description: 'Consulta el sprint activo, el backlog y la organización del producto.',
    icon: <Building2 size={18} />,
  },
  {
    id: 'activities',
    group: 'Configuración de administración del workspace',
    title: 'Actividades',
    description: 'Revisa la salud del workflow, la revisión pendiente y el avance general.',
    icon: <Activity size={18} />,
  },
  {
    id: 'marketplace',
    group: 'Configuración de administración del workspace',
    title: 'Integraciones y extensiones',
    description: 'Prepara el espacio para futuras extensiones del dashboard o automatizaciones.',
    icon: <Puzzle size={18} />,
  },
  {
    id: 'users',
    group: 'Configuración de administración del equipo',
    title: 'Gestión de usuarios',
    description: 'Observa la distribución de carga y responsables visibles en este workspace.',
    icon: <Users size={18} />,
  },
  {
    id: 'billing',
    group: 'Configuración de administración del equipo',
    title: 'Facturación y capacidad',
    description: 'Monitorea capacidad del sprint y carga operativa como referencia de uso.',
    icon: <CreditCard size={18} />,
  },
];

const formatDate = (value?: string) =>
  value
    ? new Intl.DateTimeFormat('es-PE', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      }).format(new Date(value))
    : 'Sin fecha';

const buildBranchName = (task: Task) =>
  task.title
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 36);

const isOverdueTask = (task: Task) =>
  Boolean(task.dueDate) && new Date(task.dueDate!).getTime() < Date.now() && task.status !== 'COMPLETADA';

const isDueThisWeek = (task: Task) => {
  if (!task.dueDate) return false;
  const now = Date.now();
  const due = new Date(task.dueDate).getTime();
  return due >= now && due <= now + 7 * 24 * 60 * 60 * 1000;
};

const BacklogSection = ({ title, subtitle, count, collapsed, onToggle, children }: BacklogSectionProps) => (
  <section className="backlog-section">
    <button type="button" className="backlog-section-header" onClick={onToggle}>
      <div className="backlog-section-title-wrap">
        {collapsed ? <ChevronRight size={16} /> : <ChevronDown size={16} />}
        <div>
          <div className="backlog-section-title-line">
            <h3>{title}</h3>
            <span>{count}</span>
          </div>
          <p>{subtitle}</p>
        </div>
      </div>
    </button>
    {!collapsed && <div className="backlog-section-body">{children}</div>}
  </section>
);

function App() {
  const {
    tasks,
    sprints,
    currentSprintId,
    isLoading,
    error,
    clearError,
    updateTask,
    assignTaskToSprint,
    completeCurrentSprint,
  } = useKanbanStore();

  const [activeView, setActiveView] = useState<WorkspaceView>('TABLERO');
  const [activeSidebarItem, setActiveSidebarItem] = useState<(typeof sidebarPrimaryItems)[number]>('Para ti');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedPriority, setSelectedPriority] = useState<TaskPriority | 'TODAS'>('TODAS');
  const [selectedTagId, setSelectedTagId] = useState('TODAS');
  const [selectedScope, setSelectedScope] = useState<ScopeFilter>('TODAS');
  const [selectedDueFilter, setSelectedDueFilter] = useState<DueFilter>('TODAS');
  const [selectedAssigneeId, setSelectedAssigneeId] = useState<AssigneeFilter>('TODOS');
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return window.localStorage.getItem(STORAGE_AUTH_KEY) === 'true';
  });
  const [themeMode, setThemeMode] = useState<ThemeMode>(() => {
    if (typeof window === 'undefined') return 'light';
    const storedTheme = window.localStorage.getItem(STORAGE_THEME_KEY);
    return storedTheme === 'dark' ? 'dark' : 'light';
  });
  const [wipLimit, setWipLimit] = useState(DEFAULT_WIP_LIMIT);
  const [sprintCapacity, setSprintCapacity] = useState(6);
  const [notificationsEnabled, setNotificationsEnabled] = useState(true);
  const [reviewNotificationsEnabled, setReviewNotificationsEnabled] = useState(true);
  const [portfolioInsightsEnabled, setPortfolioInsightsEnabled] = useState(true);
  const [codeSuggestionsEnabled, setCodeSuggestionsEnabled] = useState(true);
  const [preferredView, setPreferredView] = useState<WorkspaceView>('TABLERO');
  const [showFilterPanel, setShowFilterPanel] = useState(false);
  const [showSettingsPanel, setShowSettingsPanel] = useState(false);
  const [showNotificationsPanel, setShowNotificationsPanel] = useState(false);
  const [settingsSearchQuery, setSettingsSearchQuery] = useState('');
  const [selectedSettingsSection, setSelectedSettingsSection] = useState<SettingsSectionId>('general');
  const [modal, setModal] = useState<ModalState>(null);
  const [lastSprintReport, setLastSprintReport] = useState<SprintReport | null>(null);
  const [shareFeedback, setShareFeedback] = useState<string | null>(null);
  const [collapsedSections, setCollapsedSections] = useState({
    sprint: false,
    backlog: false,
    done: true,
  });
  const settingsPopoverRef = useRef<HTMLElement | null>(null);
  const settingsBtnRef = useRef<HTMLButtonElement | null>(null);
  const filterPopoverRef = useRef<HTMLElement | null>(null);
  const filterBtnRef = useRef<HTMLButtonElement | null>(null);
  const notifPopoverRef = useRef<HTMLElement | null>(null);
  const notifBtnRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    document.documentElement.dataset.theme = themeMode;
    window.localStorage.setItem(STORAGE_THEME_KEY, themeMode);
  }, [themeMode]);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const rawSettings = window.localStorage.getItem(STORAGE_SETTINGS_KEY);
    if (!rawSettings) return;

    try {
      const parsedSettings = JSON.parse(rawSettings) as {
        preferredView?: WorkspaceView;
        wipLimit?: number;
        sprintCapacity?: number;
        notificationsEnabled?: boolean;
        reviewNotificationsEnabled?: boolean;
        portfolioInsightsEnabled?: boolean;
        codeSuggestionsEnabled?: boolean;
      };

      if (parsedSettings.preferredView) setPreferredView(parsedSettings.preferredView);
      if (typeof parsedSettings.wipLimit === 'number') setWipLimit(parsedSettings.wipLimit);
      if (typeof parsedSettings.sprintCapacity === 'number') setSprintCapacity(parsedSettings.sprintCapacity);
      if (typeof parsedSettings.notificationsEnabled === 'boolean') setNotificationsEnabled(parsedSettings.notificationsEnabled);
      if (typeof parsedSettings.reviewNotificationsEnabled === 'boolean') setReviewNotificationsEnabled(parsedSettings.reviewNotificationsEnabled);
      if (typeof parsedSettings.portfolioInsightsEnabled === 'boolean') setPortfolioInsightsEnabled(parsedSettings.portfolioInsightsEnabled);
      if (typeof parsedSettings.codeSuggestionsEnabled === 'boolean') setCodeSuggestionsEnabled(parsedSettings.codeSuggestionsEnabled);
    } catch {
      // Ignore malformed local settings and keep defaults.
    }
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    window.localStorage.setItem(
      STORAGE_SETTINGS_KEY,
      JSON.stringify({
        preferredView,
        wipLimit,
        sprintCapacity,
        notificationsEnabled,
        reviewNotificationsEnabled,
        portfolioInsightsEnabled,
        codeSuggestionsEnabled,
      })
    );
  }, [
    codeSuggestionsEnabled,
    notificationsEnabled,
    portfolioInsightsEnabled,
    preferredView,
    reviewNotificationsEnabled,
    sprintCapacity,
    wipLimit,
  ]);

  useEffect(() => {
    if (!shareFeedback) return undefined;
    const timeout = window.setTimeout(() => setShareFeedback(null), 2400);
    return () => window.clearTimeout(timeout);
  }, [shareFeedback]);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;

      setShowSettingsPanel(false);
      setShowFilterPanel(false);
      setShowNotificationsPanel(false);
      setModal(null);
    };

    const handlePointerDown = (event: MouseEvent) => {
      const target = event.target as Node;

      if (
        showSettingsPanel &&
        settingsPopoverRef.current &&
        !settingsPopoverRef.current.contains(target) &&
        !settingsBtnRef.current?.contains(target)
      ) {
        setShowSettingsPanel(false);
      }

      if (
        showFilterPanel &&
        filterPopoverRef.current &&
        !filterPopoverRef.current.contains(target) &&
        !filterBtnRef.current?.contains(target)
      ) {
        setShowFilterPanel(false);
      }

      if (
        showNotificationsPanel &&
        notifPopoverRef.current &&
        !notifPopoverRef.current.contains(target) &&
        !notifBtnRef.current?.contains(target)
      ) {
        setShowNotificationsPanel(false);
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    document.addEventListener('mousedown', handlePointerDown);

    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('mousedown', handlePointerDown);
    };
  }, [showSettingsPanel, showFilterPanel, showNotificationsPanel]);

  const currentSprint = useMemo<Sprint | null>(
    () => sprints.find(sprint => sprint.id === currentSprintId) ?? null,
    [sprints, currentSprintId]
  );

  const matchesTaskFilters = useMemo(() => {
    const normalizedQuery = searchQuery.trim().toLowerCase();

    return (task: Task) => {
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
      const matchesScope =
        selectedScope === 'TODAS' ||
        (selectedScope === 'SPRINT' && task.sprintId === currentSprintId) ||
        (selectedScope === 'BACKLOG' && !task.sprintId);
      const matchesAssignee =
        selectedAssigneeId === 'TODOS' ||
        (selectedAssigneeId === 'SIN_ASIGNAR' && !task.assignee) ||
        task.assignee?.id === selectedAssigneeId;
      const matchesDue =
        selectedDueFilter === 'TODAS' ||
        (selectedDueFilter === 'VENCIDAS' && isOverdueTask(task)) ||
        (selectedDueFilter === 'SEMANA' && isDueThisWeek(task));

      return matchesQuery && matchesPriority && matchesTag && matchesScope && matchesAssignee && matchesDue;
    };
  }, [currentSprintId, searchQuery, selectedAssigneeId, selectedDueFilter, selectedPriority, selectedScope, selectedTagId]);

  const filteredTasks = useMemo(() => tasks.filter(matchesTaskFilters), [tasks, matchesTaskFilters]);
  const sprintTasks = useMemo(
    () => filteredTasks.filter(task => task.sprintId === currentSprintId),
    [filteredTasks, currentSprintId]
  );
  const boardTasks = useMemo(() => sprintTasks, [sprintTasks]);
  const backlogTasks = useMemo(
    () => filteredTasks.filter(task => !task.sprintId && task.status !== 'COMPLETADA'),
    [filteredTasks]
  );
  const inProgressTasks = useMemo(
    () => sprintTasks.filter(task => task.status === 'EN_PROGRESO' || task.status === 'EN_REVISION'),
    [sprintTasks]
  );
  const completedCurrentSprint = useMemo(
    () => sprintTasks.filter(task => task.status === 'COMPLETADA'),
    [sprintTasks]
  );
  const overdueTasks = useMemo(() => filteredTasks.filter(isOverdueTask), [filteredTasks]);
  const reviewTasks = useMemo(
    () => sprintTasks.filter(task => task.status === 'EN_REVISION'),
    [sprintTasks]
  );

  const stats = useMemo(() => {
    const total = tasks.length;
    const inProgress = tasks.filter(task => task.status === 'EN_PROGRESO' || task.status === 'EN_REVISION').length;
    const completed = tasks.filter(task => task.status === 'COMPLETADA').length;
    const completionRate = total === 0 ? 0 : Math.round((completed / total) * 100);
    return { total, inProgress, completed, completionRate };
  }, [tasks]);

  const priorityBreakdown = useMemo(() => {
    const priorities: Array<TaskPriority> = ['ALTA', 'MEDIA', 'BAJA'];
    return priorities.map(priority => ({
      priority,
      count: filteredTasks.filter(task => task.priority === priority).length,
    }));
  }, [filteredTasks]);

  const tagBreakdown = useMemo(
    () =>
      MOCK_TAGS.map(tag => ({
        ...tag,
        count: filteredTasks.filter(task => task.tags.some(taskTag => taskTag.id === tag.id)).length,
      })).filter(tag => tag.count > 0),
    [filteredTasks]
  );

  const assigneeBreakdown = useMemo(() => {
    const grouped = new Map<string, { name: string; count: number }>();
    filteredTasks.forEach(task => {
      const key = task.assignee?.id ?? 'sin-asignar';
      const current = grouped.get(key);
      grouped.set(key, {
        name: task.assignee?.name ?? 'Sin asignar',
        count: (current?.count ?? 0) + 1,
      });
    });
    return [...grouped.values()].sort((a, b) => b.count - a.count);
  }, [filteredTasks]);

  const allAssignees = useMemo(() => {
    const grouped = new Map<string, string>();
    tasks.forEach(task => {
      if (task.assignee) grouped.set(task.assignee.id, task.assignee.name);
    });
    return [...grouped.entries()].map(([id, name]) => ({ id, name }));
  }, [tasks]);

  const statusBreakdown = useMemo(() => {
    const counts = {
      POR_HACER: filteredTasks.filter(task => task.status === 'POR_HACER').length,
      EN_PROGRESO: filteredTasks.filter(task => task.status === 'EN_PROGRESO').length,
      EN_REVISION: filteredTasks.filter(task => task.status === 'EN_REVISION').length,
      COMPLETADA: filteredTasks.filter(task => task.status === 'COMPLETADA').length,
    };
    const total = Object.values(counts).reduce((sum, count) => sum + count, 0);

    return {
      items: [
        { label: 'Por hacer', value: counts.POR_HACER, color: '#4f8cff' },
        { label: 'En progreso', value: counts.EN_PROGRESO, color: '#ffb84d' },
        { label: 'En revisión', value: counts.EN_REVISION, color: '#a855f7' },
        { label: 'Completadas', value: counts.COMPLETADA, color: '#34d399' },
      ],
      chartBackground:
        total === 0
          ? 'conic-gradient(#dbe4f0 0turn 1turn)'
          : `conic-gradient(
              #4f8cff 0deg ${(counts.POR_HACER / total) * 360}deg,
              #ffb84d ${(counts.POR_HACER / total) * 360}deg ${((counts.POR_HACER + counts.EN_PROGRESO) / total) * 360}deg,
              #a855f7 ${((counts.POR_HACER + counts.EN_PROGRESO) / total) * 360}deg ${((counts.POR_HACER + counts.EN_PROGRESO + counts.EN_REVISION) / total) * 360}deg,
              #34d399 ${((counts.POR_HACER + counts.EN_PROGRESO + counts.EN_REVISION) / total) * 360}deg 360deg
            )`,
    };
  }, [filteredTasks]);

  const notificationItems = useMemo(
    () =>
      [
        notificationsEnabled && overdueTasks.length > 0
          ? {
              id: 'overdue',
              title: `${overdueTasks.length} tarea${overdueTasks.length === 1 ? '' : 's'} vencida${overdueTasks.length === 1 ? '' : 's'}`,
              body: 'Revisa fechas objetivo y vuelve a priorizar el sprint.',
            }
          : null,
        notificationsEnabled && reviewNotificationsEnabled && reviewTasks.length > 0
          ? {
              id: 'review',
              title: `${reviewTasks.length} tarea${reviewTasks.length === 1 ? '' : 's'} en revisión`,
              body: 'Hay trabajo esperando validación o QA.',
            }
          : null,
        notificationsEnabled && inProgressTasks.length > wipLimit
          ? {
              id: 'wip',
              title: 'Límite WIP superado',
              body: `El sprint activo tiene ${inProgressTasks.length} tareas activas para un límite de ${wipLimit}.`,
            }
          : null,
      ].filter(Boolean) as Array<{ id: string; title: string; body: string }>,
    [inProgressTasks.length, notificationsEnabled, overdueTasks.length, reviewNotificationsEnabled, reviewTasks.length, wipLimit]
  );

  const filteredSettingsItems = useMemo(() => {
    const normalizedQuery = settingsSearchQuery.trim().toLowerCase();
    if (!normalizedQuery) return settingsItems;
    return settingsItems.filter(item =>
      [item.title, item.description, item.group].join(' ').toLowerCase().includes(normalizedQuery)
    );
  }, [settingsSearchQuery]);

  const groupedSettingsItems = useMemo(() => {
    return filteredSettingsItems.reduce<Record<string, SettingsItem[]>>((acc, item) => {
      (acc[item.group] ??= []).push(item);
      return acc;
    }, {});
  }, [filteredSettingsItems]);

  const selectedSettingsItem =
    settingsItems.find(item => item.id === selectedSettingsSection) ?? settingsItems[0];

  const codePlanText = useMemo(() => {
    if (filteredTasks.length === 0) return 'No hay tareas filtradas para generar un plan técnico.';
    return filteredTasks
      .map(task => {
        const scope = task.tags.map(tag => tag.name).join(', ') || 'General';
        return [
          task.title,
          `Branch sugerida: feat/${buildBranchName(task)}`,
          `Estado: ${task.status}`,
          `Sprint: ${task.sprintId ? currentSprint?.name ?? task.sprintId : 'Backlog'}`,
          `Fecha objetivo: ${formatDate(task.dueDate)}`,
          `Scope: ${scope}`,
        ].join('\n');
      })
      .join('\n\n');
  }, [filteredTasks, currentSprint]);

  const activeViewLabel = projectTabs.find(tab => tab.value === activeView)?.label ?? 'Tablero';
  const hasActiveFilters =
    searchQuery.trim() !== '' ||
    selectedPriority !== 'TODAS' ||
    selectedTagId !== 'TODAS' ||
    selectedScope !== 'TODAS' ||
    selectedDueFilter !== 'TODAS' ||
    selectedAssigneeId !== 'TODOS';

  const handleLogin = () => {
    window.localStorage.setItem(STORAGE_AUTH_KEY, 'true');
    setIsAuthenticated(true);
  };

  const handleLogout = () => {
    window.localStorage.removeItem(STORAGE_AUTH_KEY);
    setIsAuthenticated(false);
  };

  const toggleSection = (section: keyof typeof collapsedSections) => {
    setCollapsedSections(current => ({ ...current, [section]: !current[section] }));
  };

  const handleOpenCreateModal = (status: TaskStatus = 'POR_HACER') => setModal({ type: 'create', status });
  const handleOpenEditModal = (task: Task) => setModal({ type: 'edit', task });
  const handleCloseModal = () => setModal(null);

  const clearFilters = () => {
    setSearchQuery('');
    setSelectedPriority('TODAS');
    setSelectedTagId('TODAS');
    setSelectedScope('TODAS');
    setSelectedDueFilter('TODAS');
    setSelectedAssigneeId('TODOS');
  };

  const handleSidebarAction = (item: (typeof sidebarPrimaryItems)[number]) => {
    setActiveSidebarItem(item);
    if (item === 'Para ti') setActiveView(preferredView);
    if (item === 'Recientes') setActiveView('TABLERO');
    if (item === 'Marcados') setActiveView('BACKLOG');
    if (item === 'Aplicaciones') setActiveView('CODIGO');
    if (item === 'Planes') setShowFilterPanel(true);
  };

  const handleShareView = async () => {
    const summary = [
      `OrbitFlow · ${activeViewLabel}`,
      `Sprint activo: ${currentSprint?.name ?? 'Sin sprint'}`,
      `Tareas visibles: ${filteredTasks.length}`,
      `En curso: ${inProgressTasks.length}`,
      `Completadas del sprint: ${completedCurrentSprint.length}`,
      `Búsqueda: ${searchQuery || 'sin filtro de texto'}`,
    ].join('\n');

    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(summary);
        setShareFeedback('Resumen copiado al portapapeles');
        return;
      }
    } catch {
      // fallback below
    }

    setShareFeedback('No se pudo copiar automáticamente');
  };

  const handleCopyCodePlan = async () => {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(codePlanText);
        setShareFeedback('Plan técnico copiado');
        return;
      }
    } catch {
      // fallback below
    }
    setShareFeedback('No se pudo copiar el plan técnico');
  };

  const handleCompleteSprint = async () => {
    const report = await completeCurrentSprint();
    if (!report || !currentSprint) return;

    setLastSprintReport({
      sprintName: currentSprint.name,
      completed: report.completed,
      carryOver: report.carriedOver,
      generatedAt: new Date().toISOString(),
    });
    setActiveView('RESUMEN');
    setShareFeedback(`${currentSprint.name} cerrado con reporte generado`);
  };

  const renderSettingsDetail = () => {
    switch (selectedSettingsSection) {
      case 'general':
        return (
          <>
            <div className="setting-row">
              <div>
                <strong>Tema visual</strong>
                <p>Cambia entre interfaz clara y oscura de forma persistente.</p>
              </div>
              <button
                type="button"
                className="toggle-theme-btn"
                onClick={() => setThemeMode(current => (current === 'light' ? 'dark' : 'light'))}
              >
                {themeMode === 'light' ? <Moon size={16} /> : <Sun size={16} />}
                {themeMode === 'light' ? 'Modo oscuro' : 'Modo claro'}
              </button>
            </div>
            <div className="setting-row">
              <div>
                <strong>Vista inicial favorita</strong>
                <p>Define qué vista abrir al entrar desde “Para ti”.</p>
              </div>
              <div className="settings-chip-row">
                {projectTabs.map(tab => (
                  <button
                    key={tab.value}
                    type="button"
                    className={`inline-chip ${preferredView === tab.value ? 'is-active' : ''}`}
                    onClick={() => setPreferredView(tab.value)}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>
            <div className="settings-note-card">
              <Globe size={16} />
              <span>Localización actual: español (Perú), fecha corta regional y tablero de escritorio.</span>
            </div>
          </>
        );
      case 'notifications':
        return (
          <>
            <div className="setting-row">
              <div>
                <strong>Alertas del sistema</strong>
                <p>Activa o desactiva avisos por vencimientos y sobrecarga.</p>
              </div>
              <button type="button" className="toggle-theme-btn" onClick={() => setNotificationsEnabled(current => !current)}>
                {notificationsEnabled ? 'Activadas' : 'Desactivadas'}
              </button>
            </div>
            <div className="setting-row">
              <div>
                <strong>Alertas de revisión</strong>
                <p>Muestra avisos cuando existan tareas esperando validación.</p>
              </div>
              <button
                type="button"
                className="toggle-theme-btn"
                onClick={() => setReviewNotificationsEnabled(current => !current)}
              >
                {reviewNotificationsEnabled ? 'Activadas' : 'Desactivadas'}
              </button>
            </div>
            <div className="setting-row">
              <div>
                <strong>Abrir bandeja</strong>
                <p>Revisa las alertas generadas por vencimientos, revisión o WIP.</p>
              </div>
              <button
                type="button"
                className="ghost-toolbar-btn"
                onClick={() => {
                  setShowNotificationsPanel(true);
                  setShowSettingsPanel(false);
                }}
              >
                Ver alertas
              </button>
            </div>
          </>
        );
      case 'system':
        return (
          <>
            <div className="setting-row">
              <div>
                <strong>Límite WIP</strong>
                <p>Controla cuántas tareas activas consideras saludables dentro del sprint.</p>
              </div>
              <div className="wip-stepper">
                <button type="button" className="ghost-toolbar-btn" onClick={() => setWipLimit(current => Math.max(1, current - 1))}>
                  -
                </button>
                <span>{wipLimit}</span>
                <button type="button" className="ghost-toolbar-btn" onClick={() => setWipLimit(current => Math.min(8, current + 1))}>
                  +
                </button>
              </div>
            </div>
            <div className="setting-row">
              <div>
                <strong>Ir al panel de filtros</strong>
                <p>Abre el panel avanzado para combinar ámbito, fecha y otros criterios.</p>
              </div>
              <button
                type="button"
                className="ghost-toolbar-btn"
                onClick={() => {
                  setShowFilterPanel(true);
                  setShowSettingsPanel(false);
                }}
              >
                Abrir filtros
              </button>
            </div>
            <div className="setting-row">
              <div>
                <strong>Limpiar filtros</strong>
                <p>Vuelve el tablero al estado base sin búsqueda ni segmentación activa.</p>
              </div>
              <button type="button" className="ghost-toolbar-btn" onClick={clearFilters}>
                Restablecer
              </button>
            </div>
          </>
        );
      case 'apps':
        return (
          <>
            <div className="setting-row">
              <div>
                <strong>Sugerencias de código</strong>
                <p>Activa u oculta recomendaciones de branches y plan técnico.</p>
              </div>
              <button type="button" className="toggle-theme-btn" onClick={() => setCodeSuggestionsEnabled(current => !current)}>
                {codeSuggestionsEnabled ? 'Activadas' : 'Ocultas'}
              </button>
            </div>
            <div className="settings-actions-grid">
              <button type="button" className="settings-action-card" onClick={() => setActiveView('CODIGO')}>
                <GitBranch size={16} />
                <div>
                  <strong>Abrir vista de código</strong>
                  <p>Ir al plan técnico y branches sugeridas.</p>
                </div>
              </button>
              <button type="button" className="settings-action-card" onClick={handleCopyCodePlan}>
                <Copy size={16} />
                <div>
                  <strong>Copiar plan técnico</strong>
                  <p>Lleva el plan actual al portapapeles.</p>
                </div>
              </button>
            </div>
          </>
        );
      case 'space':
        return (
          <>
            <div className="settings-note-card">
              <Building2 size={16} />
              <span>
                Espacio actual: OrbitFlow Studio. Sprint activo: {currentSprint?.name ?? 'Sin sprint'}. Backlog disponible: {backlogTasks.length} tareas.
              </span>
            </div>
            <div className="settings-actions-grid">
              <button type="button" className="settings-action-card" onClick={() => setActiveView('TABLERO')}>
                <ListTodo size={16} />
                <div>
                  <strong>Ir al tablero</strong>
                  <p>Visualiza solo el sprint actual.</p>
                </div>
              </button>
              <button type="button" className="settings-action-card" onClick={() => setActiveView('BACKLOG')}>
                <PanelLeft size={16} />
                <div>
                  <strong>Ir al backlog</strong>
                  <p>Prioriza trabajo fuera del sprint.</p>
                </div>
              </button>
            </div>
          </>
        );
      case 'activities':
        return (
          <>
            <div className="settings-note-card">
              <Activity size={16} />
              <span>
                Actividad actual: {reviewTasks.length} en revisión, {overdueTasks.length} vencidas y {inProgressTasks.length} activas en el sprint.
              </span>
            </div>
            <div className="settings-actions-grid">
              <button
                type="button"
                className="settings-action-card"
                onClick={() => {
                  setSelectedDueFilter('VENCIDAS');
                  setActiveView('BACKLOG');
                  setShowSettingsPanel(false);
                }}
              >
                <AlertCircle size={16} />
                <div>
                  <strong>Filtrar vencidas</strong>
                  <p>Abre backlog con foco en trabajo atrasado.</p>
                </div>
              </button>
              <button
                type="button"
                className="settings-action-card"
                onClick={() => {
                  setActiveView('TABLERO');
                  setSearchQuery('revisión');
                  setShowSettingsPanel(false);
                }}
              >
                <CheckCircle2 size={16} />
                <div>
                  <strong>Foco en revisión</strong>
                  <p>Te lleva al tablero para revisar el flujo activo.</p>
                </div>
              </button>
            </div>
          </>
        );
      case 'marketplace':
        return (
          <>
            <div className="setting-row">
              <div>
                <strong>Insights visuales</strong>
                <p>Activa la gráfica de pastel y bloques de dashboard ampliados.</p>
              </div>
              <button type="button" className="toggle-theme-btn" onClick={() => setPortfolioInsightsEnabled(current => !current)}>
                {portfolioInsightsEnabled ? 'Activos' : 'Ocultos'}
              </button>
            </div>
            <div className="settings-note-card">
              <Puzzle size={16} />
              <span>Espacio preparado para futuras integraciones: automations, dashboards y módulos externos.</span>
            </div>
          </>
        );
      case 'users':
        return (
          <>
            <div className="settings-note-card">
              <Users size={16} />
              <span>Responsables visibles: {assigneeBreakdown.map(person => `${person.name} (${person.count})`).join(', ') || 'Sin usuarios activos'}.</span>
            </div>
            <div className="settings-chip-row">
              <button
                type="button"
                className={`inline-chip ${selectedAssigneeId === 'TODOS' ? 'is-active' : ''}`}
                onClick={() => setSelectedAssigneeId('TODOS')}
              >
                Todos
              </button>
              <button
                type="button"
                className={`inline-chip ${selectedAssigneeId === 'SIN_ASIGNAR' ? 'is-active' : ''}`}
                onClick={() => setSelectedAssigneeId('SIN_ASIGNAR')}
              >
                Sin asignar
              </button>
              {allAssignees.map(assignee => (
                <button
                  key={assignee.id}
                  type="button"
                  className={`inline-chip ${selectedAssigneeId === assignee.id ? 'is-active' : ''}`}
                  onClick={() => setSelectedAssigneeId(assignee.id)}
                >
                  {assignee.name}
                </button>
              ))}
            </div>
          </>
        );
      case 'billing':
        return (
          <>
            <div className="setting-row">
              <div>
                <strong>Capacidad objetivo del sprint</strong>
                <p>Define la capacidad recomendada de tareas comprometidas en el sprint.</p>
              </div>
              <div className="wip-stepper">
                <button type="button" className="ghost-toolbar-btn" onClick={() => setSprintCapacity(current => Math.max(2, current - 1))}>
                  -
                </button>
                <span>{sprintCapacity}</span>
                <button type="button" className="ghost-toolbar-btn" onClick={() => setSprintCapacity(current => Math.min(20, current + 1))}>
                  +
                </button>
              </div>
            </div>
            <div className="settings-note-card">
              <CreditCard size={16} />
              <span>
                Capacidad actual del sprint: {sprintTasks.length}/{sprintCapacity} tareas comprometidas y {inProgressTasks.length}/{wipLimit} activas.
              </span>
            </div>
          </>
        );
      default:
        return null;
    }
  };

  const renderSummaryView = () => (
    <section className="workspace-panel summary-grid">
      <article className="summary-card emphasis">
        <div className="summary-card-head">
          <span>Entrega actual</span>
          <BarChart3 size={16} />
        </div>
        <strong>{stats.completionRate}% completado</strong>
        <p>{stats.completed} tareas cerradas de {stats.total} totales.</p>
      </article>

      <article className="summary-card">
        <div className="summary-card-head">
          <span>Sprint activo</span>
          <ListTodo size={16} />
        </div>
        <strong>{currentSprint?.name ?? 'Sin sprint'}</strong>
        <p>{currentSprint?.goal ?? 'Crea o activa un sprint para planificar el trabajo comprometido.'}</p>
      </article>

      <article className="summary-card">
        <div className="summary-card-head">
          <span>Backlog listo</span>
          <PanelLeft size={16} />
        </div>
        <strong>{backlogTasks.length}</strong>
        <p>Elementos preparados para entrar al siguiente sprint.</p>
      </article>

      <article className="summary-card wide">
        <div className="summary-card-head">
          <span>Distribución por prioridad</span>
        </div>
        <div className="distribution-list">
          {priorityBreakdown.map(item => (
            <div key={item.priority} className="distribution-row">
              <span>{item.priority}</span>
              <div className="distribution-bar-track">
                <div
                  className={`distribution-bar priority-${item.priority.toLowerCase()}`}
                  style={{ width: `${filteredTasks.length === 0 ? 0 : (item.count / filteredTasks.length) * 100}%` }}
                />
              </div>
              <strong>{item.count}</strong>
            </div>
          ))}
        </div>
      </article>

      <article className="summary-card wide pie-card">
        <div className="summary-card-head">
          <span>Estado del flujo</span>
          <PieChart size={16} />
        </div>
        {portfolioInsightsEnabled ? (
          <div className="pie-layout">
            <div className="pie-chart-shell">
              <div className="pie-chart" style={{ background: statusBreakdown.chartBackground }} />
              <div className="pie-chart-hole">
                <strong>{filteredTasks.length}</strong>
                <span>issues</span>
              </div>
            </div>
            <div className="pie-legend">
              {statusBreakdown.items.map(item => (
                <div key={item.label} className="pie-legend-row">
                  <span className="pie-dot" style={{ backgroundColor: item.color }} />
                  <span>{item.label}</span>
                  <strong>{item.value}</strong>
                </div>
              ))}
            </div>
          </div>
        ) : (
          <p className="empty-inline-state">Los insights visuales están ocultos desde Integraciones y extensiones.</p>
        )}
      </article>

      <article className="summary-card wide">
        <div className="summary-card-head">
          <span>Carga por responsable</span>
        </div>
        <div className="workload-list">
          {assigneeBreakdown.map(person => (
            <div key={person.name} className="workload-row">
              <span>{person.name}</span>
              <strong>{person.count}</strong>
            </div>
          ))}
        </div>
      </article>

      <article className="summary-card wide">
        <div className="summary-card-head">
          <span>Etiquetas activas</span>
        </div>
        <div className="tag-breakdown">
          {tagBreakdown.length === 0 ? (
            <p className="empty-inline-state">No hay etiquetas visibles con los filtros actuales.</p>
          ) : (
            tagBreakdown.map(tag => (
              <div key={tag.id} className="tag-breakdown-pill" style={{ borderColor: tag.color }}>
                <span style={{ backgroundColor: tag.color }} />
                {tag.name}
                <strong>{tag.count}</strong>
              </div>
            ))
          )}
        </div>
      </article>

      {inProgressTasks.length > wipLimit && (
        <article className="summary-alert">
          <AlertCircle size={18} />
          <div>
            <strong>Límite WIP superado</strong>
            <p>
              El sprint activo tiene {inProgressTasks.length} tareas entre progreso y revisión. Reducir trabajo concurrente ayuda a detectar bloqueos antes.
            </p>
          </div>
        </article>
      )}

      {lastSprintReport && (
        <article className="summary-report">
          <div className="summary-card-head">
            <span>Último cierre de sprint</span>
            <CheckCircle2 size={16} />
          </div>
          <strong>{lastSprintReport.sprintName}</strong>
          <p>{lastSprintReport.completed} completadas · {lastSprintReport.carryOver} volvieron al backlog.</p>
          <span className="report-date">{formatDate(lastSprintReport.generatedAt)}</span>
        </article>
      )}
    </section>
  );

  const renderBacklogItem = (task: Task, actionLabel: string, action: () => Promise<void> | void) => (
    <article key={task.id} className="backlog-item">
      <button type="button" className="backlog-item-main" onClick={() => handleOpenEditModal(task)}>
        <div>
          <h4>{task.title}</h4>
          <p>{task.description || 'Sin descripción adicional.'}</p>
        </div>
        <div className="backlog-item-meta">
          <span>{task.priority}</span>
          <span>{task.assignee?.name ?? 'Sin asignar'}</span>
          <span>{formatDate(task.dueDate)}</span>
        </div>
      </button>
      <div className="backlog-item-actions">
        <button type="button" className="ghost-toolbar-btn" onClick={() => void action()}>
          {actionLabel}
        </button>
      </div>
    </article>
  );

  const renderBacklogView = () => (
    <section className="workspace-panel backlog-layout">
      {currentSprint && (
        <div className="sprint-close-row">
          <span className="inline-filter-label">{currentSprint.name} · {sprintTasks.length} tarea{sprintTasks.length === 1 ? '' : 's'}</span>
          <button type="button" className="ghost-toolbar-btn" onClick={() => void handleCompleteSprint()}>
            Cerrar sprint
          </button>
        </div>
      )}
      <BacklogSection
        title={currentSprint?.name ?? 'Sprint activo'}
        subtitle="Trabajo comprometido que ya forma parte del sprint en curso."
        count={sprintTasks.length}
        collapsed={collapsedSections.sprint}
        onToggle={() => toggleSection('sprint')}
      >
        {sprintTasks.length === 0 ? (
          <p className="empty-inline-state">Todavía no hay trabajo comprometido para el sprint activo.</p>
        ) : (
          sprintTasks.map(task =>
            renderBacklogItem(task, 'Devolver al backlog', () =>
              updateTask(task.id, { sprintId: undefined, status: 'POR_HACER' })
            )
          )
        )}
      </BacklogSection>

      <BacklogSection
        title="Backlog priorizado"
        subtitle="Trabajo no comprometido todavía en ningún sprint."
        count={backlogTasks.length}
        collapsed={collapsedSections.backlog}
        onToggle={() => toggleSection('backlog')}
      >
        {backlogTasks.length === 0 ? (
          <p className="empty-inline-state">No hay tareas pendientes en backlog con los filtros actuales.</p>
        ) : (
          backlogTasks.map(task =>
            renderBacklogItem(task, 'Enviar al sprint', async () => {
              await assignTaskToSprint(task.id, currentSprintId ?? undefined);
              if (task.status === 'POR_HACER') {
                await updateTask(task.id, { status: 'EN_PROGRESO', sprintId: currentSprintId ?? undefined });
              }
            })
          )
        )}
      </BacklogSection>

      <BacklogSection
        title="Entregadas"
        subtitle="Trabajo finalizado que quedó registrado en el sprint activo."
        count={completedCurrentSprint.length}
        collapsed={collapsedSections.done}
        onToggle={() => toggleSection('done')}
      >
        {completedCurrentSprint.length === 0 ? (
          <p className="empty-inline-state">Todavía no hay entregas cerradas en este sprint.</p>
        ) : (
          completedCurrentSprint.map(task =>
            renderBacklogItem(task, 'Reabrir', () => updateTask(task.id, { status: 'POR_HACER' }))
          )
        )}
      </BacklogSection>
    </section>
  );

  const renderBoardView = () => (
    <section className="workspace-panel board-panel">
      {inProgressTasks.length > wipLimit && (
        <div className="board-inline-warning">
          <AlertCircle size={16} />
          {inProgressTasks.length} tareas activas entre progreso y revisión. Mantener el WIP acotado ayuda a detectar bloqueos antes.
        </div>
      )}
      <KanbanBoard
        tasks={boardTasks}
        searchQuery={searchQuery}
        selectedPriority={selectedPriority}
        selectedTagId={selectedTagId}
        onAddTask={handleOpenCreateModal}
        onEditTask={handleOpenEditModal}
      />
    </section>
  );

  const renderCodeView = () => (
    <section className="workspace-panel code-layout">
      <article className="code-panel">
        <div className="summary-card-head">
          <span>Plan técnico sugerido</span>
          <button type="button" className="ghost-toolbar-btn" onClick={handleCopyCodePlan}>
            <Copy size={14} />
            Copiar plan
          </button>
        </div>
        {codeSuggestionsEnabled ? (
          <pre className="code-plan-preview">{codePlanText}</pre>
        ) : (
          <p className="empty-inline-state">Las sugerencias de código están ocultas desde Aplicaciones del workspace.</p>
        )}
      </article>

      <article className="code-panel">
        <div className="summary-card-head">
          <span>Branches sugeridas</span>
          <GitBranch size={16} />
        </div>
        <div className="branch-list">
          {!codeSuggestionsEnabled ? (
            <p className="empty-inline-state">Activa las sugerencias de código para ver branches propuestas.</p>
          ) : filteredTasks.length === 0 ? (
            <p className="empty-inline-state">No hay tareas visibles para proponer branches.</p>
          ) : (
            filteredTasks.map(task => (
              <div key={task.id} className="branch-row">
                <div>
                  <strong>{task.title}</strong>
                  <span>{task.tags.map(tag => tag.name).join(' · ') || 'General'}</span>
                </div>
                <code>{`feat/${buildBranchName(task)}`}</code>
              </div>
            ))
          )}
        </div>
      </article>
    </section>
  );

  if (!isAuthenticated) {
    return <LoginPage onLogin={handleLogin} />;
  }

  return (
    <div className="workspace-shell">
      <aside className="workspace-sidebar">
        <div className="sidebar-brand">
          <div className="sidebar-brand-icon">
            <FolderKanban size={18} />
          </div>
          <span>OrbitFlow</span>
        </div>

        <nav className="sidebar-nav">
          {sidebarPrimaryItems.map(item => (
            <button
              key={item}
              type="button"
              className={`sidebar-link ${activeSidebarItem === item ? 'is-active' : ''}`}
              onClick={() => handleSidebarAction(item)}
            >
              <span className="sidebar-link-dot" />
              {item}
            </button>
          ))}
        </nav>

        <div className="sidebar-section">
          <p className="sidebar-section-title">Espacio activo</p>
          <button type="button" className="sidebar-project-link is-active" onClick={() => setActiveView('TABLERO')}>
            <div className="sidebar-project-icon">O</div>
            <span>Núcleo de producto</span>
          </button>
          <button type="button" className="sidebar-project-link" onClick={() => setActiveView('RESUMEN')}>
            <Star size={14} />
            <span>Centro de mando</span>
          </button>
        </div>

        <div className="sidebar-section">
          <p className="sidebar-section-title">Sprint activo</p>
          <button type="button" className="sidebar-promo" onClick={() => setActiveView('BACKLOG')}>
            <Sparkles size={14} />
            <span>{currentSprint?.name ?? 'Sin sprint'}</span>
            <small>{backlogTasks.length} backlog</small>
          </button>
        </div>

        <nav className="sidebar-nav sidebar-nav-bottom">
          <button type="button" className="sidebar-link" onClick={() => setActiveView('BACKLOG')}>
            <span className="sidebar-link-line" />
            Backlog
          </button>
          <button type="button" className="sidebar-link" onClick={() => setActiveView('CODIGO')}>
            <span className="sidebar-link-line" />
            Código
          </button>
          <button type="button" className="sidebar-link" onClick={() => setShowFilterPanel(true)}>
            <span className="sidebar-link-line" />
            Filtros
          </button>
        </nav>
      </aside>

      <div className="workspace-main">
        <header className="workspace-topbar">
          <label className="topbar-search" htmlFor="global-search">
            <Search size={16} />
            <input
              id="global-search"
              type="search"
              value={searchQuery}
              onChange={event => setSearchQuery(event.target.value)}
              placeholder="Buscar trabajo, persona o etiqueta"
            />
          </label>

          <div className="topbar-actions">
            <button type="button" className="topbar-primary-btn" onClick={() => handleOpenCreateModal('POR_HACER')}>
              <Plus size={16} />
              Crear tarea
            </button>
            <button
              ref={notifBtnRef}
              type="button"
              className={`topbar-icon-btn ${showNotificationsPanel ? 'is-active' : ''}`}
              aria-label="Notificaciones"
              onClick={() => setShowNotificationsPanel(current => !current)}
            >
              <Bell size={16} />
            </button>
            <button
              ref={settingsBtnRef}
              type="button"
              className={`topbar-icon-btn ${showSettingsPanel ? 'is-active' : ''}`}
              aria-label="Configuración"
              onClick={() => setShowSettingsPanel(current => !current)}
            >
              <Settings size={16} />
            </button>
            <div className="topbar-avatar">MV</div>
            <button
              type="button"
              className="topbar-icon-btn"
              aria-label="Cerrar sesión"
              title="Cerrar sesión"
              onClick={handleLogout}
            >
              <LogOut size={16} />
            </button>
          </div>
        </header>

        {showNotificationsPanel && (
          <div className="settings-popover-shell">
            <section className="settings-popover notif-popover" ref={notifPopoverRef}>
              <div className="settings-popover-header">
                <div>
                  <h2>Notificaciones</h2>
                  <p>Alertas activas del sprint y el tablero.</p>
                </div>
                <button type="button" className="modal-close" onClick={() => setShowNotificationsPanel(false)} aria-label="Cerrar">
                  <X size={20} />
                </button>
              </div>
              {notificationItems.length === 0 ? (
                <p className="panel-footnote">Todo está bajo control. No hay alertas activas ahora mismo.</p>
              ) : (
                <div className="notification-list">
                  {notificationItems.map(item => (
                    <div key={item.id} className="notification-item">
                      <strong>{item.title}</strong>
                      <p>{item.body}</p>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        )}

        {showFilterPanel && (
          <div className="settings-popover-shell">
            <section className="settings-popover filter-popover" ref={filterPopoverRef}>
              <div className="settings-popover-header">
                <div>
                  <h2>Filtros avanzados</h2>
                  <p>{filteredTasks.length} resultado{filteredTasks.length === 1 ? '' : 's'} con la combinación actual.</p>
                </div>
                <button type="button" className="ghost-toolbar-btn" onClick={clearFilters}>
                  Limpiar todo
                </button>
              </div>
              <div className="filter-popover-body">
                <div className="filter-group">
                  <span className="inline-filter-label">Ámbito</span>
                  <div className="inline-filter-chips">
                    {(['TODAS', 'SPRINT', 'BACKLOG'] as const).map(scope => (
                      <button
                        key={scope}
                        type="button"
                        className={`inline-chip ${selectedScope === scope ? 'is-active' : ''}`}
                        onClick={() => setSelectedScope(scope)}
                      >
                        {scope === 'TODAS' ? 'Todo' : scope === 'SPRINT' ? 'Sprint' : 'Backlog'}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="filter-group">
                  <span className="inline-filter-label">Fecha objetivo</span>
                  <div className="inline-filter-chips">
                    {(['TODAS', 'VENCIDAS', 'SEMANA'] as const).map(filter => (
                      <button
                        key={filter}
                        type="button"
                        className={`inline-chip ${selectedDueFilter === filter ? 'is-active' : ''}`}
                        onClick={() => setSelectedDueFilter(filter)}
                      >
                        {filter === 'TODAS' ? 'Todas' : filter === 'VENCIDAS' ? 'Vencidas' : 'Esta semana'}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="filter-group">
                  <span className="inline-filter-label">Responsable</span>
                  <div className="inline-filter-chips">
                    <button
                      type="button"
                      className={`inline-chip ${selectedAssigneeId === 'TODOS' ? 'is-active' : ''}`}
                      onClick={() => setSelectedAssigneeId('TODOS')}
                    >
                      Todos
                    </button>
                    <button
                      type="button"
                      className={`inline-chip ${selectedAssigneeId === 'SIN_ASIGNAR' ? 'is-active' : ''}`}
                      onClick={() => setSelectedAssigneeId('SIN_ASIGNAR')}
                    >
                      Sin asignar
                    </button>
                    {allAssignees.map(assignee => (
                      <button
                        key={assignee.id}
                        type="button"
                        className={`inline-chip ${selectedAssigneeId === assignee.id ? 'is-active' : ''}`}
                        onClick={() => setSelectedAssigneeId(assignee.id)}
                      >
                        {assignee.name}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </section>
          </div>
        )}

        {showSettingsPanel && (
          <div className="settings-popover-shell">
            <section className="settings-popover" ref={settingsPopoverRef}>
              <div className="settings-popover-header">
                <div>
                  <h2>Configuración de OrbitFlow</h2>
                  <p>Explora preferencias personales y ajustes del workspace.</p>
                </div>
                <label className="settings-search" htmlFor="settings-search">
                  <Search size={14} />
                  <input
                    id="settings-search"
                    type="search"
                    value={settingsSearchQuery}
                    onChange={event => setSettingsSearchQuery(event.target.value)}
                    placeholder="Buscar"
                  />
                </label>
              </div>

              <div className="settings-menu-layout">
                <div className="settings-menu-list">
                  {Object.entries(groupedSettingsItems).map(([groupTitle, items]) => (
                    <div key={groupTitle} className="settings-group-block">
                      <h3>{groupTitle}</h3>
                      <div className="settings-group-list">
                        {items.map(item => (
                          <button
                            key={item.id}
                            type="button"
                            className={`settings-menu-item ${selectedSettingsSection === item.id ? 'is-selected' : ''}`}
                            onClick={() => setSelectedSettingsSection(item.id)}
                          >
                            <div className="settings-menu-icon">{item.icon}</div>
                            <div className="settings-menu-copy">
                              <strong>{item.title}</strong>
                              <p>{item.description}</p>
                            </div>
                          </button>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>

                <aside className="settings-detail-panel">
                  <div className="settings-detail-header">
                    <div className="settings-menu-icon">{selectedSettingsItem.icon}</div>
                    <div>
                      <strong>{selectedSettingsItem.title}</strong>
                      <p>{selectedSettingsItem.description}</p>
                    </div>
                  </div>
                  {renderSettingsDetail()}
                </aside>
              </div>
            </section>
          </div>
        )}

        <main className="workspace-content">
          <section className="project-overview">
            <p className="project-eyebrow">Espacio</p>

            <div className="project-header-row">
              <div className="project-title-block">
                <div className="project-badge">O</div>
                <div>
                  <h1 className="project-title">OrbitFlow Studio</h1>
                  <div className="project-meta">
                    <span className="project-meta-pill">
                      <Users size={14} />
                      Equipo de software
                    </span>
                    <span className="project-meta-text">
                      Backlog separado, sprint real, revisión intermedia, filtros útiles y control de WIP.
                    </span>
                  </div>
                </div>
              </div>

              <div className="project-summary">
                <div className="project-summary-text">
                  <span>{stats.total} tareas</span>
                  <span>{currentSprint?.name ?? 'Sin sprint'}</span>
                  <span>{stats.completionRate}% completado</span>
                </div>
                <div className="project-progress-track" aria-hidden="true">
                  <div className="project-progress-bar" style={{ width: `${stats.completionRate}%` }} />
                </div>
              </div>
            </div>

            <div className="project-tabs-row">
              <nav className="project-tabs" aria-label="Secciones del proyecto">
                {projectTabs.map(tab => (
                  <button
                    key={tab.value}
                    type="button"
                    className={`project-tab ${activeView === tab.value ? 'is-active' : ''}`}
                    onClick={() => setActiveView(tab.value)}
                  >
                    {tab.label}
                  </button>
                ))}
              </nav>

              <div className="project-row-actions">
                <button type="button" className="ghost-toolbar-btn" onClick={handleShareView}>
                  <Copy size={14} />
                  Compartir vista
                </button>
              </div>
            </div>
          </section>

          <section className="board-controls">
            <div className="board-controls-left">
              <div className="board-assignees">
                <div className="mini-avatar">MV</div>
                <div className="mini-avatar muted">{filteredTasks.length}</div>
              </div>
              <span className="board-context-pill">{activeViewLabel}</span>
              <span className="board-context-pill">{currentSprint?.name ?? 'Backlog libre'}</span>
              {hasActiveFilters && <span className="board-context-pill active-filter-pill">Filtros activos</span>}
            </div>

            <div className="board-controls-right">
              <div className="inline-filter-group">
                <span className="inline-filter-label">Prioridad</span>
                <div className="inline-filter-chips">
                  {(['TODAS', 'ALTA', 'MEDIA', 'BAJA'] as const).map(priority => (
                    <button
                      key={priority}
                      type="button"
                      className={`inline-chip ${selectedPriority === priority ? 'is-active' : ''}`}
                      onClick={() => setSelectedPriority(priority)}
                    >
                      {priority === 'TODAS' ? 'Todas' : priority}
                    </button>
                  ))}
                </div>
              </div>

              <div className="inline-filter-group">
                <span className="inline-filter-label">Etiqueta</span>
                <div className="inline-filter-chips">
                  <button
                    type="button"
                    className={`inline-chip ${selectedTagId === 'TODAS' ? 'is-active' : ''}`}
                    onClick={() => setSelectedTagId('TODAS')}
                  >
                    Todas
                  </button>
                  {MOCK_TAGS.map(tag => (
                    <button
                      key={tag.id}
                      type="button"
                      className={`inline-chip ${selectedTagId === tag.id ? 'is-active' : ''}`}
                      onClick={() => setSelectedTagId(tag.id)}
                    >
                      {tag.name}
                    </button>
                  ))}
                </div>
              </div>

              <button
                ref={filterBtnRef}
                type="button"
                className={`ghost-toolbar-btn ${showFilterPanel ? 'is-active-filter' : ''}`}
                onClick={() => setShowFilterPanel(current => !current)}
              >
                Filtrar
                <ChevronDown size={14} />
              </button>
            </div>
          </section>

          {shareFeedback && (
            <div className="share-feedback" role="status" aria-live="polite">
              {shareFeedback}
            </div>
          )}

          {error && (
            <div className="error-banner" role="alert">
              <AlertCircle size={18} />
              <span className="error-banner-text">{error}</span>
              <button className="error-banner-close" onClick={clearError} aria-label="Cerrar error">
                <X size={16} />
              </button>
            </div>
          )}

          {isLoading && (
            <div className="global-loader" role="status" aria-live="polite">
              Sincronizando...
            </div>
          )}

          <ErrorBoundary>
            {activeView === 'RESUMEN' && renderSummaryView()}
            {activeView === 'BACKLOG' && renderBacklogView()}
            {activeView === 'TABLERO' && renderBoardView()}
            {activeView === 'CODIGO' && renderCodeView()}
          </ErrorBoundary>
        </main>
      </div>

      {modal?.type === 'create' && (
        <TaskModal mode="create" initialStatus={modal.status} onClose={handleCloseModal} />
      )}
      {modal?.type === 'edit' && (
        <TaskModal mode="edit" task={modal.task} onClose={handleCloseModal} />
      )}
    </div>
  );
}

export default App;
