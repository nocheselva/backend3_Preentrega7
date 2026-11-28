import mongoose from 'mongoose';
import request from 'supertest';
import { expect } from 'chai';
import app from '../src/app.js';
import { UserModel } from '../src/models/user.model.js';
import { OrderModel } from '../src/models/order.model.js';

describe('Carga de documentos y comprobantes (Módulo 7)', () => {
  let createdUser;

  beforeEach(async () => {
    createdUser = await UserModel.create({
      firstName: 'Ana',
      lastName: 'Gómez',
      email: `ana.${Date.now()}@test.com`,
      password: 'hashedPassword123',
    });
  });

  it('debe subir un documento válido para un usuario y guardar solo metadatos', async () => {
    const pdfBuffer = Buffer.from('%PDF-1.4 contenido de prueba');

    const res = await request(app)
      .post(`/api/users/${createdUser._id}/documents`)
      .field('docType', 'DNI')
      .attach('document', pdfBuffer, {
        filename: 'dni-ana.pdf',
        contentType: 'application/pdf',
      });

    expect(res.status).to.equal(201);
    expect(res.body.status).to.equal('success');
    expect(res.body.payload.document).to.include({
      originalName: 'dni-ana.pdf',
      mimeType: 'application/pdf',
      docType: 'DNI',
    });
    expect(res.body.payload.document.fileName).to.be.a('string');
    expect(res.body.payload.document.path).to.be.a('string');
    expect(res.body.payload.document.buffer).to.be.undefined;

    const updatedUser = await UserModel.findById(createdUser._id).lean();
    expect(updatedUser.documents).to.have.lengthOf(1);
    expect(updatedUser.documents[0].docType).to.equal('DNI');
  });

  it('debe devolver 400 cuando falta el archivo', async () => {
    const res = await request(app)
      .post(`/api/users/${createdUser._id}/documents`)
      .field('docType', 'DNI');

    expect(res.status).to.equal(400);
    expect(res.body.ok).to.equal(false);
    expect(res.body.error.code).to.equal('FILE_REQUIRED');
  });

  it('debe devolver 400 cuando el tipo de documento es inválido', async () => {
    const pngBuffer = Buffer.from('fake-png-content');

    const res = await request(app)
      .post(`/api/users/${createdUser._id}/documents`)
      .field('docType', 'TIPO_INEXISTENTE')
      .attach('document', pngBuffer, {
        filename: 'doc.png',
        contentType: 'image/png',
      });

    expect(res.status).to.equal(400);
    expect(res.body.ok).to.equal(false);
    expect(res.body.error.code).to.equal('INVALID_DOC_TYPE');
  });

  it('debe devolver 404 cuando el usuario no existe', async () => {
    const nonExistentId = new mongoose.Types.ObjectId();
    const pdfBuffer = Buffer.from('%PDF-1.4 test');

    const res = await request(app)
      .post(`/api/users/${nonExistentId}/documents`)
      .field('docType', 'DNI')
      .attach('document', pdfBuffer, {
        filename: 'dni.pdf',
        contentType: 'application/pdf',
      });

    expect(res.status).to.equal(404);
    expect(res.body.ok).to.equal(false);
  });

  it('debe subir un comprobante a un pedido existente y devolver 404 si el pedido no existe', async () => {
    const order = await OrderModel.create({
      code: `ORD-${Date.now()}`,
      userId: createdUser._id,
      items: [{ title: 'Caja envío', quantity: 2, unitPrice: 50 }],
      totalAmount: 100,
      shippingAddress: 'Av. Los Incas 123',
    });

    const imgBuffer = Buffer.from('fake-jpg-receipt');

    const okRes = await request(app)
      .post(`/api/orders/${order._id}/receipts`)
      .field('docType', 'PAYMENT_RECEIPT')
      .attach('receipt', imgBuffer, {
        filename: 'comprobante.jpg',
        contentType: 'image/jpeg',
      });

    expect(okRes.status).to.equal(201);
    expect(okRes.body.payload.receipt.docType).to.equal('PAYMENT_RECEIPT');
    expect(okRes.body.payload.receiptsCount).to.equal(1);

    const missingOrderRes = await request(app)
      .post(`/api/orders/${new mongoose.Types.ObjectId()}/receipts`)
      .field('docType', 'PAYMENT_RECEIPT')
      .attach('receipt', imgBuffer, {
        filename: 'comprobante2.jpg',
        contentType: 'image/jpeg',
      });

    expect(missingOrderRes.status).to.equal(404);
    expect(missingOrderRes.body.ok).to.equal(false);
  });
});