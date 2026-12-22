import { LayoutGroup, motion } from 'framer-motion';
import TextReveal from './TextReveal.jsx';
import TopBar from './TopBar.jsx';

/**
 * Header unificado y minimalista.
 * - Una sola barra superior `h-16` (lienzo traslúcido + blur + borde hairline)
 *   con marca Ruralmente, navegación principal como segmented control sobrio
 *   (Vista general / Acompañamiento Personalizado) y pill de estado.
 * - Debajo, el titular editorial del Observatorio en Fraunces (no fijo).
 */
const VISTAS = [
  { valor: 'general', label: 'Vista general' },
  { valor: 'acompanamiento', label: 'Acompañamiento Personalizado' },
];

export default function Header({ vista = 'general', onVistaChange, whatsappConnected = false }) {
  return (
    <>
      <header className="sticky top-0 z-40 border-b border-line bg-canvas/90 backdrop-blur-md">
        <div className="mx-auto flex min-h-16 w-full max-w-[1280px] flex-wrap items-center gap-x-5 gap-y-2 px-4 py-2 sm:px-6">
          {/* Marca */}
          <div className="flex items-center gap-2.5">
            <div
              aria-hidden="true"
              className="flex h-9 w-9 items-center justify-center rounded-lg bg-forest font-display text-[17px] font-semibold text-canvas"
            >
              R
            </div>
            <div className="leading-tight">
              <p className="font-display text-[16px] font-semibold tracking-[0.01em] text-ink">
                Ruralmente
              </p>
              <p className="text-[10.5px] font-medium tracking-wide text-ink-faint">
                GRUPO RURALMENTE S.A.S. BIC
              </p>
            </div>
          </div>

          {/* Navegación principal: segmented control sobrio */}
          {onVistaChange && (
            <LayoutGroup id="vistas-principales">
            <nav
              aria-label="Navegación principal"
              className="order-3 flex w-full rounded-lg bg-track p-1 sm:order-none sm:ml-2 sm:w-auto"
            >
              {VISTAS.map((v) => {
                const activo = vista === v.valor;
                return (
                  <button
                    key={v.valor}
                    type="button"
                    aria-current={activo ? 'page' : undefined}
                    onClick={() => onVistaChange(v.valor)}
                    className={`relative flex-1 rounded-md px-3.5 py-1.5 text-[13px] font-medium transition-colors duration-150 sm:flex-none ${
                      activo ? 'text-forest' : 'text-ink-soft hover:text-ink'
                    }`}
                  >
                    {activo && (
                      <motion.span
                        layoutId="headerTabPill"
                        transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                        className="absolute inset-0 rounded-md bg-surface shadow-sm"
                        aria-hidden="true"
                      />
                    )}
                    <span className="relative z-10">{v.label}</span>
                  </button>
                );
              })}
            </nav>
            </LayoutGroup>
          )}

          {/* Estado: equipo + pill discreto */}
          <div className="ml-auto flex items-center gap-4">
            <span className="hidden items-center gap-2 text-[12.5px] font-medium text-ink-soft md:inline-flex">
              <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-sage" />
              Equipo Psicosocial
            </span>
            <TopBar whatsappConnected={whatsappConnected} />
          </div>
        </div>
      </header>

      {/* Hero strip compacto: banda bosque con relieve topográfico sutil.
          Identidad, sin datos: nunca un bloque gigante. */}
      <div className="mx-auto w-full max-w-[1280px] px-4 sm:px-6">
        <div className="relative mt-6 overflow-hidden rounded-2xl bg-forest px-6 py-5 shadow-card">
          {/* Tres capas ambientales continuas, decorativas y sin interacción:
              halos orgánicos en contrafase + relieve topográfico en flujo
              horizontal, más el pulso de horizonte en el borde inferior. */}
          <div
            aria-hidden="true"
            className="aurora-halo-a ambient-anim pointer-events-none absolute -inset-x-8 -inset-y-6"
          />
          <div
            aria-hidden="true"
            className="aurora-halo-b ambient-anim pointer-events-none absolute -inset-x-8 -inset-y-6"
          />
          <div
            aria-hidden="true"
            className="topo-pattern-light topo-stream ambient-anim pointer-events-none absolute -inset-y-2 -left-[6%] w-[112%] opacity-[0.05]"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 h-px overflow-hidden bg-canvas/10"
          >
            <span className="horizon-pulse-line ambient-anim block h-full w-1/3 bg-gradient-to-r from-transparent via-ochre/80 to-transparent" />
          </div>
          <div className="relative flex flex-wrap items-end justify-between gap-x-8 gap-y-3">
            <div>
              <span aria-hidden="true" className="block h-[2px] w-7 bg-ochre" />
              <TextReveal>
                <h1 className="mt-3 font-display text-[27px] font-semibold leading-[1.15] text-canvas sm:text-[30px]">
                  Observatorio de Salud Mental y Bienestar
                </h1>
              </TextReveal>
              <TextReveal delay={0.08}>
                <p className="mt-1.5 text-[13px] text-canvas/70">
                  Grupo Ruralmente S.A.S. BIC · Escuchar · Cuidar · Transformar
                </p>
              </TextReveal>
            </div>
            <p className="hidden max-w-[240px] text-[12.5px] leading-relaxed text-canvas/60 md:block">
              Acompañamiento psicosocial con presencia en fincas, empresas y territorios.
            </p>
          </div>
        </div>
      </div>
    </>
  );
}
