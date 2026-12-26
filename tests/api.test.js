// ---------------------------------------------------------------------------
// ROYAL FOOD HUB - End-to-end API test
// Starts the real server on a test port with a fresh temporary database, then
// walks through the complete workflow:
//   register/login -> menu -> cart order -> bill/receipt -> tracking ->
//   admin login -> permissions -> food/category management -> order status ->
//   delivery assignment -> hall booking -> customers -> reports
// Run with: npm test
// ---------------------------------------------------------------------------
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PORT = 4319;
const BASE = `http://127.0.0.1:${PORT}`;
const DATA_DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'rfh-test-'));
const round2 = (n) => Math.round(n * 100) / 100;

let passed = 0;
function ok(condition, message) {
  assert.ok(condition, message);
  passed += 1;
  console.log(`  PASS  ${message}`);
}
function eq(actual, expected, message) {
  assert.deepEqual(actual, expected, `${message} (got ${JSON.stringify(actual)})`);
  passed += 1;
  console.log(`  PASS  ${message}`);
}

// Small API helper: sends JSON with an optional auth token.
async function call(method, url, body, token) {
  const headers = {};
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (token) headers.Authorization = `Bearer ${token}`;
  const res = await fetch(BASE + url, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body)
  });
  let data = null;
  try {
    data = await res.json();
  } catch {
    data = null;
  }
  return { status: res.status, data };
}

// Start the server as a child process.
const server = spawn(process.execPath, [path.join(ROOT, 'server/index.js')], {
  env: { ...process.env, PORT: String(PORT), DATA_DIR },
  stdio: ['ignore', 'pipe', 'pipe']
});
let serverLog = '';
server.stdout.on('data', (d) => (serverLog += d.toString()));
server.stderr.on('data', (d) => (serverLog += d.toString()));

async function waitForServer() {
  for (let i = 0; i < 60; i += 1) {
    try {
      const res = await fetch(`${BASE}/api/health`);
      if (res.ok) return;
    } catch {
      // server not ready yet
    }
    await new Promise((r) => setTimeout(r, 250));
  }
  throw new Error(`Server did not start. Log:\n${serverLog}`);
}

async function main() {
  await waitForServer();
  console.log(`Server started on port ${PORT} with a fresh temporary database.`);

  // ------------------------------ public menu ------------------------------
  console.log('\n[1] Menu, categories, deals and settings');
  const settings = await call('GET', '/api/settings');
  eq(settings.status, 200, 'GET /api/settings returns 200');
  eq(settings.data.gstRate, 0.16, 'GST rate is 16%');
  eq(settings.data.deliveryFee, 150, 'Delivery fee is Rs. 150');
  eq(settings.data.currency, 'PKR', 'Currency is PKR');

  const cats = await call('GET', '/api/categories');
  eq(cats.status, 200, 'GET /api/categories returns 200');
  eq(cats.data.categories.length, 18, 'All 18 food categories exist');
  const requiredCategories = [
    'chicken-biryani', 'beef-biryani', 'pulao', 'pizza', 'chicken-burger', 'beef-burger',
    'zinger-burger', 'bbq', 'chicken-tikka', 'malai-boti', 'chinese-rice', 'chow-mein',
    'fries', 'sandwiches', 'cold-drinks', 'fresh-juices', 'desserts', 'family-deals'
  ];
  ok(
    requiredCategories.every((slug) => cats.data.categories.some((c) => c.slug === slug)),
    'Every required category from the project plan is present'
  );
  ok(cats.data.categories.every((c) => c.itemCount > 0), 'Every category has at least one food item');

  const foodsRes = await call('GET', '/api/foods');
  eq(foodsRes.status, 200, 'GET /api/foods returns 200');
  const foods = foodsRes.data.foods;
  ok(foods.length >= 36, `Menu has ${foods.length} food items (>= 36)`);
  const menuRes = await call('GET', '/api/menu');
  eq(menuRes.status, 200, 'GET /api/menu returns 200');
  eq(menuRes.data.count, foods.length, 'Menu alias count matches the food list');
  eq(menuRes.data.foods.length, foods.length, 'Menu alias returns the same menu items');
  ok(
    foods.every((f) => f.price > 0 && f.name && f.description && f.image && f.categorySlug),
    'Every food item has name, image, description, category and price > 0'
  );
  const filtered = await call('GET', '/api/foods?category=pizza');
  ok(filtered.data.foods.length > 0 && filtered.data.foods.every((f) => f.categorySlug === 'pizza'),
    'Category filter returns only pizza items');
  const searched = await call('GET', '/api/foods?search=biryani');
  ok(searched.data.foods.length > 0 &&
    searched.data.foods.every((f) => `${f.name} ${f.description}`.toLowerCase().includes('biryani')),
    'Food search finds matching items');
  const deals = await call('GET', '/api/deals');
  ok(deals.data.deals.length > 0 && deals.data.deals.every((d) => d.isDeal === true),
    'Deals endpoint lists family deals');

  // ------------------------------ customer auth ------------------------------
  console.log('\n[2] Customer registration, login and permissions');
  const email1 = 'test.customer@example.com';
  const reg = await call('POST', '/api/auth/register', {
    fullName: 'Test Customer', phone: '03001234567', email: email1,
    password: 'secret123', address: 'House 1, Gulberg, Lahore'
  });
  eq(reg.status, 201, 'Customer registration succeeds');
  ok(reg.data.token && reg.data.user.role === 'customer', 'Registration returns a customer session');
  ok(!('passwordHash' in reg.data.user), 'Password hash is never sent to the client');
  const dup = await call('POST', '/api/auth/register', {
    fullName: 'Copy', phone: '03001234567', email: email1, password: 'secret123', address: 'X'
  });
  eq(dup.status, 409, 'Duplicate email registration is rejected');
  const weak = await call('POST', '/api/auth/register', {
    fullName: 'Weak', phone: '03001234567', email: 'weak@example.com', password: '123', address: 'X'
  });
  eq(weak.status, 400, 'Short password is rejected');
  const badLogin = await call('POST', '/api/auth/login', { email: email1, password: 'wrongpass' });
  eq(badLogin.status, 401, 'Wrong password is rejected');
  const login = await call('POST', '/api/auth/login', { email: email1, password: 'secret123' });
  eq(login.status, 200, 'Customer login succeeds');
  const token1 = login.data.token;
  const me = await call('GET', '/api/auth/me', undefined, token1);
  eq(me.data.user.email, email1, 'GET /api/auth/me returns the logged in customer');
  const noAuth = await call('GET', '/api/auth/me');
  eq(noAuth.status, 401, 'Protected route without token returns 401');

  // Second customer (for permission checks)
  const reg2 = await call('POST', '/api/auth/register', {
    fullName: 'Other Customer', phone: '03111234567', email: 'other.customer@example.com',
    password: 'secret456', address: 'House 2, Model Town, Lahore'
  });
  const token2 = reg2.data.token;

  // Profile update
  const profBad = await call('PUT', '/api/auth/profile',
    { fullName: 'Test Customer', phone: '03001234567', address: 'House 1, Lahore', currentPassword: 'wrong', newPassword: 'newsecret1' }, token1);
  eq(profBad.status, 400, 'Profile password change with wrong current password is rejected');
  const prof = await call('PUT', '/api/auth/profile',
    { fullName: 'Test Customer', phone: '03009999999', address: 'House 1, Gulberg, Lahore' }, token1);
  eq(prof.data.user.phone, '03009999999', 'Customer profile update saves new phone');

  // ------------------------------ cart -> order -> bill ------------------------------
  console.log('\n[3] Ordering system and billing calculation');
  const foodA = foods[0];
  const foodB = foods[1];
  const qtyA = 2;
  const qtyB = 1;
  const expectedSubtotal = round2(foodA.price * qtyA + foodB.price * qtyB);
  const expectedGst = round2(expectedSubtotal * 0.16);
  const expectedTotal = round2(expectedSubtotal + expectedGst + 150);

  const emptyOrder = await call('POST', '/api/orders', { items: [], orderType: 'delivery' }, token1);
  eq(emptyOrder.status, 400, 'Empty cart order is rejected');

  const order1Res = await call('POST', '/api/orders', {
    items: [
      { foodId: foodA.id, quantity: qtyA },
      { foodId: foodB.id, quantity: qtyB }
    ],
    orderType: 'delivery',
    deliveryAddress: 'House 1, Gulberg, Lahore',
    phone: '03009999999',
    paymentMethod: 'cash_on_delivery'
  }, token1);
  eq(order1Res.status, 201, 'Delivery order is placed');
  const order1 = order1Res.data.order;
  ok(/^RFH-\d+$/.test(order1.orderNumber), `Order has a unique order number (${order1.orderNumber})`);
  ok(/^INV-\d+$/.test(order1.invoiceNumber), `Order has an invoice number (${order1.invoiceNumber})`);
  eq(order1.subtotal, expectedSubtotal, `Subtotal is correct (${expectedSubtotal})`);
  eq(order1.gst, expectedGst, `GST 16% is correct (${expectedGst})`);
  eq(order1.deliveryFee, 150, 'Delivery fee is Rs. 150');
  eq(order1.total, expectedTotal, `Grand total is correct (${expectedTotal})`);
  eq(order1.items.length, 2, 'Order stores both cart items');
  eq(order1.status, 'Pending', 'New order starts as Pending');
  eq(order1.paymentStatus, 'Pending (Cash on Delivery)', 'Cash on Delivery payment status is demo pending');
  ok(order1Res.data.delivery && order1Res.data.delivery.status === 'Waiting',
    'Delivery record is created with status Waiting');
  const delivery1 = order1Res.data.delivery;

  // Pickup order: no delivery fee; demo card payment marked as demo paid
  const order2Res = await call('POST', '/api/orders', {
    items: [{ foodId: foodA.id, quantity: 3 }],
    orderType: 'pickup',
    phone: '03009999999',
    paymentMethod: 'demo_card'
  }, token1);
  const order2 = order2Res.data.order;
  eq(order2.deliveryFee, 0, 'Pickup order has zero delivery fee');
  eq(order2.total, round2(round2(foodA.price * 3) * 1.16), 'Pickup total = subtotal + GST');
  eq(order2.paymentStatus, 'Paid (Demo Payment)', 'Demo card payment is clearly labelled as demo');
  ok(order2Res.data.delivery === null, 'Pickup order creates no delivery record');

  // Order history + persistence on disk
  const myOrders = await call('GET', '/api/orders/my', undefined, token1);
  eq(myOrders.data.orders.length, 2, 'Customer order history lists both orders');
  const dbOnDisk = JSON.parse(fs.readFileSync(path.join(DATA_DIR, 'db.json'), 'utf8'));
  ok(dbOnDisk.orders.some((o) => o.orderNumber === order1.orderNumber),
    'Order is saved in the database file (persistent storage)');
  ok(dbOnDisk.customers.some((c) => c.email === email1 && c.passwordHash.includes(':')),
    'Customer is saved with a salted password hash, not plain text');
  ok(!JSON.stringify(dbOnDisk).includes('secret123'), 'Plain password never appears in the database file');

  // ------------------------------ receipt + tracking ------------------------------
  console.log('\n[4] Receipt and order tracking');
  const receipt = await call('GET', `/api/orders/${order1.orderNumber}/receipt`, undefined, token1);
  eq(receipt.status, 200, 'Owner can open the receipt');
  eq(receipt.data.order.invoiceNumber, order1.invoiceNumber, 'Receipt shows the invoice number');
  eq(receipt.data.restaurant.restaurantName, 'Royal Food Hub', 'Receipt shows the restaurant name');
  const receiptOther = await call('GET', `/api/orders/${order1.orderNumber}/receipt`, undefined, token2);
  eq(receiptOther.status, 403, 'Another customer cannot read this receipt');
  const receiptNoAuth = await call('GET', `/api/orders/${order1.orderNumber}/receipt`);
  eq(receiptNoAuth.status, 401, 'Receipt requires login');
  ok(order1Res.data.delivery && !('passwordHash' in receipt.data.order), 'Receipt data contains no secrets');

  const track = await call('GET', `/api/orders/track/${order1.orderNumber.toLowerCase()}`);
  eq(track.status, 200, 'Public order tracking works (case-insensitive order number)');
  eq(track.data.order.status, 'Pending', 'Tracking shows Pending status');
  eq(track.data.delivery.status, 'Waiting', 'Tracking shows delivery Waiting');
  const trackMissing = await call('GET', '/api/orders/track/RFH-000000');
  eq(trackMissing.status, 404, 'Unknown order number returns 404');

  // Customer cancellation (pending only)
  const order3Res = await call('POST', '/api/orders', {
    items: [{ foodId: foodB.id, quantity: 1 }], orderType: 'pickup', phone: '03009999999'
  }, token2);
  const order3 = order3Res.data.order;
  const cancelOther = await call('PATCH', `/api/orders/${order3.orderNumber}/cancel`, {}, token1);
  eq(cancelOther.status, 403, 'A customer cannot cancel another customer order');
  const cancelOwn = await call('PATCH', `/api/orders/${order3.orderNumber}/cancel`, {}, token2);
  eq(cancelOwn.data.order.status, 'Cancelled', 'Customer can cancel their own pending order');

  // ------------------------------ admin auth + permissions ------------------------------
  console.log('\n[5] Admin login and access permissions');
  const adminNoAuth = await call('GET', '/api/admin/overview');
  eq(adminNoAuth.status, 401, 'Admin API without login returns 401');
  const adminAsCustomer = await call('GET', '/api/admin/overview', undefined, token1);
  eq(adminAsCustomer.status, 403, 'Customer token cannot access admin dashboard (403)');
  const adminAsCustomer2 = await call('POST', '/api/admin/foods',
    { name: 'Hack', description: 'x', categorySlug: 'pizza', price: 100 }, token1);
  eq(adminAsCustomer2.status, 403, 'Customer cannot add food items');
  const customerAsAdmin = await call('POST', '/api/auth/admin/login', { email: email1, password: 'secret123' });
  eq(customerAsAdmin.status, 401, 'Customer account cannot login as admin');
  const adminBad = await call('POST', '/api/auth/admin/login', { email: 'admin@royalfoodhub.pk', password: 'nope' });
  eq(adminBad.status, 401, 'Admin login with wrong password is rejected');
  const adminLogin = await call('POST', '/api/auth/admin/login', { email: 'admin@royalfoodhub.pk', password: 'admin123' });
  eq(adminLogin.status, 200, 'Admin login succeeds');
  const adminToken = adminLogin.data.token;
  ok(adminLogin.data.user.role === 'admin', 'Admin session has the admin role');

  // ------------------------------ food management ------------------------------
  console.log('\n[6] Food and category management');
  const newFood = await call('POST', '/api/admin/foods', {
    name: 'Test Special Pizza', description: 'A test pizza created by the automated test.',
    categorySlug: 'pizza', price: 1200, available: true
  }, adminToken);
  eq(newFood.status, 201, 'Admin can add a new food item');
  const foodId = newFood.data.food.id;
  const zeroPrice = await call('POST', '/api/admin/foods', {
    name: 'Free Food', description: 'x', categorySlug: 'pizza', price: 0
  }, adminToken);
  eq(zeroPrice.status, 400, 'Zero price food is rejected');
  const editFood = await call('PUT', `/api/admin/foods/${foodId}`, {
    name: 'Test Special Pizza', description: 'Updated description.', categorySlug: 'pizza', price: 1350
  }, adminToken);
  eq(editFood.data.food.price, 1350, 'Admin can update a food price');
  const editAvail = await call('PUT', `/api/admin/foods/${foodId}`, { available: false }, adminToken);
  eq(editAvail.data.food.available, false, 'Admin can mark a food item unavailable');
  const unavailableOrder = await call('POST', '/api/orders', {
    items: [{ foodId, quantity: 1 }], orderType: 'pickup', phone: '03009999999'
  }, token1);
  eq(unavailableOrder.status, 400, 'Unavailable food cannot be ordered');
  const delFood = await call('DELETE', `/api/admin/foods/${foodId}`, undefined, adminToken);
  eq(delFood.status, 200, 'Admin can delete a food item');
  const goneFood = await call('GET', `/api/foods/${foodId}`);
  eq(goneFood.status, 404, 'Deleted food item is gone from the public menu');

  const newCat = await call('POST', '/api/admin/categories', { name: 'Test Category' }, adminToken);
  eq(newCat.status, 201, 'Admin can add a category');
  eq(newCat.data.category.slug, 'test-category', 'Category slug is generated from name');
  const renameCat = await call('PUT', `/api/admin/categories/${newCat.data.category.id}`,
    { name: 'Test Category Renamed' }, adminToken);
  eq(renameCat.data.category.name, 'Test Category Renamed', 'Admin can rename a category');
  const delCat = await call('DELETE', `/api/admin/categories/${newCat.data.category.id}`, undefined, adminToken);
  eq(delCat.status, 200, 'Admin can delete an empty category');
  const pizzaCat = cats.data.categories.find((c) => c.slug === 'pizza');
  const delUsedCat = await call('DELETE', `/api/admin/categories/${pizzaCat.id}`, undefined, adminToken);
  eq(delUsedCat.status, 400, 'Category with food items cannot be deleted');

  // ------------------------------ order status workflow ------------------------------
  console.log('\n[7] Order management: status workflow and payment');
  const listOrders = await call('GET', '/api/admin/orders', undefined, adminToken);
  ok(listOrders.data.orders.length === 3, 'Admin sees all orders');
  const filterPending = await call('GET', '/api/admin/orders?status=Cancelled', undefined, adminToken);
  eq(filterPending.data.orders.length, 1, 'Admin can filter orders by status');
  const flow = ['Confirmed', 'Preparing', 'Ready', 'Out for Delivery', 'Delivered'];
  for (const status of flow) {
    const upd = await call('PATCH', `/api/admin/orders/${order2.id}/status`, { status }, adminToken);
    eq(upd.status, 200, `Admin sets order status to ${status}`);
    eq(upd.data.order.status, status, `Order is now ${status}`);
  }
  const afterDeliver = await call('GET', `/api/admin/orders/${order2.id}`, undefined, adminToken);
  // (no single-order route: read from list)
  const listAfter = await call('GET', '/api/admin/orders', undefined, adminToken);
  const deliveredOrder = listAfter.data.orders.find((o) => o.id === order2.id);
  eq(deliveredOrder.paymentStatus, 'Paid (Demo Payment)', 'Demo card payment stays clearly labelled as demo after delivery');
  ok(deliveredOrder.statusHistory.length === 6, 'Status history records every step');
  const locked = await call('PATCH', `/api/admin/orders/${order2.id}/status`, { status: 'Preparing' }, adminToken);
  eq(locked.status, 400, 'Delivered order cannot be changed back');
  const badStatus = await call('PATCH', `/api/admin/orders/${order1.id}/status`, { status: 'Flying' }, adminToken);
  eq(badStatus.status, 400, 'Invalid order status is rejected');

  // Payment update (on the cancelled order so the COD delivery order stays pending for the delivery test)
  const payUpd = await call('PATCH', `/api/admin/orders/${order3.id}/payment`,
    { paymentStatus: 'Paid (Cash)' }, adminToken);
  eq(payUpd.data.order.paymentStatus, 'Paid (Cash)', 'Admin can update payment status');

  // ------------------------------ delivery management ------------------------------
  console.log('\n[8] Delivery management and tracking sync');
  const deliveries = await call('GET', '/api/admin/deliveries', undefined, adminToken);
  ok(deliveries.data.deliveries.some((d) => d.id === delivery1.id), 'Delivery list includes the order delivery');
  const assign = await call('PATCH', `/api/admin/deliveries/${delivery1.id}`,
    { riderName: 'Ali Rider', riderPhone: '03011112222' }, adminToken);
  eq(assign.data.delivery.riderName, 'Ali Rider', 'Rider is assigned');
  eq(assign.data.delivery.status, 'Assigned', 'Delivery becomes Assigned when a rider is assigned');
  const picked = await call('PATCH', `/api/admin/deliveries/${delivery1.id}`,
    { status: 'Picked Up' }, adminToken);
  eq(picked.data.order.status, 'Ready', 'Picked Up delivery keeps the order at Ready');
  const outF = await call('PATCH', `/api/admin/deliveries/${delivery1.id}`,
    { status: 'Out for Delivery' }, adminToken);
  eq(outF.data.order.status, 'Out for Delivery', 'Out for Delivery delivery updates the order');
  const track2 = await call('GET', `/api/orders/track/${order1.orderNumber}`);
  eq(track2.data.delivery.riderName, 'Ali Rider', 'Customer tracking shows the rider name');
  eq(track2.data.delivery.status, 'Out for Delivery', 'Customer tracking shows live delivery status');
  const deliv = await call('PATCH', `/api/admin/deliveries/${delivery1.id}`,
    { status: 'Delivered' }, adminToken);
  eq(deliv.data.delivery.status, 'Delivered', 'Delivery is completed');
  eq(deliv.data.order.status, 'Delivered', 'Order becomes Delivered with the delivery');
  eq(deliv.data.order.paymentStatus, 'Paid (Cash on Delivery)', 'Delivering a COD order marks payment as Paid (Cash on Delivery)');
  const track3 = await call('GET', `/api/orders/track/${order1.orderNumber}`);
  eq(track3.data.order.status, 'Delivered', 'Customer sees Delivered on tracking');
  const badDelivStatus = await call('PATCH', `/api/admin/deliveries/${delivery1.id}`,
    { status: 'Lost' }, adminToken);
  eq(badDelivStatus.status, 400, 'Invalid delivery status is rejected');

  // ------------------------------ hall booking ------------------------------
  console.log('\n[9] Hall booking');
  const future = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
  const past = '2020-01-01';
  const bookingBadDate = await call('POST', '/api/bookings', {
    customerName: 'Test Customer', phone: '03009999999', eventDate: past,
    eventType: 'Wedding', guests: 100, request: 'Hall booking in the past'
  });
  eq(bookingBadDate.status, 400, 'Past event date is rejected');
  const bookingRes = await call('POST', '/api/bookings', {
    customerName: 'Test Customer', phone: '03009999999', eventDate: future,
    eventType: 'Wedding Reception', guests: 150, request: 'Need the main hall with stage and dinner.'
  });
  eq(bookingRes.status, 201, 'Hall booking request is submitted');
  const booking = bookingRes.data.booking;
  eq(booking.status, 'Pending', 'New booking starts as Pending');
  const adminBookings = await call('GET', '/api/admin/bookings', undefined, adminToken);
  ok(adminBookings.data.bookings.some((b) => b.id === booking.id), 'Admin sees the booking request');
  const approve = await call('PATCH', `/api/admin/bookings/${booking.id}`,
    { status: 'Approved', adminNote: 'Hall available, confirmed by phone.' }, adminToken);
  eq(approve.data.booking.status, 'Approved', 'Admin can approve a booking');
  eq(approve.data.booking.adminNote, 'Hall available, confirmed by phone.', 'Admin note is saved');
  const rejectBad = await call('PATCH', `/api/admin/bookings/${booking.id}`,
    { status: 'Maybe' }, adminToken);
  eq(rejectBad.status, 400, 'Invalid booking status is rejected');
  const reject = await call('PATCH', `/api/admin/bookings/${booking.id}`,
    { status: 'Rejected', adminNote: 'Date no longer available.' }, adminToken);
  eq(reject.data.booking.status, 'Rejected', 'Admin can reject a booking');

  // ------------------------------ contact message ------------------------------
  console.log('\n[10] Contact messages');
  const msg = await call('POST', '/api/messages', {
    name: 'Test Customer', email: 'test.customer@example.com', phone: '03009999999',
    message: 'Great food, please add more deals.'
  });
  eq(msg.status, 201, 'Contact message is submitted');
  const inbox = await call('GET', '/api/admin/messages', undefined, adminToken);
  ok(inbox.data.messages.some((m) => m.message.includes('more deals')), 'Admin sees the contact message');

  // ------------------------------ customers + overview + reports ------------------------------
  console.log('\n[11] Customers, dashboard overview and sales reports');
  const customers = await call('GET', '/api/admin/customers', undefined, adminToken);
  eq(customers.status, 200, 'Admin customer list loads');
  const c1 = customers.data.customers.find((c) => c.email === email1);
  ok(c1 && c1.orderCount === 2, 'Customer record shows 2 orders');
  eq(c1.totalSpent, round2(order1.total + order2.total), 'Customer total spending is calculated correctly');
  ok(!('passwordHash' in c1), 'Customer list never exposes password hashes');
  const detail = await call('GET', `/api/admin/customers/${c1.id}`, undefined, adminToken);
  eq(detail.data.orders.length, 2, 'Customer detail shows full order history');
  const bookingForCust = await call('GET', '/api/bookings/my', undefined, token2);
  eq(bookingForCust.status, 200, 'Customer my-bookings route works');

  const overview = await call('GET', '/api/admin/overview', undefined, adminToken);
  eq(overview.status, 200, 'Admin overview loads');
  eq(overview.data.totalOrders, 3, 'Overview counts all orders');
  eq(overview.data.completedOrders, 2, 'Overview counts completed (Delivered) orders');
  eq(overview.data.cancelledOrders, 1, 'Overview counts cancelled orders');
  eq(overview.data.totalSales, round2(order1.total + order2.total), 'Overview total sales = delivered order totals');
  eq(overview.data.totalCustomers, 2, 'Overview counts registered customers');
  ok(overview.data.totalFoods >= 36, 'Overview counts food items');
  eq(overview.data.pendingOrders, 0, 'Overview pending orders is 0 after processing');
  ok(overview.data.statusCounts.find((s) => s.status === 'Delivered').count === 2,
    'Status counts summary is correct');

  const reports = await call('GET', '/api/admin/reports', undefined, adminToken);
  eq(reports.status, 200, 'Sales reports load');
  eq(reports.data.totalOrders, 3, 'Report total orders');
  eq(reports.data.deliveredOrders, 2, 'Report delivered orders');
  eq(reports.data.totalSales, round2(order1.total + order2.total), 'Report total sales');
  eq(reports.data.deliveredSales, round2(order1.total + order2.total), 'Report delivered sales');
  eq(reports.data.dailySales.length, 7, 'Report has 7 days of daily sales');
  ok(reports.data.topItems.length > 0, 'Report lists best selling items');
  ok(reports.data.categorySales.length > 0, 'Report groups sales by category');
  ok(Object.keys(reports.data.paymentSummary).length > 0, 'Report summarises payment statuses');

  // ------------------------------ logout ------------------------------
  console.log('\n[12] Logout and session end');
  const logout = await call('POST', '/api/auth/logout', {}, token1);
  eq(logout.status, 200, 'Logout succeeds');
  const afterLogout = await call('GET', '/api/auth/me', undefined, token1);
  eq(afterLogout.status, 401, 'Token no longer works after logout');

  console.log(`\nALL API TESTS PASSED (${passed} checks)`);
}

let failed = false;
try {
  await main();
} catch (err) {
  failed = true;
  console.error('\nAPI TEST FAILED:', err.message);
  if (err.stack) console.error(err.stack);
  console.error('\nServer log:\n', serverLog);
} finally {
  server.kill();
  await new Promise((r) => setTimeout(r, 300));
  try {
    fs.rmSync(DATA_DIR, { recursive: true, force: true });
  } catch {
    // ignore cleanup errors
  }
}
process.exit(failed ? 1 : 0);
