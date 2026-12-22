import { pool } from '../db/pool.js';
import { env } from '../config/env.js';
import { HttpError } from '../utils/httpError.js';

export async function createOrder({ userId, customerName, customerEmail, customerPhone, address }) {
  const client = await pool.connect();
  let orderId;
  try {
    await client.query('BEGIN');
    const user = await client.query('SELECT id FROM users WHERE id=$1', [userId]);
    if (!user.rowCount) throw new HttpError(404, 'Покупатель не найден');

    // Гарантируем наличие корзины и блокируем её на время оформления.
    const cartResult = await client.query(`
      INSERT INTO carts (user_id) VALUES ($1)
      ON CONFLICT (user_id) DO UPDATE SET updated_at=NOW()
      RETURNING id
    `, [userId]);
    const cartId = cartResult.rows[0].id;
    await client.query('SELECT id FROM carts WHERE id=$1 FOR UPDATE', [cartId]);

    const itemsResult = await client.query(`
      SELECT p.id AS product_id, p.name, p.image_url, p.price, p.stock_quantity, ci.quantity
      FROM cart_items ci
      JOIN products p ON p.id=ci.product_id
      WHERE ci.cart_id=$1
      ORDER BY ci.id
      FOR UPDATE OF ci, p
    `, [cartId]);
    if (!itemsResult.rowCount) throw new HttpError(400, 'Нельзя оформить пустую корзину');

    for (const item of itemsResult.rows) {
      if (item.quantity > item.stock_quantity) {
        throw new HttpError(409, `Недостаточно товара «${item.name}»: доступно ${item.stock_quantity} шт.`);
      }
    }

    const subtotal = itemsResult.rows.reduce((sum, item) => sum + Number(item.price) * item.quantity, 0);
    const shipping = subtotal >= env.freeShippingLimit ? 0 : env.deliveryPrice;
    const total = Number((subtotal + shipping).toFixed(2));
    const orderNumber = `DU-${Date.now().toString().slice(-9)}`;

    const orderResult = await client.query(`
      INSERT INTO orders (user_id, order_number, status, subtotal, shipping_cost, total,
                          customer_name, customer_email, customer_phone, delivery_address)
      VALUES ($1,$2,'new',$3,$4,$5,$6,$7,$8,$9)
      RETURNING id
    `, [userId, orderNumber, subtotal, shipping, total, customerName, customerEmail, customerPhone, address]);
    orderId = orderResult.rows[0].id;

    for (const item of itemsResult.rows) {
      const unitPrice = Number(item.price);
      await client.query(`
        INSERT INTO order_items (order_id, product_id, product_name, product_image, unit_price, quantity, line_total)
        VALUES ($1,$2,$3,$4,$5,$6,$7)
      `, [orderId, item.product_id, item.name, item.image_url, unitPrice, item.quantity, unitPrice * item.quantity]);
      await client.query('UPDATE products SET stock_quantity=stock_quantity-$1, updated_at=NOW() WHERE id=$2', [item.quantity, item.product_id]);
    }
    await client.query('DELETE FROM cart_items WHERE cart_id=$1', [cartId]);
    await client.query('COMMIT');
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }

  return getOrder(orderId, userId);
}

export async function getOrder(orderId, userId) {
  const orderResult = await pool.query(`
    SELECT id, order_number AS "orderNumber", user_id AS "userId", status,
           subtotal::float8 AS subtotal, shipping_cost::float8 AS "shippingCost",
           total::float8 AS total, customer_name AS "customerName", customer_email AS "customerEmail",
           customer_phone AS "customerPhone", delivery_address AS "deliveryAddress", created_at AS "createdAt"
    FROM orders WHERE id=$1 AND user_id=$2
  `, [orderId, userId]);
  if (!orderResult.rowCount) throw new HttpError(404, 'Заказ не найден');
  const itemsResult = await pool.query(`
    SELECT id, product_id AS "productId", product_name AS name, product_image AS "imageUrl",
           unit_price::float8 AS "unitPrice", quantity, line_total::float8 AS "lineTotal"
    FROM order_items WHERE order_id=$1 ORDER BY id
  `, [orderId]);
  return { ...orderResult.rows[0], items: itemsResult.rows };
}
