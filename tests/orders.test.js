import { expect } from 'chai';
import request from 'supertest';
import app from '../src/app.js';
import { ORDER_STATUS } from '../src/constants/index.js';

async function createTestUser() {
  const res = await request(app)
    .post('/api/users')
    .send({
      firstName: 'Cliente',
      lastName: 'Prueba',
      email: `cliente.${Date.now()}.${Math.floor(Math.random() * 1000)}@shipnow.pe`,
      password: 'Password123!',
    });
  return res.body.payload._id;
}

describe('Orders API — /api/orders', () => {
  it('GET /api/orders devuelve 200 y lista paginada de pedidos', async () => {
    const res = await request(app).get('/api/orders?page=1&limit=10');
    expect(res.status).to.equal(200);
    expect(res.body).to.have.property('status', 'success');
    expect(res.body.payload).to.have.property('items').that.is.an('array');
    expect(res.body.payload).to.have.property('pagination').that.is.an('object');
  });

  it('POST /api/orders crea pedido válido y GET /api/orders/:oid lo consulta por ID', async () => {
    const userId = await createTestUser();
    const created = await request(app)
      .post('/api/orders')
      .send({
        userId,
        shippingAddress: 'Av. Los Incas 100, Arequipa',
        items: [{ title: 'Caja mediana', quantity: 2, unitPrice: 15 }],
      });

    expect(created.status).to.equal(201);
    expect(created.body.status).to.equal('success');
    expect(created.body.payload).to.include.keys('_id', 'code', 'userId', 'items', 'totalAmount', 'status');
    expect(created.body.payload.status).to.equal(ORDER_STATUS.PENDING);
    expect(created.body.payload.totalAmount).to.equal(30);

    const fetched = await request(app).get(`/api/orders/${created.body.payload._id}`);
    expect(fetched.status).to.equal(200);
    expect(fetched.body.payload._id).to.equal(created.body.payload._id);
  });

  it('PATCH /api/orders/:oid/status actualiza el estado a CONFIRMED', async () => {
    const userId = await createTestUser();
    const created = await request(app)
      .post('/api/orders')
      .send({
        userId,
        shippingAddress: 'Calle Mercaderes 202',
        items: [{ title: 'Sobre acolchado', quantity: 1, unitPrice: 10 }],
      });

    const updated = await request(app)
      .patch(`/api/orders/${created.body.payload._id}/status`)
      .send({ status: ORDER_STATUS.CONFIRMED });

    expect(updated.status).to.equal(200);
    expect(updated.body.payload.status).to.equal(ORDER_STATUS.CONFIRMED);
  });

  it('POST /api/orders con datos incompletos devuelve 400', async () => {
    const res = await request(app).post('/api/orders').send({ items: [] });
    expect(res.status).to.equal(400);
    expect(res.body).to.have.property('status', 'error');
  });

  it('GET /api/orders/:oid devuelve 404 si el pedido no existe', async () => {
    const res = await request(app).get('/api/orders/6748a1b2c3d4e5f6a7b8c9d0');
    expect(res.status).to.equal(404);
    expect(res.body).to.have.property('status', 'error');
  });

  it('PATCH /api/orders/:oid/status devuelve 400 ante estado inválido', async () => {
    const userId = await createTestUser();
    const created = await request(app)
      .post('/api/orders')
      .send({
        userId,
        shippingAddress: 'Av. Ejército 500',
        items: [{ title: 'Caja chica', quantity: 1, unitPrice: 8 }],
      });

    const res = await request(app)
      .patch(`/api/orders/${created.body.payload._id}/status`)
      .send({ status: 'ESTADO_INEXISTENTE' });

    expect(res.status).to.equal(400);
    expect(res.body).to.have.property('status', 'error');
  });
});