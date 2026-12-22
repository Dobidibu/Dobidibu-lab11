import { Router } from 'express';
import { listOrders, getOrderDetails, checkout, updateOrderStatus } from '../controllers/ordersController.js';
const router = Router();
router.get('/', listOrders);
router.post('/', checkout);
router.get('/:id', getOrderDetails);
router.put('/:id/status', updateOrderStatus);
export default router;
