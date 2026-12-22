import { pool } from '../db/pool.js';
import { HttpError } from '../utils/httpError.js';
import { positiveInt, positiveNumber, requiredText, optionalText, slugify } from '../utils/validation.js';

const PRODUCT_SELECT = `
  SELECT p.id, p.name, p.slug, p.description, p.price::float8 AS price,
         p.old_price::float8 AS "oldPrice", p.image_url AS "imageUrl",
         p.category_id AS "categoryId", c.name AS "categoryName",
         p.stock_quantity AS "stockQuantity", p.rating::float8 AS rating,
         p.review_count AS "reviewCount", p.is_featured AS "isFeatured",
         p.created_at AS "createdAt"
  FROM products p JOIN categories c ON c.id = p.category_id
`;

export async function listProducts(req, res) {
  const q = typeof req.query.q === 'string' ? req.query.q.trim().slice(0, 100) : '';
  const categoryId = req.query.categoryId ? positiveInt(req.query.categoryId, 'categoryId') : null;
  const inStock = req.query.inStock === 'true';
  const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
  const limit = Math.min(60, Math.max(1, Number.parseInt(req.query.limit, 10) || 30));
  const offset = (page - 1) * limit;
  const sortMap = {
    popular: 'p.is_featured DESC, p.rating DESC, p.id ASC',
    'price-asc': 'p.price ASC, p.name ASC',
    'price-desc': 'p.price DESC, p.name ASC',
    name: 'p.name ASC'
  };
  const orderBy = sortMap[req.query.sort] || sortMap.popular;
  const params = [];
  const where = [];
  if (q) {
    params.push(`%${q}%`);
    where.push(`(p.name ILIKE $${params.length} OR p.description ILIKE $${params.length})`);
  }
  if (categoryId) {
    params.push(categoryId);
    where.push(`p.category_id = $${params.length}`);
  }
  if (inStock) where.push('p.stock_quantity > 0');
  const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';
  const countResult = await pool.query(`SELECT COUNT(*)::int AS total FROM products p ${whereSql}`, params);
  const listParams = [...params, limit, offset];
  const result = await pool.query(
    `${PRODUCT_SELECT} ${whereSql} ORDER BY ${orderBy} LIMIT $${listParams.length - 1} OFFSET $${listParams.length}`,
    listParams
  );
  res.json({ items: result.rows, page, limit, total: countResult.rows[0].total });
}

export async function getProduct(req, res) {
  const id = positiveInt(req.params.id);
  const result = await pool.query(`${PRODUCT_SELECT} WHERE p.id = $1`, [id]);
  if (!result.rowCount) throw new HttpError(404, 'Товар не найден');
  res.json(result.rows[0]);
}

function productInput(body, current = null) {
  const name = body.name === undefined && current ? current.name : requiredText(body.name, 'name', 180);
  const description = body.description === undefined && current ? current.description : optionalText(body.description, 2000);
  const price = body.price === undefined && current ? Number(current.price) : positiveNumber(body.price, 'price', true);
  const oldPrice = body.oldPrice === undefined ? (current ? current.old_price : null) : (body.oldPrice === null || body.oldPrice === '' ? null : positiveNumber(body.oldPrice, 'oldPrice', true));
  const categoryId = body.categoryId === undefined && current ? current.category_id : positiveInt(body.categoryId, 'categoryId');
  const stockQuantity = body.stockQuantity === undefined && current ? current.stock_quantity : Number(body.stockQuantity ?? 0);
  if (!Number.isInteger(stockQuantity) || stockQuantity < 0) throw new HttpError(400, 'Количество на складе должно быть целым неотрицательным числом');
  const imageUrl = body.imageUrl === undefined && current ? current.image_url : (requiredText(body.imageUrl, 'imageUrl', 500));
  const slug = body.slug === undefined && current ? current.slug : (body.slug ? requiredText(body.slug, 'slug', 180) : slugify(name));
  const rating = body.rating === undefined && current ? Number(current.rating) : Number(body.rating ?? 4.8);
  const reviewCount = body.reviewCount === undefined && current ? current.review_count : Number(body.reviewCount ?? 0);
  const isFeatured = body.isFeatured === undefined && current ? current.is_featured : Boolean(body.isFeatured);
  if (!Number.isFinite(rating) || rating < 0 || rating > 5) throw new HttpError(400, 'Рейтинг должен находиться в диапазоне от 0 до 5');
  if (!Number.isInteger(reviewCount) || reviewCount < 0) throw new HttpError(400, 'Количество отзывов должно быть неотрицательным целым числом');
  return { name, description, price, oldPrice, categoryId, stockQuantity, imageUrl, slug, rating, reviewCount, isFeatured };
}

export async function createProduct(req, res) {
  const p = productInput(req.body);
  const category = await pool.query('SELECT id FROM categories WHERE id=$1', [p.categoryId]);
  if (!category.rowCount) throw new HttpError(400, 'Указанная категория не существует');
  const result = await pool.query(`
    INSERT INTO products (name, slug, description, price, old_price, image_url, category_id,
                          stock_quantity, rating, review_count, is_featured)
    VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)
    RETURNING id, name, slug, description, price::float8 AS price, old_price::float8 AS "oldPrice",
              image_url AS "imageUrl", category_id AS "categoryId", stock_quantity AS "stockQuantity",
              rating::float8 AS rating, review_count AS "reviewCount", is_featured AS "isFeatured"
  `, [p.name,p.slug,p.description,p.price,p.oldPrice,p.imageUrl,p.categoryId,p.stockQuantity,p.rating,p.reviewCount,p.isFeatured]);
  res.status(201).json(result.rows[0]);
}

export async function updateProduct(req, res) {
  const id = positiveInt(req.params.id);
  const existing = await pool.query('SELECT * FROM products WHERE id=$1', [id]);
  if (!existing.rowCount) throw new HttpError(404, 'Товар не найден');
  const p = productInput(req.body, existing.rows[0]);
  const category = await pool.query('SELECT id FROM categories WHERE id=$1', [p.categoryId]);
  if (!category.rowCount) throw new HttpError(400, 'Указанная категория не существует');
  const result = await pool.query(`
    UPDATE products SET name=$1, slug=$2, description=$3, price=$4, old_price=$5, image_url=$6,
      category_id=$7, stock_quantity=$8, rating=$9, review_count=$10, is_featured=$11, updated_at=NOW()
    WHERE id=$12
    RETURNING id, name, slug, description, price::float8 AS price, old_price::float8 AS "oldPrice",
              image_url AS "imageUrl", category_id AS "categoryId", stock_quantity AS "stockQuantity",
              rating::float8 AS rating, review_count AS "reviewCount", is_featured AS "isFeatured"
  `, [p.name,p.slug,p.description,p.price,p.oldPrice,p.imageUrl,p.categoryId,p.stockQuantity,p.rating,p.reviewCount,p.isFeatured,id]);
  res.json(result.rows[0]);
}

export async function deleteProduct(req, res) {
  const id = positiveInt(req.params.id);
  const result = await pool.query('DELETE FROM products WHERE id=$1 RETURNING id', [id]);
  if (!result.rowCount) throw new HttpError(404, 'Товар не найден');
  res.status(204).end();
}
