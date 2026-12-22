import { pool } from '../db/pool.js';
import { HttpError } from '../utils/httpError.js';
import { positiveInt, requiredText, optionalText, slugify } from '../utils/validation.js';

export async function listCategories(req, res) {
  const result = await pool.query(`
    SELECT c.id, c.name, c.slug, c.description,
           COUNT(p.id)::int AS product_count
    FROM categories c
    LEFT JOIN products p ON p.category_id = c.id
    GROUP BY c.id
    ORDER BY c.name
  `);
  res.json(result.rows);
}

export async function getCategory(req, res) {
  const id = positiveInt(req.params.id);
  const result = await pool.query('SELECT id, name, slug, description FROM categories WHERE id = $1', [id]);
  if (!result.rowCount) throw new HttpError(404, 'Категория не найдена');
  res.json(result.rows[0]);
}

export async function createCategory(req, res) {
  const name = requiredText(req.body.name, 'name', 100);
  const slug = req.body.slug ? requiredText(req.body.slug, 'slug', 120) : slugify(name);
  const description = optionalText(req.body.description, 500);
  const result = await pool.query(
    'INSERT INTO categories (name, slug, description) VALUES ($1, $2, $3) RETURNING id, name, slug, description',
    [name, slug, description]
  );
  res.status(201).json(result.rows[0]);
}

export async function updateCategory(req, res) {
  const id = positiveInt(req.params.id);
  const current = await pool.query('SELECT * FROM categories WHERE id = $1', [id]);
  if (!current.rowCount) throw new HttpError(404, 'Категория не найдена');
  const name = req.body.name === undefined ? current.rows[0].name : requiredText(req.body.name, 'name', 100);
  const slug = req.body.slug === undefined ? current.rows[0].slug : requiredText(req.body.slug, 'slug', 120);
  const description = req.body.description === undefined ? current.rows[0].description : optionalText(req.body.description, 500);
  const result = await pool.query(
    'UPDATE categories SET name=$1, slug=$2, description=$3, updated_at=NOW() WHERE id=$4 RETURNING id, name, slug, description',
    [name, slug, description, id]
  );
  res.json(result.rows[0]);
}

export async function deleteCategory(req, res) {
  const id = positiveInt(req.params.id);
  const result = await pool.query('DELETE FROM categories WHERE id = $1 RETURNING id', [id]);
  if (!result.rowCount) throw new HttpError(404, 'Категория не найдена');
  res.status(204).end();
}
