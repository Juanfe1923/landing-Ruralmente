import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { CircleHelp } from 'lucide-react';

/**
 * Botón `?` discreto que abre un popover animado (scale + fade) con:
 * - `text`: explicación en lenguaje cotidiano, sin jerga técnica.
 * - `accion`: qué hacer si el indicador sube o baja (ejemplo práctico).
 * - `placement`: preferencia inicial 'top' | 'bottom'; se auto-ajusta.
 *
 * El recuadro se renderiza con createPortal en document.body y position
 * fixed (z-[9999]): así ninguna tarjeta con transform/overflow-hidden puede
 * recortarlo ni taparlo, porque ya no vive dentro de su stacking context.
 * La posición se calcula con getBoundingClientRect() del botón y se
 * recalcula al abrir, al hacer scroll y al redimensionar. Se mantiene dentro
 * del viewport: si no cabe a la derecha se alinea a la izquierda y si no
 * cabe abajo se abre arriba.
 */

const MARGEN = 8; // separación mínima con los bordes del viewport
const ESPACIO = 8; // separación entre botón y tooltip
const ANCHO_MAX = 208; // w-52

export default function InfoPopover({
  text,
  accion,
  label = 'Saber qué significa este dato',
  placement = 'top',
}) {
  const [abierto, setAbierto] = useState(false);
  const [posicion, setPosicion] = useState(null);
  const buttonRef = useRef(null);
  const tooltipRef = useRef(null);
  const wrapperRef = useRef(null);
  const id = useId();

  const calcularPosicion = useCallback(() => {
    const boton = buttonRef.current;
    if (!boton) return;

    const r = boton.getBoundingClientRect();
    const ancho = Math.min(ANCHO_MAX, window.innerWidth - MARGEN * 2);
    const alto = tooltipRef.current?.offsetHeight || 72;

    // Horizontal: centrado en el botón, acotado a ambos lados de la pantalla.
    let left = r.left + r.width / 2 - ancho / 2;
    left = Math.max(MARGEN, Math.min(left, window.innerWidth - ancho - MARGEN));

    // Vertical: respeta la preferencia y hace flip si no cabe.
    const espacioAbajo = window.innerHeight - r.bottom - ESPACIO - MARGEN;
    const espacioArriba = r.top - ESPACIO - MARGEN;
    const cabeAbajo = espacioAbajo >= alto;
    const cabeArriba = espacioArriba >= alto;

    let arriba;
    if (placement === 'bottom') {
      arriba = !cabeAbajo && (cabeArriba || espacioArriba > espacioAbajo);
    } else {
      arriba = cabeArriba || (!cabeAbajo && espacioArriba >= espacioAbajo);
    }

    let top = arriba ? r.top - alto - ESPACIO : r.bottom + ESPACIO;
    top = Math.max(MARGEN, Math.min(top, window.innerHeight - alto - MARGEN));

    setPosicion({ top, left, ancho, arriba });
  }, [placement]);

  // Calcula al abrir (ya con el tooltip montado) y reacciona a scroll/resize.
  useLayoutEffect(() => {
    if (!abierto) return undefined;
    calcularPosicion();
    const actualizar = () => calcularPosicion();
    window.addEventListener('resize', actualizar);
    window.addEventListener('scroll', actualizar, true);
    return () => {
      window.removeEventListener('resize', actualizar);
      window.removeEventListener('scroll', actualizar, true);
    };
  }, [abierto, calcularPosicion]);

  // Cierra con Escape.
  useEffect(() => {
    if (!abierto) return undefined;
    const alPulsar = (e) => {
      if (e.key === 'Escape') setAbierto(false);
    };
    window.addEventListener('keydown', alPulsar);
    return () => window.removeEventListener('keydown', alPulsar);
  }, [abierto]);

  // Cierra al tocar/click fuera (el tooltip vive en un portal, fuera del span).
  useEffect(() => {
    if (!abierto) return undefined;
    const alTocar = (e) => {
      if (wrapperRef.current?.contains(e.target)) return;
      if (tooltipRef.current?.contains(e.target)) return;
      setAbierto(false);
    };
    document.addEventListener('pointerdown', alTocar);
    return () => document.removeEventListener('pointerdown', alTocar);
  }, [abierto]);

  return (
    <span
      ref={wrapperRef}
      className="relative inline-flex"
      onMouseEnter={() => setAbierto(true)}
      onMouseLeave={() => setAbierto(false)}
    >
      <button
        ref={buttonRef}
        type="button"
        aria-label={label}
        aria-describedby={id}
        aria-expanded={abierto}
        onClick={() => setAbierto(true)}
        onFocus={() => setAbierto(true)}
        onBlur={() => setAbierto(false)}
        className="inline-flex h-4 w-4 items-center justify-center rounded-full text-[10px] font-bold text-ink-faint transition-colors duration-150 hover:text-sage focus:outline-none focus-visible:ring-2 focus-visible:ring-sage/40"
      >
        <CircleHelp size={13} strokeWidth={1.75} aria-hidden="true" />
      </button>

      {createPortal(
        <AnimatePresence>
          {abierto && (
            <motion.span
              ref={tooltipRef}
              id={id}
              role="tooltip"
              initial={{ opacity: 0, scale: 0.94, y: posicion?.arriba === false ? -4 : 4 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96 }}
              transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
              style={{
                position: 'fixed',
                top: posicion?.top ?? 0,
                left: posicion?.left ?? 0,
                width: posicion?.ancho ?? ANCHO_MAX,
                visibility: posicion ? 'visible' : 'hidden',
              }}
              className="pointer-events-none z-[9999] rounded-lg border border-line bg-panel px-3 py-2 text-left font-normal leading-snug text-ink shadow-modal"
            >
              <span className="block text-[11.5px]">{text}</span>
              {accion && (
                <span className="mt-1.5 block text-[11.5px] text-ink-soft">{accion}</span>
              )}
            </motion.span>
          )}
        </AnimatePresence>,
        document.body
      )}
    </span>
  );
}
