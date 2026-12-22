import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, MotionConfig, motion, useReducedMotion } from 'framer-motion';
import { ArrowUpRight, Database, FileText, MessageCircle, ShieldCheck, Sliders } from 'lucide-react';

import { ViewTransition } from './components/MotionPrimitives.jsx';
import Header from './components/Header.jsx';
import FiltersBar from './components/FiltersBar.jsx';
import SidebarRail from './components/SidebarRail.jsx';
import KpiGrid from './components/KpiGrid.jsx';
import SemaphoreCard from './components/SemaphoreCard.jsx';
import DimensionsCard from './components/DimensionsCard.jsx';
import OverallScoreCard from './components/OverallScoreCard.jsx';
import PulseCardsRow from './components/PulseCardsRow.jsx';
import EvolutionChart from './components/EvolutionChart.jsx';
import TerritoryCompare from './components/TerritoryCompare.jsx';
import CasesTable from './components/CasesTable.jsx';
import PersonalizedSupport from './components/PersonalizedSupport.jsx';
import Footer from './components/Footer.jsx';
import { ToastStack, useToasts } from './components/ToastStack.jsx';
import { getCasos, getHealth, getPriorizacion, getReporte, getSummary } from './services/api.js';
import { exportReportePdf } from './utils/exportPdf.js';

/**
 * Estado vacío inicial: solo ceros y arreglos vacíos.
 * Todo valor real llega de la API; sin servidor/DATABASE_URL el tablero
 * muestra los estados vacíos exactos del diseño sin romperse.
 */
const RESUMEN_VACIO = {
  connected: false,
  kpis: {
    personasEscuchadas: 0,
    indiceSaludMental: null,
    alertasTriaje: 0,
    cobertura: { conEvaluaciones: 0, total: 0 },
  },
  distribucion: [],
  dimensiones: [],
  evolucion: [],
  comparativa: [],
  sedes: [],
};

const PERIODO_LABEL = { '7d': '7 días', '30d': '30 días', '90d': '90 días', '12m': '12 meses' };

/** Vista de Reportes: corte actual y exportación. */
function ReportesView({ resumen, casos, filtros, onExport, exporting, onOpenSupport }) {
  const kpis = resumen.kpis || {};
  const cobertura = kpis.cobertura || { conEvaluaciones: 0, total: 0 };
  const filas = [
    ['Personas escuchadas', kpis.personasEscuchadas ?? 0],
    [
      'Índice de salud mental',
      kpis.indiceSaludMental === null || kpis.indiceSaludMental === undefined
        ? 'Sin datos'
        : `${kpis.indiceSaludMental} / 100`,
    ],
    ['Alertas de triaje', kpis.alertasTriaje ?? 0],
    ['Cobertura territorial', `${cobertura.conEvaluaciones ?? 0} / ${cobertura.total ?? 0}`],
    ['Casos anonimizados', casos.length],
    [
      'Registros del semáforo',
      (resumen.distribucion || []).reduce((acc, d) => acc + (Number(d.cantidad) || 0), 0),
    ],
  ];

  return (
    <section aria-label="Reportes" className="p-4 sm:p-6">
      <div className="flex flex-wrap items-end justify-between gap-3 border-b border-line pb-4">
        <div className="min-w-0">
          <p className="text-[10px] font-semibold uppercase tracking-[0.08em] text-ink-faint">
            Reportes · corte de lectura
          </p>
          <h2 className="mt-1 font-display text-[22px] font-bold tracking-tight text-forest sm:text-[26px]">
            Reporte del periodo
          </h2>
          <p className="mt-1 max-w-[62ch] text-[12px] leading-snug text-ink-soft">
            El PDF se arma con los filtros activos y los datos visibles. Si el servidor no responde,
            se exporta la vista actual con sus vacíos.
          </p>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-full border border-line bg-surface px-3 py-1 text-[10.5px] font-semibold text-ink-soft">
          <span
            aria-hidden="true"
            className={`h-2 w-2 rounded-full ${resumen.connected ? 'bg-field' : 'bg-ochre'}`}
          />
          {resumen.connected ? 'DB en línea' : 'Sin conexión DB'}
        </span>
      </div>

      <div className="mt-5 grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="rounded-2xl border border-line bg-surface p-5 shadow-card">
          <dl className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {filas.map(([label, valor]) => (
              <div key={label} className="rounded-xl border border-line bg-panel/60 px-3.5 py-3">
                <dt className="text-[9.5px] font-semibold uppercase tracking-[0.06em] text-ink-faint">
                  {label}
                </dt>
                <dd className="mt-1 font-display text-[22px] font-bold leading-none tabular-nums tracking-tight text-forest">
                  {valor}
                </dd>
              </div>
            ))}
          </dl>

          <div className="mt-5 flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={onExport}
              disabled={exporting}
              className="btn-tactile inline-flex items-center gap-1.5 rounded-xl bg-forest px-4 py-2 text-[11.5px] font-semibold text-white shadow-card hover:bg-forest-hover disabled:opacity-50"
            >
              <FileText size={13} strokeWidth={2.1} aria-hidden="true" />
              {exporting ? 'Generando…' : 'Exportar PDF'}
            </button>
            <button
              type="button"
              onClick={onOpenSupport}
              className="btn-tactile inline-flex items-center gap-1.5 rounded-xl border border-line bg-surface px-3.5 py-2 text-[11.5px] font-semibold text-forest hover:border-sage/40 hover:bg-sage-tint"
            >
              Abrir acompañamiento
              <ArrowUpRight size={13} strokeWidth={2.1} aria-hidden="true" />
            </button>
            <span className="ml-auto text-[10px] font-medium uppercase tracking-[0.06em] text-ink-faint">
              {PERIODO_LABEL[filtros.periodo] || filtros.periodo} ·{' '}
              {filtros.sede === 'todas' ? 'Todas las sedes' : 'Sede filtrada'}
            </span>
          </div>
        </div>

        <aside className="relative overflow-hidden rounded-2xl border border-line bg-surface p-5 shadow-card">
          <div
            aria-hidden="true"
            className="topo-mesh pointer-events-none absolute inset-0 opacity-[0.03]"
          />
          <h3 className="relative text-[10.5px] font-bold uppercase tracking-[0.08em] text-ink-soft">
            Qué incluye el reporte
          </h3>
          <ul className="relative mt-3 space-y-2.5">
            {[
              'Indicadores del periodo y semáforo emocional',
              'Dimensiones psicosociales y evolución de 8 semanas',
              'Comparativa por sede o territorio',
              'Casos anonimizados y rutas de cuidado',
            ].map((t) => (
              <li
                key={t}
                className="flex items-start gap-2 border-b border-line/70 pb-2 text-[11.5px] leading-snug text-ink-soft last:border-b-0"
              >
                <span aria-hidden="true" className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-sage" />
                {t}
              </li>
            ))}
          </ul>
          <p className="relative mt-4 text-[10.5px] leading-relaxed text-ink-faint">
            Cero datos quemados: si la API no responde, el reporte sale con 0 / Sin datos y lo
            indica en el pie.
          </p>
        </aside>
      </div>
    </section>
  );
}

/** Vista de Ajustes / Diagnóstico de conexión y preferencias visuales. */
function AjustesView({ ritmo, onRitmoChange, dbConnected, whatsappConnected }) {
  return (
    <section aria-label="Ajustes y estado del observatorio" className="p-4 sm:p-6">
      <div className="border-b border-line pb-4">
        <p className="text-[10px] font-semibold uppercase tracking-[0.08em] text-ink-faint">
          Ajustes · sistema
        </p>
        <h2 className="mt-1 font-display text-[22px] font-bold tracking-tight text-forest sm:text-[26px]">
          Preferencias y estado
        </h2>
        <p className="mt-1 text-[12px] text-ink-soft">
          Control visual de animaciones y verificación en vivo de los servicios conectados.
        </p>
      </div>

      <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2">
        <div className="rounded-2xl border border-line bg-surface p-5 shadow-card">
          <div className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-sage-tint text-sage">
              <Sliders size={15} strokeWidth={2} aria-hidden="true" />
            </span>
            <div>
              <h3 className="font-display text-[13.5px] font-bold text-ink">
                Ritmo de movimiento
              </h3>
              <p className="text-[11px] text-ink-faint">
                Pausa animaciones ambientales si prefieres lectura quieta.
              </p>
            </div>
          </div>

          <div className="mt-4 inline-flex rounded-xl border border-line bg-panel p-1">
            {[
              { valor: 'normal', label: 'Normal' },
              { valor: 'calmo', label: 'Calmo' },
            ].map((op) => {
              const activo = ritmo === op.valor;
              return (
                <button
                  key={op.valor}
                  type="button"
                  aria-pressed={activo}
                  onClick={() => onRitmoChange?.(op.valor)}
                  className={`btn-tactile rounded-lg px-4 py-1.5 text-[11.5px] font-semibold transition-colors ${
                    activo
                      ? 'bg-forest text-white shadow-card'
                      : 'text-ink-soft hover:text-ink'
                  }`}
                >
                  {op.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="rounded-2xl border border-line bg-surface p-5 shadow-card">
          <div className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-panel text-forest">
              <ShieldCheck size={15} strokeWidth={2} aria-hidden="true" />
            </span>
            <div>
              <h3 className="font-display text-[13.5px] font-bold text-ink">
                Conexiones activas
              </h3>
              <p className="text-[11px] text-ink-faint">
                Respuesta en vivo de <code className="font-mono text-[10.5px]">GET /api/health</code>.
              </p>
            </div>
          </div>

          <div className="mt-4 divide-y divide-line rounded-xl border border-line bg-panel/60 px-3.5">
            <div className="flex items-center justify-between py-2.5 text-[11.5px]">
              <span className="flex items-center gap-2 text-ink-soft">
                <Database size={13} strokeWidth={2} aria-hidden="true" />
                PostgreSQL (Base de datos)
              </span>
              <span className="inline-flex items-center gap-1.5 font-semibold text-ink">
                <span
                  className={`h-2 w-2 rounded-full ${dbConnected ? 'bg-field' : 'bg-ochre'}`}
                />
                {dbConnected ? 'Conectada' : 'Sin conexión'}
              </span>
            </div>
            <div className="flex items-center justify-between py-2.5 text-[11.5px]">
              <span className="flex items-center gap-2 text-ink-soft">
                <MessageCircle size={13} strokeWidth={2} aria-hidden="true" />
                Integración WhatsApp
              </span>
              <span className="inline-flex items-center gap-1.5 font-semibold text-ink">
                <span
                  className={`h-2 w-2 rounded-full ${whatsappConnected ? 'bg-field' : 'bg-ochre'}`}
                />
                {whatsappConnected ? 'Conectada' : 'Sin conexión'}
              </span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export default function App() {
  const [vista, setVista] = useState('general');
  const [foco, setFoco] = useState('productividad');
  const [periodo, setPeriodo] = useState('30d');
  const [sede, setSede] = useState('todas');
  const [estadoEmocional, setEstadoEmocional] = useState('todos');
  const [q, setQ] = useState('');
  const [qBusqueda, setQBusqueda] = useState('');

  const [health, setHealth] = useState(null);
  const [resumen, setResumen] = useState(RESUMEN_VACIO);
  const [casos, setCasos] = useState([]);
  const [cola, setCola] = useState([]);
  const [cargandoCola, setCargandoCola] = useState(true);
  const [haCargadoCola, setHaCargadoCola] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [ritmo, setRitmo] = useState('normal');
  const reducirMovimiento = useReducedMotion();
  const [cargandoResumen, setCargandoResumen] = useState(true);
  const [haCargadoResumen, setHaCargadoResumen] = useState(false);
  const [cargandoCasos, setCargandoCasos] = useState(true);
  const [haCargadoCasos, setHaCargadoCasos] = useState(false);
  const { toasts, push: pushToast, dismiss: dismissToast } = useToasts();
  const montadoRef = useRef(true);

  useEffect(() => {
    montadoRef.current = true;
    return () => {
      montadoRef.current = false;
    };
  }, []);

  // Debounce de la búsqueda de la cola (300ms).
  useEffect(() => {
    const t = setTimeout(() => setQBusqueda(q.trim()), 300);
    return () => clearTimeout(t);
  }, [q]);

  const handleFoco = (nuevoFoco) => {
    setFoco(nuevoFoco);
    setSede('todas');
  };

  // Salud de la API / WhatsApp.
  useEffect(() => {
    let cancelado = false;
    getHealth()
      .then((r) => {
        if (!cancelado) setHealth(r.data);
      })
      .catch(() => {
        if (!cancelado) setHealth(null);
      });
    return () => {
      cancelado = true;
    };
  }, []);

  // Resumen del observatorio.
  useEffect(() => {
    if (vista === 'acompanamiento') return undefined;
    let cancelado = false;
    setCargandoResumen(true);
    getSummary({ foco, periodo, sede, estado_emocional: estadoEmocional })
      .then((r) => {
        if (!cancelado) setResumen({ ...RESUMEN_VACIO, ...r.data });
      })
      .catch(() => {
        if (!cancelado) setResumen(RESUMEN_VACIO);
      })
      .finally(() => {
        if (!cancelado) {
          setCargandoResumen(false);
          setHaCargadoResumen(true);
        }
      });
    return () => {
      cancelado = true;
    };
  }, [vista, foco, periodo, sede, estadoEmocional]);

  // Casos anonimizados (respaldo del PDF y lectura del periodo).
  useEffect(() => {
    if (vista === 'acompanamiento') return undefined;
    let cancelado = false;
    setCargandoCasos(true);
    getCasos({
      q: qBusqueda || undefined,
      foco,
      periodo,
      sede,
      estado_emocional: estadoEmocional,
    })
      .then((r) => {
        if (!cancelado) setCasos(r.data?.casos || []);
      })
      .catch(() => {
        if (!cancelado) setCasos([]);
      })
      .finally(() => {
        if (!cancelado) {
          setCargandoCasos(false);
          setHaCargadoCasos(true);
        }
      });
    return () => {
      cancelado = true;
    };
  }, [vista, foco, periodo, sede, estadoEmocional, qBusqueda]);

  // Cola de priorización con datos de contacto (endpoint real de acompañamiento).
  useEffect(() => {
    if (vista === 'acompanamiento') return undefined;
    let cancelado = false;
    setCargandoCola(true);
    getPriorizacion({ estado_emocional: estadoEmocional, sede })
      .then((r) => {
        if (!cancelado) setCola(r.data?.casos || []);
      })
      .catch(() => {
        if (!cancelado) setCola([]);
      })
      .finally(() => {
        if (!cancelado) {
          setCargandoCola(false);
          setHaCargadoCola(true);
        }
      });
    return () => {
      cancelado = true;
    };
  }, [vista, estadoEmocional, sede]);

  // Búsqueda local de la cola.
  const colaFiltrada = useMemo(() => {
    const termino = qBusqueda.toLowerCase();
    if (!termino) return cola;
    return cola.filter((c) =>
      `${c.nombre || ''} ${c.codigo_anonimo || ''} ${c.sede || ''}`
        .toLowerCase()
        .includes(termino)
    );
  }, [cola, qBusqueda]);

  const filtrosActuales = useCallback(
    () => ({
      foco,
      periodo,
      sede,
      estado_emocional: estadoEmocional,
      q: qBusqueda || undefined,
    }),
    [foco, periodo, sede, estadoEmocional, qBusqueda]
  );

  const handleExport = useCallback(async () => {
    if (exporting) return;
    setExporting(true);
    const filtros = filtrosActuales();
    try {
      const { data } = await getReporte(filtros);
      exportReportePdf(data);
      pushToast(
        'success',
        'Reporte exportado',
        'El PDF se generó con los filtros actuales.'
      );
    } catch {
      exportReportePdf({
        generadoEn: new Date().toISOString(),
        filtros,
        resumen,
        casos,
      });
      pushToast(
        'warn',
        'Reporte generado con la vista actual',
        'No fue posible contactar el servidor; se exportaron los datos visibles.'
      );
    } finally {
      if (montadoRef.current) setExporting(false);
    }
  }, [exporting, filtrosActuales, resumen, casos, pushToast]);

  const dbConnected = Boolean(health?.database?.connected);
  const whatsappConnected = Boolean(health?.whatsapp?.connected);

  const primeraCargaResumen = cargandoResumen && !haCargadoResumen;
  const primeraCargaCola = cargandoCola && !haCargadoCola;
  const primeraCargaCasos = cargandoCasos && !haCargadoCasos;
  const refrescando =
    vista !== 'acompanamiento' &&
    ((cargandoResumen && haCargadoResumen) || (cargandoCasos && haCargadoCasos));
  const peticionActiva =
    vista !== 'acompanamiento' && (cargandoResumen || cargandoCasos || cargandoCola);

  return (
    <MotionConfig reducedMotion="user">
      {/* Marco exterior suave verde campo (#8FC48A / #99C992) */}
      <div
        className={`min-h-screen p-2.5 sm:p-4 lg:p-6 ${
          ritmo === 'calmo' ? 'ritmo-calmo' : ''
        }`}
      >
        {peticionActiva && (
          <div
            className="fixed inset-x-0 top-0 z-[60] h-[2.5px] overflow-hidden"
            role="progressbar"
            aria-label="Cargando datos"
            aria-busy="true"
          >
            {reducirMovimiento ? (
              <div className="h-full w-2/5 bg-forest" />
            ) : (
              <motion.div
                className="h-full w-2/5 bg-gradient-to-r from-transparent via-forest to-transparent"
                initial={{ x: '-110%' }}
                animate={{ x: '260%' }}
                transition={{ duration: 1.1, ease: 'easeInOut', repeat: Infinity }}
              />
            )}
          </div>
        )}

        {/* Contenedor principal redondeado (rounded-3xl) */}
        <div className="mx-auto flex min-h-[calc(100vh-3rem)] max-w-[1440px] flex-col rounded-3xl border border-white/60 bg-canvas shadow-shell">
          {/* Barra superior compacta */}
          <Header
            vista={vista}
            onVistaChange={setVista}
            foco={foco}
            onFocoChange={handleFoco}
            sede={sede}
            onSedeChange={setSede}
            sedes={resumen.sedes || []}
            q={q}
            onQChange={setQ}
            whatsappConnected={whatsappConnected}
            dbConnected={dbConnected}
          />

          {/* Sub-barra de estado y acción */}
          {(vista === 'general' || vista === 'mapa') && (
            <FiltersBar
              periodo={periodo}
              onPeriodoChange={setPeriodo}
              sede={sede}
              onSedeChange={setSede}
              sedes={resumen.sedes || []}
              estadoEmocional={estadoEmocional}
              onEstadoChange={setEstadoEmocional}
              distribucion={resumen.distribucion}
              onExport={handleExport}
              exporting={exporting}
              onOpenSupport={() => setVista('acompanamiento')}
            />
          )}

          {/* Cuerpo: rail lateral estrecho + contenido */}
          <div className="flex min-h-0 flex-1 flex-col md:flex-row">
            <SidebarRail vista={vista} onVistaChange={setVista} />

            <main className="min-w-0 flex-1">
              <AnimatePresence mode="wait">
                <ViewTransition key={vista} viewKey={vista}>
                  {vista === 'acompanamiento' ? (
                    <PersonalizedSupport onVolverObservatorio={() => setVista('general')} />
                  ) : vista === 'reportes' ? (
                    <ReportesView
                      resumen={resumen}
                      casos={casos}
                      filtros={filtrosActuales()}
                      onExport={handleExport}
                      exporting={exporting}
                      onOpenSupport={() => setVista('acompanamiento')}
                    />
                  ) : vista === 'ajustes' ? (
                    <AjustesView
                      ritmo={ritmo}
                      onRitmoChange={setRitmo}
                      dbConnected={dbConnected}
                      whatsappConnected={whatsappConnected}
                    />
                  ) : vista === 'mapa' ? (
                    <section
                      aria-label="Vista territorial ampliada"
                      className={`p-3.5 transition-opacity duration-200 sm:p-5 ${
                        refrescando ? 'opacity-60' : 'opacity-100'
                      }`}
                    >
                      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <h1 className="font-display text-[20px] font-bold tracking-tight text-forest">
                            Territorio y cobertura por sede
                          </h1>
                          <p className="text-[11.5px] text-ink-soft">
                            {foco === 'productividad'
                              ? 'Fincas y empresas'
                              : 'Alcaldías y ONG'}{' '}
                            · {resumen.sedes?.length || 0} sedes registradas
                          </p>
                        </div>
                      </div>
                      <TerritoryCompare
                        comparativa={resumen.comparativa}
                        sedes={resumen.sedes}
                        cobertura={resumen.kpis?.cobertura}
                        sedeSeleccionada={sede}
                        onSelectSede={setSede}
                        loading={primeraCargaResumen}
                        className="min-h-[540px]"
                      />
                    </section>
                  ) : (
                    /* Vista principal: Split 2 columnas (~58% izq / ~42% der) */
                    <div
                      className={`space-y-4 p-3.5 transition-opacity duration-200 sm:p-5 ${
                        refrescando ? 'opacity-60' : 'opacity-100'
                      }`}
                    >
                      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12 lg:items-stretch">
                        {/* Columna izquierda (~58%): métricas, pulso, módulos y 3 tarjetas */}
                        <div className="flex min-w-0 flex-col gap-3.5 lg:col-span-7">
                          {/* Fila superior: 2×2 mini KPIs */}
                          <KpiGrid
                            kpis={resumen.kpis}
                            evolucion={resumen.evolucion || []}
                            casosCount={colaFiltrada.length}
                            loading={primeraCargaResumen || primeraCargaCola}
                          />

                          {/* Bloque central: Resumen / Clima-Pulso */}
                          <SemaphoreCard
                            kpis={resumen.kpis}
                            distribucion={resumen.distribucion}
                            loading={primeraCargaResumen}
                          />

                          {/* Fila media: 2 módulos (Dimensiones + Dona) */}
                          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-12">
                            <div className="min-w-0 sm:col-span-7">
                              <DimensionsCard
                                dimensiones={resumen.dimensiones}
                                loading={primeraCargaResumen}
                              />
                            </div>
                            <div className="min-w-0 sm:col-span-5">
                              <OverallScoreCard
                                kpis={resumen.kpis}
                                distribucion={resumen.distribucion}
                                loading={primeraCargaResumen}
                              />
                            </div>
                          </div>

                          {/* Fila inferior: 3 tarjetas visuales compactas */}
                          <PulseCardsRow
                            distribucion={resumen.distribucion}
                            estadoEmocional={estadoEmocional}
                            onEstadoChange={setEstadoEmocional}
                            loading={primeraCargaResumen}
                          />
                        </div>

                        {/* Columna derecha (~42%): Lienzo territorial vertical */}
                        <div className="min-w-0 lg:col-span-5">
                          <TerritoryCompare
                            comparativa={resumen.comparativa}
                            sedes={resumen.sedes}
                            cobertura={resumen.kpis?.cobertura}
                            sedeSeleccionada={sede}
                            onSelectSede={setSede}
                            loading={primeraCargaResumen}
                          />
                        </div>
                      </div>

                      {/* Sección complementaria: Evolución 8 semanas + Casos anonimizados */}
                      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
                        <div className="min-w-0 lg:col-span-5">
                          <EvolutionChart
                            evolucion={resumen.evolucion}
                            loading={primeraCargaResumen}
                          />
                        </div>
                        <div className="min-w-0 lg:col-span-7">
                          <CasesTable
                            casos={colaFiltrada}
                            q={q}
                            onQChange={setQ}
                            loading={primeraCargaCola || primeraCargaCasos}
                            onOpenSupport={() => setVista('acompanamiento')}
                          />
                        </div>
                      </div>
                    </div>
                  )}
                </ViewTransition>
              </AnimatePresence>
            </main>
          </div>

          <Footer ritmo={ritmo} onRitmoChange={setRitmo} />
        </div>
      </div>

      <ToastStack items={toasts} onDismiss={dismissToast} />
    </MotionConfig>
  );
}
