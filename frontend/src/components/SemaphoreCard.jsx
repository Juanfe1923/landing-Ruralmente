/**
 * Distribución del estado emocional (semáforo general), desaturado:
 * salvia / ocre / rojo tierra apagado, barras finas `h-2` sobre pista
 * `#EDEBE4`. Cantidad y porcentaje provienen de la API (0 / 0% sin DB).
 */
const ETIQUETAS = [
  { clave: 'estable', label: 'Bienestar Estable', color: '#245036' },
  { clave: 'seguimiento_preventivo', label: 'Seguimiento Preventivo', color: '#B8862D' },
  { clave: 'atencion_prioritaria', label: 'Atención Prioritaria', color: '#8C2D2D' },
];

export default function SemaphoreCard({ distribucion = [] }) {
  const filas = ETIQUETAS.map((base) => {
    const dato = distribucion.find((d) => d.clave === base.clave);
    return {
      ...base,
      cantidad: dato?.cantidad ?? 0,
      porcentaje: dato?.porcentaje ?? 0,
    };
  });

  return (
    <article className="rounded-xl border border-line bg-surface p-5 shadow-card transition-shadow duration-200 hover:shadow-lift">
      <h2 className="text-[13px] font-semibold tracking-wide text-ink">
        Distribución del estado emocional{' '}
        <span className="font-normal text-ink-faint">(Semáforo general)</span>
      </h2>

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
                <strong className="font-semibold text-ink">{f.cantidad}</strong> ·{' '}
                {Number(f.porcentaje).toLocaleString('es-CO', { maximumFractionDigits: 1 })}%
              </span>
            </div>
            <div
              className="h-2 overflow-hidden rounded-full bg-track"
              role="progressbar"
              aria-valuenow={Math.round(f.porcentaje)}
              aria-valuemin="0"
              aria-valuemax="100"
              aria-label={f.label}
            >
              <div
                className="bar-fill h-full rounded-full"
                style={{ width: `${Math.min(100, f.porcentaje)}%`, backgroundColor: f.color }}
              />
            </div>
          </div>
        ))}
      </div>
    </article>
  );
}
