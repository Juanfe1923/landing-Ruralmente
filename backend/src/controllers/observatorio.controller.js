'use strict';

const { query, isDbConfigured, checkConnection } = require('../config/db');

/**
 * Taxonomía (nombres estructurales, NO datos): son las etiquetas fijas del
 * tablero definidas en el diseño. Todos los valores numéricos provienen
 * siempre de la base de datos; sin DB se devuelven en 0 / null.
 */
const DIMENSIONES = [
  { clave: 'carga_mental', label: 'Carga mental y estrés laboral' },
  { clave: 'agotamiento', label: 'Agotamiento físico y emocional' },
  { clave: 'descanso', label: 'Calidad de descanso y sueño' },
  { clave: 'clima_apoyo', label: 'Clima y apoyo entre compañeros' },
  { clave: 'motivacion', label: 'Motivación y sentido de propósito' },
];

const SEMAFORO = [
  { clave: 'estable', label: 'Bienestar Estable', color: '#3e7d2c' },
  { clave: 'seguimiento_preventivo', label: 'Seguimiento Preventivo', color: '#e3a008' },
  { clave: 'atencion_prioritaria', label: 'Atención Prioritaria', color: '#c81e1e' },
];

const FOCOS_VALIDOS = ['productividad', 'comunidad'];
const ESTADOS_VALIDOS = SEMAFORO.map((s) => s.clave);

/** Mapa de periodo (query) -> intervalo SQL de PostgreSQL. */
const PERIODOS = {
  '7d': "interval '7 days'",
  '30d': "interval '30 days'",
  ultimos_30_dias: "interval '30 days'",
  '90d': "interval '90 days'",
  ultimos_90_dias: "interval '90 days'",
  '12m': "interval '12 months'",
  anio: "interval '12 months'",
  todo: null,
};

function normalizarFiltros(raw = {}) {
  const focoRaw = String(raw.foco || 'productividad').toLowerCase();
  const foco = FOCOS_VALIDOS.includes(focoRaw) ? focoRaw : 'productividad';

  const periodoRaw = String(raw.periodo || '30d').toLowerCase();
  const periodo = PERIODOS[periodoRaw] !== undefined ? periodoRaw : '30d';

  const sedeRaw = raw.sede !== undefined && raw.sede !== null ? String(raw.sede).trim() : '';
  const sede =
    sedeRaw === '' || sedeRaw.toLowerCase() === 'todas' || sedeRaw === '0' ? 'todas' : sedeRaw;

  const estadoRaw = String(raw.estado_emocional || 'todos').toLowerCase();
  const estado_emocional = ESTADOS_VALIDOS.includes(estadoRaw) ? estadoRaw : 'todos';

  const q = String(raw.q || '').trim();

  return { foco, periodo, sede, estado_emocional, q };
}

/**
 * Payload vacío exacto para cuando no hay DATABASE_URL (o la DB no responde).
 * El frontend lo muestra tal cual: 0, Sin datos, 0 sedes, 0 casos, etc.
 */
function resumenVacio(filtros, conectado) {
  return {
    connected: conectado,
    filtros,
    kpis: {
      personasEscuchadas: 0,
      indiceSaludMental: null,
      alertasTriaje: 0,
      cobertura: { conEvaluaciones: 0, total: 0 },
    },
    distribucion: SEMAFORO.map((s) => ({
      clave: s.clave,
      label: s.label,
      color: s.color,
      cantidad: 0,
      porcentaje: 0,
    })),
    dimensiones: DIMENSIONES.map((d) => ({ clave: d.clave, label: d.label, valor: null, delta: null })),
    evolucion: Array.from({ length: 8 }, (_, i) => ({
      semana: `Sem ${i + 1}`,
      valor: null,
    })),
    // Comparativa por sede y listado de sedes para el select de filtros:
    // vacíos hasta que exista una base real con sedes registradas.
    comparativa: [],
    sedes: [],
  };
}

function casosVacios(filtros, conectado) {
  return { connected: conectado, filtros, casos: [], total: 0 };
}

/**
 * Construye las cláusulas WHERE parametrizadas para tablas con alias.
 * `alias` debe ser el alias de la tabla de evaluaciones/casos (e o c).
 * Si `incluirSede` es false se omite el filtro de sede (útil para cobertura).
 */
function construirWhere(filtros, alias, { incluirSede = true, incluirPeriodo = true } = {}) {
  const params = [];
  const condiciones = [];

  params.push(filtros.foco);
  condiciones.push(`${alias}.foco = $${params.length}`);

  if (incluirPeriodo && PERIODOS[filtros.periodo]) {
    // evaluaciones_bienestar usa fecha_evaluacion; casos_seguimiento, fecha_registro.
    const campoFecha = alias === 'c' ? 'fecha_registro' : 'fecha_evaluacion';
    condiciones.push(`${alias}.${campoFecha} >= NOW() - ${PERIODOS[filtros.periodo]}`);
  }

  if (
    incluirSede &&
    filtros.sede !== 'todas' &&
    `${alias}.sede_id`
  ) {
    // Acepta id (uuid) o nombre de sede, según lo que envíe el cliente.
    const esUuid =
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(filtros.sede);
    params.push(esUuid ? filtros.sede : filtros.sede);
    if (esUuid) {
      condiciones.push(`${alias}.sede_id = $${params.length}::uuid`);
    } else {
      condiciones.push(`EXISTS (
        SELECT 1 FROM sedes_territorios s
        WHERE s.id = ${alias}.sede_id AND s.nombre ILIKE $${params.length}
      )`);
    }
  }

  if (filtros.estado_emocional !== 'todos') {
    params.push(filtros.estado_emocional);
    condiciones.push(`${alias}.estado_emocional = $${params.length}`);
  }

  return { where: condiciones.length ? `WHERE ${condiciones.join(' AND ')}` : '', params };
}

async function obtenerResumen(filtros) {
  if (!isDbConfigured()) return resumenVacio(filtros, false);

  const estadoDb = await checkConnection();
  if (!estadoDb.connected) return resumenVacio(filtros, false);

  try {
    const { where, params } = construirWhere(filtros, 'e');

    // --- KPIs principales ---
    const [kpiRows] = await Promise.all([
      query(
        `SELECT
           COUNT(DISTINCT e.codigo_anonimo)::int AS personas_escuchadas,
           ROUND(AVG(e.indice_salud_mental)::numeric, 1) AS indice_salud_mental,
           COUNT(*) FILTER (WHERE e.estado_emocional = 'atencion_prioritaria')::int AS alertas
         FROM evaluaciones_bienestar e
         ${where}`,
        params
      ),
    ]);
    const kpi = kpiRows[0] || {};

    // --- Cobertura territorial (sin filtro de sede, sí foco/periodo/estado) ---
    const coberturaWhere = construirWhere(filtros, 'e', { incluirSede: false });
    const [coberturaRows, totalSedesRows] = await Promise.all([
      query(
        `SELECT COUNT(DISTINCT e.sede_id)::int AS con_evaluaciones
         FROM evaluaciones_bienestar e
         ${coberturaWhere.where}`,
        coberturaWhere.params
      ),
      query(
        `SELECT COUNT(*)::int AS total FROM sedes_territorios
         WHERE activa = true AND foco = $1`,
        [filtros.foco]
      ),
    ]);

    // --- Distribución del estado emocional (semáforo) ---
    const distRows =
      (await query(
        `SELECT e.estado_emocional AS clave, COUNT(*)::int AS cantidad
         FROM evaluaciones_bienestar e
         ${where}
         GROUP BY e.estado_emocional`,
        params
      )) || [];
    const totalDist = distRows.reduce((acc, r) => acc + Number(r.cantidad || 0), 0);
    const porClave = Object.fromEntries(distRows.map((r) => [r.clave, Number(r.cantidad || 0)]));
    const distribucion = SEMAFORO.map((s) => {
      const cantidad = porClave[s.clave] || 0;
      return {
        ...s,
        cantidad,
        porcentaje: totalDist > 0 ? Math.round((cantidad / totalDist) * 1000) / 10 : 0,
      };
    });

    // --- Dimensiones evaluadas (promedio de puntaje 0-100 por dimensión) ---
    const dimRows =
      (await query(
        `SELECT d.dimension AS clave, ROUND(AVG(d.puntaje)::numeric, 1) AS valor
         FROM evaluacion_dimensiones d
         JOIN evaluaciones_bienestar e ON e.id = d.evaluacion_id
         ${where}
         GROUP BY d.dimension`,
        params
      )) || [];
    const dimPorClave = Object.fromEntries(
      dimRows.map((r) => [r.clave, r.valor === null ? null : Number(r.valor)])
    );

    // Variación (delta) contra el periodo inmediatamente anterior de igual
    // longitud, con los mismos foco/sede/estado: dato real derivado, nunca
    // estimado. Sin periodo acotado o sin datos previos, delta queda null.
    let deltaPorClave = {};
    const intervaloPeriodo = PERIODOS[filtros.periodo];
    if (intervaloPeriodo) {
      try {
        const prevWhere = construirWhere(filtros, 'e', { incluirPeriodo: false });
        const prevRows =
          (await query(
            `SELECT d.dimension AS clave, ROUND(AVG(d.puntaje)::numeric, 1) AS valor
             FROM evaluacion_dimensiones d
             JOIN evaluaciones_bienestar e ON e.id = d.evaluacion_id
             ${prevWhere.where}
               AND e.fecha_evaluacion >= NOW() - (${intervaloPeriodo} * 2)
               AND e.fecha_evaluacion < NOW() - ${intervaloPeriodo}
             GROUP BY d.dimension`,
            prevWhere.params
          )) || [];
        deltaPorClave = Object.fromEntries(
          prevRows.map((r) => {
            const actual = dimPorClave[r.clave];
            const previo = r.valor === null ? null : Number(r.valor);
            if (actual === null || actual === undefined || previo === null) {
              return [r.clave, null];
            }
            return [r.clave, Math.round((actual - previo) * 10) / 10];
          })
        );
      } catch (err) {
        console.error('[observatorio] delta dimensiones:', err.message);
        deltaPorClave = {};
      }
    }

    const dimensiones = DIMENSIONES.map((d) => ({
      clave: d.clave,
      label: d.label,
      valor: dimPorClave[d.clave] ?? null,
      delta: deltaPorClave[d.clave] ?? null,
    }));

    // --- Evolución: últimas 8 semanas (ignora `periodo`, manda el título de la tarjeta) ---
    const semanaWhere = construirWhere(filtros, 'e', { incluirPeriodo: false });
    const evoRows =
      (await query(
        `SELECT date_trunc('week', e.fecha_evaluacion) AS semana_inicio,
                ROUND(AVG(e.indice_salud_mental)::numeric, 1) AS valor,
                COUNT(*)::int AS cantidad
         FROM evaluaciones_bienestar e
         ${semanaWhere.where}
           AND e.fecha_evaluacion >= date_trunc('week', NOW()) - interval '7 weeks'
         GROUP BY 1
         ORDER BY 1`,
        semanaWhere.params
      )) || [];

    const inicioSerie = new Date();
    inicioSerie.setHours(0, 0, 0, 0);
    // Retroceder hasta el lunes de hace 7 semanas (date_trunc('week') en PG = lunes).
    const dia = inicioSerie.getDay();
    const diffAlLunes = (dia + 6) % 7;
    inicioSerie.setDate(inicioSerie.getDate() - diffAlLunes - 7 * 7);

    // Comparar en UTC: date_trunc de PG llega en UTC y el servidor puede
    // estar en otra zona horaria (si no, el lunes se desfasa un día).
    const inicioUtcMs = Date.UTC(
      inicioSerie.getFullYear(),
      inicioSerie.getMonth(),
      inicioSerie.getDate()
    );
    const evolucion = Array.from({ length: 8 }, (_, i) => {
      const esperadoUtcMs = inicioUtcMs + i * 7 * 24 * 60 * 60 * 1000;
      const fila = evoRows.find((r) => {
        const fecha = new Date(r.semana_inicio);
        const fechaUtcMs = Date.UTC(
          fecha.getUTCFullYear(),
          fecha.getUTCMonth(),
          fecha.getUTCDate()
        );
        return fechaUtcMs === esperadoUtcMs;
      });
      return {
        semana: `Sem ${i + 1}`,
        valor: fila && fila.valor !== null ? Number(fila.valor) : null,
        cantidad: fila ? Number(fila.cantidad) : 0,
      };
    });

    // --- Comparativa por sede + listado de sedes para el filtro ---
    const [comparativaRows, sedesRows] = await Promise.all([
      query(
        `SELECT s.nombre AS sede,
                ROUND(AVG(e.indice_salud_mental)::numeric, 1) AS valor,
                ROUND(MIN(e.indice_salud_mental)::numeric, 1) AS minimo,
                ROUND(MAX(e.indice_salud_mental)::numeric, 1) AS maximo,
                COUNT(*)::int AS cantidad
         FROM evaluaciones_bienestar e
         JOIN sedes_territorios s ON s.id = e.sede_id
         ${where}
         GROUP BY s.nombre
         ORDER BY valor DESC NULLS LAST, s.nombre ASC`,
        params
      ),
      query(
        `SELECT s.id, s.nombre, s.tipo, s.foco
         FROM sedes_territorios s
         WHERE s.activa = true AND s.foco = $1
         ORDER BY s.nombre ASC`,
        [filtros.foco]
      ),
    ]);

    return {
      connected: true,
      filtros,
      kpis: {
        personasEscuchadas: Number(kpi.personas_escuchadas || 0),
        indiceSaludMental:
          kpi.indice_salud_mental === null || kpi.indice_salud_mental === undefined
            ? null
            : Number(kpi.indice_salud_mental),
        alertasTriaje: Number(kpi.alertas || 0),
        cobertura: {
          conEvaluaciones: Number((coberturaRows[0] || {}).con_evaluaciones || 0),
          total: Number((totalSedesRows[0] || {}).total || 0),
        },
      },
      distribucion,
      dimensiones,
      evolucion,
      comparativa: (comparativaRows || []).map((r) => ({
        sede: r.sede,
        valor: r.valor === null ? null : Number(r.valor),
        minimo: r.minimo === null || r.minimo === undefined ? null : Number(r.minimo),
        maximo: r.maximo === null || r.maximo === undefined ? null : Number(r.maximo),
        cantidad: Number(r.cantidad || 0),
      })),
      sedes: sedesRows || [],
    };
  } catch (err) {
    // DB configurada pero con error (tablas inexistentes, etc.): no romper el
    // frontend; se reporta como no conectado y el tablero muestra vacíos.
    console.error('[observatorio] obtenerResumen:', err.message);
    return resumenVacio(filtros, false);
  }
}

async function obtenerCasos(filtros) {
  if (!isDbConfigured()) return casosVacios(filtros, false);
  const estadoDb = await checkConnection();
  if (!estadoDb.connected) return casosVacios(filtros, false);

  try {
    const { where, params } = construirWhere(filtros, 'c');
    const condiciones = [where];
    let sql = `
      SELECT
        c.codigo_anonimo,
        COALESCE(c.sede_nombre, s.nombre, '') AS sede,
        c.dimension_principal,
        c.nivel_riesgo,
        c.ruta_cuidado,
        c.estado_emocional,
        c.fecha_registro
      FROM casos_seguimiento c
      LEFT JOIN sedes_territorios s ON s.id = c.sede_id
      ${where}`;

    if (filtros.q) {
      params.push(`%${filtros.q}%`);
      sql += (condiciones[0] ? ' AND' : ' WHERE') +
        ` (c.codigo_anonimo ILIKE $${params.length} OR COALESCE(c.sede_nombre, s.nombre, '') ILIKE $${params.length})`;
    }

    sql += ' ORDER BY c.fecha_registro DESC LIMIT 100';

    const rows = (await query(sql, params)) || [];
    return {
      connected: true,
      filtros,
      casos: rows.map((r) => ({
        codigo_anonimo: r.codigo_anonimo,
        sede: r.sede,
        dimension_principal: r.dimension_principal || '',
        nivel_riesgo: r.nivel_riesgo || '',
        ruta_cuidado: r.ruta_cuidado || '',
        estado_emocional: r.estado_emocional || '',
        fecha_registro: r.fecha_registro,
      })),
      total: rows.length,
    };
  } catch (err) {
    console.error('[observatorio] obtenerCasos:', err.message);
    return casosVacios(filtros, false);
  }
}

/** GET /api/observatorio/summary */
async function getSummary(req, res) {
  const filtros = normalizarFiltros(req.query);
  const resumen = await obtenerResumen(filtros);
  return res.json(resumen);
}

/** GET /api/observatorio/casos */
async function getCasos(req, res) {
  const filtros = normalizarFiltros(req.query);
  const resultado = await obtenerCasos(filtros);
  return res.json(resultado);
}

/** POST /api/observatorio/casos — 503 si no hay DB configurada. */
async function createCaso(req, res) {
  if (!isDbConfigured()) {
    return res.status(503).json({
      connected: false,
      error: 'Base de datos no configurada: no es posible registrar rutas de cuidado.',
    });
  }

  const {
    codigo_anonimo,
    sede_id,
    sede_nombre,
    sede,
    foco,
    dimension_principal,
    nivel_riesgo,
    ruta_cuidado,
    estado_emocional,
  } = req.body || {};

  if (!codigo_anonimo || !ruta_cuidado) {
    return res.status(400).json({
      connected: true,
      error: 'codigo_anonimo y ruta_cuidado son obligatorios.',
    });
  }

  const estadoDb = await checkConnection();
  if (!estadoDb.connected) {
    return res.status(503).json({
      connected: false,
      error: 'Base de datos no disponible: no es posible registrar rutas de cuidado.',
    });
  }

  try {
    const esUuid =
      sede_id && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(sede_id);
    const rows = await query(
      `INSERT INTO casos_seguimiento
         (codigo_anonimo, sede_id, sede_nombre, foco, dimension_principal, nivel_riesgo, ruta_cuidado, estado_emocional)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
       RETURNING id, codigo_anonimo, sede_nombre, foco, dimension_principal, nivel_riesgo, ruta_cuidado, estado_emocional, fecha_registro`,
      [
        String(codigo_anonimo).trim(),
        esUuid ? sede_id : null,
        sede_nombre || sede || null,
        FOCOS_VALIDOS.includes(foco) ? foco : 'productividad',
        dimension_principal || null,
        nivel_riesgo || null,
        String(ruta_cuidado).trim(),
        ESTADOS_VALIDOS.includes(estado_emocional) ? estado_emocional : null,
      ]
    );
    return res.status(201).json({ connected: true, caso: rows[0] });
  } catch (err) {
    console.error('[observatorio] createCaso:', err.message);
    return res.status(500).json({ connected: false, error: 'Error al registrar el caso.' });
  }
}

/** GET /api/observatorio/reporte — payload estructurado para exportar el PDF. */
async function getReporte(req, res) {
  const filtros = normalizarFiltros(req.query);
  const [resumen, casos] = await Promise.all([obtenerResumen(filtros), obtenerCasos(filtros)]);
  return res.json({
    connected: resumen.connected,
    generadoEn: new Date().toISOString(),
    titulo: 'Observatorio de Salud Mental y Bienestar — Grupo Ruralmente S.A.S. BIC',
    filtros,
    resumen,
    casos: casos.casos,
    totalCasos: casos.total,
  });
}

module.exports = {
  getSummary,
  getCasos,
  createCaso,
  getReporte,
  // Exportados para reutilización/pruebas:
  normalizarFiltros,
  resumenVacio,
  casosVacios,
  DIMENSIONES,
  SEMAFORO,
};
