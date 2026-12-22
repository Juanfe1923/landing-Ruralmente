import { motion } from 'framer-motion';
import AnimatedCounter from './AnimatedCounter.jsx';
import InfoPopover from './InfoPopover.jsx';

/**
 * Dimensiones psicosociales con barras horizontales segmentadas y valor
 * alineado a la derecha. Delta real contra el periodo anterior ("—" sin dato).
 */

const ETIQUETAS = [
  {
    clave: 'carga_mental',
    label: 'Carga mental',
    ayuda: 'Mide qué tan pesada se siente la jornada entre la mente y el cuerpo.',
    accion: 'Si baja, revisa cargas y pausas; si sube, celebra lo que se está cuidando.',
  },
  {
    clave: 'agotamiento',
    label: 'Agotamiento',
    ayuda: 'Refleja el cansancio físico y emocional acumulado en las últimas semanas.',
    accion: 'Si baja, prioriza descansos y rutas de cuidado para esas personas.',
  },
  {
    clave: 'descanso',
    label: 'Descanso y sueño',
    ayuda: 'Mide qué tanto descansan las personas evaluadas en las últimas semanas.',
    accion: 'Si baja, conversa sobre rutinas de sueño y horarios de trabajo.',
  },
  {
    clave: 'clima_apoyo',
    label: 'Clima y apoyo',
    ayuda: 'Cuenta si el equipo se siente acompañado y apoyado entre compañeros.',
    accion: 'Si baja, abre espacios de encuentro y reconocimiento entre compañeros.',
  },
  {
    clave: 'motivacion',
    label: 'Motivación',
    ayuda: 'Muestra si las personas encuentran sentido en lo que hacen cada día.',
    accion: 'Si baja, conversa sobre lo que le da sentido a su trabajo hoy.',
  },
];

const SEGMENTOS = 10;

const nivel = (valor) => {
  if (valor === null || valor === undefined) {
    return { label: 'Sin datos', color: '#6B7D70', texto: 'text-ink-faint' };
  }
  if (valor >= 70) return { label: 'Alto', color: '#2E7D32', texto: 'text-ok-fg' };
  if (valor >= 50) return { label: 'Medio', color: '#D98A1C', texto: 'text-warn-fg' };
  return { label: 'Bajo', color: '#C62828', texto: 'text-alert-fg' };
};

function formatearDelta(delta) {
  if (delta === null || delta === undefined) return '—';
  const n = Number(delta);
  if (Number.isNaN(n)) return '—';
  const texto = Math.abs(n).toLocaleString('es-CO', {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  });
  if (n > 0) return `+${texto}`;
  if (n < 0) return `−${texto}`;
  return texto;
}

const claseDelta = (delta) => {
  if (delta === null || delta === undefined) return 'text-ink-faint';
  if (delta > 0) return 'text-ok-fg';
  if (delta < 0) return 'text-warn-fg';
  return 'text-ink-soft';
};

export default function DimensionsCard({ dimensiones = [], loading = false }) {
  const filas = ETIQUETAS.map((base) => {
    const dato = (dimensiones || []).find((d) => d.clave === base.clave);
    return {
      ...base,
      valor: dato ? dato.valor : null,
      delta: dato ? (dato.delta ?? null) : null,
    };
  });

  return (
    <article
      aria-label="Dimensiones psicosociales"
      className="card-hover flex h-full flex-col rounded-2xl border border-line bg-surface p-4 shadow-card sm:p-5"
    >
      <div className="flex items-center gap-1.5">
        <h2 className="font-display text-[14px] font-bold tracking-tight text-ink">
          Dimensiones psicosociales
        </h2>
        <InfoPopover
          text="Son las cinco áreas que se evalúan en cada persona: carga mental, agotamiento, descanso, clima de apoyo y motivación."
          accion="Compara las barras entre sí: la más baja pide una conversación o un ajuste primero."
          label="Qué son las dimensiones psicosociales"
          placement="bottom"
        />
        <span className="ml-auto rounded-full bg-panel px-2 py-0.5 text-[10px] font-semibold tabular-nums text-ink-faint">
          05 áreas
        </span>
      </div>

      {loading ? (
        <div className="mt-4 space-y-3.5" role="status" aria-label="Cargando dimensiones">
          {[0, 1, 2, 3, 4].map((i) => (
            <div key={i} aria-hidden="true" className="space-y-1.5">
              <div className="flex items-center justify-between">
                <div className="skeleton h-2.5 w-28 rounded" />
                <div className="skeleton h-2.5 w-10 rounded" />
              </div>
              <div className="flex gap-1">
                {Array.from({ length: SEGMENTOS }, (_, j) => (
                  <div key={j} className="skeleton h-2 flex-1 rounded-sm" />
                ))}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="mt-3 flex flex-1 flex-col justify-between gap-2.5">
          {filas.map((f) => {
            const sinDato = f.valor === null || f.valor === undefined;
            const n = nivel(f.valor);
            const llenos = sinDato
              ? 0
              : Math.round((Math.max(0, Math.min(100, Number(f.valor) || 0)) / 100) * SEGMENTOS);

            return (
              <div key={f.clave}>
                <div className="mb-1.5 flex items-center justify-between gap-2">
                  <span className="flex min-w-0 items-center gap-1 text-[11.5px] font-medium text-ink">
                    <span className="truncate">{f.label}</span>
                    <InfoPopover
                      text={f.ayuda}
                      accion={f.accion}
                      label={`Qué mide: ${f.label}`}
                      placement="bottom"
                    />
                  </span>
                  <div className="flex shrink-0 items-center gap-2 tabular-nums">
                    {!sinDato && (
                      <span className={`text-[10px] font-medium ${claseDelta(f.delta)}`}>
                        {formatearDelta(f.delta)}
                      </span>
                    )}
                    <span className="w-8 text-right text-[12px] font-bold text-ink">
                      {sinDato ? '—' : <AnimatedCounter value={f.valor} decimals={1} />}
                    </span>
                  </div>
                </div>

                {/* Barra horizontal segmentada */}
                <div
                  className="flex items-center gap-1"
                  role="img"
                  aria-label={`${f.label}: ${sinDato ? 'sin datos' : `${f.valor} sobre 100, nivel ${n.label}`}`}
                >
                  {Array.from({ length: SEGMENTOS }, (_, idx) => {
                    const activo = !sinDato && idx < llenos;
                    return (
                      <motion.span
                        key={idx}
                        className="h-2 flex-1 rounded-sm"
                        style={{
                          backgroundColor: activo ? n.color : '#E9EFE9',
                        }}
                        initial={{ opacity: 0.45, scaleY: 0.7 }}
                        animate={{ opacity: activo ? 1 : 0.75, scaleY: 1 }}
                        transition={{
                          duration: 0.28,
                          delay: idx * 0.02,
                          ease: [0.22, 1, 0.36, 1],
                        }}
                      />
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </article>
  );
}
