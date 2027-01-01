/**
 * Seed — données de demo
 */
import {
  categoryStorage,
  productStorage,
  customerStorage,
  orderStorage,
  orderLineStorage,
} from './db.js';

// Categories
const plantes = await categoryStorage.create({ name: 'Plantes', slug: 'plantes' });
const pots = await categoryStorage.create({ name: 'Pots', slug: 'pots' });

// Products — active/createdAt are realised by the storage (SQL default, auto timestamp)
const prod1 = await productStorage.create({
  categoryId: plantes.id,
  name: 'Fougère de Boston',
  price: 24.99,
  stock: 50,
});
await productStorage.create({
  categoryId: plantes.id,
  name: 'Fougère Maidenhair',
  price: 19.99,
  stock: 30,
});
const prod3 = await productStorage.create({
  categoryId: pots.id,
  name: 'Pot en terre cuite',
  price: 12.5,
  stock: 100,
});

// Customers
const cust1 = await customerStorage.create({
  firstName: 'Jean',
  lastName: 'Dupont',
  email: 'jean@example.com',
});
await customerStorage.create({
  firstName: 'Marie',
  lastName: 'Martin',
  email: 'marie@example.com',
});

// Orders
const order = await orderStorage.create({
  customerId: cust1.id,
  status: 'paid',
  total: 62.48,
  note: 'Livraison express',
});

await orderLineStorage.create({
  orderId: order.id,
  productId: prod1.id,
  quantity: 2,
  unitPrice: 24.99,
});
await orderLineStorage.create({
  orderId: order.id,
  productId: prod3.id,
  quantity: 1,
  unitPrice: 12.5,
});

console.log('Seeded:');
console.log(`  2 categories`);
console.log(`  3 products`);
console.log(`  2 customers`);
console.log(`  1 order with 2 lines`);
