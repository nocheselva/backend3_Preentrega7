import { expect } from 'chai';
import request from 'supertest';
import app from '../src/app.js';

describe('Users API — /api/users', () => {
  it('GET /api/users devuelve 200 y lista paginada en payload', async () => {
    const res = await request(app).get('/api/users?page=1&limit=10');
    expect(res.status).to.equal(200);
    expect(res.body).to.have.property('status', 'success');
    expect(res.body.payload).to.have.property('items').that.is.an('array');
    expect(res.body.payload).to.have.property('pagination').that.is.an('object');
  });

  it('POST /api/users crea usuario válido con 201 y oculta password', async () => {
    const res = await request(app)
      .post('/api/users')
      .send({
        firstName: 'Test',
        lastName: 'User',
        email: `test.${Date.now()}@shipnow.pe`,
        password: 'Password123!',
      });

    expect(res.status).to.equal(201);
    expect(res.body.status).to.equal('success');
    expect(res.body.payload).to.include.keys('_id', 'firstName', 'lastName', 'email', 'role');
    expect(res.body.payload).to.not.have.property('password');
  });

  it('GET /api/users/:uid devuelve 404 para un ID inexistente', async () => {
    const res = await request(app).get('/api/users/6748a1b2c3d4e5f6a7b8c9d0');
    expect(res.status).to.equal(404);
    expect(res.body).to.have.property('status', 'error');
  });
});