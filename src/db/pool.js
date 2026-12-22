import pg from 'pg';
import { env } from '../config/env.js';

const { Pool } = pg;

export const pool = new Pool({
  host: env.dbHost,
  port: env.dbPort,
  database: env.dbName,
  user: env.dbUser,
  password: env.dbPassword,
  ssl: env.dbSsl ? { rejectUnauthorized: false } : false,
  max: 10,
  idleTimeoutMillis: 30_000,
  connectionTimeoutMillis: 3_000
});

pool.on('error', (error) => {
  console.error('Ошибка неактивного соединения PostgreSQL:', error.message);
});

export async function checkDatabase() {
  const result = await pool.query('SELECT NOW() AS server_time');
  return result.rows[0];
}
