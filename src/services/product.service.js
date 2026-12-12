import { ProductRepository } from '../repositories/product.repository.js';
import { ProductModel } from '../models/product.model.js';
import { PRODUCT_STATUS } from '../constants/index.js';
import { parsePaginationQuery, buildPaginatedResponse } from '../utils/pagination.js';

export class ProductService {
  constructor() {
    this.productRepository = new ProductRepository();
  }

  async getAllProducts(query = {}) {
    const onlyAvailable = query === true || query?.onlyAvailable === true || query?.available === 'true';
    const { page, limit, skip } = parsePaginationQuery(typeof query === 'object' ? query : {});

    const filter = onlyAvailable
      ? { status: PRODUCT_STATUS.AVAILABLE, stock: { $gt: 0 } }
      : { status: { $ne: PRODUCT_STATUS.DISCONTINUED } };

    if (typeof query === 'object' && query?.category) {
      filter.category = String(query.category).trim();
    }

    if (typeof this.productRepository.findPaginated === 'function') {
      return this.productRepository.findPaginated(filter, { skip, limit, page });
    }

    const [items, total] = await Promise.all([
      ProductModel.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
      ProductModel.countDocuments(filter),
    ]);

    return buildPaginatedResponse(items, total, { page, limit });
  }

  async getProductById(id) {
    const product = await this.productRepository.getById(id);
    if (!product) {
      const error = new Error('Producto no encontrado.');
      error.statusCode = 404;
      throw error;
    }
    return product;
  }

  async createProduct(data) {
    const existingProduct = await this.productRepository.getByCode(data.code);
    if (existingProduct) {
      const error = new Error(`El código de producto '${data.code}' ya existe.`);
      error.statusCode = 400;
      throw error;
    }

    const status =
      data.stock > 0 ? PRODUCT_STATUS.AVAILABLE : PRODUCT_STATUS.OUT_OF_STOCK;

    return await this.productRepository.create({
      ...data,
      status,
    });
  }

  async updateProduct(id, updateData) {
    await this.getProductById(id);

    if (updateData.stock !== undefined) {
      if (updateData.stock < 0) {
        const error = new Error('El stock no puede ser negativo.');
        error.statusCode = 400;
        throw error;
      }
      updateData.status =
        updateData.stock > 0 ? PRODUCT_STATUS.AVAILABLE : PRODUCT_STATUS.OUT_OF_STOCK;
    }

    return await this.productRepository.update(id, updateData);
  }

  async deleteProduct(id) {
    await this.getProductById(id);
    return await this.productRepository.softDelete(id);
  }
}