/**
 * Pie institucional + selector discreto de ritmo ambiental.
 * "Normal" deja corriendo las animaciones continuas extra (capas del
 * hero, barridos, pulsos); "Calmo" las pausa vía la clase `ritmo-calmo`
 * en la raíz (sin tocar el bloque de accesibilidad reduced-motion).
 */
const RITMOS = [
  { valor: 'normal', label: 'Normal' },
  { valor: 'calmo', label: 'Calmo' },
];

export default function Footer({ ritmo = 'normal', onRitmoChange }) {
  return (
    <footer className="mt-10 border-t border-line pb-8 pt-5">
      <p className="text-center text-[12.5px] leading-relaxed text-ink-faint">
        Grupo Ruralmente S.A.S. BIC · Escuchar · Cuidar · Transformar · Herramienta de apoyo
        psicosocial, no reemplaza atención médica.
      </p>
      {onRitmoChange && (
        <div className="mt-3 flex items-center justify-center gap-2">
          <span className="text-[11px] font-medium text-ink-faint">Ritmo</span>
          <span className="inline-flex rounded-full border border-line bg-surface p-0.5">
            {RITMOS.map((r) => {
              const activo = ritmo === r.valor;
              return (
                <button
                  key={r.valor}
                  type="button"
                  aria-pressed={activo}
                  onClick={() => onRitmoChange(r.valor)}
                  className={`btn-tactile rounded-full px-2.5 py-1 text-[11px] font-medium transition-colors duration-150 ${
                    activo
                      ? 'bg-sage-tint text-forest'
                      : 'text-ink-faint hover:text-ink'
                  }`}
                >
                  {r.label}
                </button>
              );
            })}
          </span>
        </div>
      )}
    </footer>
  );
}
