<div align="center">

<img src="frontend/public/favicon.svg" width="72" alt="Logo de Klyvero" />

# Klyvero

**Gestión de tareas para equipos, sin vueltas.**

Organizá proyectos en tableros, repartí el trabajo y sabé cada mañana qué es lo importante.

[**▶ Probar la demo**](https://klyvero.onrender.com) · [Funcionalidades](#qué-podés-hacer) · [Instalarlo en tu compu](#instalarlo-en-tu-compu) · [Tecnologías](#tecnologías)

![React](https://img.shields.io/badge/React-18-61dafb?logo=react&logoColor=white)
![Node.js](https://img.shields.io/badge/Node.js-22-339933?logo=nodedotjs&logoColor=white)
![Express](https://img.shields.io/badge/Express-4-000000?logo=express&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-16-4169e1?logo=postgresql&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-6-646cff?logo=vite&logoColor=white)

</div>

---

## Demo

Probalo directamente desde el navegador, sin instalar nada:

**👉 [klyvero.onrender.com](https://klyvero.onrender.com)**

En la pantalla de ingreso tocá **“Probá la demo”** y entrás con un clic. Cada visita recibe su propia
copia de los datos de ejemplo: podés crear, mover y borrar lo que quieras sin afectar a nadie más.
(También podés ingresar como otro integrante, por ejemplo `camila`, con la contraseña `klyvero123`.)

> La demo corre en un servidor gratuito que se duerme cuando nadie la usa. Si tarda en abrir,
> esperá unos segundos: se está despertando.

## Qué podés hacer

**🎯 Mi foco.** Al entrar ves tus tareas ordenadas por urgencia: *atrasadas*, *para hoy*, *próximos
días* y *más adelante*. Las marcás como listas con un clic, sin abrir el tablero.

**⚡ Carga rápida con atajos.** Escribí la tarea en un solo renglón y Klyvero completa los campos por vos:

```
Armar brief para la agencia !alta @camila #ads /viernes
```

| Atajo | Qué hace | Ejemplos |
|---|---|---|
| `!` | Prioridad | `!alta` `!media` `!baja` |
| `@` | Responsable | `@valentina` |
| `#` | Etiqueta | `#diseño` |
| `/` | Fecha límite | `/hoy` `/mañana` `/viernes` `/20` `/15-1` |

**🗂️ Tableros por proyecto.** Columnas a tu medida (*Por hacer → En marcha → En revisión → Listo*),
tarjetas que se arrastran, filtros por persona, prioridad o vencidas, y un botón de *Mis tareas*.

**📝 Tareas completas.** Prioridad, fecha límite, varios responsables, etiquetas, checklist,
comentarios e historial de cambios. Todo se guarda solo.

**📅 Calendario** con las fechas límite del equipo y **👥 Equipo** con la carga de trabajo de cada persona.

**🔒 Permisos claros.** Proyectos públicos o privados, dueños, miembros y administradores.

## Instalarlo en tu compu

Necesitás [Node.js 22+](https://nodejs.org) y [Docker Desktop](https://www.docker.com/products/docker-desktop/) abierto.

```bash
git clone https://github.com/TanoBatistella/Klyvero.git
cd Klyvero
npm run setup     # instala todo y levanta la base de datos
npm run dev       # abre la app en http://localhost:5173
```

Entrá con el usuario **`tiziano`** y la contraseña **`klyvero123`** (administrador).
También existen `camila`, `sofia`, `martin`, `valentina` y `lucas`, con la misma contraseña.

<details>
<summary>Otros comandos</summary>

| Comando | Qué hace |
|---|---|
| `npm run db:reset` | Vuelve la base a los datos de ejemplo |
| `npm test` | Corre las pruebas de la API y del frontend |
| `npm run lint` | Revisa el estilo del código |
| `npm run check` | Lint + pruebas + build, lo mismo que corre GitHub en cada push |
| `npm run build` | Genera la versión de producción de la web |

¿Ya tenés PostgreSQL instalado y no querés usar Docker? Creá una base `klyvero`, copiá
`backend/.env.example` a `backend/.env`, ajustá `DATABASE_URL` y corré `npm run db:reset`.

</details>

## Tecnologías

| Parte | Tecnología |
|---|---|
| **Frontend** | React 18, Vite, React Router, Lucide (íconos), CSS propio sin frameworks |
| **Backend** | Node.js 22, Express, autenticación por token con contraseñas cifradas (scrypt) |
| **Base de datos** | PostgreSQL 16 |
| **Calidad** | ESLint, pruebas con `node:test` y Vitest, GitHub Actions |
| **Despliegue** | Docker y Render |

### Cómo está organizado

```
Klyvero/
├── frontend/          La web (React)
│   └── src/
│       ├── features/  Una carpeta por pantalla: inicio, tablero, tareas, proyectos, calendario, equipo
│       ├── components/ Piezas reutilizables: botones, modales, menú lateral
│       ├── lib/       Conexión con la API, fechas y el intérprete de atajos
│       └── styles/    Estilos y animaciones
├── backend/           La API (Express)
│   └── src/
│       ├── routes/    Endpoints: proyectos, tareas, comentarios, usuarios…
│       ├── services/  Reglas de negocio y permisos
│       ├── middleware/ Sesión, errores y modo demo
│       └── lib/       Validaciones y seguridad
└── db/                Tablas y datos de ejemplo (SQL)
```

En desarrollo, la web (puerto 5173) le habla a la API (puerto 4000). En producción, un único
servidor entrega las dos cosas.

## Publicar tu propia copia

El repositorio ya trae todo lo necesario para ponerlo en internet gratis con [Render](https://render.com):

1. Hacé un fork de este repositorio.
2. En Render elegí **New → Blueprint** y seleccioná tu fork.
3. Render crea la base de datos y la app. En unos minutos tenés tu link.

<details>
<summary>Variables de configuración</summary>

| Variable | Valor por defecto | Para qué sirve |
|---|---|---|
| `DATABASE_URL` | base local | Conexión a PostgreSQL |
| `PORT` | `4000` | Puerto del servidor |
| `DEMO_MODE` | `false` | Muestra el acceso de prueba, bloquea cambios de contraseña y borrado de usuarios |
| `DEMO_IDLE_HOURS` | `6` | En modo demo, tras cuántas horas sin uso se borra la copia de un visitante |
| `DEMO_MAX_SPACES` | `200` | En modo demo, cuántas copias de visitantes se guardan como máximo |
| `AUTO_INIT_DB` | `true` en producción | Crea las tablas si la base está vacía |
| `DATABASE_SSL` | `false` | Conexión cifrada a bases externas |
| `CORS_ORIGIN` | cualquiera | Dominios que pueden usar la API |
| `SESSION_DAYS` | `30` | Duración de la sesión |

</details>

---

<div align="center">
Hecho por <a href="https://github.com/TanoBatistella">Tiziano Batistella</a>
</div>
