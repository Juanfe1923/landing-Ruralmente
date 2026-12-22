import { useCallback, useEffect, useState } from 'react';
import { ArrowLeft, Lock, Mail, MessageCircle, NotebookPen, Phone, Search } from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import { getPriorizacion } from '../services/api.js';
import AnimatedCounter from './AnimatedCounter.jsx';
import { SupportKpiSkeleton, TableRowsSkeleton } from './Skeletons.jsx';
import { ToastStack, useToasts } from './ToastStack.jsx';
import SupportModal from './SupportModal.jsx';

/**
 * Vista "Acompañamiento Personalizado".
 * Misma fuente real: GET /api/acompanamiento/priorizacion. Superficies
 * blancas, bordes finos y jerarquía clara; estados vacíos ("0 personas",
 * "Sin registros") y guardado con aviso 503 si no hay base de datos.
 */

const ESTADOS_EMOCIONALES = [
  { valor: 'todos', label: 'Todos', activo: 'border-forest bg-forest text-surface' },
  {
    valor: 'atencion_prioritaria',
    label: 'Prioritaria',
    activo: 'border-alert-line bg-alert-bg text-alert-fg',
  },
  {
    valor: 'seguimiento_preventivo',
    label: 'Preventivo',
    activo: 'border-warn-line bg-warn-bg text-warn-fg',
  },
  { valor: 'estable', label: 'Estable', activo: 'border-ok-line bg-ok-bg text-ok-fg' },
];

const ESTADOS_GESTION = [
  { valor: 'todos', label: 'Todos' },
  { valor: 'sin_contactar', label: 'Sin contactar' },
  { valor: 'en_seguimiento', label: 'En seguimiento' },
  { valor: 'derivado', label: 'Derivado' },
  { valor: 'cerrado', label: 'Cerrado' },
];

const ORDENES = [
  { valor: 'riesgo', label: 'Mayor riesgo' },
  { valor: 'recientes', label: 'Más recientes' },
  { valor: 'sin_contacto', label: 'Más días sin contacto' },
];

const LABEL_EMOCIONAL = {
  estable: 'Estable',
  seguimiento_preventivo: 'Preventivo',
  atencion_prioritaria: 'Prioritario',
};
const LABEL_GESTION = Object.fromEntries(ESTADOS_GESTION.map((e) => [e.valor, e.label]));

function claseEmocional(estado) {
  if (estado === 'atencion_prioritaria') return 'border-alert-line bg-alert-bg text-alert-fg';
  if (estado === 'seguimiento_preventivo') return 'border-warn-line bg-warn-bg text-warn-fg';
  if (estado === 'estable') return 'border-ok-line bg-ok-bg text-ok-fg';
  return 'border-line bg-panel text-ink-soft';
}

function claseGestion(estado) {
  if (estado === 'en_seguimiento') return 'bg-ok-bg text-ok-fg';
  if (estado === 'derivado') return 'bg-sage-tint text-sage';
  if (estado === 'cerrado') return 'bg-panel text-ink-soft';
  return 'bg-panel text-ink-faint';
}

function formatearFecha(valor) {
  if (!valor) return null;
  const fecha = new Date(valor);
  if (Number.isNaN(fecha.getTime())) return String(valor);
  return fecha.toLocaleDateString('es-CO', { day: '2-digit', month: 'short', year: 'numeric' });
}

const claseSelect =
  'h-8 rounded-lg border border-line bg-surface px-2 text-[11px] font-medium text-ink outline-none transition-all duration-150 focus:border-sage focus:ring-2 focus:ring-sage/20';
const claseLabel = 'text-[9px] font-semibold uppercase tracking-[0.07em] text-ink-faint';

const VACIO = {
  connected: false,
  kpis: { atencionPrioritaria: 0, seguimientoPreventivo: 0, enAcompanamientoActivo: 0 },
  casos: [],
  sedes: [],
  total: 0,
};

export default function PersonalizedSupport({ onVolverObservatorio }) {
  const [q, setQ] = useState('');
  const [qBusqueda, setQBusqueda] = useState('');
  const [estadoEmocional, setEstadoEmocional] = useState('todos');
  const [estadoGestion, setEstadoGestion] = useState('todos');
  const [sede, setSede] = useState('todas');
  const [orden, setOrden] = useState('riesgo');

  const [datos, setDatos] = useState(VACIO);
  const [recargas, setRecargas] = useState(0);
  const [casoSeleccionado, setCasoSeleccionado] = useState(null);
  const [cargando, setCargando] = useState(true);
  const [haCargado, setHaCargado] = useState(false);
  const { toasts, push: pushToast, dismiss: dismissToast } = useToasts();
  const primeraCarga = cargando && !haCargado;

  // Debounce del buscador (300ms).
  useEffect(() => {
    const t = setTimeout(() => setQBusqueda(q.trim()), 300);
    return () => clearTimeout(t);
  }, [q]);

  const cargar = useCallback(async () => {
    setCargando(true);
    try {
      const r = await getPriorizacion({
        q: qBusqueda || undefined,
        estado_emocional: estadoEmocional,
        estado_gestion: estadoGestion,
        sede,
        orden,
      });
      setDatos({ ...VACIO, ...r.data, kpis: { ...VACIO.kpis, ...(r.data?.kpis || {}) } });
    } catch {
      setDatos(VACIO);
    } finally {
      setCargando(false);
      setHaCargado(true);
    }
  }, [qBusqueda, estadoEmocional, estadoGestion, sede, orden]);

  useEffect(() => {
    cargar();
  }, [cargar, recargas]);

  const kpis = [
    {
      titulo: 'Atención prioritaria',
      numero: datos.kpis.atencionPrioritaria,
      chip: 'bg-alert-bg text-alert-fg',
      tinta: 'text-alert-fg',
    },
    {
      titulo: 'Seguimiento preventivo',
      numero: datos.kpis.seguimientoPreventivo,
      chip: 'bg-warn-bg text-warn-fg',
      tinta: 'text-warn-fg',
    },
    {
      titulo: 'Acompañamiento activo',
      numero: datos.kpis.enAcompanamientoActivo,
      chip: 'bg-ok-bg text-ok-fg',
      tinta: 'text-ok-fg',
    },
  ];

  return (
    <section aria-label="Acompañamiento Personalizado" className="px-4 pb-8 pt-5 sm:px-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="min-w-0">
          <p className="flex items-center gap-2 text-[9.5px] font-semibold uppercase tracking-[0.08em] text-ink-faint">
            <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-sage" />
            Equipo psicosocial · ruta de cuidado
          </p>
          <h2 className="mt-2 font-display text-[24px] font-bold tracking-tight text-ink sm:text-[30px]">
            Acompañamiento personalizado
          </h2>
          <p className="mt-1 max-w-[64ch] text-[11.5px] leading-snug text-ink-soft">
            Prioriza a quién atender primero y registra cada gestión. Apoyo psicosocial, no
            diagnóstico.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {onVolverObservatorio && (
            <button
              type="button"
              onClick={onVolverObservatorio}
              className="btn-tactile inline-flex items-center gap-1.5 rounded-lg border border-line bg-surface px-2.5 py-1.5 text-[10px] font-semibold text-ink-soft hover:border-ink-faint hover:text-ink"
            >
              <ArrowLeft size={11} strokeWidth={2} aria-hidden="true" />
              Observatorio
            </button>
          )}
          <span className="inline-flex items-center gap-1.5 rounded-full border border-line bg-surface px-2.5 py-1 text-[9.5px] font-medium text-ink-soft">
            <Lock size={10} strokeWidth={2} aria-hidden="true" className="text-sage" />
            Confidencial
          </span>
        </div>
      </div>

      {/* Banda de indicadores: una superficie, tres compartimentos */}
      {primeraCarga ? (
        <div
          className="mt-4 grid grid-cols-1 divide-y divide-line overflow-hidden rounded-2xl border border-line bg-surface shadow-card sm:grid-cols-3 sm:divide-x sm:divide-y-0"
          role="status"
          aria-label="Cargando resumen de acompañamiento"
        >
          <SupportKpiSkeleton />
          <SupportKpiSkeleton />
          <SupportKpiSkeleton />
        </div>
      ) : (
        <div
          className={`mt-4 grid grid-cols-1 divide-y divide-line overflow-hidden rounded-2xl border border-line bg-surface shadow-card transition-opacity duration-200 sm:grid-cols-3 sm:divide-x sm:divide-y-0 ${
            cargando ? 'opacity-60' : 'opacity-100'
          }`}
        >
          {kpis.map((k) => (
            <div key={k.titulo} className="px-5 py-4">
              <p className={`text-[9.5px] font-semibold uppercase tracking-[0.07em] ${k.tinta}`}>
                {k.titulo}
              </p>
              <p className="mt-1 font-display text-[27px] font-bold leading-none tabular-nums text-ink">
                <AnimatedCounter value={k.numero} />{' '}
                <span className="text-[10px] font-medium text-ink-faint">
                  {Number(k.numero) === 1 ? 'persona' : 'personas'}
                </span>
              </p>
            </div>
          ))}
        </div>
      )}

      {/* Filtros */}
      <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-3 rounded-2xl border border-line bg-surface p-3 shadow-card">
        <div className="flex min-w-0 flex-wrap items-center gap-1.5">
          <span className={claseLabel}>Prioridad</span>
          {ESTADOS_EMOCIONALES.map((e) => {
            const activo = estadoEmocional === e.valor;
            return (
              <button
                key={e.valor}
                type="button"
                aria-pressed={activo}
                onClick={() => setEstadoEmocional(e.valor)}
                className={`btn-tactile rounded-full border px-2.5 py-1 text-[9.5px] font-medium transition-colors ${
                  activo
                    ? e.activo
                    : 'border-line bg-surface text-ink-soft hover:border-ink-faint hover:text-ink'
                }`}
              >
                {e.label}
              </button>
            );
          })}
        </div>

        <span aria-hidden="true" className="hidden h-4 w-px bg-line md:block" />

        <label className="flex items-center gap-1.5">
          <span className={claseLabel}>Gestión</span>
          <select
            value={estadoGestion}
            onChange={(e) => setEstadoGestion(e.target.value)}
            className={claseSelect}
          >
            {ESTADOS_GESTION.map((e) => (
              <option key={e.valor} value={e.valor}>
                {e.label}
              </option>
            ))}
          </select>
        </label>

        <label className="flex min-w-0 items-center gap-1.5">
          <span className={claseLabel}>Sede</span>
          <select
            value={sede}
            onChange={(e) => setSede(e.target.value)}
            className={`${claseSelect} max-w-[190px]`}
          >
            <option value="todas">Todas las sedes</option>
            {(datos.sedes || []).map((s) => (
              <option key={s.id} value={s.id}>
                {s.nombre}
              </option>
            ))}
          </select>
        </label>

        <label className="flex items-center gap-1.5">
          <span className={claseLabel}>Orden</span>
          <select value={orden} onChange={(e) => setOrden(e.target.value)} className={claseSelect}>
            {ORDENES.map((o) => (
              <option key={o.valor} value={o.valor}>
                {o.label}
              </option>
            ))}
          </select>
        </label>

        <span className="ml-auto text-[9px] font-medium uppercase tracking-[0.07em] tabular-nums text-ink-faint">
          {datos.total} en lista
        </span>
      </div>

      {/* Cola de priorización */}
      <article
        className={`mt-4 overflow-hidden rounded-2xl border border-line bg-surface shadow-card transition-opacity duration-200 ${
          cargando && haCargado ? 'opacity-60' : 'opacity-100'
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-2 px-4 pb-2.5 pt-4">
          <div className="min-w-0">
            <h3 className="text-[10.5px] font-semibold uppercase tracking-[0.08em] text-ink-soft">
              Cola de priorización
            </h3>
            <p className="mt-0.5 text-[10px] text-ink-faint">
              {datos.total} {datos.total === 1 ? 'caso' : 'casos'} ·{' '}
              {ORDENES.find((o) => o.valor === orden)?.label.toLowerCase()}
            </p>
          </div>
          <label className="group flex w-full items-center gap-2 rounded-lg border border-line bg-panel/60 px-2.5 py-1.5 transition-colors focus-within:border-sage focus-within:bg-surface sm:w-[240px]">
            <Search
              size={13}
              strokeWidth={2}
              className="shrink-0 text-ink-faint group-focus-within:text-sage"
              aria-hidden="true"
            />
            <span className="sr-only">Buscar persona, código o sede</span>
            <input
              type="search"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Código, nombre o sede…"
              className="w-full bg-transparent text-[10.5px] text-ink outline-none placeholder:text-ink-faint"
            />
          </label>
        </div>

        <div className="overflow-x-auto border-t border-line">
          <table className="w-full min-w-[920px] text-left">
            <thead>
              <tr className="bg-panel/60 text-[8.5px] font-semibold uppercase tracking-[0.08em] text-ink-faint">
                <th scope="col" className="px-4 py-2">Persona / código</th>
                <th scope="col" className="px-3 py-2">Sede / territorio</th>
                <th scope="col" className="px-3 py-2">Dimensión principal</th>
                <th scope="col" className="px-3 py-2">Prioridad</th>
                <th scope="col" className="px-3 py-2">Gestión</th>
                <th scope="col" className="px-3 py-2">Último contacto</th>
                <th scope="col" className="px-4 py-2 text-right">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line/70 border-t border-line/70">
              {primeraCarga ? (
                <TableRowsSkeleton rows={4} cols={7} />
              ) : datos.casos.length === 0 ? (
                <tr>
                  <td colSpan="7" className="px-5 py-12">
                    <div className="flex flex-col items-center gap-2 text-center">
                      <p className="text-[12px] font-medium text-ink-soft">
                        Sin registros de acompañamiento
                      </p>
                      <p className="text-[10px] tabular-nums text-ink-faint">
                        0 personas para priorizar
                      </p>
                      <p className="max-w-[360px] text-[10.5px] leading-relaxed text-ink-faint">
                        Cuando el equipo registre acompañamientos, aquí verás a quién atender
                        primero.
                      </p>
                    </div>
                  </td>
                </tr>
              ) : (
                <AnimatePresence initial={false}>
                  {datos.casos.map((c, i) => (
                    <motion.tr
                      key={c.id}
                      layout
                      initial={{ opacity: 0, y: 5 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0 }}
                      transition={{ duration: 0.2, delay: i * 0.025, ease: [0.22, 1, 0.36, 1] }}
                      className="row-hover text-[10.5px] text-ink"
                    >
                      <td className="px-4 py-3">
                        <span className="font-semibold">{c.nombre || c.codigo_anonimo}</span>
                        {c.nombre && (
                          <span className="block text-[8.5px] tabular-nums text-ink-faint">
                            {c.codigo_anonimo}
                          </span>
                        )}
                      </td>
                      <td className="px-3 py-3 text-ink-soft">{c.sede || '—'}</td>
                      <td className="px-3 py-3 text-ink-soft">{c.dimension_principal || '—'}</td>
                      <td className="px-3 py-3">
                        {c.estado_emocional ? (
                          <span
                            className={`inline-flex rounded-full border px-1.5 py-0.5 text-[8.5px] font-semibold ${claseEmocional(
                              c.estado_emocional
                            )}`}
                          >
                            {LABEL_EMOCIONAL[c.estado_emocional] || c.estado_emocional}
                          </span>
                        ) : (
                          <span className="text-ink-faint">—</span>
                        )}
                      </td>
                      <td className="px-3 py-3">
                        <span
                          className={`inline-flex items-center gap-1 rounded-full px-1.5 py-0.5 text-[8.5px] font-semibold ${claseGestion(
                            c.estado_gestion
                          )}`}
                        >
                          <span aria-hidden="true" className="h-1 w-1 rounded-full bg-current opacity-70" />
                          {LABEL_GESTION[c.estado_gestion] || c.estado_gestion || 'Sin contactar'}
                        </span>
                      </td>
                      <td className="px-3 py-3 leading-tight text-ink-faint">
                        {formatearFecha(c.ultimo_contacto) ? (
                          <>
                            <span className="block font-medium text-ink-soft">
                              {formatearFecha(c.ultimo_contacto)}
                            </span>
                            {c.dias_sin_contacto !== null &&
                              c.dias_sin_contacto !== undefined && (
                                <span className="text-[8.5px] tabular-nums">
                                  hace {c.dias_sin_contacto}d
                                </span>
                              )}
                          </>
                        ) : (
                          <span className="text-[9px]">Sin contacto</span>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex flex-wrap items-center justify-end gap-0.5">
                          <button
                            type="button"
                            onClick={() => setCasoSeleccionado(c)}
                            className="btn-tactile inline-flex h-6 items-center gap-1 rounded-md bg-forest px-1.5 text-[8.5px] font-semibold text-surface hover:bg-forest-hover"
                          >
                            <NotebookPen size={10} strokeWidth={2} aria-hidden="true" />
                            Gestionar
                          </button>
                          {c.telefono && (
                            <>
                              <a
                                href={`https://wa.me/${String(c.telefono).replace(/[^0-9]/g, '')}`}
                                target="_blank"
                                rel="noreferrer"
                                title="Abrir WhatsApp"
                                aria-label="Abrir WhatsApp"
                                className="btn-tactile inline-flex h-6 w-6 items-center justify-center rounded-md text-ink-faint hover:bg-sage-tint hover:text-sage"
                              >
                                <MessageCircle size={12} strokeWidth={2} aria-hidden="true" />
                              </a>
                              <a
                                href={`tel:${String(c.telefono).replace(/\s+/g, '')}`}
                                title="Llamar"
                                aria-label="Llamar"
                                className="btn-tactile inline-flex h-6 w-6 items-center justify-center rounded-md text-ink-faint hover:bg-sage-tint hover:text-sage"
                              >
                                <Phone size={12} strokeWidth={2} aria-hidden="true" />
                              </a>
                            </>
                          )}
                          {c.correo && (
                            <a
                              href={`mailto:${c.correo}`}
                              title="Escribir correo"
                              aria-label="Escribir correo"
                              className="btn-tactile inline-flex h-6 w-6 items-center justify-center rounded-md text-ink-faint hover:bg-sage-tint hover:text-sage"
                            >
                              <Mail size={12} strokeWidth={2} aria-hidden="true" />
                            </a>
                          )}
                        </div>
                      </td>
                    </motion.tr>
                  ))}
                </AnimatePresence>
              )}
            </tbody>
          </table>
        </div>
      </article>

      <AnimatePresence>
        {casoSeleccionado && (
          <SupportModal
            caso={casoSeleccionado}
            onClose={() => setCasoSeleccionado(null)}
            onToast={pushToast}
            onSaved={() => {
              setCasoSeleccionado(null);
              setRecargas((n) => n + 1);
              pushToast(
                'success',
                'Gestión registrada',
                'El acompañamiento quedó guardado y la lista se actualizó.'
              );
            }}
          />
        )}
      </AnimatePresence>

      <ToastStack items={toasts} onDismiss={dismissToast} />
    </section>
  );
}
