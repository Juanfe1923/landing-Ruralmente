'use strict';

require('dotenv').config();

const express = require('express');
const cors = require('cors');
const { checkConnection, isDbConfigured, isWhatsAppConfigured } = require('./config/db');
const observatorioRoutes = require('./routes/observatorio.routes');

const app = express();
const PORT = process.env.PORT || 4000;

app.use(
  cors({
    origin: process.env.CORS_ORIGIN || 'http://localhost:5173',
    methods: ['GET', 'POST'],
    allowedHeaders: ['Content-Type'],
  })
);
app.use(express.json());

/**
 * GET /api/health
 * Estado de la API, de la base de datos y de WhatsApp.
 * Nunca expone credenciales; solo booleanos de configuración/conexión.
 */
app.get('/api/health', async (req, res) => {
  const db = await checkConnection();
  const whatsappConfigured = isWhatsAppConfigured();
  res.json({
    status: 'ok',
    api: { connected: true },
    database: {
      configured: isDbConfigured(),
      connected: db.connected,
    },
    whatsapp: {
      configured: whatsappConfigured,
      // Sin credenciales en env no hay conexión posible que reportar.
      connected: whatsappConfigured,
    },
    timestamp: new Date().toISOString(),
  });
});

app.use('/api/observatorio', observatorioRoutes);
app.use('/api/acompanamiento', observatorioRoutes.acompanamientoRouter);

app.use((req, res) => {
  res.status(404).json({ connected: false, error: 'Ruta no encontrada', path: req.path });
});

// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  console.error('[api] Error no controlado:', err);
  res.status(500).json({ connected: false, error: 'Error interno del servidor' });
});

app.listen(PORT, () => {
  console.log(`[api] Observatorio Ruralmente escuchando en http://localhost:${PORT}`);
  if (!isDbConfigured()) {
    console.log('[api] DATABASE_URL no configurada: se responde connected:false (sin datos).');
  }
});

module.exports = app;
