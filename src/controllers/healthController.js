import { checkDatabase } from '../db/pool.js';

export async function health(req, res) {
  try {
    const database = await checkDatabase();
    res.json({ status: 'ok', database: 'connected', serverTime: database.server_time });
  } catch (error) {
    res.status(503).json({ status: 'degraded', database: 'disconnected', error: 'PostgreSQL недоступен' });
  }
}
