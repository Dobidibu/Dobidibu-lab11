import { HttpError } from './httpError.js';

export function positiveInt(value, field = 'id') {
  const number = Number(value);
  if (!Number.isInteger(number) || number <= 0) {
    throw new HttpError(400, `Поле «${field}» должно быть положительным целым числом`);
  }
  return number;
}

export function requiredText(value, field, max = 180) {
  if (typeof value !== 'string' || !value.trim()) {
    throw new HttpError(400, `Поле «${field}» обязательно для заполнения`);
  }
  const result = value.trim();
  if (result.length > max) {
    throw new HttpError(400, `Поле «${field}» не должно быть длиннее ${max} символов`);
  }
  return result;
}

export function optionalText(value, max = 1000) {
  if (value === undefined || value === null) return null;
  if (typeof value !== 'string') throw new HttpError(400, 'Ожидалось текстовое значение');
  const result = value.trim();
  if (result.length > max) throw new HttpError(400, `Текст не должен быть длиннее ${max} символов`);
  return result || null;
}

export function positiveNumber(value, field = 'price', allowZero = false) {
  const number = Number(value);
  const invalid = !Number.isFinite(number) || (allowZero ? number < 0 : number <= 0);
  if (invalid) {
    throw new HttpError(400, `Поле «${field}» должно быть ${allowZero ? 'неотрицательным' : 'положительным'} числом`);
  }
  return Math.round(number * 100) / 100;
}

export function emailAddress(value) {
  const email = requiredText(value, 'email', 180).toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new HttpError(400, 'Укажите корректный адрес электронной почты');
  }
  return email;
}

export function slugify(value) {
  const slug = String(value).toLowerCase().normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9а-яё]+/gi, '-')
    .replace(/^-|-$/g, '');
  return slug || `item-${Date.now()}`;
}
