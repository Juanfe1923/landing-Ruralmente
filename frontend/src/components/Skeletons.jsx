/**
 * Skeletons cálidos (`.skeleton-rural` de index.css: ruralShimmer
 * `#ece8df → #f7f5ef`). Imitan la forma exacta de cada superficie
 * mientras la primera carga está en curso; sin datos, solo siluetas.
 */

function Bloque({ className = '' }) {
  return <div aria-hidden="true" className={`skeleton-rural rounded-md ${className}`} />;
}

/** Tarjeta KPI: etiqueta + cifra + línea de contexto + mini-viz a la derecha. */
export function KpiSkeleton() {
  return (
    <article className="rounded-xl border border-line bg-surface px-5 py-4 shadow-card" aria-hidden="true">
      <div className="flex items-start justify-between gap-3">
        <div>
          <Bloque className="h-3 w-24" />
          <Bloque className="mt-3 h-8 w-20" />
        </div>
        <Bloque className="mt-1 h-6 w-16 shrink-0" />
      </div>
      <Bloque className="mt-3 h-3 w-32" />
    </article>
  );
}

export function KpiGridSkeleton() {
  return (
    <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4" role="status" aria-label="Cargando indicadores">
      {[0, 1, 2, 3].map((i) => (
        <KpiSkeleton key={i} />
      ))}
    </div>
  );
}

/** Filas etiqueta + barra fina (semáforo: 3, dimensiones: 5). */
export function BarsSkeleton({ rows = 3 }) {
  return (
    <div className="mt-5 space-y-4" aria-hidden="true">
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i}>
          <div className="mb-1.5 flex items-center justify-between">
            <Bloque className="h-3.5 w-32" />
            <Bloque className="h-3.5 w-10" />
          </div>
          <Bloque className="h-2 w-full rounded-full" />
        </div>
      ))}
    </div>
  );
}

/** Área de gráfica de 218px con eje inferior (evolución / territorio). */
export function ChartSkeleton() {
  return (
    <div className="mt-4" aria-hidden="true">
      <Bloque className="h-[218px] w-full rounded-lg" />
      <div className="mt-2.5 flex justify-between px-1">
        {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
          <Bloque key={i} className="h-3 w-6" />
        ))}
      </div>
    </div>
  );
}

/** Filas de tabla: una celda protagonista + celdas cortas por columna. */
export function TableRowsSkeleton({ rows = 4, cols = 5 }) {
  return Array.from({ length: rows }).map((_, r) => (
    <tr key={r} className="border-t border-line/70" aria-hidden="true">
      {Array.from({ length: cols }).map((_, c) => (
        <td key={c} className="px-5 py-3.5">
          <Bloque className={c === 0 ? 'h-3.5 w-24' : 'h-3.5 w-16'} />
        </td>
      ))}
    </tr>
  ));
}

/** KPI compacta de Acompañamiento (etiqueta + cifra). */
export function SupportKpiSkeleton() {
  return (
    <article className="rounded-xl border border-line bg-surface px-5 py-4 shadow-card" aria-hidden="true">
      <Bloque className="h-3 w-28" />
      <Bloque className="mt-2.5 h-7 w-24" />
    </article>
  );
}
