/**
 * Dimensiones de salud mental evaluadas.
 * - Barra salvia `h-2` sobre pista; la fila respira al hover (panel suave,
 *   barra en bosque) para sentirse interactiva sin recargar.
 * - Pill de variación (delta) contra el periodo anterior de igual longitud,
 *   calculado en el backend con datos reales; sin dato previo: "—".
 * Sin datos: barra en 0, "Sin datos" y delta "—".
 */
const ETIQUETAS = [
  { clave: 'carga_mental', label: 'Carga mental y estrés laboral' },
  { clave: 'agotamiento', label: 'Agotamiento físico y emocional' },
  { clave: 'descanso', label: 'Calidad de descanso y sueño' },
  { clave: 'clima_apoyo', label: 'Clima y apoyo entre compañeros' },
  { clave: 'motivacion', label: 'Motivación y sentido de propósito' },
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

export default function DimensionsCard({ dimensiones = [] }) {
  const filas = ETIQUETAS.map((base) => {
    const dato = dimensiones.find((d) => d.clave === base.clave);
    return {
      ...base,
      valor: dato ? dato.valor : null,
      delta: dato ? (dato.delta ?? null) : null,
    };
  });

  return (
    <article className="rounded-xl border border-line bg-surface p-5 shadow-card transition-shadow duration-200 hover:shadow-lift">
      <h2 className="text-[13px] font-semibold tracking-wide text-ink">
        Dimensiones de salud mental evaluadas
      </h2>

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
                <span className="text-[13.5px] font-medium text-ink">{f.label}</span>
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
                      <strong className="font-semibold text-ink">
                        {Number(f.valor).toLocaleString('es-CO', { maximumFractionDigits: 1 })}
                      </strong>
                    )}
                  </span>
                </span>
              </div>
              <div
                className="h-2 overflow-hidden rounded-full bg-track"
                role="progressbar"
                aria-valuenow={Math.round(ancho)}
                aria-valuemin="0"
                aria-valuemax="100"
                aria-label={f.label}
              >
                <div
                  className="bar-fill h-full rounded-full bg-sage transition-colors duration-150 group-hover:bg-forest"
                  style={{ width: `${ancho}%` }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </article>
  );
}
