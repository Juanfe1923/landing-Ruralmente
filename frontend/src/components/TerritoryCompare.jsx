import { MapPin } from 'lucide-react';

/**
 * Comparativa por sede o territorio como dot-plot horizontal.
 * Por sede se grafica el rango real mínimo–máximo del índice (segmento
 * ocre) y el promedio (punto destacado), con tooltip nativo al hover.
 * Sin datos en la API: panel de lectura con relieve topográfico sutil,
 * icono fino y la línea punteada de escala sin puntos inventados:
 * "0 sedes con evaluaciones".
 */
export default function TerritoryCompare({ comparativa = [] }) {
  const hayDatos = comparativa.length > 0;

  return (
    <article className="rounded-xl border border-line bg-surface p-5 shadow-card transition-shadow duration-200 hover:shadow-lift">
      <h2 className="text-[13px] font-semibold tracking-wide text-ink">
        Comparativa de bienestar por sede o territorio
      </h2>

      {hayDatos ? (
        <div className="mt-4 max-h-[230px] space-y-1 overflow-y-auto pr-1">
          {comparativa.map((s) => {
            const valor = s.valor === null || s.valor === undefined ? null : Number(s.valor);
            const minimo =
              s.minimo === null || s.minimo === undefined ? valor : Number(s.minimo);
            const maximo =
              s.maximo === null || s.maximo === undefined ? valor : Number(s.maximo);
            const pct = (n) => `${Math.max(0, Math.min(100, n ?? 0))}%`;
            const tooltip = `${s.sede}: promedio ${valor ?? '—'} · rango ${
              minimo ?? '—'
            }–${maximo ?? '—'} · ${s.cantidad} ${s.cantidad === 1 ? 'persona' : 'personas'}`;
            return (
              <div
                key={s.sede}
                className="group -mx-2 rounded-lg px-2 py-2 transition-colors duration-150 hover:bg-panel/70"
                title={tooltip}
              >
                <div className="mb-1.5 flex items-baseline justify-between gap-3">
                  <span className="text-[13.5px] font-medium text-ink">{s.sede}</span>
                  <span className="text-[13px] tabular-nums text-ink-faint">
                    <strong className="font-semibold text-ink">{valor ?? '—'}</strong> / 100 ·{' '}
                    {s.cantidad} {s.cantidad === 1 ? 'persona' : 'personas'}
                  </span>
                </div>
                {/* Eje 0–100 con rango min–max y punto de promedio */}
                <div
                  className="relative h-4"
                  role="img"
                  aria-label={tooltip}
                >
                  <div className="absolute inset-x-0 top-1/2 h-1 -translate-y-1/2 rounded-full bg-track" />
                  {minimo !== null && maximo !== null && maximo > minimo && (
                    <div
                      className="absolute top-1/2 h-[5px] -translate-y-1/2 rounded-full bg-ochre/35"
                      style={{ left: pct(minimo), width: `${Math.max(0, (maximo ?? 0) - (minimo ?? 0))}%` }}
                    />
                  )}
                  {valor !== null && (
                    <span
                      aria-hidden="true"
                      className="absolute top-1/2 h-[11px] w-[11px] -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-surface bg-ochre shadow-card transition-transform duration-150 group-hover:scale-125"
                      style={{ left: pct(valor) }}
                    />
                  )}
                </div>
              </div>
            );
          })}
          <div className="flex justify-between px-2 pt-1 text-[10.5px] tabular-nums text-ink-faint">
            <span>0</span>
            <span>50</span>
            <span>100</span>
          </div>
        </div>
      ) : (
        <div className="relative mt-5 flex h-[218px] flex-col items-center justify-center gap-2.5 overflow-hidden rounded-lg border border-line bg-panel">
          <div
            aria-hidden="true"
            className="topo-pattern-dark pointer-events-none absolute inset-0 opacity-[0.05]"
          />
          <div className="relative flex flex-col items-center gap-2.5 px-4">
            <MapPin size={22} strokeWidth={1.25} className="text-ink-faint" aria-hidden="true" />
            <p className="text-center text-[13.5px] font-medium text-ink-soft">
              0 sedes con evaluaciones
            </p>
            {/* Escala vacía: línea de eje punteada, ningún punto inventado */}
            <div aria-hidden="true" className="mt-1 flex w-44 items-center justify-between">
              <span className="h-px flex-1 border-t border-dashed border-ink-faint/40" />
              <span className="px-2 text-[10.5px] tabular-nums text-ink-faint">0 — 100</span>
              <span className="h-px flex-1 border-t border-dashed border-ink-faint/40" />
            </div>
          </div>
        </div>
      )}
    </article>
  );
}
