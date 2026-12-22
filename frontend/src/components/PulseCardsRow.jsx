import { motion } from 'framer-motion';

/**
 * Fila inferior de 3 tarjetas visuales compactas:
 * miniatura ilustrada SVG (sin fotos externas ni datos inventados),
 * etiqueta de estado en esquina superior izquierda y título breve.
 * Al hacer clic filtra el estado emocional en la barra superior.
 */

const TARJETAS = [
  {
    clave: 'estable',
    etiqueta: 'Estable',
    titulo: 'Bienestar estable',
    badgeClass: 'bg-ok-bg/95 text-ok-fg border-ok-line',
    bgFrom: '#EAF4EA',
    bgTo: '#CDE5CE',
    stroke: '#2E7D32',
    accent: '#4CAF50',
  },
  {
    clave: 'seguimiento_preventivo',
    etiqueta: 'Preventivo',
    titulo: 'Seguimiento preventivo',
    badgeClass: 'bg-warn-bg/95 text-warn-fg border-warn-line',
    bgFrom: '#FDF4E3',
    bgTo: '#F4DFB4',
    stroke: '#D98A1C',
    accent: '#E3A441',
  },
  {
    clave: 'atencion_prioritaria',
    etiqueta: 'Prioritario',
    titulo: 'Atención prioritaria',
    badgeClass: 'bg-alert-bg/95 text-alert-fg border-alert-line',
    bgFrom: '#FBEAEA',
    bgTo: '#F1D0D0',
    stroke: '#C62828',
    accent: '#D9534F',
  },
];

function MiniPaisaje({ bgFrom, bgTo, stroke, accent, variante }) {
  return (
    <svg
      viewBox="0 0 240 84"
      className="h-full w-full"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={`grad-${variante}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor={bgFrom} />
          <stop offset="100%" stopColor={bgTo} />
        </linearGradient>
      </defs>
      <rect width="240" height="84" fill={`url(#grad-${variante})`} />
      {/* Curvas topográficas limpias */}
      <path
        d={
          variante === 'estable'
            ? 'M0 56 C 55 34, 120 68, 185 40 C 212 28, 228 34, 240 30 L240 84 L0 84 Z'
            : variante === 'seguimiento_preventivo'
              ? 'M0 48 C 48 64, 108 26, 172 48 C 204 58, 222 42, 240 38 L240 84 L0 84 Z'
              : 'M0 60 C 42 40, 96 58, 150 34 C 188 18, 218 46, 240 34 L240 84 L0 84 Z'
        }
        fill={stroke}
        fillOpacity="0.12"
      />
      <path
        d={
          variante === 'estable'
            ? 'M0 66 C 60 48, 132 76, 196 52 C 218 44, 232 48, 240 46'
            : variante === 'seguimiento_preventivo'
              ? 'M0 62 C 58 72, 118 40, 178 60 C 208 70, 226 56, 240 52'
              : 'M0 70 C 52 54, 110 68, 162 48 C 198 34, 220 56, 240 48'
        }
        fill="none"
        stroke={stroke}
        strokeWidth="1.5"
        strokeOpacity="0.35"
      />
      <circle cx="198" cy="24" r="14" fill={accent} fillOpacity="0.18" />
      <circle cx="198" cy="24" r="5" fill={stroke} fillOpacity="0.35" />
    </svg>
  );
}

export default function PulseCardsRow({
  distribucion = [],
  estadoEmocional = 'todos',
  onEstadoChange,
  loading = false,
}) {
  if (loading) {
    return (
      <div
        className="grid grid-cols-1 gap-3 sm:grid-cols-3"
        role="status"
        aria-label="Cargando resumen de estados"
      >
        {[0, 1, 2].map((i) => (
          <div
            key={i}
            aria-hidden="true"
            className="overflow-hidden rounded-2xl border border-line bg-surface shadow-card"
          >
            <div className="skeleton h-[76px] w-full" />
            <div className="space-y-1.5 p-3">
              <div className="skeleton h-3 w-28 rounded" />
              <div className="skeleton h-2.5 w-16 rounded" />
            </div>
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
      {TARJETAS.map((t, idx) => {
        const dato = (distribucion || []).find((d) => d.clave === t.clave);
        const cantidad = Number(dato?.cantidad) || 0;
        const porcentaje = Number(dato?.porcentaje) || 0;
        const activo = estadoEmocional === t.clave;

        return (
          <motion.button
            key={t.clave}
            type="button"
            aria-pressed={activo}
            onClick={() => onEstadoChange?.(activo ? 'todos' : t.clave)}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.22, delay: idx * 0.04, ease: [0.22, 1, 0.36, 1] }}
            className={`card-hover group overflow-hidden rounded-2xl border bg-surface text-left shadow-card ${
              activo ? 'border-forest ring-1 ring-forest/20' : 'border-line'
            }`}
          >
            <div className="relative h-[74px] w-full overflow-hidden">
              <MiniPaisaje
                bgFrom={t.bgFrom}
                bgTo={t.bgTo}
                stroke={t.stroke}
                accent={t.accent}
                variante={t.clave}
              />
              <span
                className={`absolute left-2.5 top-2.5 inline-flex items-center rounded-full border px-2 py-0.5 text-[9.5px] font-semibold backdrop-blur-sm ${t.badgeClass}`}
              >
                {t.etiqueta}
              </span>
              {activo && (
                <span className="absolute right-2.5 top-2.5 rounded-full bg-forest px-2 py-0.5 text-[9px] font-semibold text-white">
                  Activo
                </span>
              )}
            </div>
            <div className="flex items-end justify-between gap-2 px-3 py-2.5">
              <div className="min-w-0">
                <p className="truncate font-display text-[12px] font-bold leading-snug text-ink">
                  {t.titulo}
                </p>
                <p className="text-[10.5px] tabular-nums text-ink-faint">
                  {cantidad} {cantidad === 1 ? 'registro' : 'registros'}
                </p>
              </div>
              <span className="shrink-0 font-display text-[15px] font-bold tabular-nums text-forest">
                {porcentaje}%
              </span>
            </div>
          </motion.button>
        );
      })}
    </div>
  );
}
