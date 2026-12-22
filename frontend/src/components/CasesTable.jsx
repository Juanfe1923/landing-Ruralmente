import { ClipboardList, Search } from 'lucide-react';
import { TableRowsSkeleton } from './Skeletons.jsx';
import TextReveal from './TextReveal.jsx';

/**
 * Tabla inferior: seguimiento de casos y rutas de cuidado (anonimizado).
 * Encabezados ligeros con hairline inferior, filas con aire y hover suave,
 * badges compactos del semáforo desaturado. La búsqueda filtra en el
 * servidor (parámetro q). Sin casos: "0 casos para mostrar" con icono fino.
 */
function claseNivel(nivel) {
  const n = String(nivel || '').toLowerCase();
  if (n.includes('critico') || n.includes('crítico') || n.includes('alto'))
    return 'border-alert-line bg-alert-bg text-alert-fg';
  if (n.includes('medio') || n.includes('prevent'))
    return 'border-warn-line bg-warn-bg text-warn-fg';
  if (n.includes('bajo') || n.includes('estable'))
    return 'border-ok-line bg-ok-bg text-ok-fg';
  return 'border-line bg-canvas text-ink-soft';
}

/** Rail lateral por nivel de riesgo (escaneo rápido, sin saturar). */
function claseRailNivel(nivel) {
  const n = String(nivel || '').toLowerCase();
  if (n.includes('critico') || n.includes('crítico') || n.includes('alto')) return 'bg-alert-fg';
  if (n.includes('medio') || n.includes('prevent')) return 'bg-warn-fg';
  if (n.includes('bajo') || n.includes('estable')) return 'bg-ok-fg';
  return 'bg-line';
}

export default function CasesTable({ casos = [], q, onQChange, loading = false }) {
  return (
    <article className="mt-4 overflow-hidden rounded-xl border border-line bg-surface shadow-card">
      <div className="flex flex-wrap items-center justify-between gap-3 px-5 pb-3 pt-5">
        <TextReveal replayKey={casos.length}>
          <h2 className="text-[13px] font-semibold tracking-wide text-ink">
            Seguimiento de casos y rutas de cuidado{' '}
            <span className="font-normal text-ink-faint">(Anonimizado)</span>
          </h2>
        </TextReveal>
        <label className="relative">
          <span className="sr-only">Buscar código o sede</span>
          <Search
            size={15}
            strokeWidth={1.75}
            className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-ink-faint"
            aria-hidden="true"
          />
          <input
            type="search"
            value={q}
            onChange={(e) => onQChange(e.target.value)}
            placeholder="Buscar código o sede..."
            className="h-9 w-[240px] rounded-lg border border-line bg-surface pl-8 pr-3 text-[13.5px] text-ink outline-none transition-all duration-150 placeholder:text-ink-faint focus:border-sage focus:ring-2 focus:ring-sage/20"
          />
        </label>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[760px] border-t border-line text-left">
          <thead>
            <tr className="text-[11px] uppercase tracking-wider text-ink-faint">
              <th scope="col" className="px-5 py-2.5 font-semibold">Código anónimo</th>
              <th scope="col" className="px-5 py-2.5 font-semibold">Sede / Territorio</th>
              <th scope="col" className="px-5 py-2.5 font-semibold">Dimensión principal</th>
              <th scope="col" className="px-5 py-2.5 font-semibold">Nivel de riesgo</th>
              <th scope="col" className="px-5 py-2.5 font-semibold">Ruta de cuidado</th>
            </tr>
          </thead>
          <tbody className="border-t border-line">
            {loading ? (
              <TableRowsSkeleton rows={4} cols={5} />
            ) : casos.length === 0 ? (
              <tr>
                <td colSpan="5" className="px-5 py-12">
                  <div className="flex flex-col items-center gap-2.5">
                    <ClipboardList
                      size={22}
                      strokeWidth={1.25}
                      className="text-ink-faint"
                      aria-hidden="true"
                    />
                    <p className="text-center text-[13.5px] font-medium text-ink-soft">
                      0 casos para mostrar
                    </p>
                    <p className="max-w-[360px] text-center text-[12.5px] leading-relaxed text-ink-faint">
                      Cuando el equipo registre rutas de cuidado, aparecerán en esta lista para hacerles
                      seguimiento.
                    </p>
                  </div>
                </td>
              </tr>
            ) : (
              casos.map((c, i) => (
                <tr
                  key={`${c.codigo_anonimo}-${i}`}
                  className="border-t border-line/70 text-[13.5px] text-ink transition-colors duration-150 hover:bg-canvas/70"
                >
                  <td className="relative px-5 py-3.5 font-semibold tabular-nums">
                    <span
                      aria-hidden="true"
                      className={`absolute inset-y-0 left-0 w-[3px] ${claseRailNivel(c.nivel_riesgo)}`}
                    />
                    {c.codigo_anonimo}
                  </td>
                  <td className="px-5 py-3.5">{c.sede || '—'}</td>
                  <td className="px-5 py-3.5">{c.dimension_principal || '—'}</td>
                  <td className="px-5 py-3.5">
                    {c.nivel_riesgo ? (
                      <span
                        className={`inline-flex rounded-full border px-2 py-0.5 text-[11.5px] font-semibold ${claseNivel(
                          c.nivel_riesgo
                        )}`}
                      >
                        {c.nivel_riesgo}
                      </span>
                    ) : (
                      '—'
                    )}
                  </td>
                  <td className="px-5 py-3.5">{c.ruta_cuidado || '—'}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </article>
  );
}
