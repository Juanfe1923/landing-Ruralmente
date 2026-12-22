'use strict';

const express = require('express');
const {
  getSummary,
  getCasos,
  createCaso,
  getReporte,
} = require('../controllers/observatorio.controller');
const {
  getPriorizacion,
  getHistorial,
  createAcompanamiento,
} = require('../controllers/acompanamiento.controller');

const router = express.Router();

/**
 * GET /api/observatorio/summary?foco=productividad&periodo=30d&sede=todas&estado_emocional=todos
 * KPIs, semáforo, dimensiones, evolución (8 semanas), comparativa y sedes.
 */
router.get('/summary', getSummary);

/**
 * GET /api/observatorio/casos?q=&foco=&periodo=&sede=&estado_emocional=
 * Tabla anonimizada de seguimiento y rutas de cuidado.
 */
router.get('/casos', getCasos);

/**
 * POST /api/observatorio/casos
 * Registro de una ruta de cuidado. 503 si no hay DATABASE_URL.
 */
router.post('/casos', createCaso);

/**
 * GET /api/observatorio/reporte
 * Payload estructurado (resumen + casos + filtros) para generar el PDF.
 */
router.get('/reporte', getReporte);

/**
 * Router de Acompañamiento Personalizado, montado en server.js como
 * `/api/acompanamiento` (sin duplicar el prefijo del Observatorio).
 */
const acompanamientoRouter = express.Router();

/**
 * GET /api/acompanamiento/priorizacion?q=&estado_emocional=&estado_gestion=&sede=&orden=
 * KPIs de priorización y listado filtrado/ordenado de casos.
 * orden: riesgo | recientes | sin_contacto
 */
acompanamientoRouter.get('/priorizacion', getPriorizacion);

/**
 * GET /api/acompanamiento/:casoId/historial
 * Gestiones previas de un caso (orden descendente por fecha).
 */
acompanamientoRouter.get('/:casoId/historial', getHistorial);

/**
 * POST /api/acompanamiento
 * Crea una gestión y actualiza el estado de gestión del caso. 503 sin DB.
 */
acompanamientoRouter.post('/', createAcompanamiento);

module.exports = router;
module.exports.acompanamientoRouter = acompanamientoRouter;
