import { Download } from 'lucide-react';
import { LayoutGroup, motion } from 'framer-motion';

/**
 * Barra de acciones y filtros del Observatorio.
 * - Foco (Productividad / Comunidad) como segmented control sobrio sobre
 *   pista `#EDEBE4`, pestaña activa en blanco con sombra mínima.
 * - Botón ejecutivo de exportación: verde bosque `#1E3524`, texto papel.
 * - Selects y chips con transiciones de 150ms.
 */

const PERIODOS = [
  { valor: '7d', label: 'Últimos 7 días' },
  { valor: '30d', label: 'Últimos 30 días' },
  { valor: '90d', label: 'Últimos 90 días' },
  { valor: '12m', label: 'Último año' },
];

const ESTADOS = [
  { valor: 'todos', label: 'Todos' },
  { valor: 'estable', label: 'Estable' },
  { valor: 'seguimiento_preventivo', label: 'Seguimiento Preventivo' },
  { valor: 'atencion_prioritaria', label: 'Atención Prioritaria' },
];

const FOCOS = [
  { valor: 'productividad', label: 'Bienestar para la Productividad (Fincas y Empresas)' },
  { valor: 'comunidad', label: 'Desarrollo Rural Comunitario (Alcaldías y ONG)' },
];

const claseLabel = 'text-[11px] font-semibold uppercase tracking-wider text-ink-soft';
const claseSelect =
  'h-9 rounded-lg border border-line bg-surface px-2.5 text-[13.5px] font-medium text-ink outline-none transition-all duration-150 focus:border-sage focus:ring-2 focus:ring-sage/20';

export default function FiltersBar({
  foco,
  onFocoChange,
  periodo,
  onPeriodoChange,
  sede,
  onSedeChange,
  sedes = [],
  estadoEmocional,
  onEstadoChange,
  onExport,
  exporting = false,
}) {
  const claseChip = (activo) =>
    `rounded-full border px-3.5 py-1.5 text-[12.5px] font-medium transition-all duration-150 ${
      activo
        ? 'border-forest bg-forest text-canvas'
        : 'border-line bg-surface text-ink-soft hover:border-ink-faint hover:text-ink'
    }`;

  return (
    <section aria-label="Filtros del observatorio" className="mt-6">
      {/* Segmented de foco + acción de reporte */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <LayoutGroup id="foco-observatorio">
        <div
          className="flex max-w-full rounded-lg bg-track p-1"
          role="tablist"
          aria-label="Foco del observatorio"
        >
          {FOCOS.map((f) => {
            const activo = foco === f.valor;
            return (
              <button
                key={f.valor}
                type="button"
                role="tab"
                aria-selected={activo}
                onClick={() => onFocoChange(f.valor)}
                className={`relative rounded-md px-3.5 py-1.5 text-left text-[12.5px] font-medium leading-snug transition-colors duration-150 ${
                  activo ? 'text-forest' : 'text-ink-soft hover:text-ink'
                }`}
              >
                {activo && (
                  <motion.span
                    layoutId="filterTabPill"
                    transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                    className="absolute inset-0 rounded-md bg-surface shadow-sm"
                    aria-hidden="true"
                  />
                )}
                <span className="relative z-10">{f.label}</span>
              </button>
            );
          })}
        </div>
        </LayoutGroup>

        <button
          type="button"
          onClick={onExport}
          disabled={exporting}
          className="btn-tactile inline-flex items-center gap-2 rounded-lg bg-forest px-4 py-2.5 text-[13px] font-semibold text-canvas hover:-translate-y-px hover:bg-forest-hover hover:shadow-lift disabled:cursor-not-allowed disabled:opacity-60"
        >
          <Download size={15} strokeWidth={1.75} aria-hidden="true" />
          {exporting ? 'Generando PDF…' : 'Exportar reporte PDF'}
        </button>
      </div>

      {/* Filtros */}
      <div className="mt-3 flex flex-wrap items-end gap-x-5 gap-y-3 rounded-xl border border-line bg-panel px-4 py-3.5 shadow-card">
        <label className="flex flex-col gap-1.5">
          <span className={claseLabel}>Periodo</span>
          <select value={periodo} onChange={(e) => onPeriodoChange(e.target.value)} className={claseSelect}>
            {PERIODOS.map((p) => (
              <option key={p.valor} value={p.valor}>
                {p.label}
              </option>
            ))}
          </select>
        </label>

        <label className="flex min-w-[230px] flex-1 flex-col gap-1.5 sm:max-w-[320px]">
          <span className={claseLabel}>Sede o Territorio</span>
          <select value={sede} onChange={(e) => onSedeChange(e.target.value)} className={claseSelect}>
            <option value="todas">Todas las fincas y territorios</option>
            {sedes.map((s) => (
              <option key={s.id} value={s.id}>
                {s.nombre}
              </option>
            ))}
          </select>
        </label>

        <div className="flex flex-col gap-1.5">
          <span className={claseLabel}>Estado Emocional</span>
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Estado emocional">
            {ESTADOS.map((e) => (
              <button
                key={e.valor}
                type="button"
                aria-pressed={estadoEmocional === e.valor}
                className={claseChip(estadoEmocional === e.valor)}
                onClick={() => onEstadoChange(e.valor)}
              >
                {e.label}
              </button>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
