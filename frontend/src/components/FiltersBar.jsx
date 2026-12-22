import { Download, HeartHandshake, X } from 'lucide-react';

/**
 * Sub-barra de estado y acción:
 * - Izquierda: chips de estado (Todos, Estable, Preventivo, Prioritario) con
 *   conteos reales + selector compacto de periodo.
 * - Derecha: botón principal verde bosque (Exportar PDF) y acceso rápido.
 */

const PERIODOS = [
  { valor: '7d', corto: '7D', label: 'Últimos 7 días' },
  { valor: '30d', corto: '30D', label: 'Últimos 30 días' },
  { valor: '90d', corto: '90D', label: 'Últimos 90 días' },
  { valor: '12m', corto: '12M', label: 'Último año' },
];

const ESTADOS = [
  {
    valor: 'todos',
    label: 'Todos',
    dot: '#163322',
    activeClass: 'border-forest bg-forest text-white',
  },
  {
    valor: 'estable',
    label: 'Estable',
    dot: '#2E7D32',
    activeClass: 'border-ok-line bg-ok-bg text-ok-fg',
  },
  {
    valor: 'seguimiento_preventivo',
    label: 'Preventivo',
    dot: '#D98A1C',
    activeClass: 'border-warn-line bg-warn-bg text-warn-fg',
  },
  {
    valor: 'atencion_prioritaria',
    label: 'Prioritario',
    dot: '#C62828',
    activeClass: 'border-alert-line bg-alert-bg text-alert-fg',
  },
];

export default function FiltersBar({
  periodo = '30d',
  onPeriodoChange,
  sede = 'todas',
  onSedeChange,
  sedes = [],
  estadoEmocional = 'todos',
  onEstadoChange,
  distribucion = [],
  onExport,
  exporting = false,
  onOpenSupport,
}) {
  const conteo = Object.fromEntries(
    (distribucion || []).map((d) => [d.clave, Number(d.cantidad) || 0])
  );
  const total = Object.values(conteo).reduce((acc, n) => acc + n, 0);
  const numero = (valor) => (valor === 'todos' ? total : conteo[valor] || 0);
  const hayFiltros = sede !== 'todas' || estadoEmocional !== 'todos' || periodo !== '30d';

  return (
    <section
      aria-label="Filtros y acciones del observatorio"
      className="flex flex-wrap items-center justify-between gap-2.5 border-b border-line bg-surface/70 px-3 py-2.5 sm:px-5"
    >
      {/* Chips de estado + periodo */}
      <div className="no-scrollbar flex min-w-0 flex-1 items-center gap-2 overflow-x-auto pb-0.5 sm:pb-0">
        <div
          className="flex shrink-0 items-center gap-1.5"
          role="group"
          aria-label="Filtrar por estado emocional"
        >
          {ESTADOS.map((e) => {
            const activo = estadoEmocional === e.valor;
            const n = numero(e.valor);
            return (
              <button
                key={e.valor}
                type="button"
                aria-pressed={activo}
                onClick={() => onEstadoChange?.(e.valor)}
                className={`btn-tactile inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 text-[11px] font-semibold tabular-nums transition-all ${
                  activo
                    ? e.activeClass
                    : 'border-line bg-surface text-ink-soft hover:border-sage/35 hover:text-ink'
                }`}
              >
                <span
                  aria-hidden="true"
                  className="h-1.5 w-1.5 shrink-0 rounded-full"
                  style={{
                    backgroundColor: activo && e.valor === 'todos' ? '#4CAF50' : e.dot,
                  }}
                />
                <span>{e.label}</span>
                <span
                  className={`text-[10.5px] font-medium ${
                    activo ? 'opacity-90' : 'text-ink-faint'
                  }`}
                >
                  {n}
                </span>
              </button>
            );
          })}
        </div>

        <span aria-hidden="true" className="hidden h-5 w-px shrink-0 bg-line sm:block" />

        {/* Periodo compacto */}
        <div
          className="inline-flex shrink-0 items-center rounded-full border border-line bg-panel p-0.5"
          role="group"
          aria-label="Periodo de lectura"
        >
          {PERIODOS.map((p) => {
            const activo = periodo === p.valor;
            return (
              <button
                key={p.valor}
                type="button"
                title={p.label}
                aria-pressed={activo}
                onClick={() => onPeriodoChange?.(p.valor)}
                className={`btn-tactile rounded-full px-2.5 py-1 text-[10.5px] font-semibold tabular-nums transition-colors ${
                  activo
                    ? 'bg-surface text-forest shadow-card'
                    : 'text-ink-faint hover:text-ink-soft'
                }`}
              >
                {p.corto}
              </button>
            );
          })}
        </div>

        {/* Selector de sede en móvil (en desktop vive en el TopBar) */}
        {sedes.length > 0 && (
          <select
            value={sede}
            onChange={(e) => onSedeChange?.(e.target.value)}
            aria-label="Sede o territorio"
            className="shrink-0 rounded-full border border-line bg-surface px-2.5 py-1 text-[11px] font-medium text-ink outline-none sm:hidden"
          >
            <option value="todas">Todas</option>
            {sedes.map((s) => (
              <option key={s.id} value={s.id}>
                {s.nombre}
              </option>
            ))}
          </select>
        )}

        {hayFiltros && (
          <button
            type="button"
            onClick={() => {
              onPeriodoChange?.('30d');
              onSedeChange?.('todas');
              onEstadoChange?.('todos');
            }}
            className="btn-tactile inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-1 text-[10.5px] font-medium text-ink-faint hover:bg-panel hover:text-ink"
          >
            <X size={11} strokeWidth={2.2} aria-hidden="true" />
            Limpiar
          </button>
        )}
      </div>

      {/* Acciones derecha */}
      <div className="flex shrink-0 items-center gap-2">
        {onOpenSupport && (
          <button
            type="button"
            onClick={onOpenSupport}
            className="btn-tactile hidden items-center gap-1.5 rounded-xl border border-line bg-surface px-3 py-1.5 text-[11.5px] font-semibold text-forest hover:border-sage/40 hover:bg-sage-tint lg:inline-flex"
          >
            <HeartHandshake size={13} strokeWidth={2} aria-hidden="true" />
            Acompañamiento
          </button>
        )}
        <button
          type="button"
          onClick={onExport}
          disabled={exporting}
          aria-label={exporting ? 'Generando PDF' : 'Exportar PDF'}
          className="btn-tactile inline-flex items-center gap-1.5 rounded-xl bg-forest px-3.5 py-1.5 text-[11.5px] font-semibold text-white shadow-card hover:bg-forest-hover hover:shadow-lift disabled:cursor-not-allowed disabled:opacity-60"
        >
          <Download size={13} strokeWidth={2.1} aria-hidden="true" />
          <span>{exporting ? 'Generando…' : 'Exportar PDF'}</span>
        </button>
      </div>
    </section>
  );
}
