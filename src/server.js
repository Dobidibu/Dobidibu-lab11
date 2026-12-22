import app from './app.js';
import { env } from './config/env.js';
import { checkDatabase, pool } from './db/pool.js';

const server = app.listen(env.port, async () => {
  console.log(`ДомУют запущен: http://localhost:${env.port}`);
  try {
    await checkDatabase();
    console.log('PostgreSQL: подключение установлено');
  } catch (error) {
    console.warn('PostgreSQL пока недоступен. Интерфейс откроется в демо-режиме.');
    console.warn(error.message);
  }
});

async function shutdown(signal) {
  console.log(`\nПолучен ${signal}. Завершение работы...`);
  server.close(async () => {
    await pool.end();
    process.exit(0);
  });
}
process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
