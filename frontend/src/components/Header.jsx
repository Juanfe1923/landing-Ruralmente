import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Bell, ChevronDown, HelpCircle, MapPin, Search, X } from 'lucide-react';
import logoUrl from '../img/logo/logo1.png';

/**
 * Barra superior compacta del Observatorio:
 * - Logo Ruralmente a la izquierda.
 * - Selectores de Foco y Sede al lado.
 * - Buscador central (conectado al estado real `q`).
 * - Notificaciones de estado (DB / WA), ayuda rápida y avatar a la derecha.
 */

const FOCOS = [
  { valor: 'productividad', label: 'Productividad' },
  { valor: 'comunidad', label: 'Comunidad' },
];

export default function Header({
  vista = 'general',
  onVistaChange,
  foco = 'productividad',
  onFocoChange,
  sede = 'todas',
  onSedeChange,
  sedes = [],
  q = '',
  onQChange,
  whatsappConnected = false,
  dbConnected = false,
}) {
  const [menuAbierto, setMenuAbierto] = useState(null); // 'notif' | 'help' | null
  const accionesRef = useRef(null);

  useEffect(() => {
    if (!menuAbierto) return undefined;
    const cerrarClick = (e) => {
      if (accionesRef.current && !accionesRef.current.contains(e.target)) {
        setMenuAbierto(null);
      }
    };
    const cerrarEsc = (e) => {
      if (e.key === 'Escape') setMenuAbierto(null);
    };
    document.addEventListener('pointerdown', cerrarClick);
    window.addEventListener('keydown', cerrarEsc);
    return () => {
      document.removeEventListener('pointerdown', cerrarClick);
      window.removeEventListener('keydown', cerrarEsc);
    };
  }, [menuAbierto]);

  const alertaOffline = !dbConnected || !whatsappConnected;

  return (
    <header className="sticky top-0 z-40 rounded-t-3xl border-b border-line bg-surface/95 px-3 py-2.5 backdrop-blur-md sm:px-5">
      <div className="flex flex-wrap items-center gap-2 sm:flex-nowrap sm:gap-3">
        {/* Marca */}
        <button
          type="button"
          onClick={() => onVistaChange?.('general')}
          aria-label="Ir al observatorio Ruralmente"
          className="btn-tactile flex shrink-0 items-center rounded-xl pr-1 focus-visible:ring-2 focus-visible:ring-field/40"
        >
          <img
            src={logoUrl}
            alt="Ruralmente"
            className="h-7 w-auto object-contain sm:h-8"
          />
        </button>

        <span aria-hidden="true" className="hidden h-6 w-px shrink-0 bg-line sm:block" />

        {/* Selectores de foco y sede */}
        <div className="flex min-w-0 shrink-0 items-center gap-1.5">
          <label className="relative flex items-center rounded-xl border border-line bg-panel px-2.5 py-1.5 transition-colors focus-within:border-sage focus-within:bg-surface">
            <span className="sr-only">Foco del observatorio</span>
            <select
              value={foco}
              onChange={(e) => onFocoChange?.(e.target.value)}
              className="cursor-pointer appearance-none bg-transparent pr-4 text-[11.5px] font-semibold text-forest outline-none"
            >
              {FOCOS.map((f) => (
                <option key={f.valor} value={f.valor}>
                  {f.label}
                </option>
              ))}
            </select>
            <ChevronDown
              size={12}
              strokeWidth={2.2}
              aria-hidden="true"
              className="pointer-events-none absolute right-2 text-ink-faint"
            />
          </label>

          <label className="relative hidden items-center rounded-xl border border-line bg-surface px-2.5 py-1.5 transition-colors focus-within:border-sage sm:flex">
            <MapPin size={12} strokeWidth={2} aria-hidden="true" className="mr-1.5 shrink-0 text-sage" />
            <span className="sr-only">Sede o territorio</span>
            <select
              value={sede}
              onChange={(e) => onSedeChange?.(e.target.value)}
              className="max-w-[150px] cursor-pointer appearance-none truncate bg-transparent pr-4 text-[11.5px] font-medium text-ink outline-none lg:max-w-[180px]"
            >
              <option value="todas">Todas las sedes</option>
              {sedes.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.nombre}
                </option>
              ))}
            </select>
            <ChevronDown
              size={12}
              strokeWidth={2.2}
              aria-hidden="true"
              className="pointer-events-none absolute right-2 text-ink-faint"
            />
          </label>
        </div>

        {/* Buscador central */}
        <label className="group order-3 flex w-full min-w-0 items-center gap-2 rounded-xl border border-line bg-panel px-3 py-1.5 transition-all focus-within:border-sage focus-within:bg-surface focus-within:ring-2 focus-within:ring-sage/10 sm:order-none sm:mx-auto sm:max-w-[340px] sm:flex-1 lg:max-w-[400px]">
          <Search
            size={14}
            strokeWidth={2}
            aria-hidden="true"
            className="shrink-0 text-ink-faint group-focus-within:text-sage"
          />
          <span className="sr-only">Buscar caso, código o sede</span>
          <input
            type="search"
            value={q}
            onChange={(e) => {
              onQChange?.(e.target.value);
              if (vista !== 'general' && vista !== 'acompanamiento' && e.target.value.trim()) {
                onVistaChange?.('general');
              }
            }}
            placeholder="Buscar caso, código o sede…"
            className="w-full min-w-0 bg-transparent text-[12px] text-ink outline-none placeholder:text-ink-faint"
          />
          {q && (
            <button
              type="button"
              onClick={() => onQChange?.('')}
              aria-label="Limpiar búsqueda"
              className="rounded-full p-0.5 text-ink-faint hover:bg-track hover:text-ink"
            >
              <X size={12} strokeWidth={2.2} aria-hidden="true" />
            </button>
          )}
        </label>

        {/* Acciones derecha: notificaciones, ayuda, avatar */}
        <div ref={accionesRef} className="relative ml-auto flex shrink-0 items-center gap-1.5 sm:ml-0">
          {/* Estado / Notificaciones */}
          <button
            type="button"
            onClick={() => setMenuAbierto((m) => (m === 'notif' ? null : 'notif'))}
            aria-label="Estado de conexiones y alertas"
            aria-expanded={menuAbierto === 'notif'}
            className="btn-tactile relative flex h-8 w-8 items-center justify-center rounded-xl border border-line bg-surface text-ink-soft hover:border-sage/40 hover:bg-panel hover:text-forest"
          >
            <Bell size={15} strokeWidth={1.9} aria-hidden="true" />
            <span
              aria-hidden="true"
              className={`absolute right-1.5 top-1.5 h-2 w-2 rounded-full ring-2 ring-surface ${
                alertaOffline ? 'bg-ochre' : 'bg-field'
              }`}
            />
          </button>

          {/* Ayuda */}
          <button
            type="button"
            onClick={() => setMenuAbierto((m) => (m === 'help' ? null : 'help'))}
            aria-label="Ayuda del observatorio"
            aria-expanded={menuAbierto === 'help'}
            className="btn-tactile flex h-8 w-8 items-center justify-center rounded-xl border border-line bg-surface text-ink-soft hover:border-sage/40 hover:bg-panel hover:text-forest"
          >
            <HelpCircle size={15} strokeWidth={1.9} aria-hidden="true" />
          </button>

          {/* Avatar institucional */}
          <button
            type="button"
            onClick={() => onVistaChange?.('ajustes')}
            title="Grupo Ruralmente S.A.S. BIC · Ajustes"
            aria-label="Abrir ajustes"
            className="btn-tactile flex h-8 w-8 items-center justify-center rounded-full bg-forest text-[11px] font-bold tracking-tight text-white shadow-card hover:bg-forest-hover"
          >
            GR
          </button>

          {/* Popover de estado / ayuda */}
          <AnimatePresence>
            {menuAbierto && (
              <motion.div
                initial={{ opacity: 0, y: 6, scale: 0.97 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 4, scale: 0.97 }}
                transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
                className="absolute right-0 top-10 z-50 w-[264px] rounded-2xl border border-line bg-surface p-3.5 shadow-modal"
              >
                {menuAbierto === 'notif' ? (
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between">
                      <p className="text-[11px] font-bold text-ink">Estado del sistema</p>
                      <span className="text-[9.5px] font-medium text-ink-faint">Tiempo real</span>
                    </div>
                    <div className="divide-y divide-line rounded-xl border border-line bg-panel/60 px-3">
                      <div className="flex items-center justify-between py-2 text-[11px]">
                        <span className="text-ink-soft">Base de datos</span>
                        <span className="inline-flex items-center gap-1.5 font-semibold text-ink">
                          <span
                            className={`h-1.5 w-1.5 rounded-full ${
                              dbConnected ? 'bg-field' : 'bg-ochre'
                            }`}
                          />
                          {dbConnected ? 'En línea' : 'Sin conexión'}
                        </span>
                      </div>
                      <div className="flex items-center justify-between py-2 text-[11px]">
                        <span className="text-ink-soft">Canal WhatsApp</span>
                        <span className="inline-flex items-center gap-1.5 font-semibold text-ink">
                          <span
                            className={`h-1.5 w-1.5 rounded-full ${
                              whatsappConnected ? 'bg-field' : 'bg-ochre'
                            }`}
                          />
                          {whatsappConnected ? 'Conectado' : 'Sin conexión'}
                        </span>
                      </div>
                    </div>
                    {!dbConnected && (
                      <p className="text-[10px] leading-relaxed text-ink-faint">
                        Sin conexión a base de datos los indicadores muestran ceros reales y los
                        guardados responden HTTP 503.
                      </p>
                    )}
                  </div>
                ) : (
                  <div className="space-y-2">
                    <p className="text-[11px] font-bold text-ink">Guía rápida</p>
                    <p className="text-[10.5px] leading-relaxed text-ink-soft">
                      Usa los botones <strong className="text-ink">?</strong> en cada indicador para
                      leer qué mide y qué acción tomar si baja o sube.
                    </p>
                    <p className="text-[10px] leading-relaxed text-ink-faint">
                      Herramienta de apoyo psicosocial — Grupo Ruralmente S.A.S. BIC. No reemplaza
                      atención médica.
                    </p>
                  </div>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </header>
  );
}
