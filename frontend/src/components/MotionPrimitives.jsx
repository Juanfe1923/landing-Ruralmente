import { motion, MotionConfig } from 'framer-motion';

/**
 * Primitivas de movimiento del Observatorio.
 * - `MotionProvider`: envuelve la app en MotionConfig reducedMotion="user"
 *   (con reduced-motion del sistema, framer-motion salta los transforms).
 * - `ViewTransition`: cambio de vista con fade + blur + desplazamiento.
 * - `StaggerGrid`/`StaggerItem`: entrada en cascada rápida (65ms).
 * - `ModalMotion`: backdrop fade 180ms + panel spring (scale 0.94→1).
 */

export function MotionProvider({ children }) {
  return <MotionConfig reducedMotion="user">{children}</MotionConfig>;
}

export function ViewTransition({ viewKey, children }) {
  return (
    <motion.div
      key={viewKey}
      initial={{ opacity: 0, y: 14, filter: 'blur(4px)' }}
      animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
      exit={{ opacity: 0, y: -10, filter: 'blur(3px)' }}
      transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
    >
      {children}
    </motion.div>
  );
}

const gridVariants = {
  hidden: {},
  show: {
    transition: { staggerChildren: 0.065 },
  },
};

const itemVariants = {
  hidden: { opacity: 0, y: 18 },
  show: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.36, ease: [0.22, 1, 0.36, 1] },
  },
};

export function StaggerGrid({ children, className = '', as = 'div', ...props }) {
  const Component = as === 'section' ? motion.section : motion.div;
  return (
    <Component
      className={className}
      variants={gridVariants}
      initial="hidden"
      animate="show"
      {...props}
    >
      {children}
    </Component>
  );
}

export function StaggerItem({ children, className = '' }) {
  return (
    <motion.div className={className} variants={itemVariants}>
      {children}
    </motion.div>
  );
}

/**
 * Envoltura de modal reutilizable: backdrop con fade (180ms) y panel con
 * spring (stiffness 380, damping 28) desde scale 0.94 / y 12.
 * Debe montarse dentro de un <AnimatePresence> para animar la salida.
 */
export function ModalMotion({ children, onClose, panelClassName = '', labelledBy }) {
  return (
    <motion.div
      className="fixed inset-0 z-50 flex items-end justify-center bg-ink/40 p-0 backdrop-blur-[2px] sm:items-center sm:p-4"
      role="presentation"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.18, ease: 'easeOut' }}
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose?.();
      }}
    >
      <motion.div
        role="dialog"
        aria-modal="true"
        aria-labelledby={labelledBy}
        className={`max-h-[92vh] w-full overflow-y-auto rounded-t-2xl border border-line bg-surface shadow-modal sm:rounded-2xl ${panelClassName}`}
        initial={{ opacity: 0, scale: 0.94, y: 12 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.94, y: 8 }}
        transition={{ type: 'spring', stiffness: 380, damping: 28 }}
      >
        {children}
      </motion.div>
    </motion.div>
  );
}

export default MotionProvider;
