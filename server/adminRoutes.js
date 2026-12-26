// ---------------------------------------------------------------------------
// Royal Food Hub - Admin API (protected)
// Every route in this router requires a valid ADMIN session.
// ---------------------------------------------------------------------------
import express from 'express';
import { getDb, saveDb, nextNumber } from './db.js';
import { requireAdmin } from './auth.js';

export const ORDER_STATUSES = [
  'Pending', 'Confirmed', 'Preparing', 'Ready', 'Out for Delivery', 'Delivered', 'Cancelled'
];
export const DELIVERY_STATUSES = [
  'Waiting', 'Assigned', 'Picked Up', 'Out for Delivery', 'Delivered', 'Cancelled'
];

export const adminRouter = express.Router();
adminRouter.use(requireAdmin);

const clean = (v) => (typeof v === 'string' ? v.trim() : '');
const nowIso = () => new Date().toISOString();
const round2 = (n) => Math.round(n * 100) / 100;

// ------------------------------ dashboard overview ------------------------------
adminRouter.get('/overview', (req, res) => {
  const db = getDb();
  const today = new Date().toISOString().slice(0, 10);
  const notCancelled = db.orders.filter((o) => o.status !== 'Cancelled');
  const delivered = db.orders.filter((o) => o.status === 'Delivered');

  res.json({
    totalOrders: db.orders.length,
    pendingOrders: db.orders.filter((o) => o.status === 'Pending').length,
    activeOrders: db.orders.filter((o) => ['Confirmed', 'Preparing', 'Ready', 'Out for Delivery'].includes(o.status)).length,
    completedOrders: delivered.length,
    cancelledOrders: db.orders.filter((o) => o.status === 'Cancelled').length,
    totalSales: round2(delivered.reduce((sum, o) => sum + o.total, 0)),
    expectedSales: round2(notCancelled.reduce((sum, o) => sum + o.total, 0)),
    todaySales: round2(
      delivered
        .filter((o) => (o.createdAt || '').slice(0, 10) === today)
        .reduce((sum, o) => sum + o.total, 0)
    ),
    totalCustomers: db.customers.length,
    totalFoods: db.foods.length,
    totalCategories: db.categories.length,
    pendingBookings: db.bookings.filter((b) => b.status === 'Pending').length,
    activeDeliveries: db.deliveries.filter((d) => !['Delivered', 'Cancelled'].includes(d.status)).length,
    recentOrders: db.orders.slice(-6).reverse(),
    statusCounts: ORDER_STATUSES.map((status) => ({
      status,
      count: db.orders.filter((o) => o.status === status).length
    }))
  });
});

// ------------------------------ food management ------------------------------
adminRouter.get('/foods', (req, res) => {
  const db = getDb();
  res.json({ foods: db.foods });
});

function readFoodBody(body) {
  const name = clean(body.name);
  const description = clean(body.description);
  const categorySlug = clean(body.categorySlug);
  const price = Number(body.price);
  const image = clean(body.image);
  const available = body.available === undefined ? true : Boolean(body.available);
  return { name, description, categorySlug, price, image, available };
}

adminRouter.post('/foods', (req, res) => {
  const db = getDb();
  const data = readFoodBody(req.body);
  if (!data.name || !data.description || !data.categorySlug) {
    return res.status(400).json({ error: 'Name, description and category are required.' });
  }
  if (!db.categories.some((c) => c.slug === data.categorySlug)) {
    return res.status(400).json({ error: 'Category not found.' });
  }
  if (!Number.isFinite(data.price) || data.price <= 0) {
    return res.status(400).json({ error: 'Price must be greater than zero.' });
  }
  const food = {
    id: `F${nextNumber('food')}`,
    name: data.name,
    description: data.description,
    categorySlug: data.categorySlug,
    price: round2(data.price),
    available: data.available,
    image: data.image || `/images/${data.categorySlug}.jpg`,
    isDeal: data.categorySlug === 'family-deals'
  };
  db.foods.push(food);
  saveDb();
  res.status(201).json({ food });
});

adminRouter.put('/foods/:id', (req, res) => {
  const db = getDb();
  const food = db.foods.find((f) => f.id === req.params.id);
  if (!food) return res.status(404).json({ error: 'Food item not found.' });
  const data = readFoodBody({ ...food, ...req.body });

  if (!data.name || !data.description || !data.categorySlug) {
    return res.status(400).json({ error: 'Name, description and category are required.' });
  }
  if (!db.categories.some((c) => c.slug === data.categorySlug)) {
    return res.status(400).json({ error: 'Category not found.' });
  }
  if (!Number.isFinite(data.price) || data.price <= 0) {
    return res.status(400).json({ error: 'Price must be greater than zero.' });
  }
  food.name = data.name;
  food.description = data.description;
  food.categorySlug = data.categorySlug;
  food.price = round2(data.price);
  food.available = data.available;
  food.image = data.image || `/images/${data.categorySlug}.jpg`;
  food.isDeal = data.categorySlug === 'family-deals';
  saveDb();
  res.json({ food });
});

adminRouter.delete('/foods/:id', (req, res) => {
  const db = getDb();
  const index = db.foods.findIndex((f) => f.id === req.params.id);
  if (index === -1) return res.status(404).json({ error: 'Food item not found.' });
  const [removed] = db.foods.splice(index, 1);
  saveDb();
  res.json({ ok: true, removed: removed.id });
});

// ------------------------------ category management ------------------------------
adminRouter.post('/categories', (req, res) => {
  const db = getDb();
  const name = clean(req.body.name);
  const description = clean(req.body.description);
  const slug = clean(req.body.slug).toLowerCase() || name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
  if (!name) return res.status(400).json({ error: 'Category name is required.' });
  if (db.categories.some((c) => c.slug === slug)) {
    return res.status(409).json({ error: 'A category with this name already exists.' });
  }
  const category = {
    id: `C${nextNumber('category')}`,
    slug,
    name,
    description: description || `${name} from Royal Food Hub.`,
    image: `/images/${slug}.jpg`
  };
  db.categories.push(category);
  saveDb();
  res.status(201).json({ category });
});

adminRouter.put('/categories/:id', (req, res) => {
  const db = getDb();
  const category = db.categories.find((c) => c.id === req.params.id);
  if (!category) return res.status(404).json({ error: 'Category not found.' });
  const name = clean(req.body.name) || category.name;
  const description = clean(req.body.description) || category.description;
  category.name = name;
  category.description = description;
  saveDb();
  res.json({ category });
});

adminRouter.delete('/categories/:id', (req, res) => {
  const db = getDb();
  const category = db.categories.find((c) => c.id === req.params.id);
  if (!category) return res.status(404).json({ error: 'Category not found.' });
  const used = db.foods.filter((f) => f.categorySlug === category.slug).length;
  if (used > 0) {
    return res.status(400).json({
      error: `This category still has ${used} food item(s). Move or delete them first.`
    });
  }
  db.categories = db.categories.filter((c) => c.id !== category.id);
  saveDb();
  res.json({ ok: true });
});

// ------------------------------ order management ------------------------------
adminRouter.get('/orders', (req, res) => {
  const db = getDb();
  const status = clean(req.query.status);
  const search = clean(req.query.search).toLowerCase();
  let orders = [...db.orders].reverse();
  if (status) orders = orders.filter((o) => o.status === status);
  if (search) {
    orders = orders.filter(
      (o) =>
        o.orderNumber.toLowerCase().includes(search) ||
        o.customerName.toLowerCase().includes(search) ||
        o.phone.includes(search)
    );
  }
  res.json({ orders, statuses: ORDER_STATUSES });
});

// Updates an order status and keeps the linked delivery record in sync.
adminRouter.patch('/orders/:id/status', (req, res) => {
  const db = getDb();
  const order = db.orders.find((o) => o.id === req.params.id || o.orderNumber === req.params.id);
  if (!order) return res.status(404).json({ error: 'Order not found.' });
  const status = clean(req.body.status);
  if (!ORDER_STATUSES.includes(status)) {
    return res.status(400).json({ error: `Status must be one of: ${ORDER_STATUSES.join(', ')}` });
  }
  if (order.status === 'Delivered' && status !== 'Delivered') {
    return res.status(400).json({ error: 'A delivered order cannot be changed.' });
  }
  order.status = status;
  order.updatedAt = nowIso();
  order.statusHistory.push({ status, at: nowIso() });
  if (status === 'Delivered' && order.paymentStatus.startsWith('Pending')) {
    order.paymentStatus = 'Paid (Cash on Delivery)';
  }
  if (status === 'Cancelled') order.paymentStatus = 'Cancelled (Not Charged)';

  const delivery = db.deliveries.find((d) => d.orderId === order.id);
  if (delivery) {
    if (status === 'Out for Delivery') delivery.status = 'Out for Delivery';
    else if (status === 'Delivered') delivery.status = 'Delivered';
    else if (status === 'Cancelled') delivery.status = 'Cancelled';
    else if (status === 'Preparing' && delivery.status === 'Waiting') delivery.status = 'Assigned';
    delivery.updatedAt = nowIso();
  }
  if (status === 'Delivered' || status === 'Cancelled') {
    for (const item of order.items) {
      if (status === 'Cancelled') {
        const food = db.foods.find((f) => f.id === item.foodId);
        if (food) food.stock = undefined;
      }
    }
  }
  saveDb();
  res.json({ order, delivery: delivery || null });
});

adminRouter.patch('/orders/:id/payment', (req, res) => {
  const db = getDb();
  const order = db.orders.find((o) => o.id === req.params.id || o.orderNumber === req.params.id);
  if (!order) return res.status(404).json({ error: 'Order not found.' });
  const paymentStatus = clean(req.body.paymentStatus);
  if (!paymentStatus) return res.status(400).json({ error: 'Payment status is required.' });
  order.paymentStatus = paymentStatus;
  order.updatedAt = nowIso();
  saveDb();
  res.json({ order });
});

// ------------------------------ customer management ------------------------------
adminRouter.get('/customers', (req, res) => {
  const db = getDb();
  const customers = db.customers.map((c) => {
    const orders = db.orders.filter((o) => o.customerId === c.id);
    return {
      id: c.id,
      fullName: c.fullName,
      phone: c.phone,
      email: c.email,
      address: c.address,
      createdAt: c.createdAt,
      orderCount: orders.length,
      totalSpent: round2(
        orders.filter((o) => o.status !== 'Cancelled').reduce((s, o) => s + o.total, 0)
      )
    };
  });
  res.json({ customers });
});

adminRouter.get('/customers/:id', (req, res) => {
  const db = getDb();
  const customer = db.customers.find((c) => c.id === req.params.id);
  if (!customer) return res.status(404).json({ error: 'Customer not found.' });
  const orders = db.orders
    .filter((o) => o.customerId === customer.id)
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  res.json({
    customer: {
      id: customer.id,
      fullName: customer.fullName,
      phone: customer.phone,
      email: customer.email,
      address: customer.address,
      createdAt: customer.createdAt
    },
    orders
  });
});

// ------------------------------ delivery management ------------------------------
adminRouter.get('/deliveries', (req, res) => {
  const db = getDb();
  const deliveries = db.deliveries.map((d) => {
    const order = db.orders.find((o) => o.id === d.orderId);
    return {
      ...d,
      orderTotal: order ? order.total : 0,
      orderStatus: order ? order.status : ''
    };
  }).reverse();
  res.json({ deliveries, statuses: DELIVERY_STATUSES });
});

adminRouter.patch('/deliveries/:id', (req, res) => {
  const db = getDb();
  const delivery = db.deliveries.find((d) => d.id === req.params.id);
  if (!delivery) return res.status(404).json({ error: 'Delivery record not found.' });

  const riderName = clean(req.body.riderName);
  const riderPhone = clean(req.body.riderPhone);
  let status = clean(req.body.status);

  if (status && !DELIVERY_STATUSES.includes(status)) {
    return res.status(400).json({ error: `Delivery status must be one of: ${DELIVERY_STATUSES.join(', ')}` });
  }
  if (riderName) {
    delivery.riderName = riderName;
    delivery.riderPhone = riderPhone;
    if (!status && delivery.status === 'Waiting') status = 'Assigned';
  }
  if (!status && req.body.riderName === '') {
    delivery.riderName = '';
    delivery.riderPhone = '';
    if (delivery.status === 'Assigned') status = 'Waiting';
  }
  if (status) delivery.status = status;
  delivery.updatedAt = nowIso();

  // Keep the order status in step with the delivery status.
  const order = db.orders.find((o) => o.id === delivery.orderId);
  if (order && order.status !== 'Delivered' && order.status !== 'Cancelled') {
    const mirror = {
      'Out for Delivery': 'Out for Delivery',
      Delivered: 'Delivered',
      Cancelled: 'Cancelled',
      'Picked Up': 'Ready'
    }[delivery.status];
    if (mirror && order.status !== mirror) {
      order.status = mirror;
      order.updatedAt = nowIso();
      order.statusHistory.push({ status: mirror, at: nowIso() });
    }
    if (delivery.status === 'Delivered' && order.paymentStatus.startsWith('Pending')) {
      order.paymentStatus = 'Paid (Cash on Delivery)';
    }
  }
  saveDb();
  res.json({ delivery, order: order || null });
});

// ------------------------------ hall bookings ------------------------------
adminRouter.get('/bookings', (req, res) => {
  const db = getDb();
  res.json({ bookings: [...db.bookings].reverse() });
});

adminRouter.patch('/bookings/:id', (req, res) => {
  const db = getDb();
  const booking = db.bookings.find((b) => b.id === req.params.id);
  if (!booking) return res.status(404).json({ error: 'Booking not found.' });
  const status = clean(req.body.status);
  if (status && !['Pending', 'Approved', 'Rejected', 'Cancelled'].includes(status)) {
    return res.status(400).json({ error: 'Booking status must be Pending, Approved, Rejected or Cancelled.' });
  }
  if (status) booking.status = status;
  if (req.body.adminNote !== undefined) booking.adminNote = clean(req.body.adminNote);
  booking.updatedAt = nowIso();
  saveDb();
  res.json({ booking });
});

// ------------------------------ contact messages ------------------------------
adminRouter.get('/messages', (req, res) => {
  const db = getDb();
  res.json({ messages: [...db.messages].reverse() });
});

// ------------------------------ reports & sales summary ------------------------------
adminRouter.get('/reports', (req, res) => {
  const db = getDb();
  const paidOrders = db.orders.filter((o) => o.status !== 'Cancelled');

  // Sales per day for the last 7 days (including today).
  const dailySales = [];
  for (let i = 6; i >= 0; i--) {
    const day = new Date();
    day.setDate(day.getDate() - i);
    const key = day.toISOString().slice(0, 10);
    const dayOrders = paidOrders.filter((o) => (o.createdAt || '').slice(0, 10) === key);
    dailySales.push({
      date: key,
      orders: dayOrders.length,
      sales: round2(dayOrders.reduce((s, o) => s + o.total, 0))
    });
  }

  // Best selling items.
  const itemMap = {};
  for (const order of paidOrders) {
    for (const item of order.items) {
      if (!itemMap[item.name]) itemMap[item.name] = { name: item.name, quantity: 0, revenue: 0 };
      itemMap[item.name].quantity += item.quantity;
      itemMap[item.name].revenue = round2(itemMap[item.name].revenue + item.lineTotal);
    }
  }
  const topItems = Object.values(itemMap)
    .sort((a, b) => b.quantity - a.quantity)
    .slice(0, 10);

  // Sales by category.
  const catMap = {};
  for (const order of paidOrders) {
    for (const item of order.items) {
      const food = db.foods.find((f) => f.id === item.foodId);
      const category = db.categories.find((c) => c.slug === (food ? food.categorySlug : ''));
      const label = category ? category.name : 'Other';
      if (!catMap[label]) catMap[label] = { category: label, quantity: 0, revenue: 0 };
      catMap[label].quantity += item.quantity;
      catMap[label].revenue = round2(catMap[label].revenue + item.lineTotal);
    }
  }
  const categorySales = Object.values(catMap).sort((a, b) => b.revenue - a.revenue);

  const paymentSummary = {};
  for (const order of paidOrders) {
    const key = order.paymentStatus;
    paymentSummary[key] = round2((paymentSummary[key] || 0) + order.total);
  }

  res.json({
    totalOrders: db.orders.length,
    cancelledOrders: db.orders.filter((o) => o.status === 'Cancelled').length,
    deliveredOrders: db.orders.filter((o) => o.status === 'Delivered').length,
    totalSales: round2(paidOrders.reduce((s, o) => s + o.total, 0)),
    deliveredSales: round2(
      db.orders.filter((o) => o.status === 'Delivered').reduce((s, o) => s + o.total, 0)
    ),
    averageOrderValue: paidOrders.length
      ? round2(paidOrders.reduce((s, o) => s + o.total, 0) / paidOrders.length)
      : 0,
    dailySales,
    topItems,
    categorySales,
    paymentSummary,
    statusCounts: ORDER_STATUSES.map((status) => ({
      status,
      count: db.orders.filter((o) => o.status === status).length
    }))
  });
});
