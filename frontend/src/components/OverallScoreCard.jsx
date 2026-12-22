import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts';
import AnimatedCounter from './AnimatedCounter.jsx';
import InfoPopover from './InfoPopover.jsx';

/**
 * Tarjeta de anillo/dona (Índice de Salud Mental / Overall Score):
 * porcentaje central grande y leyenda en una sola línea.
 */

const ESTADOS = [
  { clave: 'estable', label: 'Estable', color: '#2E7D32' },
  { clave: 'seguimiento_preventivo', label: 'Preventivo', color: '#D98A1C' },
  { clave: 'atencion_prioritaria', label: 'Prioritario', color: '#C62828' },
];

function TooltipDona({ active, payload }) {
  if (!active || !payload?.length) return null;
  const item = payload[0].payload;
  if (item.empty) return null;
  return (
    <div className="rounded-xl border border-line bg-surface px-2.5 py-1.5 text-[11px] shadow-lift">
      <p className="font-semibold text-ink">{item.label}</p>
      <p className="tabular-nums text-ink-soft">
        {item.value} ({item.porcentaje}%)
      </p>
    </div>
  );
}

export default function OverallScoreCard({ kpis, distribucion = [], loading = false }) {
  const indice = kpis?.indiceSaludMental ?? null;
  const sinDatosIndice = indice === null || indice === undefined;

  const series = ESTADOS.map((base) => {
    const dato = (distribucion || []).find((d) => d.clave === base.clave);
    return {
      ...base,
      value: Number(dato?.cantidad) || 0,
      porcentaje: Number(dato?.porcentaje) || 0,
    };
  });

  const total = series.reduce((acc, s) => acc + s.value, 0);
  const chartData =
    total > 0
      ? series.filter((s) => s.value > 0)
      : [{ clave: 'vacio', label: 'Sin datos', value: 1, color: '#E9EFE9', empty: true }];

  return (
    <article
      aria-label="Índice general de salud mental"
      className="card-hover flex h-full flex-col rounded-2xl border border-line bg-surface p-4 shadow-card sm:p-5"
    >
      <div className="flex items-center gap-1.5">
        <h2 className="font-display text-[14px] font-bold tracking-tight text-ink">
          Índice general
        </h2>
        <InfoPopover
          text="Muestra el puntaje promedio global (0 a 100) y la proporción de casos en cada estado del semáforo."
          accion="Úsalo como lectura rápida antes de revisar el detalle por sede o dimensión."
          label="Qué significa el índice general"
          placement="bottom"
        />
        <span className="ml-auto text-[10px] font-semibold uppercase tracking-[0.06em] text-ink-faint">
          0–100
        </span>
      </div>

      {loading ? (
        <div
          className="flex flex-1 flex-col items-center justify-center gap-4 py-4"
          role="status"
          aria-label="Cargando índice general"
        >
          <div className="skeleton h-[156px] w-[156px] rounded-full" />
          <div className="skeleton h-3 w-48 rounded" />
        </div>
      ) : (
        <>
          <div className="relative mx-auto my-auto h-[176px] w-full max-w-[196px]">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={chartData}
                  dataKey="value"
                  nameKey="label"
                  cx="50%"
                  cy="50%"
                  innerRadius={58}
                  outerRadius={78}
                  paddingAngle={total > 0 && chartData.length > 1 ? 3 : 0}
                  stroke="none"
                  startAngle={90}
                  endAngle={-270}
                  isAnimationActive
                  animationDuration={750}
                >
                  {chartData.map((entry) => (
                    <Cell key={entry.clave} fill={entry.color} />
                  ))}
                </Pie>
                {total > 0 && <Tooltip content={<TooltipDona />} />}
              </PieChart>
            </ResponsiveContainer>

            {/* Valor central */}
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
              <span className="font-display text-[32px] font-bold leading-none tracking-tight tabular-nums text-forest">
                {sinDatosIndice ? (
                  '0%'
                ) : (
                  <AnimatedCounter
                    value={Number(indice)}
                    decimals={Number.isInteger(Number(indice)) ? 0 : 1}
                    suffix="%"
                  />
                )}
              </span>
              <span className="mt-1 text-[10px] font-medium text-ink-faint">
                {sinDatosIndice ? 'Sin datos' : 'Índice global'}
              </span>
            </div>
          </div>

          {/* Leyenda en una sola línea */}
          <ul className="mt-2 flex items-center justify-between gap-2 border-t border-line pt-3 text-[10.5px]">
            {series.map((s) => (
              <li key={s.clave} className="flex min-w-0 items-center gap-1 whitespace-nowrap">
                <span
                  aria-hidden="true"
                  className="h-2 w-2 shrink-0 rounded-full"
                  style={{ backgroundColor: s.color }}
                />
                <span className="truncate font-medium text-ink-soft">{s.label}</span>
                <span className="font-semibold tabular-nums text-ink">{s.porcentaje}%</span>
              </li>
            ))}
          </ul>
        </>
      )}
    </article>
  );
}
