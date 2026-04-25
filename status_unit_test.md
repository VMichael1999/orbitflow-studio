# Unit Testing Status — OrbitFlow Studio

## Configuración
- **Framework:** Vitest 4 + jsdom
- **Archivo:** `src/store/kanbanStore.test.ts`
- **Estado:** ✅ 11/11 tests pasando

## Cobertura actual

### Inicialización
- [x] Inicializa con las tareas y sprint por defecto
- [x] `clearError` elimina el mensaje de error

### addTask
- [x] Añade una nueva tarea con `createdAt` y `updatedAt`
- [x] Tarea en `EN_PROGRESO` registra `startedAt`

### updateTask
- [x] Puede mover una tarea a `EN_REVISION` y registra `reviewStartedAt`

### deleteTask
- [x] Elimina la tarea por `id`

### moveTask
- [x] Dentro de la misma columna reordena correctamente
- [x] Entre columnas cambia el `status` y registra `completedAt` al completar

### Sprints
- [x] `assignTaskToSprint` mueve una tarea al sprint indicado
- [x] `completeCurrentSprint` cierra el sprint, crea uno nuevo y devuelve tareas incompletas al backlog

### Estado de carga
- [x] `isLoading` vuelve a `false` tras las operaciones async

## Ejecutar tests
```bash
npx vitest run
```

## Pendiente / Trabajo futuro
- [ ] Tests de componentes UI (Board, TaskCard, TaskModal) con React Testing Library
- [ ] Test de `createNextSprint`
- [ ] Test de rollback cuando la API simulada falla
- [ ] Test de filtros (`matchesTaskFilters`) como función pura
