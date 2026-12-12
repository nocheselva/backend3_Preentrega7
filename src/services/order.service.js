import mongoose from 'mongoose';
import { ORDER_PRIORITY, ORDER_STATUS, ORDER_RECEIPT_TYPES } from '../constants/index.js';
import { OrderRepository } from '../repositories/order.repository.js';
import { OrderModel } from '../models/order.model.js';
import { UserModel } from '../models/user.model.js';
import { AppError } from '../errors/app.error.js';
import { removeUploadedFile, buildFileMetadata } from '../config/multer.config.js';
import { parsePaginationQuery, buildPaginatedResponse } from '../utils/pagination.js';
import { logger } from '../config/logger.js';

const orderRepository = new OrderRepository();

export class OrderService {
  async getAllOrders(query = {}) {
    const { page, limit, skip } = parsePaginationQuery(query);
    const filter = {};

    if (query.status && Object.values(ORDER_STATUS).includes(query.status)) {
      filter.status = query.status;
    }

    if (query.priority && Object.values(ORDER_PRIORITY).includes(query.priority)) {
      filter.priority = query.priority;
    }

    if (typeof orderRepository.findPaginated === 'function') {
      return orderRepository.findPaginated(filter, { skip, limit, page });
    }

    const [items, total] = await Promise.all([
      OrderModel.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
      OrderModel.countDocuments(filter),
    ]);

    return buildPaginatedResponse(items, total, { page, limit });
  }

  async getOrderById(oid) {
    if (!mongoose.Types.ObjectId.isValid(oid)) {
      const err = new Error('ID de pedido inválido.');
      err.statusCode = 400;
      throw err;
    }
    const order = await orderRepository.findById(oid);
    if (!order) {
      const err = new Error('Pedido no encontrado.');
      err.statusCode = 404;
      throw err;
    }
    return order;
  }

  async createOrder(payload) {
    const { userId, items, shippingAddress, priority, code } = payload || {};

    if (!userId || !Array.isArray(items) || items.length === 0 || !shippingAddress) {
      const err = new Error('Faltan datos obligatorios para crear el pedido (userId, items, shippingAddress).');
      err.statusCode = 400;
      throw err;
    }

    if (!mongoose.Types.ObjectId.isValid(userId)) {
      const err = new Error('userId inválido.');
      err.statusCode = 400;
      throw err;
    }

    const user = await UserModel.findById(userId).lean();
    if (!user) {
      const err = new Error('Usuario asociado al pedido no encontrado.');
      err.statusCode = 404;
      throw err;
    }

    const calculatedTotal = items.reduce((acc, item) => {
      const qty = Number(item.quantity);
      const price = Number(item.unitPrice);
      if (!item.title || !Number.isFinite(qty) || qty < 1 || !Number.isFinite(price) || price < 0) {
        const err = new Error('Cada ítem debe tener title, quantity >= 1 y unitPrice >= 0.');
        err.statusCode = 400;
        throw err;
      }
      return acc + qty * price;
    }, 0);

    const orderData = {
      code: code || `ORD-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      userId,
      items,
      totalAmount: Number.isFinite(Number(payload.totalAmount)) ? Number(payload.totalAmount) : calculatedTotal,
      shippingAddress,
      status: ORDER_STATUS.PENDING,
      priority: priority || ORDER_PRIORITY.MEDIUM,
    };

    return orderRepository.create(orderData);
  }

  async updateOrderStatus(oid, status) {
    if (!mongoose.Types.ObjectId.isValid(oid)) {
      const err = new Error('ID de pedido inválido.');
      err.statusCode = 400;
      throw err;
    }

    if (!status || !Object.values(ORDER_STATUS).includes(status)) {
      const err = new Error(`Estado de pedido inválido. Valores permitidos: ${Object.values(ORDER_STATUS).join(', ')}.`);
      err.statusCode = 400;
      throw err;
    }

    const updated = await orderRepository.updateStatus(oid, status);
    if (!updated) {
      const err = new Error('Pedido no encontrado.');
      err.statusCode = 404;
      throw err;
    }

    return updated;
  }

  async uploadReceipt(oid, file, rawDocType) {
    if (!mongoose.Types.ObjectId.isValid(oid)) {
      removeUploadedFile(file?.path);
      throw new AppError({
        message: 'ID de pedido inválido.',
        httpStatus: 400,
        code: 'INVALID_IDENTIFIER',
        type: 'VALIDATION_ERROR',
      });
    }

    if (!file) {
      throw new AppError({
        message: 'Debes adjuntar un comprobante en el campo "receipt".',
        httpStatus: 400,
        code: 'FILE_REQUIRED',
        type: 'VALIDATION_ERROR',
      });
    }

    const allowedReceipts = Object.values(ORDER_RECEIPT_TYPES);
    const receiptType = rawDocType ? String(rawDocType).trim().toUpperCase() : ORDER_RECEIPT_TYPES.PAYMENT_RECEIPT;
    if (!allowedReceipts.includes(receiptType)) {
      removeUploadedFile(file.path);
      throw new AppError({
        message: `Tipo de comprobante inválido. Permitidos: ${allowedReceipts.join(', ')}.`,
        httpStatus: 400,
        code: 'INVALID_DOC_TYPE',
        type: 'VALIDATION_ERROR',
        details: { allowed: allowedReceipts },
      });
    }

    const order = await OrderModel.findById(oid);
    if (!order) {
      removeUploadedFile(file.path);
      throw new AppError({
        message: 'Pedido no encontrado.',
        httpStatus: 404,
        code: 'ORDER_NOT_FOUND',
        type: 'NOT_FOUND',
      });
    }

    try {
      const metadata = buildFileMetadata(file, receiptType);
      order.receipts.push(metadata);
      await order.save();

      const savedReceipt = order.receipts[order.receipts.length - 1];
      logger.info(`Comprobante (${receiptType}) asociado al pedido ${oid}: ${metadata.fileName}`);

      return {
        orderId: order._id,
        receipt: savedReceipt,
        receiptsCount: order.receipts.length,
      };
    } catch (err) {
      removeUploadedFile(file.path);
      logger.error(`Error al guardar comprobante para pedido ${oid}: ${err.message}`);
      throw new AppError({
        message: 'No se pudo registrar el comprobante en el pedido.',
        httpStatus: 500,
        code: 'FILE_SAVE_ERROR',
        type: 'INTERNAL_ERROR',
      });
    }
  }
}

export default OrderService;