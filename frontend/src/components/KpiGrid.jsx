/**
 * KPIs con presencia de producto vivo, sin datos quemados:
 * - Cifra grande en Fraunces + tabular-nums.
 * - Mini-visualización SOLO con datos reales de la API: sparkline de la
 *   evolución (personas = evaluaciones por semana; índice = puntaje por
 *   semana), medidor de alertas sobre personas escuchadas y arco de
 *   cobertura con/sin evaluaciones. Sin datos, trazo punteado tenue.
 * - Alertas de triaje: acento lateral izquierdo cuando hay alertas reales.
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
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  });
  const ultimo = coords[coords.length - 1].split(',').map(Number);
  return (
    <svg viewBox="0 0 64 24" className="h-6 w-16" aria-hidden="true">
      <polyline
        points={coords.join(' ')}
        fill="none"
        stroke={stroke}
        strokeWidth="1.75"
        strokeLinejoin="round"
        strokeLinecap="round"
      />
      <circle cx={ultimo[0]} cy={ultimo[1]} r="2.2" fill={stroke} stroke="#FFFFFF" strokeWidth="1" />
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

/** Micro-medidor horizontal (proporción); punteado tenue sin base. */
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
      <div
        className="bar-fill h-full rounded-full"
        style={{ width: `${p}%`, backgroundColor: color }}
      />
    </div>
  );
}

export default function KpiGrid({ kpis, evolucion = [] }) {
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
      valor: String(personas),
      detalle: <span className="text-ink-faint">personas evaluadas</span>,
      viz: <Sparkline values={evolucion.map((e) => e?.cantidad)} stroke="#4A6352" />,
      vizLabel: 'evaluaciones por semana',
    },
    {
      titulo: 'Índice de salud mental',
      valor: indice === null ? '0 / 100' : `${indice} / 100`,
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
      valor: String(alertas),
      detalle: (
        <span className="text-ink-faint">
          personas en atención prioritaria
          {personas > 0 && (
            <span className="tabular-nums"> · {Math.round(proporcionAlertas)}%</span>
          )}
        </span>
      ),
      viz:
        personas > 0 ? (
          <MicroMeter proporcion={proporcionAlertas} />
        ) : (
          <MicroMeter proporcion={0} />
        ),
      vizLabel: 'sobre personas escuchadas',
      acento: true,
    },
    {
      titulo: 'Cobertura territorial',
      valor: `${cobertura.conEvaluaciones} / ${cobertura.total}`,
      detalle: <span className="text-ink-faint">sedes con evaluaciones</span>,
      viz: (
        <ArcGauge proporcion={proporcionCobertura} sinDatos={cobertura.total === 0} />
      ),
      vizLabel: 'sedes alcanzadas',
    },
  ];

  return (
    <section aria-label="Indicadores principales" className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
      {cards.map((c) => (
        <article
          key={c.titulo}
          className={`rounded-xl border border-line px-5 py-4 shadow-card transition-all duration-200 hover:-translate-y-px hover:shadow-lift ${
            c.acento && hayAlertas ? 'border-l-[3px] border-l-alert-fg bg-alert-bg/50' : 'bg-surface'
          }`}
        >
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <h3 className="text-[11px] font-semibold uppercase tracking-wider text-ink-soft">
                {c.titulo}
              </h3>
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
        </article>
      ))}
    </section>
  );
}
