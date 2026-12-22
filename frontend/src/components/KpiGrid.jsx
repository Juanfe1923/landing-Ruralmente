import { motion } from 'framer-motion';
import { AlertTriangle, ClipboardList, MapPin, Users } from 'lucide-react';
import AnimatedCounter from './AnimatedCounter.jsx';
import InfoPopover from './InfoPopover.jsx';

/**
 * Fila superior de 2×2 mini tarjetas KPI limpias:
 * valores grandes (tabular-nums), unidad pequeña, sin bordes recargados.
 * Todos los datos provienen exclusivamente de la API.
 */

function MiniSparkline({ values = [] }) {
  const puntos = values.filter((v) => v !== null && v !== undefined && !Number.isNaN(Number(v)));
  if (puntos.length < 2) {
    return (
      <svg viewBox="0 0 80 18" className="h-4 w-16 shrink-0" aria-hidden="true">
        <line x1="0" y1="12" x2="80" y2="12" stroke="#D5DFD6" strokeWidth="1.2" strokeDasharray="2 4" />
      </svg>
    );
  }
  const min = Math.min(...puntos);
  const max = Math.max(...puntos);
  const rango = max - min || 1;
  const coords = puntos.map((v, i) => {
    const x = (i / (puntos.length - 1)) * 78 + 1;
    const y = 15 - ((Number(v) - min) / rango) * 11;
    return [x, y];
  });
  const d = coords.map(([x, y], i) => `${i === 0 ? 'M' : 'L'}${x.toFixed(1)} ${y.toFixed(1)}`).join(' ');
  const [ux, uy] = coords[coords.length - 1];
  return (
    <svg viewBox="0 0 80 18" className="h-4 w-16 shrink-0" aria-hidden="true">
      <motion.path
        d={d}
        fill="none"
        stroke="#2E7D32"
        strokeWidth="1.8"
        strokeLinecap="round"
        initial={{ pathLength: 0 }}
        animate={{ pathLength: 1 }}
        transition={{ duration: 0.75, ease: [0.22, 1, 0.36, 1] }}
      />
      <circle cx={ux} cy={uy} r="2" fill="#163322" />
    </svg>
  );
}

function MiniCard({
  etiqueta,
  valor,
  unidad,
  ayuda,
  icono: Icono,
  iconTone = 'bg-sage-tint text-sage',
  valorTone = 'text-ink',
  extra,
}) {
  return (
    <div className="card-hover flex min-w-0 flex-col justify-between rounded-2xl border border-line bg-surface p-4 shadow-card">
      <div className="flex items-start justify-between gap-2">
        <div className="flex min-w-0 items-center gap-1.5">
          <span className="truncate text-[11.5px] font-medium text-ink-soft">{etiqueta}</span>
          <InfoPopover text={ayuda} label={`Qué significa: ${etiqueta}`} placement="bottom" />
        </div>
        <span
          aria-hidden="true"
          className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-xl ${iconTone}`}
        >
          <Icono size={14} strokeWidth={2} />
        </span>
      </div>

      <div className="mt-3 flex items-end justify-between gap-2">
        <div className="flex min-w-0 items-baseline gap-1.5">
          <span
            className={`font-display text-[28px] font-bold leading-none tracking-tight tabular-nums ${valorTone}`}
          >
            {valor}
          </span>
          <span className="truncate text-[11px] font-medium text-ink-faint">{unidad}</span>
        </div>
        {extra}
      </div>
    </div>
  );
}

export default function KpiGrid({
  kpis,
  evolucion = [],
  casosCount = 0,
  loading = false,
}) {
  const personas = kpis?.personasEscuchadas ?? 0;
  const alertas = kpis?.alertasTriaje ?? 0;
  const cobertura = kpis?.cobertura ?? { conEvaluaciones: 0, total: 0 };
  const pctAlertas = personas > 0 ? Math.round((alertas / personas) * 100) : 0;
  const pctCobertura =
    cobertura.total > 0 ? Math.round((cobertura.conEvaluaciones / cobertura.total) * 100) : 0;

  if (loading) {
    return (
      <div
        className="grid grid-cols-1 gap-3 sm:grid-cols-2"
        role="status"
        aria-label="Cargando indicadores principales"
      >
        {[0, 1, 2, 3].map((i) => (
          <div
            key={i}
            aria-hidden="true"
            className="rounded-2xl border border-line bg-surface p-4 shadow-card"
          >
            <div className="flex items-center justify-between">
              <div className="skeleton h-3 w-28 rounded" />
              <div className="skeleton h-7 w-7 rounded-xl" />
            </div>
            <div className="mt-4 flex items-end justify-between">
              <div className="skeleton h-7 w-20 rounded" />
              <div className="skeleton h-4 w-14 rounded" />
            </div>
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
      <MiniCard
        etiqueta="Personas escuchadas"
        valor={<AnimatedCounter value={personas} />}
        unidad="personas"
        icono={Users}
        iconTone="bg-sage-tint text-sage"
        ayuda="Cuenta a las personas que compartieron cómo se sienten en el periodo elegido."
        extra={<MiniSparkline values={(evolucion || []).map((e) => e?.cantidad)} />}
      />

      <MiniCard
        etiqueta="Alertas de triaje"
        valor={<AnimatedCounter value={alertas} />}
        unidad={personas > 0 ? `${pctAlertas}%` : 'alertas'}
        icono={AlertTriangle}
        iconTone={alertas > 0 ? 'bg-alert-bg text-alert-fg' : 'bg-panel text-ink-faint'}
        valorTone={alertas > 0 ? 'text-alert-fg' : 'text-ink'}
        ayuda="Personas que necesitan atención prioritaria pronto, para no hacerlas esperar."
        extra={
          <span
            className={`rounded-full px-2 py-0.5 text-[10px] font-semibold tabular-nums ${
              alertas > 0 ? 'bg-alert-bg text-alert-fg' : 'bg-panel text-ink-faint'
            }`}
          >
            {alertas > 0 ? 'Atender' : 'Sin alertas'}
          </span>
        }
      />

      <MiniCard
        etiqueta="Cobertura territorial"
        valor={<AnimatedCounter value={cobertura.conEvaluaciones} />}
        unidad={`/ ${cobertura.total} sedes`}
        icono={MapPin}
        iconTone="bg-field-tint text-sage"
        ayuda="Muestra en cuántas fincas o territorios ya se ha llegado a escuchar."
        extra={
          <span className="rounded-full bg-panel px-2 py-0.5 text-[10px] font-semibold tabular-nums text-ink-soft">
            {cobertura.total > 0 ? `${pctCobertura}%` : '0%'}
          </span>
        }
      />

      <MiniCard
        etiqueta="Casos en seguimiento"
        valor={<AnimatedCounter value={casosCount} />}
        unidad="en cola"
        icono={ClipboardList}
        iconTone="bg-ochre-tint text-warn-fg"
        ayuda="Total de rutas de cuidado y casos visibles en la cola de priorización actual."
        extra={
          <span className="rounded-full bg-panel px-2 py-0.5 text-[10px] font-medium text-ink-faint">
            Anonimizados
          </span>
        }
      />
    </div>
  );
}
