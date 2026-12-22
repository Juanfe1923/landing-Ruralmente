/**
 * Pie institucional minimalista integrado dentro del contenedor redondeado.
 */
const RITMOS = [
  { valor: 'normal', label: 'Normal' },
  { valor: 'calmo', label: 'Calmo' },
];

export default function Footer({ ritmo = 'normal', onRitmoChange }) {
  return (
    <footer className="rounded-b-3xl border-t border-line bg-surface/65 px-4 py-3 sm:px-5">
      <div className="flex flex-wrap items-center justify-between gap-x-5 gap-y-2 text-[10px] font-medium text-ink-faint">
        <p className="max-w-[760px] leading-relaxed">
          Grupo Ruralmente S.A.S. BIC · Escuchar · Cuidar · Transformar · Herramienta de apoyo
          psicosocial, no reemplaza atención médica.
        </p>
        {onRitmoChange && (
          <div className="flex items-center gap-2">
            <span className="text-[9.5px] uppercase tracking-[0.06em]">Movimiento</span>
            <span className="inline-flex overflow-hidden rounded-full border border-line bg-panel p-0.5">
              {RITMOS.map((r) => {
                const activo = ritmo === r.valor;
                return (
                  <button
                    key={r.valor}
                    type="button"
                    aria-pressed={activo}
                    onClick={() => onRitmoChange(r.valor)}
                    className={`btn-tactile rounded-full px-2.5 py-0.5 text-[9.5px] font-semibold transition-colors ${
                      activo ? 'bg-surface text-forest shadow-card' : 'text-ink-faint hover:text-ink'
                    }`}
                  >
                    {r.label}
                  </button>
                );
              })}
            </span>
          </div>
        )}
      </div>
    </footer>
  );
}
