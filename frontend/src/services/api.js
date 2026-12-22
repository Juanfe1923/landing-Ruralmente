import axios from 'axios';

/**
 * Cliente de la API del Observatorio.
 * La URL se configura con VITE_API_URL (ver .env.example).
 * Sin backend disponible, cada función rechaza y la UI muestra los
 * estados vacíos (0 / Sin datos) sin romperse.
 */
const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:4000/api',
  timeout: 8000,
  headers: { 'Content-Type': 'application/json' },
});

/** GET /api/health → { api, database, whatsapp } */
export function getHealth() {
  return api.get('/health');
}

/**
 * GET /api/observatorio/summary
 * params: { foco, periodo, sede, estado_emocional }
 */
export function getSummary(params) {
  return api.get('/observatorio/summary', { params });
}

/**
 * GET /api/observatorio/casos
 * params: { q, foco, periodo, sede, estado_emocional }
 */
export function getCasos(params) {
  return api.get('/observatorio/casos', { params });
}

/** POST /api/observatorio/casos — 503 si el servidor no tiene DATABASE_URL. */
export function createCaso(caso) {
  return api.post('/observatorio/casos', caso);
}

/** GET /api/observatorio/reporte — payload estructurado para el PDF. */
export function getReporte(params) {
  return api.get('/observatorio/reporte', { params });
}

/**
 * GET /api/acompanamiento/priorizacion
 * params: { q, estado_emocional, estado_gestion, sede, orden }
 */
export function getPriorizacion(params) {
  return api.get('/acompanamiento/priorizacion', { params });
}

/** GET /api/acompanamiento/:casoId/historial */
export function getHistorialAcompanamiento(casoId) {
  return api.get(`/acompanamiento/${encodeURIComponent(casoId)}/historial`);
}

/** POST /api/acompanamiento — 503 si el servidor no tiene DATABASE_URL. */
export function createAcompanamiento(payload) {
  return api.post('/acompanamiento', payload);
}

export default api;
