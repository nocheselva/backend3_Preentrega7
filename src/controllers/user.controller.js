import { UserService } from '../services/user.service.js';

const userService = new UserService();

export class UserController {
  static async getAll(req, res) {
    try {
      const users = await userService.getAllUsers(req.query);
      return res.status(200).json({ status: 'success', payload: users });
    } catch (error) {
      return res.status(error.statusCode || 500).json({ status: 'error', message: error.message });
    }
  }

  static async getById(req, res) {
    try {
      const user = await userService.getUserById(req.params.uid);
      return res.status(200).json({ status: 'success', payload: user });
    } catch (error) {
      return res.status(error.statusCode || 500).json({ status: 'error', message: error.message });
    }
  }

  static async create(req, res) {
    try {
      const newUser = await userService.createUser(req.body);
      return res.status(201).json({ status: 'success', payload: newUser });
    } catch (error) {
      return res.status(error.statusCode || 500).json({ status: 'error', message: error.message });
    }
  }

  static async update(req, res) {
    try {
      const updatedUser = await userService.updateUser(req.params.uid, req.body);
      return res.status(200).json({ status: 'success', payload: updatedUser });
    } catch (error) {
      return res.status(error.statusCode || 500).json({ status: 'error', message: error.message });
    }
  }

  static async delete(req, res) {
    try {
      await userService.deleteUser(req.params.uid);
      return res.status(200).json({ status: 'success', message: 'Usuario desactivado correctamente.' });
    } catch (error) {
      return res.status(error.statusCode || 500).json({ status: 'error', message: error.message });
    }
  }

  static async uploadDocument(req, res, next) {
    try {
      const result = await userService.uploadDocument(req.params.uid, req.file, req.body?.docType);
      return res.status(201).json({ status: 'success', payload: result });
    } catch (error) {
      return next(error);
    }
  }
}