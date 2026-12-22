'use strict';

const { query, withTransaction, isDbConfigured, checkConnection } = require('../config/db');

/**
 * Acompañamiento Personalizado.
 *
 * La fuente de casos es `casos_seguimiento` (la tabla anonimizada del
 * tablero; es el equivalente en este esquema a `casos_anonimizados`).
 * Cada gestión registrada vive en `acompanamientos` y, al crearse, actualiza
 * en la misma transacción `casos_seguimiento.estado_gestion`.
 *
 * Sin DATABASE_URL: las lecturas devuelven contadores en 0 y listas vacías
 * (`connected:false`); la escritura responde 503. Cero datos quemados.
 */

const CANALES_VALIDOS = ['whatsapp', 'llamada', 'correo', 'presencial'];
const ESTADOS_GESTION_VALIDOS = ['sin_contactar', 'en_seguimiento', 'derivado', 'cerrado'];
const ESTADOS_EMOCIONALES_VALIDOS = ['estable', 'seguimiento_preventivo', 'atencion_prioritaria'];
const ORDENES_VALIDOS = ['riesgo', 'recientes', 'sin_contacto'];

const RE_UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function normalizarFiltrosAcompanamiento(raw = {}) {
  const q = String(raw.q || '').trim();

  const estadoRaw = String(raw.estado_emocional || 'todos').toLowerCase();
  const estado_emocional = ESTADOS_EMOCIONALES_VALIDOS.includes(estadoRaw) ? estadoRaw : 'todos';

  const gestionRaw = String(raw.estado_gestion || 'todos').toLowerCase();
  const estado_gestion = ESTADOS_GESTION_VALIDOS.includes(gestionRaw) ? gestionRaw : 'todos';

  const sedeRaw = raw.sede !== undefined && raw.sede !== null ? String(raw.sede).trim() : '';
  const sede =
    sedeRaw === '' || sedeRaw.toLowerCase() === 'todas' || sedeRaw === '0' ? 'todas' : sedeRaw;

  const ordenRaw = String(raw.orden || 'riesgo').toLowerCase();
  const aliasOrden = { mayor_riesgo: 'riesgo', mas_recientes: 'recientes', recientes: 'recientes' };
  const orden = ORDENES_VALIDOS.includes(ordenRaw)
    ? ordenRaw
    : aliasOrden[ordenRaw] || 'riesgo';

  return { q, estado_emocional, estado_gestion, sede, orden };
}

function priorizacionVacia(filtros, conectado) {
  return {
    connected: conectado,
    filtros,
    kpis: {
      atencionPrioritaria: 0,
      seguimientoPreventivo: 0,
      enAcompanamientoActivo: 0,
    },
    casos: [],
    sedes: [],
    total: 0,
  };
}

/**
 * Condiciones base (búsqueda + sede) compartidas por el listado y las KPI.
 * Los filtros de estado emocional/gestión NO afectan las KPI: las tarjetas
 * resumen siempre muestran el universo priorizable (acotado por búsqueda y
 * sede), igual que en el detalle de cada tarjeta.
 */
function construirBase(filtros) {
  const params = [];
  const condiciones = [];

  if (filtros.q) {
    params.push(`%${filtros.q}%`);
    condiciones.push(`(
      c.codigo_anonimo ILIKE $${params.length}
      OR c.nombre ILIKE $${params.length}
      OR c.sede_nombre ILIKE $${params.length}
      OR EXISTS (
        SELECT 1 FROM sedes_territorios s
        WHERE s.id = c.sede_id AND s.nombre ILIKE $${params.length}
      )
    )`);
  }

  if (filtros.sede !== 'todas') {
    if (RE_UUID.test(filtros.sede)) {
      params.push(filtros.sede);
      condiciones.push(`c.sede_id = $${params.length}::uuid`);
    } else {
      params.push(filtros.sede);
      condiciones.push(`(
        c.sede_nombre ILIKE $${params.length}
        OR EXISTS (
          SELECT 1 FROM sedes_territorios s
          WHERE s.id = c.sede_id AND s.nombre ILIKE $${params.length}
        )
      )`);
    }
  }

  return { condiciones, params };
}

const ORDEN_SQL = {
  riesgo: `
    CASE c.estado_emocional
      WHEN 'atencion_prioritaria' THEN 0
      WHEN 'seguimiento_preventivo' THEN 1
      WHEN 'estable' THEN 2
      ELSE 3
    END ASC,
    CASE lower(c.nivel_riesgo)
      WHEN 'critico' THEN 0 WHEN 'crítico' THEN 0
      WHEN 'alto' THEN 1 WHEN 'medio' THEN 2 WHEN 'bajo' THEN 3
      ELSE 4
    END ASC,
    ultimo_contacto ASC NULLS FIRST,
    c.fecha_registro DESC`,
  recientes: `c.fecha_registro DESC, c.codigo_anonimo ASC`,
  sin_contacto: `
    ultimo_contacto ASC NULLS FIRST,
    CASE c.estado_emocional
      WHEN 'atencion_prioritaria' THEN 0
      WHEN 'seguimiento_preventivo' THEN 1
      WHEN 'estable' THEN 2
      ELSE 3
    END ASC,
    c.fecha_registro ASC`,
};

/** GET /api/acompanamiento/priorizacion */
async function getPriorizacion(req, res) {
  const filtros = normalizarFiltrosAcompanamiento(req.query);
  if (!isDbConfigured()) return res.json(priorizacionVacia(filtros, false));
  const estadoDb = await checkConnection();
  if (!estadoDb.connected) return res.json(priorizacionVacia(filtros, false));

  try {
    const base = construirBase(filtros);
    const whereBase = base.condiciones.length ? `WHERE ${base.condiciones.join(' AND ')}` : '';

    // --- KPI cards: universo priorizable (búsqueda + sede), sin filtro de estado.
    // Atención Prioritaria / Seguimiento Preventivo excluyen casos cerrados;
    // "En acompañamiento activo" cuenta la gestión `en_seguimiento`.
    const kpiRows = await query(
      `SELECT
         COUNT(*) FILTER (
           WHERE c.estado_emocional = 'atencion_prioritaria' AND c.estado_gestion <> 'cerrado'
         )::int AS atencion_prioritaria,
         COUNT(*) FILTER (
           WHERE c.estado_emocional = 'seguimiento_preventivo' AND c.estado_gestion <> 'cerrado'
         )::int AS seguimiento_preventivo,
         COUNT(*) FILTER (
           WHERE c.estado_gestion = 'en_seguimiento'
         )::int AS en_acompanamiento_activo
       FROM casos_seguimiento c
       ${whereBase}`,
      base.params
    );
    const kpi = (kpiRows && kpiRows[0]) || {};

    // --- Listado filtrado/ordenado ---
    const params = [...base.params];
    const condiciones = [...base.condiciones];

    if (filtros.estado_emocional !== 'todos') {
      params.push(filtros.estado_emocional);
      condiciones.push(`c.estado_emocional = $${params.length}`);
    }
    if (filtros.estado_gestion !== 'todos') {
      params.push(filtros.estado_gestion);
      condiciones.push(`c.estado_gestion = $${params.length}`);
    }

    const where = condiciones.length ? `WHERE ${condiciones.join(' AND ')}` : '';
    const rows =
      (await query(
        `SELECT
           c.id,
           c.codigo_anonimo,
           c.nombre,
           c.sede_id,
           COALESCE(c.sede_nombre, s.nombre, '') AS sede,
           c.dimension_principal,
           c.estado_emocional,
           c.nivel_riesgo,
           c.estado_gestion,
           c.telefono,
           c.correo,
           c.fecha_registro,
           MAX(a.creado_en) AS ultimo_contacto,
           CASE
             WHEN MAX(a.creado_en) IS NULL THEN NULL
             ELSE (NOW()::date - MAX(a.creado_en)::date)
           END AS dias_sin_contacto
         FROM casos_seguimiento c
         LEFT JOIN sedes_territorios s ON s.id = c.sede_id
         LEFT JOIN acompanamientos a ON a.caso_id = c.id
         ${where}
         GROUP BY c.id, s.nombre
         ORDER BY ${ORDEN_SQL[filtros.orden] || ORDEN_SQL.riesgo}
         LIMIT 200`,
        params
      )) || [];

    const sedes = await query(
      `SELECT s.id, s.nombre FROM sedes_territorios s
       WHERE s.activa = true ORDER BY s.nombre ASC`
    );

    return res.json({
      connected: true,
      filtros,
      kpis: {
        atencionPrioritaria: Number(kpi.atencion_prioritaria || 0),
        seguimientoPreventivo: Number(kpi.seguimiento_preventivo || 0),
        enAcompanamientoActivo: Number(kpi.en_acompanamiento_activo || 0),
      },
      casos: rows.map((r) => ({
        id: r.id,
        codigo_anonimo: r.codigo_anonimo,
        nombre: r.nombre || null,
        sede_id: r.sede_id,
        sede: r.sede || '',
        dimension_principal: r.dimension_principal || '',
        estado_emocional: r.estado_emocional || null,
        nivel_riesgo: r.nivel_riesgo || null,
        estado_gestion: r.estado_gestion || 'sin_contactar',
        telefono: r.telefono || null,
        correo: r.correo || null,
        ultimo_contacto: r.ultimo_contacto || null,
        dias_sin_contacto:
          r.dias_sin_contacto === null || r.dias_sin_contacto === undefined
            ? null
            : Number(r.dias_sin_contacto),
        fecha_registro: r.fecha_registro,
      })),
      sedes: sedes || [],
      total: rows.length,
    });
  } catch (err) {
    console.error('[acompanamiento] getPriorizacion:', err.message);
    return res.json(priorizacionVacia(filtros, false));
  }
}

/** GET /api/acompanamiento/:casoId/historial */
async function getHistorial(req, res) {
  const casoId = String(req.params.casoId || '');
  if (!isDbConfigured()) {
    return res.json({ connected: false, casoId, historial: [], total: 0 });
  }
  if (!RE_UUID.test(casoId)) {
    return res.status(400).json({ connected: false, error: 'Identificador de caso inválido.' });
  }

  const estadoDb = await checkConnection();
  if (!estadoDb.connected) {
    return res.json({ connected: false, casoId, historial: [], total: 0 });
  }

  try {
    const casoRows = await query('SELECT id FROM casos_seguimiento WHERE id = $1::uuid', [casoId]);
    if (!casoRows || casoRows.length === 0) {
      return res.status(404).json({ connected: true, error: 'Caso no encontrado.', casoId });
    }

    const rows =
      (await query(
        `SELECT a.id, a.caso_id, a.canal, a.estado_gestion, a.responsable,
                a.notas, a.proxima_fecha, a.creado_en
         FROM acompanamientos a
         WHERE a.caso_id = $1::uuid
         ORDER BY a.creado_en DESC`,
        [casoId]
      )) || [];

    return res.json({ connected: true, casoId, historial: rows, total: rows.length });
  } catch (err) {
    console.error('[acompanamiento] getHistorial:', err.message);
    return res.status(500).json({ connected: false, error: 'Error al consultar el historial.' });
  }
}

/**
 * POST /api/acompanamiento
 * Crea la gestión y actualiza `estado_gestion` del caso en una transacción.
 * 503 si no hay DATABASE_URL configurada/disponible.
 */
async function createAcompanamiento(req, res) {
  if (!isDbConfigured()) {
    return res.status(503).json({
      connected: false,
      error: 'Base de datos no configurada: no es posible registrar gestiones de acompañamiento.',
    });
  }

  const body = req.body || {};
  const casoId = String(body.caso_id || body.casoId || '').trim();
  const canal = String(body.canal || '').toLowerCase().trim();
  const estadoGestion = String(body.estado_gestion || body.estadoGestion || '')
    .toLowerCase()
    .trim();
  const responsable = body.responsable ? String(body.responsable).trim() : null;
  const notas = body.notas ? String(body.notas).trim() : null;
  const proximaFechaRaw = body.proxima_fecha || body.proximaFecha;
  const proximaFecha =
    proximaFechaRaw && String(proximaFechaRaw).trim() !== '' ? String(proximaFechaRaw).trim() : null;

  if (!RE_UUID.test(casoId)) {
    return res.status(400).json({ connected: false, error: 'caso_id es obligatorio y debe ser un UUID válido.' });
  }
  if (!CANALES_VALIDOS.includes(canal)) {
    return res.status(400).json({
      connected: false,
      error: `Canal inválido. Valores permitidos: ${CANALES_VALIDOS.join(', ')}.`,
    });
  }
  if (!ESTADOS_GESTION_VALIDOS.includes(estadoGestion)) {
    return res.status(400).json({
      connected: false,
      error: `Estado de gestión inválido. Valores permitidos: ${ESTADOS_GESTION_VALIDOS.join(', ')}.`,
    });
  }

  const estadoDb = await checkConnection();
  if (!estadoDb.connected) {
    return res.status(503).json({
      connected: false,
      error: 'Base de datos no disponible: no es posible registrar gestiones de acompañamiento.',
    });
  }

  try {
    const resultado = await withTransaction(async (client) => {
      const casoRes = await client.query(
        'SELECT id, estado_gestion FROM casos_seguimiento WHERE id = $1::uuid FOR UPDATE',
        [casoId]
      );
      if (casoRes.rows.length === 0) {
        const err = new Error('Caso no encontrado.');
        err.status = 404;
        throw err;
      }

      const insertRes = await client.query(
        `INSERT INTO acompanamientos
           (caso_id, canal, estado_gestion, responsable, notas, proxima_fecha)
         VALUES ($1, $2, $3, $4, $5, $6)
         RETURNING id, caso_id, canal, estado_gestion, responsable, notas, proxima_fecha, creado_en`,
        [casoId, canal, estadoGestion, responsable, notas, proximaFecha]
      );

      const updateRes = await client.query(
        `UPDATE casos_seguimiento SET estado_gestion = $2 WHERE id = $1
         RETURNING id, codigo_anonimo, estado_gestion`,
        [casoId, estadoGestion]
      );

      return { acompanamiento: insertRes.rows[0], caso: updateRes.rows[0] };
    });

    return res.status(201).json({ connected: true, ...resultado });
  } catch (err) {
    if (err.status === 404) {
      return res.status(404).json({ connected: true, error: err.message });
    }
    console.error('[acompanamiento] createAcompanamiento:', err.message);
    return res.status(500).json({ connected: false, error: 'Error al registrar la gestión de acompañamiento.' });
  }
}

module.exports = {
  getPriorizacion,
  getHistorial,
  createAcompanamiento,
  normalizarFiltrosAcompanamiento,
  priorizacionVacia,
  CANALES_VALIDOS,
  ESTADOS_GESTION_VALIDOS,
};
