import { motion } from 'framer-motion';
import { ArrowUpRight, Mail, MessageCircle, NotebookPen, Phone, Search, Sprout } from 'lucide-react';

/**
 * Cola de casos anonimizados.
 * Tabla moderna con chips de prioridad, días sin contacto, búsqueda integrada
 * y acciones compactas (WhatsApp, Llamar, Correo, Gestionar). Las acciones de
 * contacto solo aparecen si el dato existe en la API.
 */

const LABEL_EMOCIONAL = {
  estable: 'Estable',
  seguimiento_preventivo: 'Preventivo',
  atencion_prioritaria: 'Prioritario',
};

const LABEL_GESTION = {
  sin_contactar: 'Sin contactar',
  en_seguimiento: 'En seguimiento',
  derivado: 'Derivado',
  cerrado: 'Cerrado',
};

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

function fechaCorta(valor) {
  if (!valor) return null;
  const fecha = new Date(valor);
  if (Number.isNaN(fecha.getTime())) return String(valor);
  return fecha.toLocaleDateString('es-CO', { day: '2-digit', month: 'short' });
}

export default function CasesTable({
  casos = [],
  q = '',
  onQChange,
  loading = false,
  onOpenSupport,
}) {
  const prioritarios = casos.filter((c) =>
    String(c.estado_emocional || '').includes('prioritaria')
  ).length;

  return (
    <article
      aria-label="Casos anonimizados y cola de priorización"
      className="flex h-full flex-col overflow-hidden rounded-2xl border border-line bg-surface shadow-card"
    >
      <div className="flex flex-wrap items-start justify-between gap-2 p-4 pb-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <h2 className="font-display text-[14px] font-bold tracking-tight text-ink">
              Casos anonimizados
            </h2>
            <span className="rounded-full border border-line bg-panel px-2 py-0.5 text-[9px] font-medium tabular-nums text-ink-faint">
              {casos.length} en cola
            </span>
            {prioritarios > 0 && (
              <span className="hidden rounded-full border border-alert-line bg-alert-bg px-2 py-0.5 text-[9px] font-semibold tabular-nums text-alert-fg sm:inline">
                {prioritarios} prioritarios
              </span>
            )}
          </div>
          <p className="mt-1 text-[10px] text-ink-faint">
            Seguimiento y rutas de cuidado · datos sin nombre
          </p>
        </div>

        <div className="flex w-full items-center gap-2 sm:w-auto">
          <label className="group flex min-w-0 flex-1 items-center gap-2 rounded-lg border border-line bg-panel/60 px-2.5 py-1.5 transition-colors focus-within:border-sage focus-within:bg-surface sm:w-[190px] sm:flex-none">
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
              onChange={(e) => onQChange(e.target.value)}
              placeholder="Buscar…"
              className="w-full bg-transparent text-[10.5px] text-ink outline-none placeholder:text-ink-faint"
            />
          </label>
          <button
            type="button"
            onClick={onOpenSupport}
            className="btn-tactile inline-flex shrink-0 items-center gap-1 rounded-lg border border-line bg-surface px-2 py-1.5 text-[10px] font-semibold text-forest hover:border-sage hover:bg-sage-tint"
          >
            Ver todo
            <ArrowUpRight size={11} strokeWidth={2.2} aria-hidden="true" />
          </button>
        </div>
      </div>

      <div className="min-h-0 flex-1 overflow-auto border-t border-line">
        <table className="w-full min-w-[340px] text-left sm:min-w-[560px] lg:min-w-[720px]">
          <thead className="sticky top-0 z-10 bg-surface">
            <tr className="text-[8.5px] font-semibold uppercase tracking-[0.08em] text-ink-faint">
              <th scope="col" className="px-4 py-2">Persona</th>
              <th scope="col" className="hidden px-3 py-2 md:table-cell">Sede</th>
              <th scope="col" className="hidden px-3 py-2 sm:table-cell">Prioridad</th>
              <th scope="col" className="hidden px-3 py-2 sm:table-cell">Gestión</th>
              <th scope="col" className="hidden px-3 py-2 lg:table-cell">Contacto</th>
              <th scope="col" className="px-4 py-2 text-right">Acciones</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line/70 border-t border-line/70">
            {loading ? (
              Array.from({ length: 5 }, (_, i) => (
                <tr key={i} className="border-b border-line/70" aria-hidden="true">
                  <td className="px-4 py-3">
                    <div className="skeleton h-2.5 w-24" />
                    <div className="skeleton mt-1.5 h-2 w-16" />
                  </td>
                  <td className="hidden px-3 py-3 md:table-cell"><div className="skeleton h-2.5 w-20" /></td>
                  <td className="hidden px-3 py-3 sm:table-cell"><div className="skeleton h-4 w-16 rounded-full" /></td>
                  <td className="hidden px-3 py-3 sm:table-cell"><div className="skeleton h-2.5 w-16" /></td>
                  <td className="hidden px-3 py-3 lg:table-cell"><div className="skeleton h-2.5 w-20" /></td>
                  <td className="px-4 py-3"><div className="skeleton ml-auto h-5 w-20" /></td>
                </tr>
              ))
            ) : casos.length === 0 ? (
              <tr>
                <td colSpan="6" className="px-5 py-12">
                  <div className="flex flex-col items-center gap-2 text-center">
                    <span className="flex h-10 w-10 items-center justify-center rounded-full bg-panel text-ink-faint">
                      <Sprout size={17} strokeWidth={1.6} aria-hidden="true" />
                    </span>
                    <p className="text-[12px] font-medium text-ink-soft">0 casos para mostrar</p>
                    <p className="max-w-[320px] text-[10.5px] leading-relaxed text-ink-faint">
                      Cuando el equipo registre rutas de cuidado, aparecerán aquí para hacerles
                      seguimiento.
                    </p>
                    <button
                      type="button"
                      onClick={onOpenSupport}
                      className="btn-tactile mt-1 inline-flex items-center gap-1 rounded-lg border border-line px-2.5 py-1.5 text-[10px] font-semibold text-forest hover:border-sage hover:bg-sage-tint"
                    >
                      Ir a Acompañamiento
                      <ArrowUpRight size={10} strokeWidth={2.2} aria-hidden="true" />
                    </button>
                  </div>
                </td>
              </tr>
            ) : (
              casos.map((c, i) => {
                const fecha = fechaCorta(c.ultimo_contacto);
                const dias = Number(c.dias_sin_contacto);
                const diasAltos = !Number.isNaN(dias) && dias >= 14;
                return (
                  <motion.tr
                    key={c.id || `${c.codigo_anonimo}-${i}`}
                    initial={{ opacity: 0, y: 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.2, delay: i * 0.025, ease: [0.22, 1, 0.36, 1] }}
                    className="row-hover text-[10.5px] text-ink"
                  >
                    <td className="px-4 py-2.5">
                      <div className="min-w-0">
                        <p className="truncate font-semibold leading-tight">
                          {c.nombre || c.codigo_anonimo}
                        </p>
                        <p className="truncate text-[8.5px] tabular-nums text-ink-faint">
                          {c.codigo_anonimo}
                          <span className="md:hidden"> · {c.sede || 'Sin sede'}</span>
                        </p>
                        {c.estado_emocional && (
                          <span
                            className={`mt-0.5 inline-flex rounded-full border px-1.5 py-px text-[8px] font-semibold sm:hidden ${claseEmocional(
                              c.estado_emocional
                            )}`}
                          >
                            {LABEL_EMOCIONAL[c.estado_emocional] || c.estado_emocional}
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="hidden max-w-[120px] truncate px-3 py-2.5 text-ink-soft md:table-cell">
                      {c.sede || '—'}
                    </td>
                    <td className="hidden px-3 py-2.5 sm:table-cell">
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
                    <td className="hidden px-3 py-2.5 sm:table-cell">
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-1.5 py-0.5 text-[8.5px] font-semibold ${claseGestion(
                          c.estado_gestion
                        )}`}
                      >
                        <span aria-hidden="true" className="h-1 w-1 rounded-full bg-current opacity-70" />
                        {LABEL_GESTION[c.estado_gestion] || c.estado_gestion || 'Sin contactar'}
                      </span>
                    </td>
                    <td className="hidden px-3 py-2.5 leading-tight text-ink-faint lg:table-cell">
                      {fecha ? (
                        <>
                          <span className="block font-medium text-ink-soft">{fecha}</span>
                          {c.dias_sin_contacto !== null && c.dias_sin_contacto !== undefined && (
                            <span
                              className={`text-[8.5px] tabular-nums ${
                                diasAltos ? 'font-semibold text-warn-fg' : ''
                              }`}
                            >
                              hace {c.dias_sin_contacto}d
                            </span>
                          )}
                        </>
                      ) : (
                        <span className="text-[9px]">Sin contacto</span>
                      )}
                    </td>
                    <td className="px-4 py-2.5">
                      <div className="flex items-center justify-end gap-0.5">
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
                              className="btn-tactile hidden h-6 w-6 items-center justify-center rounded-md text-ink-faint hover:bg-sage-tint hover:text-sage sm:inline-flex"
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
                            className="btn-tactile hidden h-6 w-6 items-center justify-center rounded-md text-ink-faint hover:bg-sage-tint hover:text-sage md:inline-flex"
                          >
                            <Mail size={12} strokeWidth={2} aria-hidden="true" />
                          </a>
                        )}
                        <button
                          type="button"
                          onClick={onOpenSupport}
                          className="btn-tactile ml-0.5 inline-flex h-6 items-center gap-1 rounded-md bg-forest px-1.5 text-[8.5px] font-semibold text-surface hover:bg-forest-hover"
                        >
                          <NotebookPen size={10} strokeWidth={2} aria-hidden="true" />
                          Gestionar
                        </button>
                      </div>
                    </td>
                  </motion.tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      <div className="flex items-center justify-between gap-2 border-t border-line px-4 py-2 text-[8.5px] font-medium uppercase tracking-[0.06em] text-ink-faint">
        <span>Rutas anonimizadas</span>
        <span>Sin datos clínicos</span>
      </div>
    </article>
  );
}
