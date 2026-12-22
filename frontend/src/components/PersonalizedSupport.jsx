import { useCallback, useEffect, useState } from 'react';
import { HeartHandshake, Mail, MessageCircle, NotebookPen, Phone, Search } from 'lucide-react';
import { getPriorizacion } from '../services/api.js';
import SupportModal from './SupportModal.jsx';

/**
 * Sección "Acompañamiento Personalizado".
 * Priorización de casos y gestión directa del equipo psicosocial.
 * Todos los datos provienen de GET /api/acompanamiento/priorizacion;
 * sin base de datos se muestran los estados vacíos del diseño
 * ("0 personas", "Sin registros de acompañamiento") sin romperse.
 */

const ESTADOS_EMOCIONALES = [
  { valor: 'todos', label: 'Todos', claseActivo: 'border-forest bg-forest text-canvas' },
  {
    valor: 'atencion_prioritaria',
    label: 'Atención Prioritaria',
    claseActivo: 'border-alert-line bg-alert-bg text-alert-fg',
  },
  {
    valor: 'seguimiento_preventivo',
    label: 'Seguimiento Preventivo',
    claseActivo: 'border-warn-line bg-warn-bg text-warn-fg',
  },
  {
    valor: 'estable',
    label: 'Estable',
    claseActivo: 'border-ok-line bg-ok-bg text-ok-fg',
  },
];

const ESTADOS_GESTION = [
  { valor: 'todos', label: 'Todos' },
  { valor: 'sin_contactar', label: 'Sin contactar' },
  { valor: 'en_seguimiento', label: 'En seguimiento' },
  { valor: 'derivado', label: 'Derivado' },
  { valor: 'cerrado', label: 'Cerrado' },
];

const ORDENES = [
  { valor: 'riesgo', label: 'Mayor riesgo primero' },
  { valor: 'recientes', label: 'Más recientes' },
  { valor: 'sin_contacto', label: 'Más días sin contacto' },
];

const LABEL_EMOCIONAL = {
  estable: 'Estable',
  seguimiento_preventivo: 'Seguimiento Preventivo',
  atencion_prioritaria: 'Atención Prioritaria',
};
const LABEL_GESTION = Object.fromEntries(ESTADOS_GESTION.map((e) => [e.valor, e.label]));

function claseEmocional(estado) {
  if (estado === 'atencion_prioritaria') return 'border-alert-line bg-alert-bg text-alert-fg';
  if (estado === 'seguimiento_preventivo') return 'border-warn-line bg-warn-bg text-warn-fg';
  if (estado === 'estable') return 'border-ok-line bg-ok-bg text-ok-fg';
  return 'border-line bg-track text-ink-soft';
}

/** Rail lateral de prioridad por fila (escaneo rápido de urgencias). */
function claseRail(estado) {
  if (estado === 'atencion_prioritaria') return 'bg-alert-fg';
  if (estado === 'seguimiento_preventivo') return 'bg-warn-fg';
  if (estado === 'estable') return 'bg-ok-fg';
  return 'bg-line';
}

function claseGestion(estado) {
  if (estado === 'en_seguimiento') return 'border-ok-line bg-ok-bg text-ok-fg';
  if (estado === 'derivado') return 'border-line bg-sage-tint text-forest';
  if (estado === 'cerrado') return 'border-line bg-track text-ink-soft';
  return 'border-line bg-canvas text-ink-soft';
}

function formatearFecha(valor) {
  if (!valor) return null;
  const fecha = new Date(valor);
  if (Number.isNaN(fecha.getTime())) return String(valor);
  return fecha.toLocaleDateString('es-CO', { day: '2-digit', month: 'short', year: 'numeric' });
}

function textoPersonas(n) {
  const numero = Number(n) || 0;
  return `${numero} ${numero === 1 ? 'persona' : 'personas'}`;
}

const claseSelect =
  'h-9 rounded-lg border border-line bg-surface px-2.5 text-[13.5px] font-medium text-ink outline-none transition-all duration-150 focus:border-sage focus:ring-2 focus:ring-sage/20';
const claseLabelFiltro = 'text-[11px] font-semibold uppercase tracking-wider text-ink-soft';

const VACIO = {
  connected: false,
  kpis: { atencionPrioritaria: 0, seguimientoPreventivo: 0, enAcompanamientoActivo: 0 },
  casos: [],
  sedes: [],
  total: 0,
};

export default function PersonalizedSupport() {
  const [q, setQ] = useState('');
  const [qBusqueda, setQBusqueda] = useState('');
  const [estadoEmocional, setEstadoEmocional] = useState('todos');
  const [estadoGestion, setEstadoGestion] = useState('todos');
  const [sede, setSede] = useState('todas');
  const [orden, setOrden] = useState('riesgo');

  const [datos, setDatos] = useState(VACIO);
  const [recargas, setRecargas] = useState(0);
  const [casoSeleccionado, setCasoSeleccionado] = useState(null);

  // Debounce del buscador (300ms).
  useEffect(() => {
    const t = setTimeout(() => setQBusqueda(q.trim()), 300);
    return () => clearTimeout(t);
  }, [q]);

  const cargar = useCallback(async () => {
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
    }
  }, [qBusqueda, estadoEmocional, estadoGestion, sede, orden]);

  useEffect(() => {
    cargar();
  }, [cargar, recargas]);

  const kpis = [
    {
      titulo: 'Atención prioritaria',
      valor: textoPersonas(datos.kpis.atencionPrioritaria),
      clases: 'border-alert-line bg-alert-bg',
      tituloClase: 'text-alert-fg',
    },
    {
      titulo: 'Seguimiento preventivo',
      valor: textoPersonas(datos.kpis.seguimientoPreventivo),
      clases: 'border-warn-line bg-warn-bg',
      tituloClase: 'text-warn-fg',
    },
    {
      titulo: 'En acompañamiento activo',
      valor: textoPersonas(datos.kpis.enAcompanamientoActivo),
      clases: 'border-ok-line bg-ok-bg',
      tituloClase: 'text-ok-fg',
    },
  ];

  return (
    <section aria-label="Acompañamiento Personalizado" className="pt-5">
      {/* Encabezado de la sección */}
      <span aria-hidden="true" className="block h-[2px] w-7 bg-ochre" />
      <h2 className="mt-3 font-display text-[26px] font-semibold leading-tight text-ink">
        Acompañamiento Personalizado
      </h2>
      <p className="mt-1.5 text-[13.5px] text-ink-soft">
        Priorización de casos y gestión directa del equipo psicosocial
      </p>

      {/* KPIs de resumen rápido */}
      <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
        {kpis.map((k) => (
          <article key={k.titulo} className={`rounded-xl border px-5 py-4 shadow-card transition-all duration-200 hover:-translate-y-px hover:shadow-lift ${k.clases}`}>
            <h3 className={`text-[11px] font-semibold uppercase tracking-wider ${k.tituloClase}`}>
              {k.titulo}
            </h3>
            <p className="mt-2 font-display text-[26px] font-semibold leading-none tabular-nums text-ink">
              {k.valor}
            </p>
          </article>
        ))}
      </div>

      {/* Barra de filtros de priorización */}
      <div className="mt-4 flex flex-wrap items-end gap-x-5 gap-y-3 rounded-xl border border-line bg-panel px-4 py-3.5 shadow-card">
        <label className="relative flex min-w-[230px] flex-1 flex-col gap-1.5 sm:max-w-[320px]">
          <span className={claseLabelFiltro}>Buscar persona</span>
          <span className="relative block">
            <Search
              size={15}
              strokeWidth={1.75}
              className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-ink-faint"
              aria-hidden="true"
            />
            <input
              type="search"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Código anónimo, nombre o sede..."
              className="h-9 w-full rounded-lg border border-line bg-surface pl-8 pr-2.5 text-[13.5px] text-ink outline-none transition-all duration-150 placeholder:text-ink-faint focus:border-sage focus:ring-2 focus:ring-sage/20"
            />
          </span>
        </label>

        <div className="flex flex-col gap-1.5">
          <span className={claseLabelFiltro}>Estado Emocional / Prioridad</span>
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Estado emocional o prioridad">
            {ESTADOS_EMOCIONALES.map((e) => {
              const activo = estadoEmocional === e.valor;
              return (
                <button
                  key={e.valor}
                  type="button"
                  aria-pressed={activo}
                  onClick={() => setEstadoEmocional(e.valor)}
                  className={`rounded-full border px-3.5 py-1.5 text-[12.5px] font-medium transition-all duration-150 ${
                    activo
                      ? e.claseActivo
                      : 'border-line bg-surface text-ink-soft hover:border-ink-faint hover:text-ink'
                  }`}
                >
                  {e.label}
                </button>
              );
            })}
          </div>
        </div>

        <label className="flex flex-col gap-1.5">
          <span className={claseLabelFiltro}>Estado de Gestión</span>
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

        <label className="flex flex-col gap-1.5">
          <span className={claseLabelFiltro}>Sede / Territorio</span>
          <select value={sede} onChange={(e) => setSede(e.target.value)} className={claseSelect}>
            <option value="todas">Todas las fincas y territorios</option>
            {(datos.sedes || []).map((s) => (
              <option key={s.id} value={s.id}>
                {s.nombre}
              </option>
            ))}
          </select>
        </label>

        <label className="flex flex-col gap-1.5">
          <span className={claseLabelFiltro}>Ordenar por</span>
          <select value={orden} onChange={(e) => setOrden(e.target.value)} className={claseSelect}>
            {ORDENES.map((o) => (
              <option key={o.valor} value={o.valor}>
                {o.label}
              </option>
            ))}
          </select>
        </label>
      </div>

      {/* Tabla / lista de priorización */}
      <article className="mt-4 overflow-hidden rounded-xl border border-line bg-surface shadow-card">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[920px] border-t border-line text-left">
            <thead>
              <tr className="text-[11px] uppercase tracking-wider text-ink-faint">
                <th scope="col" className="px-5 py-2.5 font-semibold">Persona / Código</th>
                <th scope="col" className="px-5 py-2.5 font-semibold">Sede / Territorio</th>
                <th scope="col" className="px-5 py-2.5 font-semibold">Dimensión principal</th>
                <th scope="col" className="px-5 py-2.5 font-semibold">Estado emocional</th>
                <th scope="col" className="px-5 py-2.5 font-semibold">Estado de gestión</th>
                <th scope="col" className="px-5 py-2.5 font-semibold">Último contacto</th>
                <th scope="col" className="px-5 py-2.5 font-semibold">Acciones</th>
              </tr>
            </thead>
            <tbody className="border-t border-line">
              {datos.casos.length === 0 ? (
                <tr>
                  <td colSpan="7" className="px-5 py-12">
                    <div className="flex flex-col items-center gap-2.5">
                      <HeartHandshake
                        size={22}
                        strokeWidth={1.25}
                        className="text-ink-faint"
                        aria-hidden="true"
                      />
                      <p className="text-center text-[13.5px] font-medium text-ink-soft">
                        Sin registros de acompañamiento
                      </p>
                      <p className="text-[12.5px] tabular-nums text-ink-faint">
                        0 personas para priorizar
                      </p>
                    </div>
                  </td>
                </tr>
              ) : (
                datos.casos.map((c) => (
                  <tr
                    key={c.id}
                    className="border-t border-line/70 text-[13.5px] text-ink transition-colors duration-150 hover:bg-canvas/70"
                  >
                    <td className="relative px-5 py-3.5">
                      <span
                        aria-hidden="true"
                        className={`absolute inset-y-0 left-0 w-[3px] ${claseRail(c.estado_emocional)}`}
                      />
                      <span className="font-semibold">{c.nombre || c.codigo_anonimo}</span>
                      {c.nombre && (
                        <span className="block text-[12px] tabular-nums text-ink-faint">{c.codigo_anonimo}</span>
                      )}
                    </td>
                    <td className="px-5 py-3.5">{c.sede || '—'}</td>
                    <td className="px-5 py-3.5">{c.dimension_principal || '—'}</td>
                    <td className="px-5 py-3.5">
                      {c.estado_emocional ? (
                        <span
                          className={`inline-flex rounded-full border px-2 py-0.5 text-[11.5px] font-semibold ${claseEmocional(
                            c.estado_emocional
                          )}`}
                        >
                          {LABEL_EMOCIONAL[c.estado_emocional] || c.estado_emocional}
                        </span>
                      ) : (
                        '—'
                      )}
                    </td>
                    <td className="px-5 py-3.5">
                      <span
                        className={`inline-flex rounded-full border px-2 py-0.5 text-[11.5px] font-semibold ${claseGestion(
                          c.estado_gestion
                        )}`}
                      >
                        {LABEL_GESTION[c.estado_gestion] || c.estado_gestion || 'Sin contactar'}
                      </span>
                    </td>
                    <td className="px-5 py-3.5">
                      {formatearFecha(c.ultimo_contacto) ? (
                        <>
                          <span className="font-medium">{formatearFecha(c.ultimo_contacto)}</span>
                          {c.dias_sin_contacto !== null && c.dias_sin_contacto !== undefined && (
                            <span className="block text-[12px] tabular-nums text-ink-faint">
                              hace {c.dias_sin_contacto}{' '}
                              {Number(c.dias_sin_contacto) === 1 ? 'día' : 'días'}
                            </span>
                          )}
                        </>
                      ) : (
                        <span className="text-ink-faint">Sin contacto</span>
                      )}
                    </td>
                    <td className="px-5 py-3.5">
                      <div className="flex flex-wrap items-center gap-1">
                        <button
                          type="button"
                          onClick={() => setCasoSeleccionado(c)}
                          className="inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-[12.5px] font-semibold text-forest transition-all duration-150 hover:-translate-y-px hover:bg-sage-tint hover:shadow-lift"
                        >
                          <NotebookPen size={14} strokeWidth={1.75} aria-hidden="true" />
                          Gestionar
                        </button>
                        {c.telefono && (
                          <>
                            <a
                              href={`https://wa.me/${String(c.telefono).replace(/[^0-9]/g, '')}`}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-[12.5px] font-medium text-ink-soft transition-all duration-150 hover:-translate-y-px hover:bg-sage-tint hover:text-forest hover:shadow-lift"
                            >
                              <MessageCircle size={14} strokeWidth={1.75} aria-hidden="true" />
                              WhatsApp
                            </a>
                            <a
                              href={`tel:${String(c.telefono).replace(/\s+/g, '')}`}
                              className="inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-[12.5px] font-medium text-ink-soft transition-all duration-150 hover:-translate-y-px hover:bg-sage-tint hover:text-forest hover:shadow-lift"
                            >
                              <Phone size={14} strokeWidth={1.75} aria-hidden="true" />
                              Llamar
                            </a>
                          </>
                        )}
                        {c.correo && (
                          <a
                            href={`mailto:${c.correo}`}
                            className="inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-[12.5px] font-medium text-ink-soft transition-all duration-150 hover:-translate-y-px hover:bg-sage-tint hover:text-forest hover:shadow-lift"
                          >
                            <Mail size={14} strokeWidth={1.75} aria-hidden="true" />
                            Correo
                          </a>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </article>

      {casoSeleccionado && (
        <SupportModal
          caso={casoSeleccionado}
          onClose={() => setCasoSeleccionado(null)}
          onSaved={() => {
            setCasoSeleccionado(null);
            setRecargas((n) => n + 1);
          }}
        />
      )}
    </section>
  );
}
