# Observatorio de Salud Mental y Bienestar — Grupo Ruralmente S.A.S. BIC

Tablero 1280px sin datos quemados: todo valor proviene de la API. Sin
`DATABASE_URL` configurada, la API responde `connected: false` (y `503` al
intentar escribir) y la interfaz muestra los estados vacíos del diseño
(`0`, `Sin datos`, `Sin evaluaciones para graficar`,
`0 sedes con evaluaciones`, `0 casos para mostrar`,
`0 personas para priorizar`, `Sin registros de acompañamiento`) sin romperse.

La navegación principal (en el Header) alterna entre la **Vista general**
del Observatorio y la sección **Acompañamiento Personalizado**
(priorización de casos y gestión directa del equipo psicosocial).

## Estructura

```text
ruralmente-observatorio/
├── backend/                 # Node.js + Express + pg
│   ├── .env.example
│   ├── package.json
│   └── src/
│       ├── config/db.js     # Pool PostgreSQL tolerante a DATABASE_URL ausente (ver comentario mysql2)
│       ├── routes/observatorio.routes.js   # incluye el router /api/acompanamiento
│       ├── controllers/observatorio.controller.js
│       ├── controllers/acompanamiento.controller.js
│       └── server.js        # GET /api/health + montaje de rutas
├── frontend/                # React + Vite + Tailwind + Axios + Recharts + jsPDF
│   ├── .env.example
│   ├── package.json
│   └── src/
│       ├── services/api.js
│       ├── components/      # TopBar, Header, FiltersBar, KpiGrid, SemaphoreCard,
│       │                    # DimensionsCard, EvolutionChart, TerritoryCompare,
│       │                    # CasesTable, PersonalizedSupport, SupportModal, Footer
│       ├── utils/exportPdf.js
│       └── App.jsx
└── database/schema.sql      # Esquema PostgreSQL (sin datos de ejemplo)
```

## Sistema de diseño — «Tierra & Institucional Rural»

Tokens en `frontend/tailwind.config.js` y variables CSS espejo en
`frontend/src/index.css` (`:root`), cargados con fuentes de Google Fonts
en `frontend/index.html`:

- **Lienzo** `#F7F6F2`, superficies `#FFFFFF` con borde hairline `#E6E3DB`
  (sin sombras pesadas; elevación solo en el modal).
- **Marca:** verde bosque `#1E3524` (hover `#294731`), salvia `#4A6352` /
  `#EEF2EE` para interacciones, ocre trigo `#B8862D` (hover `#9A6F22`,
  tinte `#F9F4E8`) como acento empresarial.
- **Semáforo desaturado:** estable `#245036/#ECF3EE/#C8DDCF`, seguimiento
  preventivo `#8A5314/#FAF1E4/#EAD4B2`, atención prioritaria
  `#8C2D2D/#F9ECEC/#E6CACA` (clases `ok` / `warn` / `alert`).
- **Tipografía:** `Fraunces` (serif editorial) solo en titular principal,
  cifras KPI y títulos de sección; `Inter` en UI, tablas y filtros. Todas
  las métricas y tablas usan `tabular-nums`.
- **Componentes:** header único `h-16` con blur, navegación y foco como
  segmented controls (`#EDEBE4` → blanco activo), botón exportar bosque,
  barras `h-2` sobre pista `#EDEBE4`, tablas `py-3.5` con hover
  `canvas/70`, acciones ghost con iconos finos `lucide-react`
  (`strokeWidth` 1.75) y transiciones de 150–200ms. Nada de esto cambia
  la API: cero datos quemados y estados vacíos intactos.
- **Capas y ritmo (refinamiento «libro → producto vivo»):** tarjetas
  blancas con borde `#E3DFD5`, paneles de lectura/foco en `#F1EFE9` y una
  banda hero compacta bosque `#1E3524` tras el titular, con micro-patrón
  topográfico SVG (`topo-pattern-light`/`topo-pattern-dark` en
  `index.css`, opacidad 0.04–0.06) también en el vacío de territorio.
  KPIs con sparkline/arco/medidor calculados solo desde datos reales de
  la API (punteado sin datos) y acento lateral en Alertas cuando hay
  alertas reales; evolución con degradado `0.22→0`, referencia en 50 y
  marcador solo en el último punto; dimensiones con pill de variación
  real frente al periodo anterior (`delta` del backend, `—` sin
  comparación); comparativa territorial como dot-plot
  mínimo–promedio–máximo; filas de Acompañamiento y casos anonimizados
  con rail lateral de prioridad; acciones rápidas con hover elevado
  sutil (`hover:-translate-y-px` + sombra `lift`).

## Puesta en marcha (sin base de datos)

```bash
# Backend — http://localhost:4000
cd backend
cp .env.example .env        # DATABASE_URL vacía por defecto
npm install
npm run dev                 # o npm start

# Frontend — http://localhost:5173
cd ../frontend
cp .env.example .env
npm install
npm run dev
```

Verificación rápida sin DB:

```bash
curl http://localhost:4000/api/health
# → {"status":"ok","database":{"configured":false,"connected":false},
#    "whatsapp":{"configured":false,"connected":false}, ...}

curl "http://localhost:4000/api/observatorio/summary?foco=productividad&periodo=30d&sede=todas&estado_emocional=todos"
# → KPIs en 0, índice null, distribuciones/dimensiones en 0, evolución Sem 1-8 en null

curl -X POST http://localhost:4000/api/observatorio/casos \
  -H 'Content-Type: application/json' \
  -d '{"codigo_anonimo":"R-001","ruta_cuidado":"Escucha activa"}'
# → 503 {"connected":false,"error":"Base de datos no configurada..."}
```

## Conectar una base de datos real

1. Cree la base PostgreSQL y aplique el esquema (no inserta datos de ejemplo):

   ```bash
   psql "$DATABASE_URL" -f database/schema.sql
   ```

2. Configure `backend/.env`:

   ```env
   DATABASE_URL=postgresql://usuario:password@host:5432/ruralmente
   ```

3. Cargue sedes (`sedes_territorios`), evaluaciones
   (`evaluaciones_bienestar` + `evaluacion_dimensiones`) y casos
   (`casos_seguimiento`) desde sus sistemas reales. El tablero calculará
   KPIs, semáforo, dimensiones, evolución de 8 semanas y comparativa por
   sede a partir de esas tablas, respetando los filtros.

   Para **Acompañamiento Personalizado**, la fuente de casos es la misma
   `casos_seguimiento` (con sus columnas `estado_gestion`, `nombre`,
   `telefono` y `correo`, estas últimas opcionales: solo si existen se
   muestran los accesos directos WhatsApp / Llamar / Correo). Las gestiones
   del equipo se guardan en `acompanamientos` y actualizan
   `casos_seguimiento.estado_gestion` en la misma transacción. Si su base
   ya existía, vuelva a aplicar `schema.sql`: las columnas nuevas se agregan
   con `ADD COLUMN IF NOT EXISTS`, sin borrar datos.

## Endpoints

| Método | Ruta                              | Descripción                                              |
|--------|-----------------------------------|----------------------------------------------------------|
| GET    | `/api/health`                     | Estado de API, base de datos y WhatsApp.                 |
| GET    | `/api/observatorio/summary`       | KPIs y gráficas. Acepta `foco`, `periodo`, `sede`, `estado_emocional`. |
| GET    | `/api/observatorio/casos`         | Casos anonimizados. Acepta `q` y los mismos filtros.     |
| POST   | `/api/observatorio/casos`         | Registro de ruta de cuidado (`503` sin DB).              |
| GET    | `/api/observatorio/reporte`       | Payload estructurado para exportar el PDF con los filtros activos. |
| GET    | `/api/acompanamiento/priorizacion`| KPIs (prioritaria / preventiva / en acompañamiento) y casos filtrados/ordenados. Acepta `q`, `estado_emocional`, `estado_gestion`, `sede`, `orden` (`riesgo` \| `recientes` \| `sin_contacto`). |
| GET    | `/api/acompanamiento/:casoId/historial` | Gestiones previas de un caso. |
| POST   | `/api/acompanamiento`             | Crea una gestión (`caso_id`, `canal`, `estado_gestion`, `responsable`, `notas`, `proxima_fecha`) y actualiza el estado del caso (`503` sin DB). |

WhatsApp se reporta como conectado solo si están definidas
`WHATSAPP_ACCESS_TOKEN` y `WHATSAPP_PHONE_NUMBER_ID` en `backend/.env`.
