/**
 * Skeletons compartidos con shimmer claro (`.skeleton` de index.css).
 * Solo siluetas: nunca datos.
 */

/** KPI compacta de Acompañamiento (etiqueta + cifra). */
export function SupportKpiSkeleton() {
  return (
    <div className="flex items-center gap-3 px-5 py-4" aria-hidden="true">
      <div className="skeleton h-9 w-9 rounded-lg" />
      <div className="min-w-0 flex-1 space-y-2">
        <div className="skeleton h-2.5 w-24" />
        <div className="skeleton h-6 w-12" />
      </div>
    </div>
  );
}

/** Filas de tabla: celda protagonista + celdas cortas por columna. */
export function TableRowsSkeleton({ rows = 4, cols = 5 }) {
  return Array.from({ length: rows }).map((_, r) => (
    <tr key={r} className="border-b border-line" aria-hidden="true">
      {Array.from({ length: cols }).map((_, c) => (
        <td key={c} className="px-4 py-3.5">
          <div className={`skeleton h-2.5 ${c === 0 ? 'w-24' : 'w-14'}`} />
        </td>
      ))}
    </tr>
  ));
}
