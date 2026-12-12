import { OrderService } from '../services/order.service.js';

const orderService = new OrderService();

export class OrderController {
  static async getAll(req, res) {
    try {
      const orders = await orderService.getAllOrders(req.query);
      return res.status(200).json({ status: 'success', payload: orders });
    } catch (error) {
      return res.status(error.statusCode || 500).json({ status: 'error', message: error.message });
    }
  }

  static async getById(req, res) {
    try {
      const order = await orderService.getOrderById(req.params.oid);
      return res.status(200).json({ status: 'success', payload: order });
    } catch (error) {
      return res.status(error.statusCode || 500).json({ status: 'error', message: error.message });
    }
  }

  static async create(req, res) {
    try {
      const order = await orderService.createOrder(req.body);
      return res.status(201).json({ status: 'success', payload: order });
    } catch (error) {
      return res.status(error.statusCode || 500).json({ status: 'error', message: error.message });
    }
  }

  static async updateStatus(req, res) {
    try {
      const order = await orderService.updateOrderStatus(req.params.oid, req.body?.status);
      return res.status(200).json({ status: 'success', payload: order });
    } catch (error) {
      return res.status(error.statusCode || 500).json({ status: 'error', message: error.message });
    }
  }

  static async uploadReceipt(req, res, next) {
    try {
      const result = await orderService.uploadReceipt(req.params.oid, req.file, req.body?.docType);
      return res.status(201).json({ status: 'success', payload: result });
    } catch (error) {
      return next(error);
    }
  }
}