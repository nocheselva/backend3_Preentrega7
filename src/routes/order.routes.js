import { Router } from 'express';
import { OrderController } from '../controllers/order.controller.js';
import { orderReceiptUpload } from '../config/multer.config.js';

const router = Router();

router.get('/', OrderController.getAll);
router.get('/:oid', OrderController.getById);
router.post('/', OrderController.create);
router.patch('/:oid/status', OrderController.updateStatus);

/**
 * @openapi
 * /api/orders/{oid}/receipts:
 *   post:
 *     summary: Subir comprobante asociado a un pedido
 *     tags:
 *       - Orders
 *     consumes:
 *       - multipart/form-data
 *     parameters:
 *       - in: path
 *         name: oid
 *         required: true
 *         schema:
 *           type: string
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             required:
 *               - receipt
 *             properties:
 *               receipt:
 *                 type: string
 *                 format: binary
 *               docType:
 *                 type: string
 *                 enum: [PAYMENT_RECEIPT, DELIVERY_PROOF, INVOICE, OTHER]
 *     responses:
 *       201:
 *         description: Comprobante cargado y asociado al pedido
 *       400:
 *         description: Archivo faltante o tipo inválido
 *       404:
 *         description: Pedido no encontrado
 */
router.post('/:oid/receipts', orderReceiptUpload, OrderController.uploadReceipt);

export default router;