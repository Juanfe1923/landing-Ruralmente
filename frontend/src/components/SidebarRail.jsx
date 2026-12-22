import { LayoutGroup, motion } from 'framer-motion';
import {
  FileText,
  HeartHandshake,
  LayoutDashboard,
  MapPinned,
  Settings,
} from 'lucide-react';

/**
 * Rail lateral estrecho (`w-14`) de navegación por íconos.
 * En móvil se adapta a una barra horizontal compacta sin desbordar.
 */

const ITEMS = [
  { valor: 'general', label: 'Observatorio', icono: LayoutDashboard },
  { valor: 'acompanamiento', label: 'Acompañamiento', icono: HeartHandshake },
  { valor: 'mapa', label: 'Mapa / Sedes', icono: MapPinned },
  { valor: 'reportes', label: 'Reportes', icono: FileText },
  { valor: 'ajustes', label: 'Ajustes', icono: Settings },
];

export default function SidebarRail({ vista = 'general', onVistaChange }) {
  return (
    <LayoutGroup id="sidebar-rail">
      <aside
        aria-label="Navegación principal"
        className="flex shrink-0 flex-row items-center justify-around gap-1 border-b border-line bg-surface px-2 py-2 md:w-14 md:flex-col md:justify-start md:gap-2 md:border-b-0 md:border-r md:px-0 md:py-4"
      >
        {ITEMS.map((item) => {
          const Icono = item.icono;
          const activo = vista === item.valor;
          return (
            <button
              key={item.valor}
              type="button"
              title={item.label}
              aria-label={item.label}
              aria-current={activo ? 'page' : undefined}
              onClick={() => onVistaChange?.(item.valor)}
              className={`btn-tactile relative flex h-10 w-10 items-center justify-center rounded-xl transition-colors ${
                activo
                  ? 'text-white'
                  : 'text-ink-faint hover:bg-panel hover:text-forest'
              } ${item.valor === 'ajustes' ? 'md:mt-auto' : ''}`}
            >
              {activo && (
                <motion.span
                  layoutId="rail-active-pill"
                  transition={{ type: 'spring', stiffness: 460, damping: 34 }}
                  className="absolute inset-0 rounded-xl bg-forest shadow-card"
                  aria-hidden="true"
                />
              )}
              <Icono size={18} strokeWidth={1.9} className="relative z-10" aria-hidden="true" />
            </button>
          );
        })}
      </aside>
    </LayoutGroup>
  );
}
