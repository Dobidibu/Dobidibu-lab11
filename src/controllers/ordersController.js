import { pool } from '../db/pool.js';
import { env } from '../config/env.js';
import { HttpError } from '../utils/httpError.js';
import { positiveInt, requiredText, emailAddress, optionalText } from '../utils/validation.js';
import { getOrder, createOrder } from '../services/ordersService.js';
import { getUserId } from '../services/cartService.js';

const statuses = new Set(['new', 'processing', 'shipped', 'completed', 'cancelled']);

export async function listOrders(req, res) {
  const userId = getUserId(req.query.userId);
  const result = await pool.query(`
    SELECT o.id, o.order_number AS "orderNumber", o.status,
           o.total::float8 AS total, o.created_at AS "createdAt",
           COUNT(oi.id)::int AS "itemsCount"
    FROM orders o LEFT JOIN order_items oi ON oi.order_id=o.id
    WHERE o.user_id=$1 GROUP BY o.id ORDER BY o.created_at DESC
  `, [userId]);
  res.json(result.rows);
}

export async function getOrderDetails(req, res) {
  const id = positiveInt(req.params.id);
  const userId = getUserId(req.query.userId);
  res.json(await getOrder(id, userId));
}

export async function checkout(req, res) {
  const userId = getUserId(req.body.userId);
  const customerName = requiredText(req.body.customerName, 'customerName', 160);
  const customerEmail = emailAddress(req.body.customerEmail);
  const customerPhone = requiredText(req.body.customerPhone, 'customerPhone', 40);
  const address = requiredText(req.body.address, 'address', 500);
  const order = await createOrder({ userId, customerName, customerEmail, customerPhone, address });
  res.status(201).json(order);
}

export async function updateOrderStatus(req, res) {
  const id = positiveInt(req.params.id);
  const status = requiredText(req.body.status, 'status', 30);
  if (!statuses.has(status)) throw new HttpError(400, `Статус должен быть одним из: ${[...statuses].join(', ')}`);
  const result = await pool.query(`
    UPDATE orders SET status=$1, updated_at=NOW() WHERE id=$2
    RETURNING id, order_number AS "orderNumber", status, total::float8 AS total
  `, [status, id]);
  if (!result.rowCount) throw new HttpError(404, 'Заказ не найден');
  res.json(result.rows[0]);
}
