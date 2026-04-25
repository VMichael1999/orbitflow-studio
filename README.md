# OrbitFlow

OrbitFlow es una aplicación de gestión visual de trabajo inspirada en patrones de Jira, pero adaptada a un enfoque más liviano, moderno y orientado a portafolio. El proyecto combina un tablero Kanban con backlog real, sprint activo, cierre de sprint, métricas de progreso y una vista técnica para planificación de código.

Está construido con React, TypeScript, Zustand y Vite, y funciona como una SPA con persistencia local usando `zustand/persist`.

## Qué resuelve

OrbitFlow permite organizar trabajo de producto y desarrollo con un flujo más creíble que un simple board de tareas:

- Backlog separado del sprint activo.
- Sprint real persistente en el dominio.
- Flujo de trabajo con cuatro estados:
  - `POR_HACER`
  - `EN_PROGRESO`
  - `EN_REVISION`
  - `COMPLETADA`
- Cierre de sprint con creación automática del siguiente sprint.
- Retorno automático al backlog de tareas no terminadas.
- Fechas objetivo (`dueDate`) y timestamps del ciclo de vida:
  - `createdAt`
  - `updatedAt`
  - `startedAt`
  - `reviewStartedAt`
  - `completedAt`

## Vistas principales

### Resumen

Vista ejecutiva del workspace. Muestra:

- Progreso total del tablero.
- Sprint activo y objetivo.
- Backlog disponible.
- Distribución por prioridad.
- Carga por responsable.
- Tags activos.
- Alertas de WIP.
- Último cierre de sprint.

### Backlog

Vista pensada para planificación:

- Sprint activo con tareas comprometidas.
- Backlog real con tareas fuera de sprint.
- Secciones colapsables.
- Acciones rápidas para:
  - enviar al sprint,
  - devolver al backlog,
  - reabrir trabajo completado.

### Tablero

Vista táctica del sprint actual:

- Solo muestra tareas del sprint activo.
- Drag and drop entre columnas.
- Control visual de WIP.
- Cards con prioridad, responsable, issue key y fecha objetivo.

### Código

Vista para traducir tareas a ejecución técnica:

- Plan técnico generado desde las tareas visibles.
- Branches sugeridas por tarea.
- Resumen copiable al portapapeles.

## Funcionalidades implementadas

- Crear, editar, mover y eliminar tareas.
- Asignar tarea a backlog o sprint activo.
- Filtrar por prioridad y etiqueta.
- Buscar por título, descripción, responsable o tag.
- Cerrar sprint y generar reporte inmediato.
- Persistencia local del estado del tablero.
- Feedback de acciones como compartir vista o copiar plan técnico.
- Responsive básico para desktop y tablet/mobile.

## Modelo de dominio

El modelo principal vive en [src/domain/Kanban.ts](C:/Users/Michael/Documents/Project/src/domain/Kanban.ts).

### Tipos principales

- `TaskStatus`
- `TaskPriority`
- `SprintStatus`

### Entidades principales

- `Task`
- `Sprint`
- `Column`
- `Board`

### Campos relevantes en `Task`

- `sprintId?: string`
- `dueDate?: string`
- `createdAt: string`
- `updatedAt: string`
- `startedAt?: string`
- `reviewStartedAt?: string`
- `completedAt?: string`

Esto permite representar mejor el ciclo real del trabajo y no solo una lista plana de tarjetas.

## Arquitectura

### Frontend

- React 19
- TypeScript
- Vite
- Lucide React para iconografía
- `@hello-pangea/dnd` para drag and drop

### Estado

- Zustand para store global
- `persist` para guardar el estado en almacenamiento local

### Store principal

La lógica de negocio está en [src/store/kanbanStore.ts](C:/Users/Michael/Documents/Project/src/store/kanbanStore.ts).

Ahí se manejan:

- `moveTask`
- `addTask`
- `updateTask`
- `deleteTask`
- `assignTaskToSprint`
- `createNextSprint`
- `completeCurrentSprint`

## Estructura del proyecto

```text
src/
  components/
    ErrorBoundary.tsx
  domain/
    Kanban.ts
  features/
    kanban/
      components/
        Board.tsx
        Column.tsx
        TaskCard.tsx
        TaskModal.tsx
      constants.ts
  store/
    kanbanStore.ts
    kanbanStore.test.ts
  utils/
    date.ts
    id.ts
  App.tsx
  index.css
  main.tsx
```

## Flujo de sprint implementado

1. Las tareas sin `sprintId` pertenecen al backlog.
2. Las tareas con `sprintId === currentSprintId` forman parte del sprint activo.
3. El tablero muestra únicamente tareas del sprint activo.
4. Al cerrar sprint:
   - el sprint activo pasa a `CERRADO`,
   - se crea automáticamente un nuevo sprint `ACTIVO`,
   - las tareas no completadas vuelven al backlog,
   - se genera un reporte visible en la vista de resumen.

## Diseño y UX

OrbitFlow no intenta ser una copia literal de Jira. Toma referencias de organización de información y flujo de trabajo, pero define una identidad propia:

- Sidebar persistente de workspace.
- Header de proyecto con tabs.
- Board centrado en foco y aire visual.
- Prioridades con badges compactos.
- Cards tipo ticket.
- Vista de backlog y vista técnica separadas.

## Scripts disponibles

```bash
npm install
npm run dev
npm run build
npm run preview
npm run lint
```

## Testing

Actualmente el proyecto incluye pruebas del store con Vitest.

Archivo principal:

- [src/store/kanbanStore.test.ts](C:/Users/Michael/Documents/Project/src/store/kanbanStore.test.ts)

Cobertura actual del store:

- inicialización,
- creación de tareas,
- actualización,
- borrado,
- drag and drop,
- asignación a sprint,
- cierre de sprint.

Ejecutar tests:

```bash
npx vitest run src/store/kanbanStore.test.ts
```

## Cómo ejecutar localmente

```bash
npm install
npm run dev
```

Luego abre la URL que muestre Vite en terminal, normalmente:

```bash
http://localhost:5173
```

## Estado actual del proyecto

OrbitFlow ya tiene una base sólida para demo y portafolio:

- dominio más realista,
- vistas diferenciadas,
- sprint persistente,
- backlog funcional,
- drag and drop,
- métricas visibles.

## Siguientes mejoras sugeridas

- Configuración editable de WIP por columna.
- Historial de actividad por tarea y sprint.
- Toast notifications en lugar de banners.
- Atajos de teclado.
- Dashboard histórico por sprint.
- Subtareas/checklists.
- Integración de vista de revisión más rica.

## Referencias conceptuales

El proyecto toma inspiración de buenas prácticas de gestión visual de trabajo y estructuras similares a Jira, pero adaptadas al dominio propio de OrbitFlow.

Referencias útiles:

- [Atlassian Jira boards overview](https://www.atlassian.com/software/jira/guides/boards/overview)
- [What is a Jira Software board?](https://support.atlassian.com/jira-software-cloud/docs/what-is-a-jira-software-board/)

## Licencia

Este proyecto se encuentra sin licencia explícita por el momento. Si planeas publicarlo o reutilizarlo, conviene añadir una licencia formal.
