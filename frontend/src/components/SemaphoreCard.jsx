import { motion } from 'framer-motion';
import { Activity } from 'lucide-react';
import AnimatedCounter from './AnimatedCounter.jsx';
import InfoPopover from './InfoPopover.jsx';

/**
 * Bloque central de Resumen / Clima-Pulso:
 * franja con dato principal grande, sub-indicadores del semáforo y barra
 * segmentada horizontal de color (verde / ámbar / rojo).
 */

const ESTADOS = [
  { clave: 'estable', label: 'Estable', color: '#2E7D32', badge: 'bg-ok-bg text-ok-fg' },
  {
    clave: 'seguimiento_preventivo',
    label: 'Preventivo',
    color: '#D98A1C',
    badge: 'bg-warn-bg text-warn-fg',
  },
  {
    clave: 'atencion_prioritaria',
    label: 'Prioritario',
    color: '#C62828',
    badge: 'bg-alert-bg text-alert-fg',
  },
];

const metaIndice = (valor) => {
  if (valor === null || valor === undefined) {
    return {
      nivel: 'Sin datos',
      chip: 'bg-panel text-ink-faint border-line',
      dot: '#6B7D70',
      texto:
        'Aún no hay evaluaciones en el periodo. Cuando lleguen registros verás el pulso general.',
    };
  }
  if (valor >= 70) {
    return {
      nivel: 'Pulso estable',
      chip: 'bg-ok-bg text-ok-fg border-ok-line',
      dot: '#2E7D32',
      texto: 'Buen bienestar general. Sostén pausas activas y acompaña el descanso.',
    };
  }
  if (valor >= 50) {
    return {
      nivel: 'Atención preventiva',
      chip: 'bg-warn-bg text-warn-fg border-warn-line',
      dot: '#D98A1C',
      texto: 'Bienestar intermedio. Revisa dimensiones más bajas y casos preventivos.',
    };
  }
  return {
    nivel: 'Prioridad alta',
    chip: 'bg-alert-bg text-alert-fg border-alert-line',
    dot: '#C62828',
    texto: 'Bienestar bajo. Prioriza acompañamiento directo y revisión de cargas.',
  };
};

export default function SemaphoreCard({ kpis, distribucion = [], loading = false }) {
  const indice = kpis?.indiceSaludMental ?? null;
  const sinDatosIndice = indice === null || indice === undefined;
  const meta = metaIndice(indice);

  const filas = ESTADOS.map((base) => {
    const dato = (distribucion || []).find((d) => d.clave === base.clave);
    return {
      ...base,
      cantidad: Number(dato?.cantidad) || 0,
      porcentaje: Number(dato?.porcentaje) || 0,
    };
  });
  const total = filas.reduce((acc, f) => acc + f.cantidad, 0);
  const proporcion = (f) => (total > 0 ? (f.cantidad / total) * 100 : 0);

  if (loading) {
    return (
      <section
        aria-label="Cargando pulso del observatorio"
        className="rounded-2xl border border-line bg-surface p-5 shadow-card"
        role="status"
      >
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-2">
            <div className="skeleton h-3 w-36 rounded" />
            <div className="skeleton h-9 w-28 rounded" />
          </div>
          <div className="flex gap-4">
            <div className="skeleton h-10 w-20 rounded-xl" />
            <div className="skeleton h-10 w-20 rounded-xl" />
            <div className="skeleton h-10 w-20 rounded-xl" />
          </div>
        </div>
        <div className="skeleton mt-4 h-3 w-full rounded-full" />
      </section>
    );
  }

  return (
    <section
      aria-label="Resumen de pulso y semáforo emocional"
      className="relative overflow-hidden rounded-2xl border border-line bg-surface p-4 shadow-card sm:p-5"
    >
      <div
        aria-hidden="true"
        className="topo-mesh pointer-events-none absolute -right-12 -top-16 h-[200px] w-[300px] opacity-[0.03]"
      />

      <div className="relative flex flex-wrap items-start justify-between gap-4">
        {/* Dato principal grande */}
        <div className="min-w-0">
          <div className="flex items-center gap-1.5">
            <span className="inline-flex h-5 w-5 items-center justify-center rounded-md bg-sage-tint text-sage">
              <Activity size={12} strokeWidth={2.2} aria-hidden="true" />
            </span>
            <h2 className="font-display text-[13px] font-bold tracking-tight text-ink">
              Pulso de bienestar
            </h2>
            <InfoPopover
              text="Resume de 0 a 100 cómo se siente el grupo en el periodo y cómo se distribuye en el semáforo emocional."
              accion="Si el pulso baja o aumenta la franja roja, prioriza las sedes y dimensiones más bajas."
              label="Qué significa el pulso de bienestar"
              placement="bottom"
            />
          </div>

          <div className="mt-2.5 flex flex-wrap items-baseline gap-2.5">
            <p className="font-display text-[36px] font-bold leading-none tracking-tight tabular-nums text-forest">
              {sinDatosIndice ? (
                '0'
              ) : (
                <AnimatedCounter
                  value={Number(indice)}
                  decimals={Number.isInteger(Number(indice)) ? 0 : 1}
                />
              )}
              <span className="ml-1 text-[14px] font-semibold text-ink-faint">/ 100</span>
            </p>
            <span
              className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[10.5px] font-semibold ${meta.chip}`}
            >
              <span
                aria-hidden="true"
                className="h-1.5 w-1.5 rounded-full"
                style={{ backgroundColor: meta.dot }}
              />
              {meta.nivel}
            </span>
          </div>

          <p className="mt-2 max-w-[46ch] text-[11.5px] leading-snug text-ink-soft">{meta.texto}</p>
        </div>

        {/* Sub-indicadores del semáforo */}
        <div className="grid shrink-0 grid-cols-3 gap-2 sm:gap-2.5">
          {filas.map((f) => (
            <div
              key={f.clave}
              className="rounded-xl border border-line bg-panel/75 px-3 py-2 text-left"
            >
              <div className="flex items-center gap-1.5">
                <span
                  aria-hidden="true"
                  className="h-2 w-2 rounded-full"
                  style={{ backgroundColor: f.color }}
                />
                <span className="text-[10px] font-semibold text-ink-soft">{f.label}</span>
              </div>
              <p className="mt-1 font-display text-[18px] font-bold leading-none tabular-nums text-ink">
                <AnimatedCounter value={f.cantidad} />
              </p>
              <p className="mt-0.5 text-[10px] font-medium tabular-nums text-ink-faint">
                {f.porcentaje}%
              </p>
            </div>
          ))}
        </div>
      </div>

      {/* Barra segmentada horizontal */}
      <div className="relative mt-4">
        <div className="mb-1.5 flex items-center justify-between text-[10px] font-medium text-ink-faint">
          <span>Distribución emocional del periodo</span>
          <span className="tabular-nums">{total} registros</span>
        </div>

        <div
          className="flex h-3 w-full gap-0.5 overflow-hidden rounded-full bg-track p-0.5"
          role="img"
          aria-label={
            total > 0
              ? `Distribución emocional: ${filas.map((f) => `${f.label} ${f.cantidad}`).join(', ')}`
              : 'Distribución emocional sin datos'
          }
        >
          {total > 0 ? (
            filas.map((f) =>
              proporcion(f) > 0 ? (
                <motion.div
                  key={f.clave}
                  className="h-full rounded-full"
                  style={{ backgroundColor: f.color }}
                  initial={{ width: 0 }}
                  animate={{ width: `${proporcion(f)}%` }}
                  transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
                />
              ) : null
            )
          ) : (
            <span className="flex w-full items-center justify-center text-[8.5px] font-semibold uppercase tracking-[0.12em] text-ink-faint">
              Sin datos
            </span>
          )}
        </div>
      </div>
    </section>
  );
}
