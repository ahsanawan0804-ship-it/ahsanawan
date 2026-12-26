// ---------------------------------------------------------------------------
// ROYAL FOOD HUB - Website Server
// One Express server serves:
//   1. The JSON API  (/api/...)
//   2. The built React website (dist folder)
// Run: npm run build && npm start
// ---------------------------------------------------------------------------
import express from 'express';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { getDb, saveDb, nextNumber, newId } from './db.js';
import {
  hashPassword, verifyPassword, createSession, destroySession,
  attachUser, requireAuth, readToken
} from './auth.js';
import { adminRouter, ORDER_STATUSES } from './adminRoutes.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const PORT = Number(process.env.PORT) || 3001;
const HOST = '0.0.0.0';

const app = express();
app.use(express.json({ limit: '100kb' }));
app.use(attachUser(getDb()));

// ------------------------------ small helpers ------------------------------
const clean = (v) => (typeof v === 'string' ? v.trim() : '');
const isEmail = (e) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e);
const round2 = (n) => Math.round(n * 100) / 100;
const nowIso = () => new Date().toISOString();

// Billing calculation: subtotal -> GST -> delivery -> grand total.
function calculateBill(items, orderType, settings) {
  let subtotal = 0;
  for (const item of items) subtotal += item.price * item.quantity;
  subtotal = round2(subtotal);
  const gst = round2(subtotal * settings.gstRate);
  const deliveryFee = orderType === 'pickup' ? 0 : settings.deliveryFee;
  const total = round2(subtotal + gst + deliveryFee);
  return { subtotal, gstRate: settings.gstRate, gst, deliveryFee, total };
}

// ------------------------------ public routes ------------------------------
app.get('/api/health', (req, res) => {
  res.json({ ok: true, app: 'Royal Food Hub', time: nowIso() });
});

app.get('/api/settings', (req, res) => {
  const db = getDb();
  res.json({
    restaurantName: db.settings.restaurantName,
    gstRate: db.settings.gstRate,
    deliveryFee: db.settings.deliveryFee,
    currency: db.settings.currency
  });
});

app.get('/api/categories', (req, res) => {
  const db = getDb();
  const categories = db.categories.map((c) => ({
    ...c,
    itemCount: db.foods.filter((f) => f.categorySlug === c.slug).length
  }));
  res.json({ categories });
});

// Food menu. The same handler is also exposed at the read-only alias /api/menu.
app.get(['/api/foods', '/api/menu'], (req, res) => {
  const db = getDb();
  const category = clean(req.query.category);
  const search = clean(req.query.search).toLowerCase();
  let foods = db.foods;
  if (category) foods = foods.filter((f) => f.categorySlug === category);
  if (search) {
    foods = foods.filter(
      (f) => f.name.toLowerCase().includes(search) || f.description.toLowerCase().includes(search)
    );
  }
  res.json({ foods, count: foods.length });
});

app.get('/api/deals', (req, res) => {
  const db = getDb();
  res.json({ deals: db.foods.filter((f) => f.isDeal) });
});

app.get('/api/foods/:id', (req, res) => {
  const db = getDb();
  const food = db.foods.find((f) => f.id === req.params.id);
  if (!food) return res.status(404).json({ error: 'Food item not found.' });
  res.json({ food });
});

// ------------------------------ auth routes ------------------------------
app.post('/api/auth/register', (req, res) => {
  const db = getDb();
  const fullName = clean(req.body.fullName);
  const phone = clean(req.body.phone);
  const email = clean(req.body.email).toLowerCase();
  const password = typeof req.body.password === 'string' ? req.body.password : '';
  const address = clean(req.body.address);

  if (!fullName || !phone || !email || !password || !address) {
    return res.status(400).json({ error: 'All fields are required.' });
  }
  if (!isEmail(email)) return res.status(400).json({ error: 'Please enter a valid email address.' });
  if (phone.length < 10) return res.status(400).json({ error: 'Please enter a valid phone number.' });
  if (password.length < 6) return res.status(400).json({ error: 'Password must be at least 6 characters.' });
  if (db.customers.some((c) => c.email === email)) {
    return res.status(409).json({ error: 'This email is already registered. Please login.' });
  }

  const customer = {
    id: newId('CUS'),
    fullName,
    phone,
    email,
    passwordHash: hashPassword(password),
    address,
    createdAt: nowIso()
  };
  db.customers.push(customer);
  const token = createSession(db, customer, 'customer');
  saveDb();
  res.status(201).json({ token, user: publicUser(customer, 'customer') });
});

function publicUser(user, role) {
  return {
    id: user.id,
    role,
    name: user.fullName || user.name,
    email: user.email,
    phone: user.phone || '',
    address: user.address || ''
  };
}

app.post('/api/auth/login', (req, res) => {
  const db = getDb();
  const email = clean(req.body.email).toLowerCase();
  const password = typeof req.body.password === 'string' ? req.body.password : '';
  const customer = db.customers.find((c) => c.email === email);
  if (!customer || !verifyPassword(password, customer.passwordHash)) {
    return res.status(401).json({ error: 'Invalid email or password.' });
  }
  const token = createSession(db, customer, 'customer');
  saveDb();
  res.json({ token, user: publicUser(customer, 'customer') });
});

app.post('/api/auth/admin/login', (req, res) => {
  const db = getDb();
  const email = clean(req.body.email).toLowerCase();
  const password = typeof req.body.password === 'string' ? req.body.password : '';
  const admin = db.admins.find((a) => a.email === email);
  if (!admin || !verifyPassword(password, admin.passwordHash)) {
    return res.status(401).json({ error: 'Invalid admin email or password.' });
  }
  const token = createSession(db, admin, 'admin');
  saveDb();
  res.json({ token, user: publicUser(admin, 'admin') });
});

app.post('/api/auth/logout', (req, res) => {
  const db = getDb();
  const token = readToken(req);
  if (token) {
    destroySession(db, token);
    saveDb();
  }
  res.json({ ok: true });
});

app.get('/api/auth/me', requireAuth, (req, res) => {
  const db = getDb();
  const user = req.user.role === 'admin'
    ? db.admins.find((a) => a.id === req.user.userId)
    : db.customers.find((c) => c.id === req.user.userId);
  if (!user) return res.status(401).json({ error: 'Account not found. Please login again.' });
  res.json({ user: publicUser(user, req.user.role) });
});

app.put('/api/auth/profile', requireAuth, (req, res) => {
  const db = getDb();
  if (req.user.role !== 'customer') return res.status(403).json({ error: 'Customer account required.' });
  const customer = db.customers.find((c) => c.id === req.user.userId);
  if (!customer) return res.status(404).json({ error: 'Account not found.' });

  const fullName = clean(req.body.fullName);
  const phone = clean(req.body.phone);
  const address = clean(req.body.address);
  if (!fullName || !phone || !address) {
    return res.status(400).json({ error: 'Name, phone and address are required.' });
  }
  if (req.body.newPassword) {
    if (!verifyPassword(req.body.currentPassword || '', customer.passwordHash)) {
      return res.status(400).json({ error: 'Current password is incorrect.' });
    }
    if (String(req.body.newPassword).length < 6) {
      return res.status(400).json({ error: 'New password must be at least 6 characters.' });
    }
    customer.passwordHash = hashPassword(String(req.body.newPassword));
  }
  customer.fullName = fullName;
  customer.phone = phone;
  customer.address = address;
  saveDb();
  res.json({ user: publicUser(customer, 'customer') });
});

// ------------------------------ customer orders ------------------------------
// Creates an order, calculates the bill on the server and opens a delivery record.
app.post('/api/orders', requireAuth, (req, res) => {
  const db = getDb();
  if (req.user.role !== 'customer') {
    return res.status(403).json({ error: 'Only customer accounts can place orders.' });
  }
  const customer = db.customers.find((c) => c.id === req.user.userId);
  if (!customer) return res.status(404).json({ error: 'Customer account not found.' });

  const orderType = req.body.orderType === 'pickup' ? 'pickup' : 'delivery';
  const rawItems = Array.isArray(req.body.items) ? req.body.items : [];
  if (rawItems.length === 0) return res.status(400).json({ error: 'Your cart is empty.' });

  const items = [];
  for (const raw of rawItems) {
    const food = db.foods.find((f) => f.id === String(raw.foodId));
    const quantity = Number(raw.quantity);
    if (!food) return res.status(400).json({ error: `Food item ${raw.foodId} was not found.` });
    if (!food.available) return res.status(400).json({ error: `${food.name} is currently unavailable.` });
    if (!Number.isInteger(quantity) || quantity < 1 || quantity > 50) {
      return res.status(400).json({ error: `Invalid quantity for ${food.name}.` });
    }
    items.push({
      foodId: food.id,
      name: food.name,
      price: food.price,
      quantity,
      lineTotal: round2(food.price * quantity),
      image: food.image
    });
  }

  const deliveryAddress = orderType === 'pickup' ? 'Pickup from restaurant' : clean(req.body.deliveryAddress);
  const phone = clean(req.body.phone) || customer.phone;
  if (orderType === 'delivery' && !deliveryAddress) {
    return res.status(400).json({ error: 'Delivery address is required.' });
  }
  if (phone.length < 10) return res.status(400).json({ error: 'A valid phone number is required.' });

  const bill = calculateBill(items, orderType, db.settings);
  const orderSeq = nextNumber('order');
  const invoiceSeq = nextNumber('invoice');
  const paymentMethod = req.body.paymentMethod === 'demo_card' ? 'demo_card' : 'cash_on_delivery';

  const order = {
    id: `O${orderSeq}`,
    orderNumber: `RFH-${orderSeq}`,
    invoiceNumber: `INV-${String(invoiceSeq).padStart(4, '0')}`,
    customerId: customer.id,
    customerName: customer.fullName,
    phone,
    orderType,
    deliveryAddress,
    items,
    ...bill,
    status: 'Pending',
    paymentMethod,
    paymentStatus: paymentMethod === 'demo_card' ? 'Paid (Demo Payment)' : 'Pending (Cash on Delivery)',
    notes: clean(req.body.notes),
    createdAt: nowIso(),
    updatedAt: nowIso(),
    statusHistory: [{ status: 'Pending', at: nowIso() }]
  };
  db.orders.push(order);

  let delivery = null;
  if (orderType === 'delivery') {
    delivery = {
      id: newId('DEL'),
      orderId: order.id,
      orderNumber: order.orderNumber,
      customerName: customer.fullName,
      phone,
      address: deliveryAddress,
      orderSummary: items.map((i) => `${i.quantity} x ${i.name}`).join(', '),
      riderName: '',
      riderPhone: '',
      status: 'Waiting',
      createdAt: nowIso(),
      updatedAt: nowIso()
    };
    db.deliveries.push(delivery);
  }

  saveDb();
  res.status(201).json({ order, delivery });
});

app.get('/api/orders/my', requireAuth, (req, res) => {
  const db = getDb();
  if (req.user.role !== 'customer') return res.status(403).json({ error: 'Customer account required.' });
  const orders = db.orders
    .filter((o) => o.customerId === req.user.userId)
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  res.json({ orders });
});

// Public order tracking by order number (customer sees status and delivery progress).
app.get('/api/orders/track/:orderNumber', (req, res) => {
  const db = getDb();
  const number = req.params.orderNumber.toUpperCase();
  const order = db.orders.find((o) => o.orderNumber.toUpperCase() === number);
  if (!order) return res.status(404).json({ error: 'Order not found. Please check the order number.' });
  const delivery = db.deliveries.find((d) => d.orderId === order.id) || null;
  res.json({
    order: {
      orderNumber: order.orderNumber,
      customerName: order.customerName,
      orderType: order.orderType,
      status: order.status,
      paymentStatus: order.paymentStatus,
      items: order.items,
      subtotal: order.subtotal,
      gst: order.gst,
      deliveryFee: order.deliveryFee,
      total: order.total,
      createdAt: order.createdAt,
      updatedAt: order.updatedAt,
      statusHistory: order.statusHistory
    },
    delivery: delivery
      ? { status: delivery.status, riderName: delivery.riderName, riderPhone: delivery.riderPhone, updatedAt: delivery.updatedAt }
      : null
  });
});

// Full receipt: only the owner customer or an admin can read it.
app.get('/api/orders/:orderNumber/receipt', requireAuth, (req, res) => {
  const db = getDb();
  const number = req.params.orderNumber.toUpperCase();
  const order = db.orders.find((o) => o.orderNumber.toUpperCase() === number);
  if (!order) return res.status(404).json({ error: 'Order not found.' });
  if (req.user.role !== 'admin' && order.customerId !== req.user.userId) {
    return res.status(403).json({ error: 'You can only view your own receipts.' });
  }
  const delivery = db.deliveries.find((d) => d.orderId === order.id) || null;
  res.json({ order, delivery, restaurant: db.settings });
});

// Customer can cancel their own order while it is still Pending.
app.patch('/api/orders/:orderNumber/cancel', requireAuth, (req, res) => {
  const db = getDb();
  const order = db.orders.find(
    (o) => o.orderNumber.toUpperCase() === req.params.orderNumber.toUpperCase()
  );
  if (!order) return res.status(404).json({ error: 'Order not found.' });
  if (order.customerId !== req.user.userId && req.user.role !== 'admin') {
    return res.status(403).json({ error: 'You can only cancel your own order.' });
  }
  if (order.status !== 'Pending') {
    return res.status(400).json({ error: `Order is already "${order.status}" and cannot be cancelled online.` });
  }
  order.status = 'Cancelled';
  order.updatedAt = nowIso();
  order.statusHistory.push({ status: 'Cancelled', at: nowIso() });
  const delivery = db.deliveries.find((d) => d.orderId === order.id);
  if (delivery) {
    delivery.status = 'Cancelled';
    delivery.updatedAt = nowIso();
  }
  saveDb();
  res.json({ order });
});

// ------------------------------ hall bookings ------------------------------
app.post('/api/bookings', (req, res) => {
  const db = getDb();
  const customerName = clean(req.body.customerName);
  const phone = clean(req.body.phone);
  const eventDate = clean(req.body.eventDate);
  const eventType = clean(req.body.eventType);
  const guests = Number(req.body.guests);
  const request = clean(req.body.request);

  if (!customerName || !phone || !eventDate || !eventType || !request) {
    return res.status(400).json({ error: 'All booking fields are required.' });
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(eventDate)) {
    return res.status(400).json({ error: 'Please choose a valid event date.' });
  }
  if (new Date(`${eventDate}T23:59:59`) < new Date()) {
    return res.status(400).json({ error: 'Event date cannot be in the past.' });
  }
  if (!Number.isInteger(guests) || guests < 1 || guests > 500) {
    return res.status(400).json({ error: 'Number of guests must be between 1 and 500.' });
  }
  if (phone.length < 10) return res.status(400).json({ error: 'Please enter a valid phone number.' });

  const booking = {
    id: newId('BKG'),
    customerId: req.user && req.user.role === 'customer' ? req.user.userId : null,
    customerName,
    phone,
    eventDate,
    eventType,
    guests,
    request,
    status: 'Pending',
    adminNote: '',
    createdAt: nowIso(),
    updatedAt: nowIso()
  };
  db.bookings.push(booking);
  saveDb();
  res.status(201).json({ booking });
});

app.get('/api/bookings/my', requireAuth, (req, res) => {
  const db = getDb();
  const bookings = db.bookings
    .filter((b) => b.customerId === req.user.userId)
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  res.json({ bookings });
});

// ------------------------------ contact messages ------------------------------
app.post('/api/messages', (req, res) => {
  const db = getDb();
  const name = clean(req.body.name);
  const email = clean(req.body.email).toLowerCase();
  const phone = clean(req.body.phone);
  const message = clean(req.body.message);
  if (!name || !message) return res.status(400).json({ error: 'Name and message are required.' });
  if (email && !isEmail(email)) return res.status(400).json({ error: 'Please enter a valid email address.' });
  const entry = { id: newId('MSG'), name, email, phone, message, createdAt: nowIso() };
  db.messages.push(entry);
  saveDb();
  res.status(201).json({ message: entry });
});

// ------------------------------ admin routes ------------------------------
app.use('/api/admin', adminRouter);

// ------------------------------ unknown API path ------------------------------
app.use('/api', (req, res) => {
  res.status(404).json({ error: 'API route not found.' });
});

// ------------------------------ built website ------------------------------
const DIST = path.join(ROOT, 'dist');
if (fs.existsSync(DIST)) {
  app.use(express.static(DIST));
  // Any other GET request goes to the React app (client side routing).
  app.use((req, res, next) => {
    if (req.method !== 'GET') return next();
    res.sendFile(path.join(DIST, 'index.html'));
  });
}

// Error handler: never crash the server on a bad request.
app.use((err, req, res, next) => {
  console.error('Server error:', err.message);
  if (res.headersSent) return next(err);
  res.status(500).json({ error: 'Something went wrong on the server. Please try again.' });
});

app.listen(PORT, HOST, () => {
  console.log(`Royal Food Hub server running on http://${HOST}:${PORT}`);
  console.log(`Order statuses: ${ORDER_STATUSES.join(', ')}`);
});
