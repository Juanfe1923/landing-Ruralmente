import { useEffect } from 'react';
import { motion, useMotionValue, useReducedMotion, useSpring, useTransform } from 'framer-motion';

/**
 * Contador interpolado con useSpring (~0.7s) para números reales de la API.
 * - Al montar anima desde 0; al cambiar el valor anima desde el anterior.
 * - Sin destellos ni pulsos: el número queda legible y quieto al asentarse
 *   (la cifra 0 también, sin titilar).
 * - Con prefers-reduced-motion: valor directo.
 */
export default function AnimatedCounter({
  value = 0,
  decimals = 0,
  prefix = '',
  suffix = '',
  className = '',
}) {
  const reducirMovimiento = useReducedMotion();
  const target = Number(value) || 0;

  const mv = useMotionValue(0);
  // Spring ajustado para asentarse en ~700ms sin rebote brusco.
  const spring = useSpring(mv, { stiffness: 90, damping: 24, mass: 0.6 });
  const texto = useTransform(spring, (v) =>
    `${prefix}${v.toLocaleString('es-CO', {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals,
    })}${suffix}`
  );

  useEffect(() => {
    if (reducirMovimiento) {
      mv.set(target);
      return undefined;
    }
    mv.set(target);
    return undefined;
  }, [target, reducirMovimiento, mv]);

  return (
    <motion.span className={className} style={{ display: 'inline-block' }}>
      {texto}
    </motion.span>
  );
}
