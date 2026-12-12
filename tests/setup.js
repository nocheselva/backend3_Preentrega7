import fs from 'node:fs';
import path from 'node:path';
import dotenv from 'dotenv';
import mongoose from 'mongoose';
import { validateEnv } from '../src/config/env.config.js';
import { connectDB } from '../src/config/db.config.js';
import { UserModel } from '../src/models/user.model.js';
import { OrderModel } from '../src/models/order.model.js';
import { ProductModel } from '../src/models/product.model.js';

const envTestPath = path.resolve(process.cwd(), '.env.test');
if (fs.existsSync(envTestPath)) {
  dotenv.config({ path: envTestPath });
}
dotenv.config();

function cleanUploadsSubfolders() {
  const subfolders = ['users', 'orders'];
  for (const folder of subfolders) {
    const dirPath = path.resolve(process.cwd(), 'uploads', folder);
    if (!fs.existsSync(dirPath)) continue;

    for (const entry of fs.readdirSync(dirPath)) {
      fs.rmSync(path.join(dirPath, entry), { recursive: true, force: true });
    }
  }
}

before(async function () {
  this.timeout(20000);
  const config = validateEnv();
  const uri = config.nodeEnv === 'test' && config.testMongodbUri
    ? config.testMongodbUri
    : config.mongodbUri;
  await connectDB(uri);
});

afterEach(async function () {
  this.timeout(15000);
  await Promise.all([
    UserModel.deleteMany({}),
    OrderModel.deleteMany({}),
    ProductModel.deleteMany({}),
  ]);
  cleanUploadsSubfolders();
});

after(async function () {
  this.timeout(15000);
  await mongoose.connection.close();
});