import { useEffect, useState } from 'react';
import { Sprout, X } from 'lucide-react';
import { createAcompanamiento, getHistorialAcompanamiento } from '../services/api.js';

/**
 * Modal de registro de acompañamiento.
 * - Resumen del caso seleccionado y su historial de notas previas (API).
 * - Formulario de nueva gestión: canal, nuevo estado de gestión,
 *   responsable, próxima fecha de seguimiento y notas.
 * - Sin DATABASE_URL el guardado devuelve 503 y se muestra un error claro.
 */

const CANALES = [
  { valor: 'whatsapp', label: 'WhatsApp' },
  { valor: 'llamada', label: 'Llamada' },
  { valor: 'correo', label: 'Correo' },
  { valor: 'presencial', label: 'Presencial' },
];

const ESTADOS_GESTION = [
  { valor: 'sin_contactar', label: 'Sin contactar' },
  { valor: 'en_seguimiento', label: 'En seguimiento' },
  { valor: 'derivado', label: 'Derivado' },
  { valor: 'cerrado', label: 'Cerrado' },
];

const LABEL_EMOCIONAL = {
  estable: 'Estable',
  seguimiento_preventivo: 'Seguimiento Preventivo',
  atencion_prioritaria: 'Atención Prioritaria',
};

const LABEL_GESTION = Object.fromEntries(ESTADOS_GESTION.map((e) => [e.valor, e.label]));
const LABEL_CANAL = Object.fromEntries(CANALES.map((c) => [c.valor, c.label]));

function claseEmocional(estado) {
  if (estado === 'atencion_prioritaria') return 'border-alert-line bg-alert-bg text-alert-fg';
  if (estado === 'seguimiento_preventivo') return 'border-warn-line bg-warn-bg text-warn-fg';
  if (estado === 'estable') return 'border-ok-line bg-ok-bg text-ok-fg';
  return 'border-line bg-track text-ink-soft';
}

function formatearFecha(valor) {
  if (!valor) return '—';
  const fecha = new Date(valor);
  if (Number.isNaN(fecha.getTime())) return String(valor);
  return fecha.toLocaleDateString('es-CO', { day: '2-digit', month: 'short', year: 'numeric' });
}

const claseCampo =
  'h-9 w-full rounded-lg border border-line bg-surface px-2.5 text-[13.5px] font-medium text-ink outline-none transition-all duration-150 focus:border-sage focus:ring-2 focus:ring-sage/20';
const claseLabel = 'text-[11px] font-semibold uppercase tracking-wider text-ink-soft';

export default function SupportModal({ caso, onClose, onSaved }) {
  const [historial, setHistorial] = useState([]);
  const [cargandoHistorial, setCargandoHistorial] = useState(true);
  const [canal, setCanal] = useState('whatsapp');
  const [estadoGestion, setEstadoGestion] = useState(() =>
    ESTADOS_GESTION.some((e) => e.valor === caso?.estado_gestion) && caso.estado_gestion !== 'cerrado'
      ? caso.estado_gestion === 'sin_contactar'
        ? 'en_seguimiento'
        : caso.estado_gestion
      : 'en_seguimiento'
  );
  const [responsable, setResponsable] = useState('');
  const [proximaFecha, setProximaFecha] = useState('');
  const [notas, setNotas] = useState('');
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState(null);

  // Historial previo del caso (API). Sin DB o sin registros: lista vacía.
  useEffect(() => {
    let cancelado = false;
    setCargandoHistorial(true);
    getHistorialAcompanamiento(caso.id)
      .then((r) => {
        if (!cancelado) setHistorial(r.data?.historial || []);
      })
      .catch(() => {
        if (!cancelado) setHistorial([]);
      })
      .finally(() => {
        if (!cancelado) setCargandoHistorial(false);
      });
    return () => {
      cancelado = true;
    };
  }, [caso.id]);

  // Cerrar con Escape.
  useEffect(() => {
    const alPulsar = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', alPulsar);
    return () => window.removeEventListener('keydown', alPulsar);
  }, [onClose]);

  const guardar = async (e) => {
    e.preventDefault();
    if (guardando) return;
    setGuardando(true);
    setError(null);
    try {
      await createAcompanamiento({
        caso_id: caso.id,
        canal,
        estado_gestion: estadoGestion,
        responsable: responsable.trim() || undefined,
        notas: notas.trim() || undefined,
        proxima_fecha: proximaFecha || undefined,
      });
      onSaved();
    } catch (err) {
      const status = err?.response?.status;
      const mensajeApi = err?.response?.data?.error;
      if (status === 503) {
        setError(
          mensajeApi ||
            'No se pudo guardar la gestión: la base de datos no está configurada (error 503).'
        );
      } else if (mensajeApi) {
        setError(`No se pudo guardar la gestión: ${mensajeApi}`);
      } else {
        setError('No se pudo guardar la gestión: no fue posible contactar el servidor.');
      }
    } finally {
      setGuardando(false);
    }
  };

  return (
    <div
      className="modal-overlay fixed inset-0 z-50 flex items-end justify-center bg-ink/40 p-0 backdrop-blur-[2px] sm:items-center sm:p-4"
      role="presentation"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="support-modal-title"
        className="modal-panel max-h-[92vh] w-full max-w-[640px] overflow-y-auto rounded-t-2xl border border-line bg-surface shadow-modal sm:rounded-2xl"
      >
        {/* Encabezado del modal */}
        <div className="sticky top-0 flex items-start justify-between gap-3 border-b border-line bg-surface px-5 py-4">
          <div>
            <h2
              id="support-modal-title"
              className="font-display text-[20px] font-semibold leading-tight text-ink"
            >
              Registrar acompañamiento
            </h2>
            <p className="mt-0.5 text-[12.5px] text-ink-faint">
              {caso.nombre ? `${caso.nombre} · ` : ''}
              {caso.codigo_anonimo}
              {caso.sede ? ` · ${caso.sede}` : ''}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-ink-soft transition-colors duration-150 hover:bg-sage-tint hover:text-forest"
          >
            <X size={17} strokeWidth={1.75} aria-hidden="true" />
          </button>
        </div>

        <div className="px-5 py-4">
          {/* Resumen del caso */}
          <div className="flex flex-wrap gap-1.5">
            {caso.estado_emocional && (
              <span
                className={`inline-flex rounded-full border px-2 py-0.5 text-[11.5px] font-semibold ${claseEmocional(
                  caso.estado_emocional
                )}`}
              >
                {LABEL_EMOCIONAL[caso.estado_emocional] || caso.estado_emocional}
              </span>
            )}
            <span className="inline-flex rounded-full border border-line bg-sage-tint px-2 py-0.5 text-[11.5px] font-semibold text-forest">
              Gestión: {LABEL_GESTION[caso.estado_gestion] || caso.estado_gestion || 'Sin contactar'}
            </span>
            {caso.dimension_principal && (
              <span className="inline-flex rounded-full border border-line px-2 py-0.5 text-[11.5px] font-medium text-ink-soft">
                {caso.dimension_principal}
              </span>
            )}
            <span className="inline-flex rounded-full border border-line px-2 py-0.5 text-[11.5px] font-medium tabular-nums text-ink-faint">
              Último contacto: {formatearFecha(caso.ultimo_contacto)}
            </span>
          </div>

          {/* Historial previo */}
          <h3 className="mt-5 text-[11px] font-semibold uppercase tracking-wider text-ink-soft">
            Historial de acompañamiento
          </h3>
          {cargandoHistorial ? (
            <p className="mt-2 text-[13px] text-ink-faint">Cargando historial…</p>
          ) : historial.length === 0 ? (
            <div className="mt-2 flex flex-col items-center gap-2 rounded-lg border border-line bg-panel px-3 py-4">
              <Sprout size={19} strokeWidth={1.25} className="text-ink-faint" aria-hidden="true" />
              <p className="text-center text-[13px] font-medium text-ink-soft">
                Sin registros de acompañamiento
              </p>
            </div>
          ) : (
            <ul className="mt-2 space-y-2">
              {historial.map((h) => (
                <li
                  key={h.id}
                  className="rounded-lg border border-line bg-panel px-3.5 py-2.5"
                >
                  <p className="text-[12px] font-semibold tabular-nums text-ink">
                    {formatearFecha(h.creado_en)} · {LABEL_CANAL[h.canal] || h.canal} ·{' '}
                    {LABEL_GESTION[h.estado_gestion] || h.estado_gestion}
                    {h.responsable ? ` · ${h.responsable}` : ''}
                  </p>
                  {h.notas && (
                    <p className="mt-1 whitespace-pre-wrap text-[13px] text-ink">{h.notas}</p>
                  )}
                  {h.proxima_fecha && (
                    <p className="mt-1 text-[12px] tabular-nums text-ink-faint">
                      Próxima fecha: {formatearFecha(h.proxima_fecha)}
                    </p>
                  )}
                </li>
              ))}
            </ul>
          )}

          {/* Formulario de nueva gestión */}
          <form onSubmit={guardar} className="mt-5 border-t border-line pt-4">
            <h3 className="text-[11px] font-semibold uppercase tracking-wider text-ink-soft">
              Nueva gestión
            </h3>

            {error && (
              <p
                role="alert"
                className="mt-3 rounded-lg border border-alert-line bg-alert-bg px-3.5 py-2.5 text-[13px] font-medium text-alert-fg"
              >
                {error}
              </p>
            )}

            <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <label className="flex flex-col gap-1.5">
                <span className={claseLabel}>Canal</span>
                <select value={canal} onChange={(e) => setCanal(e.target.value)} className={claseCampo}>
                  {CANALES.map((c) => (
                    <option key={c.valor} value={c.valor}>
                      {c.label}
                    </option>
                  ))}
                </select>
              </label>

              <label className="flex flex-col gap-1.5">
                <span className={claseLabel}>Nuevo estado de gestión</span>
                <select
                  value={estadoGestion}
                  onChange={(e) => setEstadoGestion(e.target.value)}
                  className={claseCampo}
                >
                  {ESTADOS_GESTION.map((e) => (
                    <option key={e.valor} value={e.valor}>
                      {e.label}
                    </option>
                  ))}
                </select>
              </label>

              <label className="flex flex-col gap-1.5">
                <span className={claseLabel}>Responsable</span>
                <input
                  type="text"
                  value={responsable}
                  onChange={(e) => setResponsable(e.target.value)}
                  placeholder="Nombre del profesional"
                  className={claseCampo}
                />
              </label>

              <label className="flex flex-col gap-1.5">
                <span className={claseLabel}>Próxima fecha de seguimiento</span>
                <input
                  type="date"
                  value={proximaFecha}
                  onChange={(e) => setProximaFecha(e.target.value)}
                  className={claseCampo}
                />
              </label>

              <label className="flex flex-col gap-1.5 sm:col-span-2">
                <span className={claseLabel}>Notas del acompañamiento</span>
                <textarea
                  value={notas}
                  onChange={(e) => setNotas(e.target.value)}
                  rows="4"
                  placeholder="Registre lo conversado, acuerdos y ruta de cuidado…"
                  className="w-full rounded-lg border border-line bg-surface px-2.5 py-2 text-[13.5px] text-ink outline-none transition-all duration-150 placeholder:text-ink-faint focus:border-sage focus:ring-2 focus:ring-sage/20"
                />
              </label>
            </div>

            <div className="mt-4 flex flex-wrap justify-end gap-2">
              <button
                type="button"
                onClick={onClose}
                className="rounded-lg px-4 py-2.5 text-[13px] font-medium text-ink-soft transition-colors duration-150 hover:bg-sage-tint hover:text-forest"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={guardando}
                className="rounded-lg bg-forest px-4 py-2.5 text-[13px] font-semibold text-canvas transition-colors duration-150 hover:bg-forest-hover disabled:cursor-not-allowed disabled:opacity-60"
              >
                {guardando ? 'Guardando…' : 'Guardar gestión'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
