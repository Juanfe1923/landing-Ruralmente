import { Sprout } from 'lucide-react';
import AnimatedCounter from './AnimatedCounter.jsx';
import { ChartSkeleton } from './Skeletons.jsx';
import TextReveal from './TextReveal.jsx';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

/**
 * Evolución del bienestar mental (últimas 8 semanas).
 * Línea fina salvia (strokeWidth 2), grilla punteada `#E6E3DB` apenas
 * visible y tooltip oscuro minimalista. Sin datos: icono fino de línea +
 * "Sin evaluaciones para graficar" (nunca un cuadro gris tosco).
 */
const SEMANAS = Array.from({ length: 8 }, (_, i) => `Sem ${i + 1}`);

export default function EvolutionChart({ evolucion = [], loading = false }) {
  const datos = SEMANAS.map((semana, i) => {
    const fila = evolucion[i];
    return {
      semana,
      valor: fila && fila.valor !== null && fila.valor !== undefined ? Number(fila.valor) : null,
    };
  });

  const hayDatos = datos.some((d) => d.valor !== null);
  const ultimoValor = [...datos].reverse().find((d) => d.valor !== null)?.valor ?? 0;
  // Último punto con dato: único marcador destacado (halo blanco + bosque).
  const indiceUltimoPunto = datos.reduce(
    (acc, d, i) => (d.valor !== null ? i : acc),
    -1
  );
  const renderPunto = (props) => {
    const { cx, cy, index } = props;
    if (cx === undefined || cy === undefined) return null;
    if (index === indiceUltimoPunto) {
      return (
        <g key={`punto-${index}`}>
          <circle cx={cx} cy={cy} r="7" fill="#1E3524" className="evo-halo ambient-anim" />
          <circle cx={cx} cy={cy} r="4" fill="#1E3524" stroke="#FFFFFF" strokeWidth="1.5" />
        </g>
      );
    }
    return <circle key={`punto-${index}`} cx={cx} cy={cy} r="2.5" fill="#4A6352" strokeWidth="0" />;
  };

  return (
    <article className="card-alive rounded-xl border border-line bg-surface p-5 shadow-card">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <TextReveal replayKey={datos.map((d) => d.valor ?? '—').join('|')}>
          <h2 className="text-[13px] font-semibold tracking-wide text-ink">
            Evolución del bienestar mental{' '}
            <span className="font-normal text-ink-faint">(Últimas 8 semanas)</span>
          </h2>
        </TextReveal>
        <span className="rounded-full border border-line bg-canvas px-2.5 py-1 text-[12px] font-medium tabular-nums text-ink-soft">
          {hayDatos ? (
            <>
              <AnimatedCounter value={ultimoValor} decimals={Number.isInteger(ultimoValor) ? 0 : 1} /> pts
            </>
          ) : (
            '0 pts'
          )}
        </span>
      </div>

      {loading ? (
        <ChartSkeleton />
      ) : hayDatos ? (
        <div className="mt-4 h-[218px]">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={datos} margin={{ top: 8, right: 12, left: -8, bottom: 0 }}>
              <defs>
                <linearGradient id="evolucionFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#4A6352" stopOpacity={0.22} />
                  <stop offset="100%" stopColor="#4A6352" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid stroke="#E6E3DB" strokeDasharray="2 5" vertical={false} />
              <XAxis
                dataKey="semana"
                tick={{ fontSize: 11.5, fill: '#8B9089' }}
                axisLine={{ stroke: '#E6E3DB' }}
                tickLine={false}
                dy={6}
              />
              <YAxis
                domain={[0, 100]}
                tick={{ fontSize: 11.5, fill: '#8B9089' }}
                axisLine={false}
                tickLine={false}
                dx={-2}
              />
              <Tooltip
                formatter={(value) => [`${value} / 100`, 'Índice']}
                cursor={{ stroke: '#E6E3DB', strokeWidth: 1 }}
                contentStyle={{
                  backgroundColor: '#1A1D1A',
                  border: 'none',
                  borderRadius: 8,
                  fontSize: 12.5,
                  padding: '6px 10px',
                }}
                itemStyle={{ color: '#F7F6F2' }}
                labelStyle={{ color: '#C9CDC6', fontSize: 11.5 }}
              />
              {/* Referencia neutra de mitad de escala (0–100), sin umbral clínico */}
              <ReferenceLine
                y={50}
                stroke="#B8862D"
                strokeDasharray="4 5"
                strokeOpacity={0.55}
                label={{ value: '50', position: 'insideTopRight', fill: '#8B9089', fontSize: 10.5 }}
              />
              <Area
                type="monotone"
                dataKey="valor"
                stroke="#4A6352"
                strokeWidth={2}
                fill="url(#evolucionFill)"
                connectNulls
                dot={renderPunto}
                activeDot={{ r: 4, fill: '#1E3524', strokeWidth: 0 }}
                isAnimationActive={true}
                animationDuration={1000}
                animationEasing="ease-out"
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      ) : (
        <div className="mt-4 flex h-[218px] flex-col">
          <div className="flex flex-1 flex-col items-center justify-center gap-2.5 rounded-lg border border-line bg-panel">
            <Sprout size={22} strokeWidth={1.25} className="text-ink-faint" aria-hidden="true" />
            <p className="px-4 text-center text-[13.5px] font-medium text-ink-soft">
              Sin evaluaciones para graficar
            </p>
            <p className="max-w-[340px] px-4 text-center text-[12.5px] leading-relaxed text-ink-faint">
              Cuando se completen evaluaciones, aquí verás cómo evoluciona el bienestar del equipo
              semana a semana.
            </p>
            {/* Trazo guía animado (dashoffset deslizante): la serie aparecerá aquí */}
            <svg
              viewBox="0 0 260 40"
              className="mt-1 h-10 w-64 max-w-full"
              aria-hidden="true"
            >
              <path
                d="M4 28 C60 12 120 36 180 18 C210 10 240 24 256 20"
                fill="none"
                stroke="#4A6352"
                strokeWidth="1.75"
                strokeLinecap="round"
                strokeDasharray="5 6"
                className="guide-dash ambient-anim"
                opacity="0.45"
              />
              <circle cx="4" cy="28" r="2.5" fill="#4A6352" opacity="0.35" />
              <circle cx="256" cy="20" r="2.5" fill="#4A6352" opacity="0.25" />
            </svg>
          </div>
          <div className="mt-2.5 flex justify-between px-2 text-[11.5px] tabular-nums text-ink-faint">
            {SEMANAS.map((s) => (
              <span key={s}>{s}</span>
            ))}
          </div>
        </div>
      )}
    </article>
  );
}
