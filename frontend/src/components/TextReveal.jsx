import { motion } from 'framer-motion';

/**
 * Revelación de texto/titulares al entrar en viewport (una sola vez):
 * desplazamiento vertical corto + fade, 0.55s con ease [0.22,1,0.36,1].
 * - `delay`: permite escalonar etiquetas vecinas (35ms entre ellas).
 * - `replayKey`: al cambiar (datos/filtros nuevos), el bloque se remonta
 *   y la revelación se re-dispara suavemente sin bloquear la lectura.
 * Con reduced-motion del sistema (MotionConfig), no hay desplazamiento.
 */
export default function TextReveal({ children, className = '', delay = 0, replayKey }) {
  return (
    <motion.div
      key={replayKey}
      className={className}
      initial={{ opacity: 0, y: 18 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 'some' }}
      transition={{ duration: 0.55, delay, ease: [0.22, 1, 0.36, 1] }}
    >
      {children}
    </motion.div>
  );
}
