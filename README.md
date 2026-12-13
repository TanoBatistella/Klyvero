# Klyvero

Gestor de tareas para equipos: proyectos, tableros por columnas, tareas con prioridad, fecha límite,
responsables, etiquetas, checklist y comentarios. La idea de Klyvero es **arrancar el día por lo
importante** (Mi foco) y **cargar tareas tan rápido como se escriben** (carga rápida con atajos).

**Stack:** React 18 + Vite · Node.js + Express · PostgreSQL 16

## Probarlo en tu máquina

Requisitos: **Node 22+** y **Docker Desktop** abierto.

```bash
npm run setup   # una sola vez: instala dependencias y levanta PostgreSQL en Docker (puerto 5433)
npm run dev     # API en :4000 + web en http://localhost:5173
```

Usuarios de ejemplo (contraseña `klyvero123` para todos):

| Usuario | Nombre | Rol |
|---|---|---|
| `tiziano` | Tiziano Ruiz | Administrador |
| `camila` | Camila Fernández | Miembro |
| `sofia` | Sofía Gómez | Miembro |
| `martin` | Martín Rodríguez | Miembro |
| `valentina` | Valentina López | Miembro |
| `lucas` | Lucas Pereyra | Miembro |

Todos los datos viven en PostgreSQL: no hay datos simulados en el frontend.

| Comando (desde la raíz) | Qué hace |
|---|---|
| `npm run setup` | Instala todo y levanta la base en Docker |
| `npm run dev` | API + web con recarga automática |
| `npm run db:reset` | Borra la base y vuelve a cargar los datos de ejemplo |
| `npm run lint` | Revisa el código con ESLint |
| `npm test` | Pruebas de la API y del frontend |
| `npm run check` | Lint + pruebas + build (lo mismo que corre la CI) |
| `npm run build` | Genera la web para producción en `frontend/dist` |

**Sin Docker:** creá una base `klyvero` en tu PostgreSQL, ajustá `DATABASE_URL` en `backend/.env`
(copiá `backend/.env.example`) y ejecutá `npm run db:reset`.

## Publicarlo (demo pública)

El repo incluye un `Dockerfile` (un solo servicio: la API sirve también la web) y un `render.yaml`
para [Render](https://render.com):

1. En Render: **New → Blueprint** y elegí este repositorio.
2. Render crea la base PostgreSQL y el servicio web. Al primer arranque se crean las tablas y los datos de ejemplo.
3. Compartí la URL `https://klyvero-xxxx.onrender.com`.

Con `DEMO_MODE=true` la pantalla de ingreso muestra un acceso de prueba con un clic, no se pueden
cambiar contraseñas ni borrar usuarios, y los datos se restauran cada 24 h (`DEMO_RESET_HOURS`).

> En el plan gratuito el servicio se duerme tras 15 minutos sin uso (la primera visita tarda ~1 minuto)
> y la base gratuita vence a los 30 días.

### Variables de entorno (backend)

| Variable | Por defecto | Uso |
|---|---|---|
| `PORT` | `4000` | Puerto HTTP |
| `DATABASE_URL` | base local de Docker | Conexión a PostgreSQL |
| `DATABASE_SSL` | `false` | Activa SSL (bases externas) |
| `CORS_ORIGIN` | cualquiera | Orígenes permitidos, separados por coma |
| `SESSION_DAYS` | `30` | Duración de la sesión |
| `AUTO_INIT_DB` | `true` en producción | Crea tablas y datos si la base está vacía |
| `DEMO_MODE` | `false` | Modo demo pública |
| `DEMO_RESET_HOURS` | `24` | Cada cuánto se restaura la demo |
| `STATIC_DIR` | `frontend/dist` en producción | Carpeta de la web compilada |

## Estructura

```
Klyvero/
├── db/                       01_schema.sql (tablas) · 02_seed.sql (datos de ejemplo)
├── backend/                  API REST · Express + pg
│   ├── src/
│   │   ├── server.js         arranque: espera la base, la inicializa si hace falta y escucha
│   │   ├── app.js            Express: middlewares, rutas y web compilada
│   │   ├── config.js · db.js
│   │   ├── database/         creación y carga de la base
│   │   ├── lib/              validaciones, contraseñas (scrypt), límite de intentos, errores HTTP
│   │   ├── middleware/       sesión, modo demo y manejo de errores
│   │   ├── services/         reglas de acceso y lógica de tareas
│   │   └── routes/           auth, users, projects, columns, tasks, comments, checklist, dashboard
│   ├── scripts/db-reset.js
│   └── test/                 pruebas de integración contra una base "klyvero_test" aparte
├── frontend/                 React + Vite + React Router
│   └── src/
│       ├── lib/              cliente de API, fechas, carga rápida, permisos
│       ├── context/          sesión y datos compartidos
│       ├── components/       UI reutilizable, logo, menú lateral y barra superior
│       ├── features/         una carpeta por pantalla: home, board, tasks, projects, calendar, team, account
│       └── styles/           CSS por área + animaciones
├── .github/workflows/ci.yml  lint, pruebas y build en cada push
├── Dockerfile · render.yaml  despliegue
└── docker-compose.yml        PostgreSQL para desarrollo
```

**Flujo:** el navegador llama a `/api` (en desarrollo Vite hace de proxy a :4000; en producción es el
mismo servidor). La API valida el token, chequea permisos y consulta PostgreSQL.

## Lo propio de Klyvero

- **Mi foco:** tus tareas abiertas agrupadas en *Atrasadas · Para hoy · Próximos días · Más adelante*,
  con un círculo para marcarlas como listas sin entrar al tablero.
- **Carga rápida con atajos** en cada columna, con vista previa mientras escribís:
  `Armar brief !alta @camila #ads /viernes`

  | Atajo | Ejemplos |
  |---|---|
  | Prioridad | `!alta` `!media` `!baja` (`!urgente` = alta) |
  | Responsable | `@valentina` (usuario o nombre) |
  | Etiqueta | `#diseño` |
  | Fecha | `/hoy` `/mañana` `/pasado` `/viernes` `/20` (día del mes) `/15-1` (día-mes) |

- **Tarjetas claras:** franja de color por prioridad, fecha amigable, avance del checklist, comentarios
  y responsables. El detalle se guarda solo e incluye historial de cambios.
- **Mis tareas** en cada tablero y la tecla **`/`** para buscar desde cualquier pantalla.

## Permisos

| Quién | Puede |
|---|---|
| Administrador | Gestionar el equipo y todos los proyectos |
| Dueño del proyecto | Editarlo, eliminarlo y elegir miembros |
| Miembro | Crear, editar y mover tareas y columnas |
| Resto del equipo | Ver proyectos **públicos** en solo lectura y comentar |

Los proyectos privados solo los ven sus miembros. Contraseñas con scrypt, sesiones de 30 días y
bloqueo de 15 minutos tras 8 intentos fallidos.

## API

`POST /api/auth/login|logout|password` · `GET /api/auth/me` · `/api/users` ·
`/api/projects` (+ `/:id/board`, `/:id/columns`, `/:id/columns/order`) · `/api/columns/:id` ·
`/api/tasks` (+ `/:id/move`, `/:id/complete`, `/:id/reopen`, `/:id/comments`, `/:id/checklist`) ·
`/api/comments/:id` · `/api/checklist/:id` · `GET /api/dashboard` · `GET /api/activity` · `GET /api/health`
