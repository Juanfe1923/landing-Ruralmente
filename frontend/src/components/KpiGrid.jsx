import { motion } from 'framer-motion';
import AnimatedCounter from './AnimatedCounter.jsx';
import InfoPopover from './InfoPopover.jsx';
import { KpiGridSkeleton } from './Skeletons.jsx';
import { StaggerGrid, StaggerItem } from './MotionPrimitives.jsx';
import TextReveal from './TextReveal.jsx';

/**
 * KPIs con presencia de producto vivo, sin datos quemados:
 * - Cifra grande en Fraunces con count-up suave (~0.6s) desde la API.
 * - Mini-visualización SOLO con datos reales: sparkline de la evolución
 *   (se dibuja con pathLength), medidor de alertas y arco de cobertura.
 *   Sin datos: trazo punteado tenue.
 * - Cada título lleva un icono Info con una frase sencilla.
 * - Alertas: acento lateral cuando hay alertas reales.
 * - Mientras carga la primera vez: skeleton con la forma exacta.
 */

/** Sparkline fino (SVG) desde una serie real; punteado si no hay >=2 puntos. */
function Sparkline({ values = [], stroke = '#4A6352' }) {
  const puntos = values.filter((v) => v !== null && v !== undefined && !Number.isNaN(Number(v)));
  if (puntos.length < 2) {
    return (
      <svg viewBox="0 0 64 24" className="h-6 w-16" aria-hidden="true">
        <line x1="2" y1="18" x2="62" y2="18" stroke="#C9CDC6" strokeWidth="1.5" strokeDasharray="2 4" strokeLinecap="round" />
      </svg>
    );
  }
  const min = Math.min(...puntos);
  const max = Math.max(...puntos);
  const rango = max - min || 1;
  const coords = puntos.map((v, i) => {
    const x = 2 + (i * 60) / (puntos.length - 1);
    const y = 20 - ((Number(v) - min) / rango) * 16;
    return [x, y];
  });
  const d = coords.map(([x, y], i) => `${i === 0 ? 'M' : 'L'}${x.toFixed(1)} ${y.toFixed(1)}`).join(' ');
  const ultimo = coords[coords.length - 1];
  return (
    <svg viewBox="0 0 64 24" className="h-6 w-16" aria-hidden="true">
      <motion.path
        d={d}
        fill="none"
        stroke={stroke}
        strokeWidth="1.75"
        strokeLinejoin="round"
        strokeLinecap="round"
        initial={{ pathLength: 0 }}
        animate={{ pathLength: 1 }}
        transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
      />
      <motion.circle
        cx={ultimo[0]}
        cy={ultimo[1]}
        r="2.2"
        fill={stroke}
        stroke="#FFFFFF"
        strokeWidth="1"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.55, duration: 0.2 }}
      />
    </svg>
  );
}

/** Medidor semicircular compacto (proporción 0–1); punteado sin denominador. */
function ArcGauge({ proporcion = 0, color = '#B8862D', sinDatos = false }) {
  const largo = Math.PI * 17; // semicircunferencia r=17
  const p = Math.max(0, Math.min(1, Number(proporcion) || 0));
  return (
    <svg viewBox="0 0 40 22" className="h-[22px] w-10" aria-hidden="true">
      <path d="M3 20 A17 17 0 0 1 37 20" fill="none" stroke="#EDEBE4" strokeWidth="3.5" strokeLinecap="round" />
      {sinDatos ? (
        <path
          d="M3 20 A17 17 0 0 1 37 20"
          fill="none"
          stroke="#C9CDC6"
          strokeWidth="3.5"
          strokeLinecap="round"
          strokeDasharray="2 5"
        />
      ) : (
        p > 0 && (
          <path
            d="M3 20 A17 17 0 0 1 37 20"
            fill="none"
            stroke={color}
            strokeWidth="3.5"
            strokeLinecap="round"
            strokeDasharray={`${(p * largo).toFixed(1)} ${largo.toFixed(1)}`}
            style={{ transition: 'stroke-dasharray 0.5s cubic-bezier(0.22, 1, 0.36, 1)' }}
          />
        )
      )}
    </svg>
  );
}

/** Micro-medidor horizontal (proporción) con llenado animado. */
function MicroMeter({ proporcion = 0, color = '#8C2D2D' }) {
  const p = Math.max(0, Math.min(100, Number(proporcion) || 0));
  return (
    <div
      className="h-2 w-16 overflow-hidden rounded-full bg-track"
      role="progressbar"
      aria-valuenow={Math.round(p)}
      aria-valuemin="0"
      aria-valuemax="100"
      aria-label="Proporción de alertas sobre personas escuchadas"
    >
      <motion.div
        className="h-full rounded-full"
        style={{ backgroundColor: color }}
        initial={{ width: '0%' }}
        animate={{ width: `${p}%` }}
        transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
      />
    </div>
  );
}

export default function KpiGrid({ kpis, evolucion = [], loading = false }) {
  if (loading) return <KpiGridSkeleton />;

  const personas = kpis?.personasEscuchadas ?? 0;
  const indice = kpis?.indiceSaludMental ?? null;
  const alertas = kpis?.alertasTriaje ?? 0;
  const cobertura = kpis?.cobertura ?? { conEvaluaciones: 0, total: 0 };

  const hayAlertas = alertas > 0;
  const proporcionAlertas = personas > 0 ? (alertas / personas) * 100 : 0;
  const proporcionCobertura =
    cobertura.total > 0 ? cobertura.conEvaluaciones / cobertura.total : 0;

  const cards = [
    {
      titulo: 'Personas escuchadas',
      ayuda: 'Cuenta a las personas que han compartido cómo se sienten en el periodo elegido.',
      ayudaAccion: 'Si baja, vale la pena acercarse a más fincas o territorios para escuchar a más personas.',
      franja: 'bg-sage',
      valor: <AnimatedCounter value={personas} />,
      detalle: <span className="text-ink-faint">personas evaluadas</span>,
      viz: <Sparkline values={evolucion.map((e) => e?.cantidad)} stroke="#4A6352" />,
      vizLabel: 'evaluaciones por semana',
    },
    {
      titulo: 'Índice de salud mental',
      ayuda: 'Un resumen de 0 a 100 del bienestar del grupo: entre más alto, mejor se siente el equipo.',
      ayudaAccion: 'Si sube, el equipo va mejor; si baja, conviene mirar qué dimensión está pesando más.',
      franja: 'bg-forest',
      valor: (
        <>
          <AnimatedCounter value={indice ?? 0} decimals={Number.isInteger(indice) || indice === null ? 0 : 1} /> / 100
        </>
      ),
      detalle:
        indice === null ? (
          <span className="inline-flex rounded-full border border-warn-line bg-warn-bg px-2 py-0.5 text-[11px] font-semibold text-warn-fg">
            Sin datos
          </span>
        ) : (
          <span className="text-ink-faint">promedio del periodo</span>
        ),
      viz: <Sparkline values={evolucion.map((e) => e?.valor)} stroke="#1E3524" />,
      vizLabel: 'índice por semana',
    },
    {
      titulo: 'Alertas de triaje emocional',
      ayuda: 'Personas que necesitan atención prioritaria pronto, para no hacerlas esperar.',
      ayudaAccion: 'Si sube, priorízalas en Acompañamiento Personalizado; si baja, el seguimiento está funcionando.',
      franja: hayAlertas ? 'bg-alert-fg' : 'bg-line',
      valor: <AnimatedCounter value={alertas} />,
      detalle: (
        <span className="text-ink-faint">
          personas en atención prioritaria
          {personas > 0 && (
            <span className="tabular-nums"> · {Math.round(proporcionAlertas)}%</span>
          )}
        </span>
      ),
      viz: <MicroMeter proporcion={proporcionAlertas} />,
      vizLabel: 'sobre personas escuchadas',
      acento: true,
    },
    {
      titulo: 'Cobertura territorial',
      ayuda: 'Muestra en cuántas fincas o territorios ya se ha llegado a escuchar.',
      ayudaAccion: 'Si un territorio queda en cero, planea una visita o jornada de escucha allí.',
      franja: 'bg-ochre',
      valor: (
        <>
          <AnimatedCounter value={cobertura.conEvaluaciones} /> /{' '}
          <AnimatedCounter value={cobertura.total} />
        </>
      ),
      detalle: <span className="text-ink-faint">sedes con evaluaciones</span>,
      viz: <ArcGauge proporcion={proporcionCobertura} sinDatos={cobertura.total === 0} />,
      vizLabel: 'sedes alcanzadas',
    },
  ];

  return (
    <StaggerGrid
      as="section"
      aria-label="Indicadores principales"
      className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4"
    >
      {cards.map((c, i) => (
        <StaggerItem key={c.titulo}>
        <motion.article
          whileHover={{ y: -4, scale: 1.01, transition: { duration: 0.2, ease: 'easeOut' } }}
          className={`card-alive relative h-full rounded-xl border border-line bg-surface px-5 py-4 shadow-card hover:z-30 focus-within:z-30 ${
            c.acento && hayAlertas ? 'border-l-[3px] border-l-alert-fg bg-alert-bg/50' : ''
          }`}
        >
          {/* Decoración recortada aparte: la tarjeta ya no recorta el popover */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 overflow-hidden rounded-xl"
          >
            <span className={`absolute inset-x-0 top-0 h-[3px] ${c.franja}`} />
            {/* Destello diagonal periódico (8s), desfasado por tarjeta */}
            <span
              className="sheen-sweep ambient-anim absolute inset-y-0 left-0 w-1/3 bg-gradient-to-r from-transparent via-white/15 to-transparent"
              style={{ animationDelay: `${i * 2}s` }}
            />
          </div>
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <TextReveal delay={i * 0.035}>
                <h3 className="flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wider text-ink-soft">
                  {c.titulo}
                  {c.acento && hayAlertas && (
                    <span
                      aria-hidden="true"
                      title="Hay casos en atención prioritaria"
                      className="relative flex h-1.5 w-1.5"
                    >
                      <span className="status-ping ambient-anim absolute inline-flex h-full w-full rounded-full bg-alert-fg/70" />
                      <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-alert-fg" />
                    </span>
                  )}
                  <InfoPopover
                    text={c.ayuda}
                    accion={c.ayudaAccion}
                    label={`Qué significa: ${c.titulo}`}
                    placement="bottom"
                  />
                </h3>
              </TextReveal>
              <p className="mt-2 font-display text-[32px] font-semibold leading-none tabular-nums text-ink">
                {c.valor}
              </p>
            </div>
            <div className="flex shrink-0 flex-col items-end gap-1 pt-1">
              {c.viz}
              <span className="text-right text-[10px] leading-tight text-ink-faint">{c.vizLabel}</span>
            </div>
          </div>
          <div className="mt-2 text-[12.5px] leading-snug tabular-nums">{c.detalle}</div>
        </motion.article>
        </StaggerItem>
      ))}
    </StaggerGrid>
  );
}
