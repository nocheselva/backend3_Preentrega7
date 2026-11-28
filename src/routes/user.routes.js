import { Router } from 'express';
import { UserController } from '../controllers/user.controller.js';
import { userDocumentUpload } from '../config/multer.config.js';

const router = Router();

router.get('/', UserController.getAll);
router.get('/:uid', UserController.getById);
router.post('/', UserController.create);
router.put('/:uid', UserController.update);
router.delete('/:uid', UserController.delete);

/**
 * @openapi
 * /api/users/{uid}/documents:
 *   post:
 *     summary: Subir documento asociado a un usuario
 *     tags:
 *       - Users
 *     consumes:
 *       - multipart/form-data
 *     parameters:
 *       - in: path
 *         name: uid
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
 *               - document
 *               - docType
 *             properties:
 *               document:
 *                 type: string
 *                 format: binary
 *               docType:
 *                 type: string
 *                 enum: [DNI, PASSPORT, DRIVER_LICENSE, PROOF_OF_ADDRESS, OTHER]
 *     responses:
 *       201:
 *         description: Documento cargado y metadatos registrados
 *       400:
 *         description: Archivo faltante, tipo inválido o tipo de documento inválido
 *       404:
 *         description: Usuario no encontrado
 */
router.post('/:uid/documents', userDocumentUpload, UserController.uploadDocument);

export default router;