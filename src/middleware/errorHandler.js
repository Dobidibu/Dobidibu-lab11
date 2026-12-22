import { env } from '../config/env.js';

export function errorHandler(error, req, res, next) {
  if (res.headersSent) return next(error);

  let status = Number(error.status) || 500;
  let message = error.message || 'Внутренняя ошибка сервера';

  if (error.code === '23505') {
    status = 409;
    message = 'Запись с такими данными уже существует';
  } else if (error.code === '23503') {
    status = 409;
    message = 'Операция невозможна: запись связана с другими данными';
  } else if (error.code === '23514') {
    status = 400;
    message = 'Данные не прошли проверку ограничений базы данных';
  } else if (error.code === '22P02') {
    status = 400;
    message = 'Передано значение неверного формата';
  } else if (error.code === 'ECONNREFUSED' || error.code === 'ENOTFOUND' || error.code === 'ETIMEDOUT') {
    status = 503;
    message = 'База данных PostgreSQL недоступна. Проверьте подключение и файл .env';
  }

  if (status >= 500) console.error(error);
  res.status(status).json({
    error: message,
    ...(env.nodeEnv === 'development' && status >= 500 ? { details: error.message } : {})
  });
}
