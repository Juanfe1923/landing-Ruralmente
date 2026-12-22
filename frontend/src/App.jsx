import { useCallback, useEffect, useRef, useState } from 'react';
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
    getSummary({ foco, periodo, sede, estado_emocional: estadoEmocional })
      .then((r) => {
        if (!cancelado) setResumen({ ...RESUMEN_VACIO, ...r.data });
      })
      .catch(() => {
        if (!cancelado) setResumen(RESUMEN_VACIO);
      });
    return () => {
      cancelado = true;
    };
  }, [vista, foco, periodo, sede, estadoEmocional]);

  // Casos anonimizados (incluye búsqueda).
  useEffect(() => {
    if (vista !== 'general') return undefined;
    let cancelado = false;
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
    } catch {
      // Sin API disponible se exporta igualmente el estado actual (vacíos).
      exportReportePdf({
        generadoEn: new Date().toISOString(),
        filtros,
        resumen,
        casos,
      });
    } finally {
      if (montadoRef.current) setExporting(false);
    }
  }, [exporting, filtrosActuales, resumen, casos]);

  const whatsappConnected = Boolean(health?.whatsapp?.connected);

  return (
    <div className="min-h-screen">
      <Header vista={vista} onVistaChange={setVista} whatsappConnected={whatsappConnected} />

      <main className="mx-auto w-full max-w-[1280px] px-4 sm:px-6">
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

            <KpiGrid kpis={resumen.kpis} evolucion={resumen.evolucion || []} />

            <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-2">
              <SemaphoreCard distribucion={resumen.distribucion} />
              <DimensionsCard dimensiones={resumen.dimensiones} />
            </div>

            <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-2">
              <EvolutionChart evolucion={resumen.evolucion} />
              <TerritoryCompare comparativa={resumen.comparativa} />
            </div>

            <CasesTable casos={casos} q={q} onQChange={setQ} />
          </>
        )}

        <Footer />
      </main>
    </div>
  );
}
