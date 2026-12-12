import { ProductService } from '../services/product.service.js';

const productService = new ProductService();

export class ProductController {
  static async getAll(req, res) {
    try {
      const products = await productService.getAllProducts({
        ...req.query,
        onlyAvailable: req.query.available === 'true',
      });
      return res.status(200).json({ status: 'success', payload: products });
    } catch (error) {
      return res.status(error.statusCode || 500).json({ status: 'error', message: error.message });
    }
  }

  static async getById(req, res) {
    try {
      const product = await productService.getProductById(req.params.pid);
      return res.status(200).json({ status: 'success', payload: product });
    } catch (error) {
      return res.status(error.statusCode || 500).json({ status: 'error', message: error.message });
    }
  }

  static async create(req, res) {
    try {
      const newProduct = await productService.createProduct(req.body);
      return res.status(201).json({ status: 'success', payload: newProduct });
    } catch (error) {
      return res.status(error.statusCode || 500).json({ status: 'error', message: error.message });
    }
  }

  static async update(req, res) {
    try {
      const updatedProduct = await productService.updateProduct(req.params.pid, req.body);
      return res.status(200).json({ status: 'success', payload: updatedProduct });
    } catch (error) {
      return res.status(error.statusCode || 500).json({ status: 'error', message: error.message });
    }
  }

  static async delete(req, res) {
    try {
      await productService.deleteProduct(req.params.pid);
      return res.status(200).json({ status: 'success', message: 'Producto descontinuado correctamente.' });
    } catch (error) {
      return res.status(error.statusCode || 500).json({ status: 'error', message: error.message });
    }
  }
}