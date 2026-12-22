'use strict';

/**
 * Conexión a la base de datos.
 *
 * Por defecto se usa PostgreSQL con `pg` y la variable DATABASE_URL.
 *
 * Si en el futuro se migra a MySQL, basta con instalar `mysql2` y reemplazar
 * este Pool por `mysql2/promise.createPool({ uri: process.env.DATABASE_URL })`,
 * exponiendo la misma interfaz `query(sql, params)` que consumen los controladores.
 *
 * Tolerancia: si DATABASE_URL no está configurada (o está vacía), no se crea
 * ningún Pool, `isDbConfigured()` devuelve false y la API responde
 * `connected: false` en lugar de fallar al arrancar.
 */

let pool = null;

function getDatabaseUrl() {
  const url = process.env.DATABASE_URL;
  return typeof url === 'string' && url.trim() !== '' ? url.trim() : null;
}

function isDbConfigured() {
  return getDatabaseUrl() !== null;
}

function getPool() {
  if (pool) return pool;
  const connectionString = getDatabaseUrl();
  if (!connectionString) return null;

  // eslint-disable-next-line global-require
  const { Pool } = require('pg');

  pool = new Pool({
    connectionString,
    ssl: /sslmode=require|render\.com|neon\.tech|supabase/i.test(connectionString)
      ? { rejectUnauthorized: false }
      : undefined,
    connectionTimeoutMillis: 5000,
    idleTimeoutMillis: 30000,
    max: 10,
  });

  pool.on('error', (err) => {
    // No tumbar el proceso: el health-check reportará connected:false.
    console.error('[db] Error inesperado en el pool:', err.message);
  });

  return pool;
}

/**
 * Ejecuta una consulta parametrizada ($1, $2, ...).
 * Devuelve null si no hay DATABASE_URL configurada.
 */
async function query(text, params = []) {
  const client = getPool();
  if (!client) return null;
  const result = await client.query(text, params);
  return result.rows;
}

/**
 * Comprueba si la base configurada responde. Nunca lanza.
 */
async function checkConnection() {
  if (!isDbConfigured()) {
    return { configured: false, connected: false };
  }
  try {
    await query('SELECT 1 AS ok');
    return { configured: true, connected: true };
  } catch (err) {
    console.error('[db] No se pudo conectar:', err.message);
    return { configured: true, connected: false, error: err.message };
  }
}

/**
 * Ejecuta `callback(client)` dentro de una transacción (BEGIN/COMMIT/ROLLBACK).
 * Devuelve null si no hay DATABASE_URL configurada.
 */
async function withTransaction(callback) {
  const poolInstance = getPool();
  if (!poolInstance) return null;
  const client = await poolInstance.connect();
  try {
    await client.query('BEGIN');
    const result = await callback(client);
    await client.query('COMMIT');
    return result;
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

/**
 * WhatsApp se considera conectado solo si están las credenciales en env.
 */
function isWhatsAppConfigured() {
  return Boolean(
    process.env.WHATSAPP_ACCESS_TOKEN &&
    process.env.WHATSAPP_PHONE_NUMBER_ID
  );
}

module.exports = {
  getPool,
  isDbConfigured,
  isWhatsAppConfigured,
  checkConnection,
  query,
  withTransaction,
};
