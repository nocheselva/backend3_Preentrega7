import bcrypt from 'bcrypt';
import mongoose from 'mongoose';
import { UserRepository } from '../repositories/user.repository.js';
import { UserModel } from '../models/user.model.js';
import { USER_ROLES, USER_DOCUMENT_TYPES } from '../constants/index.js';
import { AppError } from '../errors/app.error.js';
import { removeUploadedFile, buildFileMetadata } from '../config/multer.config.js';
import { parsePaginationQuery, buildPaginatedResponse } from '../utils/pagination.js';
import { logger } from '../config/logger.js';

export class UserService {
  constructor() {
    this.userRepository = new UserRepository();
  }

  async getAllUsers(query = {}) {
    const { page, limit, skip } = parsePaginationQuery(query);
    const filter = { isActive: true };

    if (query.role && Object.values(USER_ROLES).includes(query.role)) {
      filter.role = query.role;
    }

    if (typeof this.userRepository.findPaginated === 'function') {
      return this.userRepository.findPaginated(filter, { skip, limit, page });
    }

    const [items, total] = await Promise.all([
      UserModel.find(filter)
        .select('-password')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      UserModel.countDocuments(filter),
    ]);

    return buildPaginatedResponse(items, total, { page, limit });
  }

  async getUserById(id) {
    const user = await this.userRepository.getById(id);
    if (!user) {
      const error = new Error('Usuario no encontrado.');
      error.statusCode = 404;
      throw error;
    }
    return user;
  }

  async createUser(data) {
    const normalizedEmail = data.email?.toLowerCase().trim();
    const existingUser = await this.userRepository.getByEmail(normalizedEmail);
    if (existingUser) {
      const error = new Error('El correo electrónico ya está registrado.');
      error.statusCode = 400;
      throw error;
    }

    const hashedPassword = await bcrypt.hash(data.password, 10);
    const role = Object.values(USER_ROLES).includes(data.role)
      ? data.role
      : USER_ROLES.USER;

    return await this.userRepository.create({
      ...data,
      email: normalizedEmail,
      password: hashedPassword,
      role,
    });
  }

  async updateUser(id, updateData) {
    await this.getUserById(id);

    const dataToUpdate = { ...updateData };
    if (dataToUpdate.email) {
      dataToUpdate.email = dataToUpdate.email.toLowerCase().trim();
    }
    if (dataToUpdate.password) {
      dataToUpdate.password = await bcrypt.hash(dataToUpdate.password, 10);
    }

    return await this.userRepository.update(id, dataToUpdate);
  }

  async deleteUser(id) {
    await this.getUserById(id);
    return await this.userRepository.deactivate(id);
  }

  async uploadDocument(uid, file, rawDocType) {
    if (!mongoose.Types.ObjectId.isValid(uid)) {
      removeUploadedFile(file?.path);
      throw new AppError({
        message: 'ID de usuario inválido.',
        httpStatus: 400,
        code: 'INVALID_IDENTIFIER',
        type: 'VALIDATION_ERROR',
      });
    }

    if (!file) {
      throw new AppError({
        message: 'Debes adjuntar un archivo en el campo "document".',
        httpStatus: 400,
        code: 'FILE_REQUIRED',
        type: 'VALIDATION_ERROR',
      });
    }

    const docType = rawDocType ? String(rawDocType).trim().toUpperCase() : '';
    const allowedTypes = Object.values(USER_DOCUMENT_TYPES);
    if (!docType || !allowedTypes.includes(docType)) {
      removeUploadedFile(file.path);
      throw new AppError({
        message: `Tipo de documento inválido o faltante. Permitidos: ${allowedTypes.join(', ')}.`,
        httpStatus: 400,
        code: 'INVALID_DOC_TYPE',
        type: 'VALIDATION_ERROR',
        details: { allowed: allowedTypes },
      });
    }

    const user = await UserModel.findOne({ _id: uid, isActive: true });
    if (!user) {
      removeUploadedFile(file.path);
      throw new AppError({
        message: 'Usuario no encontrado.',
        httpStatus: 404,
        code: 'USER_NOT_FOUND',
        type: 'NOT_FOUND',
      });
    }

    try {
      const metadata = buildFileMetadata(file, docType);
      user.documents.push(metadata);
      await user.save();

      const savedDoc = user.documents[user.documents.length - 1];
      logger.info(`Documento (${docType}) cargado para usuario ${uid}: ${metadata.fileName}`);

      return {
        document: savedDoc,
        documentsCount: user.documents.length,
      };
    } catch (err) {
      removeUploadedFile(file.path);
      logger.error(`Error al guardar metadatos de documento para usuario ${uid}: ${err.message}`);
      throw new AppError({
        message: 'No se pudo registrar el documento en el usuario.',
        httpStatus: 500,
        code: 'FILE_SAVE_ERROR',
        type: 'INTERNAL_ERROR',
      });
    }
  }
}