import { motion } from 'framer-motion';
import AnimatedCounter from './AnimatedCounter.jsx';
import InfoPopover from './InfoPopover.jsx';
import { BarsSkeleton } from './Skeletons.jsx';
import TextReveal from './TextReveal.jsx';

/**
 * Distribución del estado emocional (semáforo general), desaturado:
 * salvia / ocre / rojo tierra apagado, barras finas `h-2` sobre pista
 * `#EDEBE4` que se llenan al aparecer. Cantidad y porcentaje provienen
 * de la API (0 / 0% sin DB) con count-up suave. `loading`: skeleton.
 */
const ETIQUETAS = [
  { clave: 'estable', label: 'Bienestar Estable', color: '#245036' },
  { clave: 'seguimiento_preventivo', label: 'Seguimiento Preventivo', color: '#B8862D' },
  { clave: 'atencion_prioritaria', label: 'Atención Prioritaria', color: '#8C2D2D' },
];

export default function SemaphoreCard({ distribucion = [], loading = false }) {
  const filas = ETIQUETAS.map((base) => {
    const dato = distribucion.find((d) => d.clave === base.clave);
    return {
      ...base,
      cantidad: dato?.cantidad ?? 0,
      porcentaje: dato?.porcentaje ?? 0,
    };
  });

  return (
    <article className="card-alive rounded-xl border border-line bg-surface p-5 shadow-card">
      <TextReveal replayKey={filas.map((f) => f.cantidad).join('-')}>
        <h2 className="flex items-center gap-1.5 text-[13px] font-semibold tracking-wide text-ink">
          Distribución del estado emocional{' '}
          <span className="font-normal text-ink-faint">(Semáforo general)</span>
          <InfoPopover
            text="Así se reparte el grupo según cómo se siente: estable, en seguimiento preventivo o en atención prioritaria."
            accion="Si crece la atención prioritaria, conviene priorizar esos acompañamientos primero."
            label="Qué significa la distribución del estado emocional"
          />
        </h2>
      </TextReveal>

      {loading ? (
        <BarsSkeleton rows={3} />
      ) : (
        <>

      <div className="mt-5 space-y-4">
        {filas.map((f) => (
          <div key={f.clave}>
            <div className="mb-1.5 flex items-baseline justify-between gap-3">
              <span className="flex items-center gap-2 text-[13.5px] font-medium text-ink">
                <span
                  aria-hidden="true"
                  className="h-2 w-2 rounded-full"
                  style={{ backgroundColor: f.color }}
                />
                {f.label}
              </span>
              <span className="text-[13px] tabular-nums text-ink-faint">
                <AnimatedCounter value={f.cantidad} className="font-semibold text-ink" /> ·{' '}
                <AnimatedCounter value={f.porcentaje} decimals={1} suffix="%" />
              </span>
            </div>
            {/* La key por valor reinicia llenado + brillo al llegar datos nuevos */}
            <div
              key={`${f.clave}-${f.cantidad}-${f.porcentaje}`}
              className="relative h-2 overflow-hidden rounded-full bg-track"
              role="progressbar"
              aria-valuenow={Math.round(f.porcentaje)}
              aria-valuemin="0"
              aria-valuemax="100"
              aria-label={f.label}
            >
              {/* Con 0% se muestra un tramo guía del 6% atenuado: Sin datos */}
              <motion.div
                className="h-full rounded-full"
                style={{ backgroundColor: f.color }}
                initial={{ width: '0%' }}
                animate={
                  f.porcentaje === 0
                    ? { width: '6%', opacity: 0.25 }
                    : { width: `${Math.min(100, f.porcentaje)}%`, opacity: 1 }
                }
                transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
                title={f.porcentaje === 0 ? 'Sin datos' : undefined}
              />
              {/* Recorrido de luz continuo, incluso sobre la guía en 0% */}
              <span
                aria-hidden="true"
                className="bar-shine ambient-anim pointer-events-none absolute inset-y-0 left-0 w-1/3 bg-gradient-to-r from-transparent via-white/35 to-transparent"
              />
              {f.porcentaje === 0 && <span className="sr-only">Sin datos</span>}
            </div>
          </div>
        ))}
      </div>
        </>
      )}
    </article>
  );
}
