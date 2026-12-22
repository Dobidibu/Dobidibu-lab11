import { pool } from '../db/pool.js';
import { env } from '../config/env.js';
import { HttpError } from '../utils/httpError.js';
import { positiveInt } from '../utils/validation.js';

export function getUserId(value) {
  return value === undefined || value === null || value === ''
    ? env.demoUserId
    : positiveInt(value, 'userId');
}

async function ensureCart(db, userId) {
  const user = await db.query('SELECT id FROM users WHERE id=$1', [userId]);
  if (!user.rowCount) throw new HttpError(404, 'Покупатель не найден');
  const result = await db.query(
    'INSERT INTO carts (user_id) VALUES ($1) ON CONFLICT (user_id) DO UPDATE SET user_id=EXCLUDED.user_id RETURNING id',
    [userId]
  );
  return result.rows[0].id;
}

export async function getCart(userId) {
  const cartId = await ensureCart(pool, userId);
  const result = await pool.query(`
    SELECT ci.id, p.id AS "productId", p.name, p.image_url AS "imageUrl",
           p.price::float8 AS price, p.stock_quantity AS "stockQuantity",
           ci.quantity, (p.price * ci.quantity)::float8 AS subtotal
    FROM cart_items ci
    JOIN products p ON p.id=ci.product_id
    WHERE ci.cart_id=$1
    ORDER BY ci.id
  `, [cartId]);
  const subtotal = result.rows.reduce((sum, item) => sum + Number(item.subtotal), 0);
  const shipping = subtotal === 0 || subtotal >= env.freeShippingLimit ? 0 : env.deliveryPrice;
  return {
    id: cartId,
    userId,
    items: result.rows,
    itemCount: result.rows.reduce((sum, item) => sum + item.quantity, 0),
    subtotal: Number(subtotal.toFixed(2)),
    shipping,
    total: Number((subtotal + shipping).toFixed(2)),
    freeShippingLimit: env.freeShippingLimit,
    freeShippingRemaining: Math.max(0, Number((env.freeShippingLimit - subtotal).toFixed(2)))
  };
}

export async function addItem(userId, productId, quantity) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const cartId = await ensureCart(client, userId);
    const product = await client.query('SELECT id, stock_quantity FROM products WHERE id=$1 FOR UPDATE', [productId]);
    if (!product.rowCount) throw new HttpError(404, 'Товар не найден');
    const current = await client.query('SELECT quantity FROM cart_items WHERE cart_id=$1 AND product_id=$2', [cartId, productId]);
    const nextQuantity = (current.rows[0]?.quantity || 0) + quantity;
    if (nextQuantity > product.rows[0].stock_quantity) {
      throw new HttpError(409, `На складе доступно только ${product.rows[0].stock_quantity} шт.`);
    }
    await client.query(`
      INSERT INTO cart_items (cart_id, product_id, quantity) VALUES ($1,$2,$3)
      ON CONFLICT (cart_id, product_id) DO UPDATE SET quantity=EXCLUDED.quantity, updated_at=NOW()
    `, [cartId, productId, nextQuantity]);
    await client.query('COMMIT');
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
  return getCart(userId);
}

export async function updateItem(userId, productId, quantity) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const cartId = await ensureCart(client, userId);
    const product = await client.query('SELECT stock_quantity FROM products WHERE id=$1 FOR UPDATE', [productId]);
    if (!product.rowCount) throw new HttpError(404, 'Товар не найден');
    if (quantity > product.rows[0].stock_quantity) {
      throw new HttpError(409, `На складе доступно только ${product.rows[0].stock_quantity} шт.`);
    }
    const updated = await client.query(
      'UPDATE cart_items SET quantity=$1, updated_at=NOW() WHERE cart_id=$2 AND product_id=$3 RETURNING id',
      [quantity, cartId, productId]
    );
    if (!updated.rowCount) throw new HttpError(404, 'Позиция не найдена в корзине');
    await client.query('COMMIT');
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
  return getCart(userId);
}

export async function removeItem(userId, productId) {
  const cartId = await ensureCart(pool, userId);
  const result = await pool.query('DELETE FROM cart_items WHERE cart_id=$1 AND product_id=$2 RETURNING id', [cartId, productId]);
  if (!result.rowCount) throw new HttpError(404, 'Позиция не найдена в корзине');
  return getCart(userId);
}

export async function clearCart(userId) {
  const cartId = await ensureCart(pool, userId);
  await pool.query('DELETE FROM cart_items WHERE cart_id=$1', [cartId]);
  return getCart(userId);
}
