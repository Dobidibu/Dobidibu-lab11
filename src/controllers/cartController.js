import { addItem, clearCart, getCart, getUserId, removeItem, updateItem } from '../services/cartService.js';
import { positiveInt } from '../utils/validation.js';
import { HttpError } from '../utils/httpError.js';

export async function readCart(req, res) {
  res.json(await getCart(getUserId(req.query.userId)));
}

export async function addCartItem(req, res) {
  const userId = getUserId(req.body.userId);
  const productId = positiveInt(req.body.productId, 'productId');
  const quantity = req.body.quantity === undefined ? 1 : positiveInt(req.body.quantity, 'quantity');
  res.status(201).json(await addItem(userId, productId, quantity));
}

export async function updateCartItem(req, res) {
  const userId = getUserId(req.body.userId ?? req.query.userId);
  const productId = positiveInt(req.params.productId, 'productId');
  const quantity = positiveInt(req.body.quantity, 'quantity');
  res.json(await updateItem(userId, productId, quantity));
}

export async function deleteCartItem(req, res) {
  const userId = getUserId(req.query.userId ?? req.body.userId);
  const productId = positiveInt(req.params.productId, 'productId');
  res.json(await removeItem(userId, productId));
}

export async function emptyCart(req, res) {
  const userId = getUserId(req.query.userId ?? req.body.userId);
  res.json(await clearCart(userId));
}
