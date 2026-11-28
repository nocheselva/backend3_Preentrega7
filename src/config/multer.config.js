import fs from 'node:fs';
import path from 'node:path';
import multer from 'multer';
import { logger } from './logger.js';
import { AppError } from '../errors/app.error.js';
import { USER_DOCUMENT_TYPES, ORDER_RECEIPT_TYPES } from '../constants/index.js';

const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5 MB

const ALLOWED_MIME_TYPES = new Set([
  'application/pdf',
  'image/jpeg',
  'image/png',
  'image/webp',
]);

const UPLOADS_ROOT = path.resolve(process.cwd(), 'uploads');

function ensureSubfolder(subfolder) {
  const dirPath = path.join(UPLOADS_ROOT, subfolder);
  fs.mkdirSync(dirPath, { recursive: true });
  return dirPath;
}

export function removeUploadedFile(filePath) {
  if (!filePath) return;
  try {
    const resolved = path.isAbsolute(filePath) ? filePath : path.resolve(process.cwd(), filePath);
    if (fs.existsSync(resolved)) {
      fs.unlinkSync(resolved);
    }
  } catch (err) {
    logger.error(`Error al eliminar archivo de uploads (${filePath}): ${err.message}`);
  }
}

export function buildFileMetadata(file, docType) {
  const relativePath = path.relative(process.cwd(), file.path).replace(/\\/g, '/');
  return {
    originalName: file.originalname,
    fileName: file.filename,
    path: relativePath,
    mimeType: file.mimetype,
    size: file.size,
    docType,
    uploadedAt: new Date(),
  };
}

export function createUploadMiddleware({
  subfolder,
  fieldName = 'file',
  allowedDocTypes = Object.values(USER_DOCUMENT_TYPES),
  validateDocTypeOnFilter = false,
}) {
  const storage = multer.diskStorage({
    destination: (_req, _file, cb) => {
      try {
        const dest = ensureSubfolder(subfolder);
        cb(null, dest);
      } catch (err) {
        logger.error(`Error al crear carpeta ${subfolder}: ${err.message}`);
        cb(
          new AppError({
            message: 'No se pudo preparar la carpeta de carga en el servidor.',
            httpStatus: 500,
            code: 'FILE_SAVE_ERROR',
            type: 'INTERNAL_ERROR',
          })
        );
      }
    },
    filename: (_req, file, cb) => {
      const ext = path.extname(file.originalname).toLowerCase();
      const base = path
        .basename(file.originalname, ext)
        .replace(/[^a-zA-Z0-9_-]/g, '_')
        .slice(0, 40);
      cb(null, `${Date.now()}-${Math.round(Math.random() * 1e6)}-${base}${ext}`);
    },
  });

  const fileFilter = (req, file, cb) => {
    if (!ALLOWED_MIME_TYPES.has(file.mimetype)) {
      logger.warning(`Tipo de archivo no permitido (${file.mimetype}) en ${req.originalUrl}`);
      return cb(
        new AppError({
          message: 'Tipo de archivo no permitido. Solo se aceptan PDF, JPG, PNG o WEBP.',
          httpStatus: 400,
          code: 'INVALID_FILE_TYPE',
          type: 'VALIDATION_ERROR',
          details: { mimeType: file.mimetype },
        }),
        false
      );
    }

    if (validateDocTypeOnFilter && req.body?.docType !== undefined && String(req.body.docType).trim() !== '') {
      const normalized = String(req.body.docType).trim().toUpperCase();
      if (!allowedDocTypes.includes(normalized)) {
        logger.warning(`Tipo de documento inválido (${req.body.docType}) en ${req.originalUrl}`);
        return cb(
          new AppError({
            message: `Tipo de documento inválido. Permitidos: ${allowedDocTypes.join(', ')}.`,
            httpStatus: 400,
            code: 'INVALID_DOC_TYPE',
            type: 'VALIDATION_ERROR',
            details: { allowed: allowedDocTypes },
          }),
          false
        );
      }
    }

    return cb(null, true);
  };

  const uploadSingle = multer({
    storage,
    fileFilter,
    limits: { fileSize: MAX_FILE_SIZE },
  }).single(fieldName);

  return (req, res, next) => {
    uploadSingle(req, res, (err) => {
      if (!err) return next();

      if (err instanceof multer.MulterError) {
        if (err.code === 'LIMIT_FILE_SIZE') {
          logger.warning(`Tamaño excedido en ${req.originalUrl}`);
          return next(
            new AppError({
              message: 'El archivo supera el tamaño máximo permitido (5 MB).',
              httpStatus: 400,
              code: 'FILE_TOO_LARGE',
              type: 'VALIDATION_ERROR',
            })
          );
        }

        if (err.code === 'LIMIT_UNEXPECTED_FILE') {
          logger.warning(`Campo inesperado (${err.field}) en ${req.originalUrl}`);
          return next(
            new AppError({
              message: `Campo de archivo inválido. Se esperaba "${fieldName}".`,
              httpStatus: 400,
              code: 'UNEXPECTED_FILE_FIELD',
              type: 'VALIDATION_ERROR',
            })
          );
        }

        return next(
          new AppError({
            message: err.message,
            httpStatus: 400,
            code: 'FILE_UPLOAD_ERROR',
            type: 'VALIDATION_ERROR',
          })
        );
      }

      return next(err);
    });
  };
}

export const userDocumentUpload = createUploadMiddleware({
  subfolder: 'users',
  fieldName: 'document',
  allowedDocTypes: Object.values(USER_DOCUMENT_TYPES),
  validateDocTypeOnFilter: true,
});

export const orderReceiptUpload = createUploadMiddleware({
  subfolder: 'orders',
  fieldName: 'receipt',
  allowedDocTypes: Object.values(ORDER_RECEIPT_TYPES),
  validateDocTypeOnFilter: false,
});