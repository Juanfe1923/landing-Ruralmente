import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import AnimatedCounter from './AnimatedCounter.jsx';
import InfoPopover from './InfoPopover.jsx';

/**
 * Evolución de 8 semanas.
 * Área con degradado vertical suave, cuadrícula horizontal mínima y tooltip
 * flotante con semana, promedio y cantidad de respuestas. Las semanas sin
 * corte quedan como hueco: nunca se inventa un valor.
 */

const SEMANAS = Array.from({ length: 8 }, (_, i) => `S${i + 1}`);

function TooltipPulso({ active, payload }) {
  if (!active || !payload?.length) return null;
  const d = payload[0].payload;
  return (
    <div className="rounded-lg border border-line bg-surface px-3 py-2 shadow-lift">
      <p className="text-[9px] font-semibold uppercase tracking-[0.08em] text-ink-faint">
        Semana {d.n}
      </p>
      <p className="mt-0.5 text-[13px] font-semibold tabular-nums text-ink">
        {d.valor === null ? 'Sin datos' : `${d.valor} / 100`}
      </p>
      <p className="text-[9.5px] tabular-nums text-ink-faint">{d.cantidad} respuestas</p>
    </div>
  );
}

export default function EvolutionChart({ evolucion = [], loading = false }) {
  const datos = SEMANAS.map((semana, i) => {
    const fila = evolucion[i];
    return {
      semana,
      n: i + 1,
      valor:
        fila && fila.valor !== null && fila.valor !== undefined ? Number(fila.valor) : null,
      cantidad: Number(fila?.cantidad) || 0,
    };
  });

  const hayDatos = datos.some((d) => d.valor !== null);
  const indiceUltimo = datos.reduce((acc, d, i) => (d.valor !== null ? i : acc), -1);
  const ultimo = indiceUltimo >= 0 ? datos[indiceUltimo] : null;

  const renderPunto = (props) => {
    const { cx, cy, index, value } = props;
    if (cx === undefined || cy === undefined || value === null || value === undefined) return null;
    const esUltimo = index === indiceUltimo;
    return (
      <g key={`punto-${index}`}>
        {esUltimo && <circle cx={cx} cy={cy} r="8" fill="#2E7D32" opacity="0.16" />}
        <circle
          cx={cx}
          cy={cy}
          r={esUltimo ? 4 : 2.4}
          fill={esUltimo ? '#163322' : '#2E7D32'}
          stroke="#FFFFFF"
          strokeWidth={esUltimo ? 2 : 0}
        />
      </g>
    );
  };

  return (
    <article
      aria-label="Evolución del bienestar en 8 semanas"
      className="card-hover flex h-full flex-col rounded-2xl border border-line bg-surface p-5 shadow-card"
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="flex items-center gap-1.5">
            <h2 className="font-display text-[15px] font-bold tracking-tight text-ink">
              Evolución de 8 semanas
            </h2>
            <InfoPopover
              text="Cada punto es el promedio de bienestar de una semana. Solo se dibujan las semanas con evaluaciones."
              accion="Si baja varias semanas seguidas, revisa descanso y carga mental."
              label="Qué significa la evolución de 8 semanas"
              placement="bottom"
            />
          </div>
          <p className="mt-1 text-[10px] text-ink-faint">Promedio de bienestar · escala 0–100</p>
        </div>
        <span className="rounded-full border border-line bg-panel px-2.5 py-1 text-[10px] font-semibold tabular-nums text-ink-soft">
          {hayDatos ? (
            <>
              <AnimatedCounter
                value={ultimo?.valor ?? 0}
                decimals={Number.isInteger(ultimo?.valor) ? 0 : 1}
              />{' '}
              pts
            </>
          ) : (
            '0 pts'
          )}
        </span>
      </div>

      {loading ? (
        <div className="mt-4" role="status" aria-label="Cargando evolución">
          <div className="skeleton h-[230px] w-full rounded-lg" />
          <div className="mt-3 flex justify-between">
            {SEMANAS.map((s) => (
              <div key={s} className="skeleton h-2.5 w-7" />
            ))}
          </div>
        </div>
      ) : hayDatos ? (
        <div className="mt-3 min-h-[230px] w-full flex-1">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={datos} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
              <defs>
                <linearGradient id="pulsoFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#2E7D32" stopOpacity={0.22} />
                  <stop offset="100%" stopColor="#2E7D32" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid stroke="#E2E8E2" strokeDasharray="3 6" vertical={false} />
              <XAxis
                dataKey="semana"
                tick={{ fontSize: 10, fill: '#6B7D70' }}
                axisLine={false}
                tickLine={false}
                dy={8}
              />
              <YAxis
                domain={[0, 100]}
                ticks={[0, 50, 100]}
                tick={{ fontSize: 10, fill: '#6B7D70' }}
                axisLine={false}
                tickLine={false}
                width={34}
              />
              <Tooltip
                content={<TooltipPulso />}
                cursor={{ stroke: '#C9D4CB', strokeDasharray: '3 3' }}
              />
              <Area
                type="monotone"
                dataKey="valor"
                stroke="#2E7D32"
                strokeWidth={2}
                fill="url(#pulsoFill)"
                connectNulls={false}
                dot={renderPunto}
                activeDot={{ r: 4.5, fill: '#163322', stroke: '#FFFFFF', strokeWidth: 2 }}
                animationDuration={800}
                animationEasing="ease-out"
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      ) : (
        <div className="mt-4 flex min-h-[230px] flex-1 flex-col items-center justify-center gap-2 rounded-lg border border-dashed border-line bg-panel/40 px-5">
          <svg viewBox="0 0 240 36" className="h-9 w-56 max-w-full" aria-hidden="true">
            <path
              d="M4 26 C 56 10, 108 32, 160 16 C 190 8, 216 20, 236 15"
              fill="none"
              stroke="#2E7D32"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeDasharray="4 6"
              className="guide-dash ambient-anim"
              opacity="0.45"
            />
          </svg>
          <p className="text-center text-[12px] font-medium text-ink-soft">
            Sin evaluaciones para graficar
          </p>
          <p className="max-w-[320px] text-center text-[10.5px] leading-relaxed text-ink-faint">
            Cuando se completen evaluaciones, aquí verás el pulso del equipo semana a semana.
          </p>
          <div className="mt-1 flex w-full max-w-[420px] justify-between text-[8.5px] tabular-nums text-ink-faint">
            {SEMANAS.map((s) => (
              <span key={s}>{s}</span>
            ))}
          </div>
        </div>
      )}

      <div className="mt-3 flex items-center justify-between gap-2 border-t border-line pt-2 text-[9px] font-medium text-ink-faint">
        <span>Escala 0–100</span>
        <span className="tabular-nums">
          {datos.filter((d) => d.valor !== null).length} de 8 semanas con corte
        </span>
      </div>
    </article>
  );
}
