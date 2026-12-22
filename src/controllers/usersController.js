import { pool } from '../db/pool.js';
import { HttpError } from '../utils/httpError.js';
import { positiveInt, requiredText, emailAddress, optionalText } from '../utils/validation.js';

export async function listUsers(req, res) {
  const result = await pool.query(`SELECT id, full_name AS "fullName", email, phone, created_at AS "createdAt" FROM users ORDER BY id DESC LIMIT 100`);
  res.json(result.rows);
}

export async function getUser(req, res) {
  const id = positiveInt(req.params.id);
  const result = await pool.query(`SELECT id, full_name AS "fullName", email, phone, created_at AS "createdAt" FROM users WHERE id=$1`, [id]);
  if (!result.rowCount) throw new HttpError(404, 'Покупатель не найден');
  res.json(result.rows[0]);
}

export async function createUser(req, res) {
  const fullName = requiredText(req.body.fullName, 'fullName', 160);
  const email = emailAddress(req.body.email);
  const phone = optionalText(req.body.phone, 40);
  const result = await pool.query(`
    INSERT INTO users (full_name, email, phone) VALUES ($1,$2,$3)
    ON CONFLICT (email) DO UPDATE SET full_name=EXCLUDED.full_name, phone=EXCLUDED.phone, updated_at=NOW()
    RETURNING id, full_name AS "fullName", email, phone, created_at AS "createdAt"
  `, [fullName, email, phone]);
  res.status(201).json(result.rows[0]);
}

export async function updateUser(req, res) {
  const id = positiveInt(req.params.id);
  const current = await pool.query('SELECT * FROM users WHERE id=$1', [id]);
  if (!current.rowCount) throw new HttpError(404, 'Покупатель не найден');
  const fullName = req.body.fullName === undefined ? current.rows[0].full_name : requiredText(req.body.fullName, 'fullName', 160);
  const email = req.body.email === undefined ? current.rows[0].email : emailAddress(req.body.email);
  const phone = req.body.phone === undefined ? current.rows[0].phone : optionalText(req.body.phone, 40);
  const result = await pool.query(`
    UPDATE users SET full_name=$1, email=$2, phone=$3, updated_at=NOW()
    WHERE id=$4 RETURNING id, full_name AS "fullName", email, phone, created_at AS "createdAt"
  `, [fullName, email, phone, id]);
  res.json(result.rows[0]);
}

export async function deleteUser(req, res) {
  const id = positiveInt(req.params.id);
  const result = await pool.query('DELETE FROM users WHERE id=$1 RETURNING id', [id]);
  if (!result.rowCount) throw new HttpError(404, 'Покупатель не найден');
  res.status(204).end();
}
