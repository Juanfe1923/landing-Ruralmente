import { motion } from 'framer-motion';
import AnimatedCounter from './AnimatedCounter.jsx';
import InfoPopover from './InfoPopover.jsx';
import { BarsSkeleton } from './Skeletons.jsx';
import TextReveal from './TextReveal.jsx';

/**
 * Dimensiones de salud mental evaluadas.
 * - Barra salvia `h-2` que se llena al aparecer (motion) y se intensifica
 *   al hover; fila con fondo panel suave al pasar el cursor.
 * - Pill de variación (delta) contra el periodo anterior (backend, dato
 *   real); sin comparación: "—".
 * - Icono Info por dimensión con una frase sencilla de qué mide.
 * - `loading`: skeleton con la misma forma. Sin datos: "Sin datos".
 */
const ETIQUETAS = [
  {
    clave: 'carga_mental',
    label: 'Carga mental y estrés laboral',
    ayuda: 'Mide qué tan pesada se siente la jornada entre la mente y el cuerpo.',
    ayudaAccion: 'Si baja, revisa cargas y pausas; si sube, celebra lo que se está cuidando.',
  },
  {
    clave: 'agotamiento',
    label: 'Agotamiento físico y emocional',
    ayuda: 'Refleja el cansancio físico y emocional acumulado en las últimas semanas.',
    ayudaAccion: 'Si baja, prioriza descansos y rutas de cuidado para esas personas.',
  },
  {
    clave: 'descanso',
    label: 'Calidad de descanso y sueño',
    ayuda: 'Mide qué tanto descansan las personas evaluadas en las últimas semanas.',
    ayudaAccion: 'Si baja, conversa sobre rutinas de sueño y horarios de trabajo.',
  },
  {
    clave: 'clima_apoyo',
    label: 'Clima y apoyo entre compañeros',
    ayuda: 'Cuenta si el equipo se siente acompañado y apoyado entre compañeros.',
    ayudaAccion: 'Si baja, abre espacios de encuentro y reconocimiento entre compañeros.',
  },
  {
    clave: 'motivacion',
    label: 'Motivación y sentido de propósito',
    ayuda: 'Muestra si las personas encuentran sentido en lo que hacen cada día.',
    ayudaAccion: 'Si baja, conversa sobre lo que le da sentido a su trabajo hoy.',
  },
];

function formatearDelta(delta) {
  if (delta === null || delta === undefined) return '—';
  const n = Number(delta);
  if (Number.isNaN(n)) return '—';
  const texto = Math.abs(n).toLocaleString('es-CO', {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  });
  if (n > 0) return `+${texto}`;
  if (n < 0) return `−${texto}`;
  return texto;
}

function claseDelta(delta) {
  if (delta === null || delta === undefined) return 'border-line bg-track text-ink-faint';
  if (delta > 0) return 'border-ok-line bg-ok-bg text-ok-fg';
  if (delta < 0) return 'border-warn-line bg-warn-bg text-warn-fg';
  return 'border-line bg-track text-ink-soft';
}

export default function DimensionsCard({ dimensiones = [], loading = false }) {
  const filas = ETIQUETAS.map((base) => {
    const dato = dimensiones.find((d) => d.clave === base.clave);
    return {
      ...base,
      valor: dato ? dato.valor : null,
      delta: dato ? (dato.delta ?? null) : null,
    };
  });

  return (
    <article className="card-alive rounded-xl border border-line bg-surface p-5 shadow-card">
      <TextReveal replayKey={filas.map((f) => `${f.valor ?? '—'}/${f.delta ?? '—'}`).join('|')}>
        <h2 className="text-[13px] font-semibold tracking-wide text-ink">
          Dimensiones de salud mental evaluadas
        </h2>
      </TextReveal>

      {loading ? (
        <BarsSkeleton rows={5} />
      ) : (
        <div className="mt-4 space-y-1">
          {filas.map((f) => {
            const ancho = f.valor === null || f.valor === undefined ? 0 : Math.min(100, f.valor);
            const sinDato = f.valor === null || f.valor === undefined;
            return (
              <div
                key={f.clave}
                className="group -mx-2 rounded-lg px-2 py-2 transition-colors duration-150 hover:bg-panel/70"
              >
                <div className="mb-1.5 flex items-baseline justify-between gap-3">
                  <span className="flex items-center gap-1 text-[13.5px] font-medium text-ink">
                    {f.label}
                    <InfoPopover text={f.ayuda} accion={f.ayudaAccion} label={`Qué mide: ${f.label}`} />
                  </span>
                  <span className="flex shrink-0 items-center gap-1.5">
                    <span
                      className={`inline-flex min-w-[42px] items-center justify-center rounded-full border px-1.5 py-0.5 text-[11px] font-semibold tabular-nums ${claseDelta(
                        sinDato ? null : f.delta
                      )}`}
                      title={
                        f.delta === null || f.delta === undefined
                          ? 'Sin periodo anterior para comparar'
                          : 'Variación frente al periodo anterior'
                      }
                    >
                      {sinDato ? '—' : formatearDelta(f.delta)}
                    </span>
                    <span className="text-[13px] tabular-nums">
                      {sinDato ? (
                        <span className="font-medium text-ink-faint">Sin datos</span>
                      ) : (
                        <AnimatedCounter
                          value={f.valor}
                          decimals={1}
                          className="font-semibold text-ink"
                        />
                      )}
                    </span>
                  </span>
                </div>
                {/* La key por valor reinicia llenado + brillo al llegar datos nuevos */}
                <div
                  key={`${f.clave}-${f.valor ?? 'sin-datos'}-${f.delta ?? ''}`}
                  className="relative h-2 overflow-hidden rounded-full bg-track"
                  role="progressbar"
                  aria-valuenow={Math.round(ancho)}
                  aria-valuemin="0"
                  aria-valuemax="100"
                  aria-label={f.label}
                >
                  {/* Con 0 se muestra un tramo guía del 6% atenuado: Sin datos */}
                  <motion.div
                    className="h-full rounded-full bg-sage transition-colors duration-150 group-hover:bg-forest"
                    initial={{ width: '0%' }}
                    animate={
                      ancho === 0
                        ? { width: '6%', opacity: 0.25 }
                        : { width: `${ancho}%`, opacity: 1 }
                    }
                    transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
                    title={ancho === 0 ? 'Sin datos' : undefined}
                  />
                  {/* Recorrido de luz continuo, incluso sobre la guía en 0 */}
                  <span
                    aria-hidden="true"
                    className="bar-shine ambient-anim pointer-events-none absolute inset-y-0 left-0 w-1/3 bg-gradient-to-r from-transparent via-white/35 to-transparent"
                  />
                  {ancho === 0 && <span className="sr-only">Sin datos</span>}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </article>
  );
}
