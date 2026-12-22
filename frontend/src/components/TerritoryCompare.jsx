import { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { Compass, Layers, LocateFixed, MapPin, Minus, Plus } from 'lucide-react';
import InfoPopover from './InfoPopover.jsx';

/**
 * Lienzo territorial vertical de alto contraste (columna derecha):
 * - Selector de capa (`Mapa` / `Sedes`) arriba a la izquierda.
 * - Mini-mapa de referencia abajo a la izquierda.
 * - Controles de zoom (`+`, `-`, centrar) abajo a la derecha.
 * - Pines/etiquetas flotantes translúcidas solo con sedes reales de la API;
 *   si no hay sedes/evaluaciones, estado vacío limpio sin ubicaciones inventadas.
 *
 * Nota: la tabla `sedes_territorios` no expone coordenadas geográficas en la
 * API, por lo que en modo `Mapa` los pines se distribuyen de forma
 * esquemática y determinista sobre el lienzo topográfico.
 */

const colorValor = (valor) => {
  if (valor === null || valor === undefined) return '#8FA596';
  if (valor >= 70) return '#4CAF50';
  if (valor >= 50) return '#D98A1C';
  return '#C62828';
};

const POSICIONES_PIN = [
  { x: 28, y: 27 },
  { x: 64, y: 24 },
  { x: 46, y: 46 },
  { x: 26, y: 60 },
  { x: 70, y: 58 },
  { x: 48, y: 74 },
  { x: 35, y: 38 },
  { x: 72, y: 40 },
];

export default function TerritoryCompare({
  comparativa = [],
  sedes = [],
  cobertura = { conEvaluaciones: 0, total: 0 },
  sedeSeleccionada = 'todas',
  onSelectSede,
  loading = false,
  className = '',
}) {
  const [capa, setCapa] = useState('mapa'); // 'mapa' | 'sedes'
  const [zoom, setZoom] = useState(1);

  const comparativaOrdenada = useMemo(
    () => [...(comparativa || [])].sort((a, b) => (b.valor ?? -1) - (a.valor ?? -1)),
    [comparativa]
  );

  // Combina sedes reales (id + nombre) con métricas reales de `comparativa`.
  const nodosTerritorio = useMemo(() => {
    const porNombre = new Map(comparativaOrdenada.map((c) => [String(c.sede || '').toLowerCase(), c]));
    const lista = [];
    const vistos = new Set();

    (sedes || []).forEach((s) => {
      const clave = String(s.nombre || '').toLowerCase();
      if (!clave) return;
      vistos.add(clave);
      const metrica = porNombre.get(clave);
      lista.push({
        id: s.id,
        nombre: s.nombre,
        valor: metrica?.valor ?? null,
        minimo: metrica?.minimo ?? null,
        maximo: metrica?.maximo ?? null,
        cantidad: Number(metrica?.cantidad) || 0,
      });
    });

    comparativaOrdenada.forEach((c) => {
      const clave = String(c.sede || '').toLowerCase();
      if (!clave || vistos.has(clave)) return;
      lista.push({
        id: c.sede,
        nombre: c.sede,
        valor: c.valor ?? null,
        minimo: c.minimo ?? null,
        maximo: c.maximo ?? null,
        cantidad: Number(c.cantidad) || 0,
      });
    });

    return lista;
  }, [sedes, comparativaOrdenada]);

  const pctCobertura =
    cobertura.total > 0 ? Math.round((cobertura.conEvaluaciones / cobertura.total) * 100) : 0;

  const zoomIn = () => setZoom((z) => Math.min(1.5, Math.round((z + 0.15) * 100) / 100));
  const zoomOut = () => setZoom((z) => Math.max(0.85, Math.round((z - 0.15) * 100) / 100));
  const zoomReset = () => setZoom(1);

  const viewportSize = Math.max(42, Math.min(92, Math.round(92 / zoom)));

  return (
    <article
      aria-label="Mapa y comparativa territorial por sede"
      className={`relative flex h-full min-h-[430px] flex-col overflow-hidden rounded-2xl border border-forest/20 bg-forest shadow-lift ${className}`}
    >
      {/* Fondo topográfico vertical de alto contraste */}
      <motion.div
        className="pointer-events-none absolute inset-0 origin-center"
        animate={{ scale: zoom }}
        transition={{ type: 'spring', stiffness: 260, damping: 28 }}
      >
        <svg
          viewBox="0 0 420 620"
          preserveAspectRatio="xMidYMid slice"
          className="h-full w-full"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id="terrBase" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#1A3C28" />
              <stop offset="52%" stopColor="#163322" />
              <stop offset="100%" stopColor="#0F2418" />
            </linearGradient>
            <radialGradient id="terrGlow" cx="52%" cy="38%" r="58%">
              <stop offset="0%" stopColor="#2E7D32" stopOpacity="0.34" />
              <stop offset="70%" stopColor="#163322" stopOpacity="0" />
            </radialGradient>
          </defs>

          <rect width="420" height="620" fill="url(#terrBase)" />
          <rect width="420" height="620" fill="url(#terrGlow)" />

          {/* Cuadrícula sutil */}
          <g stroke="#8FC48A" strokeOpacity="0.08" strokeWidth="1">
            <line x1="70" y1="0" x2="70" y2="620" />
            <line x1="140" y1="0" x2="140" y2="620" />
            <line x1="210" y1="0" x2="210" y2="620" />
            <line x1="280" y1="0" x2="280" y2="620" />
            <line x1="350" y1="0" x2="350" y2="620" />
            <line x1="0" y1="100" x2="420" y2="100" />
            <line x1="0" y1="200" x2="420" y2="200" />
            <line x1="0" y1="300" x2="420" y2="300" />
            <line x1="0" y1="400" x2="420" y2="400" />
            <line x1="0" y1="500" x2="420" y2="500" />
          </g>

          {/* Parcelas / relieves estilizados */}
          <g fill="#4CAF50" fillOpacity="0.09" stroke="#8FC48A" strokeOpacity="0.22" strokeWidth="1.2">
            <path d="M58 118 L178 86 L248 168 L142 232 L46 190 Z" />
            <path d="M196 198 L338 144 L384 252 L284 316 L186 266 Z" />
            <path d="M40 318 L176 286 L224 398 L122 464 L26 408 Z" />
            <path d="M214 358 L352 332 L388 468 L268 518 L194 446 Z" />
          </g>

          {/* Curvas de nivel */}
          <g fill="none" stroke="#99C992" strokeOpacity="0.16" strokeWidth="1">
            <path d="M-20 84 C 95 40, 195 110, 310 56 S 410 78, 440 60" />
            <path d="M-20 152 C 110 100, 210 176, 330 116 S 420 144, 440 128" />
            <path d="M-20 260 C 120 218, 220 296, 340 244 S 415 262, 440 250" />
            <path d="M-20 388 C 110 340, 215 416, 335 362 S 412 380, 440 368" />
            <path d="M-20 502 C 115 462, 220 532, 340 482 S 415 496, 440 484" />
          </g>

          {/* Cauce / línea guía orgánica */}
          <path
            d="M128 0 C 142 120, 96 196, 174 282 S 250 410, 212 620"
            fill="none"
            stroke="#8FC48A"
            strokeOpacity="0.22"
            strokeWidth="2.5"
            strokeDasharray="6 6"
          />
        </svg>
      </motion.div>

      {/* Barra superior del mapa: selector de capa + cobertura */}
      <div className="relative z-20 flex flex-wrap items-center justify-between gap-2 p-3.5">
        <div
          className="inline-flex items-center rounded-xl border border-white/15 bg-forest/75 p-0.5 backdrop-blur-md"
          role="group"
          aria-label="Cambiar capa territorial"
        >
          {[
            { valor: 'mapa', label: 'Mapa' },
            { valor: 'sedes', label: 'Sedes' },
          ].map((op) => {
            const activo = capa === op.valor;
            return (
              <button
                key={op.valor}
                type="button"
                aria-pressed={activo}
                onClick={() => setCapa(op.valor)}
                className={`btn-tactile inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                  activo
                    ? 'bg-white text-forest shadow-card'
                    : 'text-white/75 hover:bg-white/10 hover:text-white'
                }`}
              >
                {op.valor === 'mapa' ? (
                  <Layers size={11} strokeWidth={2.2} aria-hidden="true" />
                ) : (
                  <MapPin size={11} strokeWidth={2.2} aria-hidden="true" />
                )}
                {op.label}
              </button>
            );
          })}
        </div>

        <div className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-forest/75 px-2.5 py-1.5 text-[10.5px] font-medium text-white/90 backdrop-blur-md">
          <span className="h-1.5 w-1.5 rounded-full bg-field" aria-hidden="true" />
          <span className="tabular-nums">
            {cobertura.conEvaluaciones}/{cobertura.total} sedes · {pctCobertura}%
          </span>
          <InfoPopover
            text="Muestra las sedes o territorios reportados por la API y su índice promedio de bienestar."
            accion="La vista Mapa es esquemática (la API aún no incluye coordenadas GPS)."
            label="Información del mapa territorial"
            placement="bottom"
          />
        </div>
      </div>

      {/* Cuerpo del panel: Mapa esquemático o lista de Sedes */}
      <div className="relative z-10 flex min-h-0 flex-1 flex-col px-3.5 pb-16">
        {loading ? (
          <div
            className="flex flex-1 flex-col items-center justify-center gap-3 rounded-2xl border border-white/10 bg-white/5 p-6 backdrop-blur-sm"
            role="status"
            aria-label="Cargando sedes y territorio"
          >
            <div className="h-10 w-10 animate-pulse rounded-full bg-white/15" />
            <div className="h-3 w-32 animate-pulse rounded bg-white/15" />
            <div className="h-2.5 w-44 animate-pulse rounded bg-white/10" />
          </div>
        ) : capa === 'mapa' ? (
          nodosTerritorio.length === 0 ? (
            <div className="my-auto flex flex-col items-center justify-center rounded-2xl border border-dashed border-white/20 bg-forest/55 px-5 py-8 text-center backdrop-blur-md">
              <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white/10 text-frame-light">
                <MapPin size={20} strokeWidth={1.8} aria-hidden="true" />
              </span>
              <p className="mt-3 font-display text-[13.5px] font-bold text-white">
                Sin sedes registradas en este foco
              </p>
              <p className="mt-1 max-w-[260px] text-[11px] leading-relaxed text-white/70">
                Cuando existan sedes o evaluaciones en la base de datos, aparecerán ubicadas aquí
                con su índice y alertas.
              </p>
              <span className="mt-3 rounded-full border border-white/15 bg-white/10 px-2.5 py-0.5 text-[10px] font-semibold tabular-nums text-frame-light">
                0 / 0 cobertura
              </span>
            </div>
          ) : (
            <div className="relative flex-1">
              {nodosTerritorio.slice(0, POSICIONES_PIN.length).map((nodo, i) => {
                const pos = POSICIONES_PIN[i];
                const seleccionado =
                  sedeSeleccionada !== 'todas' &&
                  (String(sedeSeleccionada) === String(nodo.id) ||
                    String(sedeSeleccionada).toLowerCase() === String(nodo.nombre).toLowerCase());
                const color = colorValor(nodo.valor);
                return (
                  <motion.button
                    key={nodo.id || nodo.nombre}
                    type="button"
                    onClick={() => onSelectSede?.(seleccionado ? 'todas' : nodo.id)}
                    style={{ left: `${pos.x}%`, top: `${pos.y}%` }}
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ duration: 0.28, delay: i * 0.05 }}
                    className={`btn-tactile absolute -translate-x-1/2 -translate-y-1/2 rounded-xl border px-2.5 py-1.5 text-left shadow-mapPin backdrop-blur-md transition-all ${
                      seleccionado
                        ? 'border-white bg-white text-forest'
                        : 'border-white/25 bg-forest/75 text-white hover:border-white/50 hover:bg-forest/90'
                    }`}
                  >
                    <div className="flex items-center gap-1.5 whitespace-nowrap">
                      <span
                        aria-hidden="true"
                        className="h-2 w-2 shrink-0 rounded-full"
                        style={{ backgroundColor: color }}
                      />
                      <span className="max-w-[120px] truncate text-[11px] font-semibold">
                        {nodo.nombre}
                      </span>
                    </div>
                    <p
                      className={`mt-0.5 text-[10px] font-medium tabular-nums ${
                        seleccionado ? 'text-ink-soft' : 'text-white/75'
                      }`}
                    >
                      {nodo.valor === null ? 'Sin eval.' : `${nodo.valor} / 100`} · {nodo.cantidad}{' '}
                      eval.
                    </p>
                  </motion.button>
                );
              })}

              <div className="absolute right-0 top-0 inline-flex items-center gap-1 rounded-full border border-white/15 bg-forest/65 px-2 py-0.5 text-[9.5px] font-medium text-white/70 backdrop-blur-md">
                <Compass size={10} strokeWidth={2} aria-hidden="true" />
                Vista esquemática
              </div>
            </div>
          )
        ) : (
          /* Modo lista de Sedes */
          <div className="flex min-h-0 flex-1 flex-col rounded-2xl border border-white/15 bg-surface/95 p-4 text-ink shadow-modal backdrop-blur-md">
            <div className="mb-3 flex items-center justify-between gap-2">
              <div>
                <h3 className="font-display text-[13px] font-bold text-ink">
                  Comparativa por sede
                </h3>
                <p className="text-[10.5px] text-ink-faint">
                  Ordenadas por índice promedio (0–100)
                </p>
              </div>
              <span className="rounded-full bg-panel px-2 py-0.5 text-[10px] font-semibold tabular-nums text-ink-soft">
                {comparativaOrdenada.length} {comparativaOrdenada.length === 1 ? 'sede' : 'sedes'}
              </span>
            </div>

            {comparativaOrdenada.length === 0 ? (
              <div className="flex flex-1 flex-col items-center justify-center rounded-xl border border-dashed border-line bg-panel/50 px-4 py-8 text-center">
                <MapPin size={18} strokeWidth={1.7} className="text-ink-faint" aria-hidden="true" />
                <p className="mt-2 text-[12px] font-medium text-ink-soft">
                  Sin sedes activas con evaluaciones
                </p>
                <p className="mt-0.5 text-[10.5px] text-ink-faint">
                  Aquí verás el ranking cuando se carguen datos por territorio.
                </p>
              </div>
            ) : (
              <div className="min-h-0 flex-1 space-y-3 overflow-y-auto pr-1">
                {comparativaOrdenada.map((s, i) => {
                  const valor = s.valor === null || s.valor === undefined ? null : Number(s.valor);
                  const minimo =
                    s.minimo === null || s.minimo === undefined ? null : Number(s.minimo);
                  const maximo =
                    s.maximo === null || s.maximo === undefined ? null : Number(s.maximo);
                  return (
                    <div key={s.sede} className="rounded-xl border border-line bg-panel/50 p-2.5">
                      <div className="flex items-baseline justify-between gap-2">
                        <span
                          className="min-w-0 truncate text-[11.5px] font-semibold text-ink"
                          title={s.sede}
                        >
                          {s.sede}
                        </span>
                        <span className="shrink-0 text-[10.5px] tabular-nums text-ink-faint">
                          {valor === null ? (
                            'Sin datos'
                          ) : (
                            <>
                              <strong className="font-bold text-forest">{valor}</strong> / 100
                            </>
                          )}
                        </span>
                      </div>
                      <div className="mt-1.5 flex items-center gap-2">
                        <div className="relative h-2 flex-1 overflow-hidden rounded-full bg-track">
                          {minimo !== null && maximo !== null && maximo > minimo && (
                            <div
                              className="absolute inset-y-0 rounded-full bg-ochre/25"
                              style={{
                                left: `${minimo}%`,
                                width: `${Math.max(0, maximo - minimo)}%`,
                              }}
                            />
                          )}
                          {valor !== null && (
                            <motion.div
                              className="absolute inset-y-0 left-0 rounded-full"
                              style={{ backgroundColor: colorValor(valor) }}
                              initial={{ width: 0 }}
                              animate={{ width: `${valor}%` }}
                              transition={{ duration: 0.55, delay: i * 0.04 }}
                            />
                          )}
                        </div>
                        <span className="shrink-0 text-[9.5px] tabular-nums text-ink-faint">
                          {s.cantidad} eval.
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Mini-mapa de referencia (abajo izquierda) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute bottom-3.5 left-3.5 z-20 hidden h-[62px] w-[78px] overflow-hidden rounded-xl border border-white/25 bg-[#0F2418]/85 p-1.5 shadow-mapPin backdrop-blur-md sm:block"
      >
        <div className="relative h-full w-full overflow-hidden rounded-lg bg-[#1C402B]">
          <svg viewBox="0 0 64 48" className="h-full w-full opacity-55">
            <path d="M4 34 L20 12 L42 18 L58 38 L28 44 Z" fill="#4CAF50" fillOpacity="0.28" />
            <path d="M12 10 C 26 24, 38 18, 54 34" fill="none" stroke="#99C992" strokeWidth="1" />
          </svg>
          <span
            className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 rounded border border-frame-light bg-white/10 transition-all duration-200"
            style={{ width: `${viewportSize}%`, height: `${viewportSize}%` }}
          />
        </div>
      </div>

      {/* Controles de zoom (abajo derecha) */}
      <div
        className="absolute bottom-3.5 right-3.5 z-20 flex flex-col gap-1"
        role="group"
        aria-label="Controles de zoom del mapa"
      >
        <button
          type="button"
          onClick={zoomIn}
          title="Acercar"
          aria-label="Acercar mapa"
          className="btn-tactile flex h-8 w-8 items-center justify-center rounded-xl border border-white/20 bg-forest/80 text-white shadow-mapPin backdrop-blur-md hover:bg-white hover:text-forest"
        >
          <Plus size={14} strokeWidth={2.2} aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={zoomOut}
          title="Alejar"
          aria-label="Alejar mapa"
          className="btn-tactile flex h-8 w-8 items-center justify-center rounded-xl border border-white/20 bg-forest/80 text-white shadow-mapPin backdrop-blur-md hover:bg-white hover:text-forest"
        >
          <Minus size={14} strokeWidth={2.2} aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={zoomReset}
          title="Centrar vista"
          aria-label="Centrar mapa"
          className="btn-tactile flex h-8 w-8 items-center justify-center rounded-xl border border-white/20 bg-forest/80 text-white shadow-mapPin backdrop-blur-md hover:bg-white hover:text-forest"
        >
          <LocateFixed size={13} strokeWidth={2.2} aria-hidden="true" />
        </button>
      </div>
    </article>
  );
}
