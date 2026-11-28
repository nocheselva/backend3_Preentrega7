import { ERROR_DICTIONARY } from './error.dictionary.js';

export class AppError extends Error {
  constructor({
    message,
    httpStatus = ERROR_DICTIONARY.VALIDATION_ERROR.httpStatus,
    code = ERROR_DICTIONARY.VALIDATION_ERROR.code,
    type = ERROR_DICTIONARY.VALIDATION_ERROR.type,
    details = null,
    isFatal = false,
  }) {
    super(message);
    this.name = 'AppError';
    this.httpStatus = httpStatus;
    this.code = code;
    this.type = type;
    this.details = details;
    this.isOperational = true;
    this.isFatal = isFatal;
  }
}