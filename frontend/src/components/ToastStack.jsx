import { useCallback, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Check, Info, X } from 'lucide-react';

/**
 * Notificaciones flotantes abajo a la derecha (`ToastStack`):
 * entrada `x: 40 -> 0` con fade, auto-cierre a los 3.5s.
 * Uso: `const { toasts, push, dismiss } = useToasts()` y
 * `<ToastStack items={toasts} onDismiss={dismiss} />`.
 * Pensado para guardado de acompañamiento, exportación PDF y aviso 503.
 * Los cambios de filtro no disparan toast (feedback = barra de progreso
 * + atenuación de tarjetas, sin spam).
 */

const ESTILOS = {
  success: {
    clases: 'border-ok-line bg-ok-bg text-ok-fg',
    icono: <Check size={14} strokeWidth={2} aria-hidden="true" />,
    iconoClases: 'bg-ok-fg text-canvas',
  },
  warn: {
    clases: 'border-warn-line bg-warn-bg text-warn-fg',
    icono: <Info size={14} strokeWidth={2} aria-hidden="true" />,
    iconoClases: 'bg-warn-fg text-canvas',
  },
  error: {
    clases: 'border-alert-line bg-alert-bg text-alert-fg',
    icono: <Info size={14} strokeWidth={2} aria-hidden="true" />,
    iconoClases: 'bg-alert-fg text-canvas',
  },
};

export function useToasts() {
  const [toasts, setToasts] = useState([]);

  const dismiss = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const push = useCallback(
    (type, title, message) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
      setToasts((prev) => [...prev.slice(-2), { id, type, title, message }]);
      window.setTimeout(() => dismiss(id), 3500);
    },
    [dismiss]
  );

  return { toasts, push, dismiss };
}

export function ToastStack({ items, onDismiss }) {
  return (
    <div className="pointer-events-none fixed bottom-4 right-4 z-[70] flex w-[330px] max-w-[calc(100vw-2rem)] flex-col gap-2">
      <AnimatePresence>
        {items.map((t) => {
          const estilo = ESTILOS[t.type] || ESTILOS.success;
          return (
            <motion.div
              key={t.id}
              layout
              initial={{ opacity: 0, x: 40 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 24 }}
              transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
              role={t.type === 'error' ? 'alert' : 'status'}
              className={`pointer-events-auto flex items-start gap-2.5 rounded-xl border px-3.5 py-3 shadow-modal ${estilo.clases}`}
            >
              <span
                aria-hidden="true"
                className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full ${estilo.iconoClases}`}
              >
                {estilo.icono}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-[13px] font-semibold leading-tight">{t.title}</span>
                {t.message && (
                  <span className="mt-0.5 block text-[12.5px] leading-snug opacity-90">
                    {t.message}
                  </span>
                )}
              </span>
              <button
                type="button"
                aria-label="Cerrar notificación"
                onClick={() => onDismiss(t.id)}
                className="shrink-0 rounded-md p-0.5 opacity-70 transition-opacity duration-150 hover:opacity-100"
              >
                <X size={14} strokeWidth={1.75} aria-hidden="true" />
              </button>
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
}

export default ToastStack;
