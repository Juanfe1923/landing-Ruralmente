import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, MotionConfig, motion, useReducedMotion } from 'framer-motion';
import { ViewTransition } from './components/MotionPrimitives.jsx';
import Header from './components/Header.jsx';
import FiltersBar from './components/FiltersBar.jsx';
import KpiGrid from './components/KpiGrid.jsx';
import SemaphoreCard from './components/SemaphoreCard.jsx';
import DimensionsCard from './components/DimensionsCard.jsx';
import EvolutionChart from './components/EvolutionChart.jsx';
import TerritoryCompare from './components/TerritoryCompare.jsx';
import CasesTable from './components/CasesTable.jsx';
import PersonalizedSupport from './components/PersonalizedSupport.jsx';
import Footer from './components/Footer.jsx';
import { ToastStack, useToasts } from './components/ToastStack.jsx';
import { getCasos, getHealth, getReporte, getSummary } from './services/api.js';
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

export default function App() {
  // Vista principal: 'general' (Observatorio) | 'acompanamiento' (Personalizado).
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
  const [exporting, setExporting] = useState(false);
  // Ritmo ambiental: 'normal' (capas continuas activas) | 'calmo' (pausadas).
  const [ritmo, setRitmo] = useState('normal');
  const reducirMovimiento = useReducedMotion();
  // Carga: skeleton solo en la primera pasada; luego opacidad de refresco.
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

  // Debounce de la búsqueda de la tabla (300ms).
  useEffect(() => {
    const t = setTimeout(() => setQBusqueda(q.trim()), 300);
    return () => clearTimeout(t);
  }, [q]);

  // Al cambiar de foco, la sede seleccionada puede no existir en el otro listado.
  const handleFoco = (nuevoFoco) => {
    setFoco(nuevoFoco);
    setSede('todas');
  };

  // Salud de la API / WhatsApp (una vez al montar).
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

  // Resumen (KPIs, semáforo, dimensiones, evolución, comparativa, sedes).
  // Solo en la vista general: en Acompañamiento manda su propio endpoint.
  useEffect(() => {
    if (vista !== 'general') return undefined;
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

  // Casos anonimizados (incluye búsqueda).
  useEffect(() => {
    if (vista !== 'general') return undefined;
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
      // Sin API disponible se exporta igualmente el estado actual (vacíos).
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

  const whatsappConnected = Boolean(health?.whatsapp?.connected);

  // Primera carga = skeletons; recargas posteriores solo atenúan (sin parpadeo).
  const primeraCargaResumen = cargandoResumen && !haCargadoResumen;
  const primeraCargaCasos = cargandoCasos && !haCargadoCasos;
  const refrescando =
    (cargandoResumen && haCargadoResumen) || (cargandoCasos && haCargadoCasos);
  const peticionActiva = cargandoResumen || cargandoCasos;

  // Entrada escalonada de bloques (solo al montar la vista general).
  const entrada = (delay) => ({
    initial: { opacity: 0, y: 8 },
    animate: { opacity: 1, y: 0 },
    transition: { duration: 0.25, delay, ease: 'easeOut' },
  });

  return (
    <MotionConfig reducedMotion="user">
      <div className={`min-h-screen ${ritmo === 'calmo' ? 'ritmo-calmo' : ''}`}>
        {/* Barra superior fina (2px): indicador de petición activa */}
        {peticionActiva && (
          <div
            className="fixed inset-x-0 top-0 z-[60] h-[2px] overflow-hidden"
            role="progressbar"
            aria-label="Cargando datos"
            aria-busy="true"
          >
            {reducirMovimiento ? (
              <div className="h-full w-2/5 bg-ochre" />
            ) : (
              <motion.div
                className="h-full w-2/5 bg-ochre"
                initial={{ x: '-110%' }}
                animate={{ x: '260%' }}
                transition={{ duration: 1.1, ease: 'easeInOut', repeat: Infinity }}
              />
            )}
          </div>
        )}

        <Header vista={vista} onVistaChange={setVista} whatsappConnected={whatsappConnected} />

        <main className="mx-auto w-full max-w-[1280px] px-4 sm:px-6">
          <AnimatePresence mode="wait">
            <ViewTransition key={vista} viewKey={vista}>
              {vista === 'acompanamiento' ? (
                <PersonalizedSupport />
              ) : (
                <>
                  <FiltersBar
                    foco={foco}
                    onFocoChange={handleFoco}
                    periodo={periodo}
                    onPeriodoChange={setPeriodo}
                    sede={sede}
                    onSedeChange={setSede}
                    sedes={resumen.sedes || []}
                    estadoEmocional={estadoEmocional}
                    onEstadoChange={setEstadoEmocional}
                    onExport={handleExport}
                    exporting={exporting}
                  />

                  <div
                    className={`transition-opacity duration-200 ${
                      refrescando ? 'opacity-60' : 'opacity-100'
                    }`}
                  >
                    <motion.div {...entrada(0)}>
                      <KpiGrid
                        kpis={resumen.kpis}
                        evolucion={resumen.evolucion || []}
                        loading={primeraCargaResumen}
                      />
                    </motion.div>

                    <motion.div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-2" {...entrada(0.05)}>
                      <SemaphoreCard
                        distribucion={resumen.distribucion}
                        loading={primeraCargaResumen}
                      />
                      <DimensionsCard
                        dimensiones={resumen.dimensiones}
                        loading={primeraCargaResumen}
                      />
                    </motion.div>

                    <motion.div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-2" {...entrada(0.1)}>
                      <EvolutionChart
                        evolucion={resumen.evolucion}
                        loading={primeraCargaResumen}
                      />
                      <TerritoryCompare
                        comparativa={resumen.comparativa}
                        loading={primeraCargaResumen}
                      />
                    </motion.div>

                    <motion.div {...entrada(0.15)}>
                      <CasesTable
                        casos={casos}
                        q={q}
                        onQChange={setQ}
                        loading={primeraCargaCasos}
                      />
                    </motion.div>
                  </div>
                </>
              )}
            </ViewTransition>
          </AnimatePresence>

          <Footer ritmo={ritmo} onRitmoChange={setRitmo} />
        </main>
      </div>

      <ToastStack items={toasts} onDismiss={dismissToast} />
    </MotionConfig>
  );
}
