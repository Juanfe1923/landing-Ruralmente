import { useId, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { CircleHelp } from 'lucide-react';

/**
 * Botón `?` discreto que abre un popover animado (scale + fade) con:
 * - `text`: explicación en lenguaje cotidiano, sin jerga técnica.
 * - `accion`: qué hacer si el indicador sube o baja (ejemplo práctico).
 * - `placement`: 'top' (por defecto) o 'bottom' cuando el borde superior
 *   del contenedor podría recortarlo.
 * z-50 para quedar por encima de tarjetas y tablas.
 * Se abre al hover, foco o tap; se cierra al salir, perder foco o tap.
 */
export default function InfoPopover({
  text,
  accion,
  label = 'Saber qué significa este dato',
  placement = 'top',
}) {
  const esAbajo = placement === 'bottom';
  const [abierto, setAbierto] = useState(false);
  const id = useId();

  return (
    <span
      className="relative inline-flex"
      onMouseEnter={() => setAbierto(true)}
      onMouseLeave={() => setAbierto(false)}
    >
      <button
        type="button"
        aria-label={label}
        aria-describedby={id}
        aria-expanded={abierto}
        onClick={() => setAbierto((v) => !v)}
        onFocus={() => setAbierto(true)}
        onBlur={() => setAbierto(false)}
        className="inline-flex h-4 w-4 items-center justify-center rounded-full text-[10px] font-bold text-ink-faint transition-colors duration-150 hover:text-forest focus:outline-none focus-visible:ring-2 focus-visible:ring-sage/40"
      >
        <CircleHelp size={13} strokeWidth={1.75} aria-hidden="true" />
      </button>
      <AnimatePresence>
        {abierto && (
          <motion.span
            id={id}
            role="tooltip"
            initial={{ opacity: 0, scale: 0.94, y: 4 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 2 }}
            transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
            className={`pointer-events-none absolute left-1/2 z-50 w-52 -translate-x-1/2 rounded-lg bg-ink px-3 py-2 text-left font-normal leading-snug text-canvas shadow-modal ${
              esAbajo ? 'top-full mt-2' : 'bottom-full mb-2'
            }`}
          >
            <span className="block text-[11.5px]">{text}</span>
            {accion && (
              <span className="mt-1.5 block text-[11.5px] text-canvas/75">{accion}</span>
            )}
          </motion.span>
        )}
      </AnimatePresence>
    </span>
  );
}
