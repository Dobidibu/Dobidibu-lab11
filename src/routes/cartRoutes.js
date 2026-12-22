import { Router } from 'express';
import { readCart, addCartItem, updateCartItem, deleteCartItem, emptyCart } from '../controllers/cartController.js';
const router = Router();
router.get('/', readCart);
router.post('/items', addCartItem);
router.put('/items/:productId', updateCartItem);
router.delete('/items/:productId', deleteCartItem);
router.delete('/', emptyCart);
export default router;
