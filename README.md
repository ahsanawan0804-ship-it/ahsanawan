# ROYAL FOOD HUB

**Complete Restaurant Management & Online Food Ordering System**
First Semester Computer Science University Project

Royal Food Hub is one complete project made of two parts that follow the same restaurant rules:

1. **The Website** - a customer website + protected admin dashboard backed by a Node.js API and database.
2. **The C++ Console Program** (`Royal_Food_Hub.cpp`) - a separate, beginner-level C++ program that runs the same menu, ordering, billing, delivery and admin logic in the console.

> The C++ program is a **standalone console application**. It does not run inside the website. Both parts represent the same restaurant system in two different ways (see [How the two parts relate](#how-the-c-two-parts-relate)).

---

## 1. What is included

| Part | Where | What it does |
|---|---|---|
| Customer website | `src/pages/` | Home, Menu, Categories, Deals, About, Contact, Cart, Checkout, Login, Register, Account, Order Tracking, Hall Booking, Receipt |
| Admin dashboard | `src/pages/admin/` | Overview, Food Management, Category Management, Order Management, Delivery Management, Customer Management, Hall Bookings, Reports & Sales Summary |
| Backend API | `server/` | Authentication, cart-to-order calculation, orders, deliveries, bookings, reports |
| Database | `data/db.json` (auto-created) | Customers, foods, categories, orders, deliveries, hall bookings, counters |
| C++ console program | `Royal_Food_Hub.cpp` | Beginner C++ version of the same restaurant system |
| Website tests | `tests/api.test.js` | 143 end-to-end API checks |
| C++ tests | `tests/test_cpp.sh` | Compiles the C++ file and runs 3 scripted sessions |
| Presentation guide | `PRESENTATION_GUIDE.md` | Demo script, viva questions and answers |

---

## 2. Customer website pages

| Page | Address | Features |
|---|---|---|
| Home | `/` | Hero section, featured dishes, deals, categories, how it works |
| Menu | `/menu` | All 18 categories, search, category filter, Add to Cart with quantity |
| Categories | `/categories` | Browse food categories with item counts |
| Deals | `/deals` | Family deals and special offers |
| About Us | `/about` | Restaurant story and values |
| Contact Us | `/contact` | Contact details and message form |
| Cart | `/cart` | Add, remove, increase/decrease quantity, empty cart, live subtotal/GST/delivery/total |
| Checkout | `/checkout` | Delivery or pickup, payment method (Cash on Delivery or Demo Card), order placement |
| Login | `/login` | Customer login |
| Register | `/register` | Customer registration (Full Name, Phone, Email, Password, Address) |
| Account | `/account` | Profile, previous orders, order history (login required) |
| Order Tracking | `/track` or `/track/:orderNumber` | Order status and simulated delivery tracking by order number |
| Hall Booking | `/hall-booking` | Booking request form with event date, event type and guests |
| Receipt | `/receipt/:orderNumber` | Printable receipt with Print Bill and Download Receipt (login required) |

The design uses a premium black and gold theme with cream backgrounds, food photography, smooth animations and a responsive layout for mobile, tablet, laptop and desktop.

---

## 3. Admin dashboard

Open **`/admin/login`** and sign in with the demo admin account:

- **Email:** `admin@royalfoodhub.pk`
- **Password:** `admin123`

(This is a seeded demo account for the university project. Change it before any real use.)

| Page | Address | Features |
|---|---|---|
| Dashboard Overview | `/admin` | Total orders, pending orders, completed orders, total sales, active orders, customers, pending bookings, latest orders |
| Food Management | `/admin/foods` | Add new food, edit food, update prices, mark available/unavailable, delete food, search |
| Category Management | `/admin/categories` | Add, rename and delete categories |
| Order Management | `/admin/orders` | View all orders, filter by status, search, view details, update order status, update payment status |
| Delivery Management | `/admin/delivery` | Assign delivery person (name + phone) and update delivery status |
| Customer Management | `/admin/customers` | Customer records, order counts, total spending, full order history |
| Hall Bookings | `/admin/bookings` | Approve, reject or cancel booking requests and add an admin note |
| Reports & Sales Summary | `/admin/reports` | Total sales, daily sales, top selling items, sales by category, payment summary, order status counts |

Customers cannot open admin pages or admin API routes. The server checks the account role (not just the page) for every admin request.

---

## 4. Connected workflow (all modules)

Customer opens website
→ selects food and adds to cart
→ enters customer details at checkout (delivery or pickup)
→ places order
→ the server calculates the bill and generates the receipt
→ the order appears in the admin dashboard as **Pending**
→ admin confirms the order (or moves it forward)
→ kitchen prepares it (**Preparing** → **Ready**)
→ delivery is assigned to a rider and moves **Out for Delivery**
→ customer checks order tracking and sees the delivery status
→ admin marks **Delivered**
→ payment status updates automatically for Cash on Delivery orders
→ receipt stays available and the order is saved in the customer's order history.

---

## 5. Billing rules

Both the website and the C++ program use the same simple rules:

- **Subtotal** = sum of (price × quantity) for every item
- **GST** = 16% of the subtotal
- **Delivery Charges** = Rs. 150 for delivery orders, Rs. 0.00 for pickup
- **Grand Total** = Subtotal + GST + Delivery Charges

**Example:** Chicken Biryani Rs. 450 × 2 = Rs. 900, Cold Drink Rs. 120 × 2 = Rs. 240
Subtotal = Rs. 1140.00 → GST 16% = Rs. 182.40 → Delivery = Rs. 150.00 → **Grand Total = Rs. 1472.40**

Every receipt shows: Royal Food Hub name, invoice number (`INV-1001`...), customer name, phone number, order date, food items, quantity, prices, GST, delivery charges and final amount.

> **Sample prices:** all menu prices, the GST rate and the delivery fee are editable sample values in Pakistani Rupees. They are not claimed to be official prices of any real restaurant. Never show zero prices.

---

## 6. Statuses

- **Order statuses:** Pending, Confirmed, Preparing, Ready, Out for Delivery, Delivered, Cancelled
- **Delivery statuses:** Waiting, Assigned, Picked Up, Out for Delivery, Delivered
- **Booking statuses:** Pending, Approved, Rejected, Cancelled
- **Payment statuses:** Pending (Cash on Delivery), Paid (Cash on Delivery), Pending (Demo Payment), Paid (Demo Payment), Paid (Cash), Refunded ...

Every order gets a unique order number (starting from 1001).

---

## 7. Data storage and security

- All website data is stored in **`data/db.json`** through `server/db.js`. The file is created automatically from seed data on first run.
- Stored data: customers, foods, categories, orders (with items and billing), deliveries, hall bookings, settings and counters.
- Customer passwords are **never stored as plain text**. The server salts and hashes passwords with scrypt (`server/auth.js`).
- Login sessions use a random token sent as `Authorization: Bearer <token>`.
- Admin API routes verify the user role on the server, so customers cannot call admin functions.
- **Payment status is demo only**: there is no real payment provider connected. Cash on Delivery and Demo Card are clearly labelled as demo payment options.
- **Tracking is simulated**: delivery status is updated by the admin. There is no real GPS tracking.

> **Hosting note:** when the website is deployed on a hosting plan without a persistent disk, `data/db.json` lives in temporary container storage and can reset to the seed data when the app is restarted or redeployed. A persistent disk (Starter plan and above on AppJet) keeps orders, customers and bookings permanently.

---

## 8. Running the website locally

Requirements: Node.js 20.19 or newer.

```bash
npm install
npm run build      # builds the React website into dist/
npm start          # starts the server on port 3000 (or PORT if set)
```

For development with live reload:

```bash
npm run server     # API server on port 3000
npm run dev        # Vite dev server on port 5173 (proxies /api to the server)
```

The server serves the built website and the API on `0.0.0.0` using `process.env.PORT` (default 3000).

---

## 9. The C++ console program (`Royal_Food_Hub.cpp`)

### 9.1 How to compile and run

Use any standard C++ compiler.

**Linux / macOS:**

```bash
g++ -std=c++17 -Wall -Wextra -o royal_food_hub Royal_Food_Hub.cpp
./royal_food_hub
```

**Windows (MinGW / g++ or Dev-C++ / Code::Blocks):**

```bash
g++ -std=c++17 -o royal_food_hub.exe Royal_Food_Hub.cpp
royal_food_hub.exe
```

### 9.2 Main menu

```
1. Customer Panel    -> show menu, add order, display orders, tracking, print receipt
2. Admin Panel       -> password protected (demo password: admin123)
3. Show Food Menu
4. Exit Program
```

**Admin panel menu:** 1. Display All Orders, 2. Update Order Status, 3. Update Delivery (assign delivery person + status), 4. View Delivery Status, 5. Remove Order, 6. Sales Summary Report, 0. Back to Main Menu.

### 9.3 The 9 required C++ functions

| Required function | Where it is | What it does |
|---|---|---|
| `showMenu()` | `Royal_Food_Hub.cpp` | Displays the 18 food categories and items with prices and availability |
| `addOrder()` | `Royal_Food_Hub.cpp` | Asks name, phone, delivery/pickup, then adds items until the user enters 0 |
| `removeOrder()` | `Royal_Food_Hub.cpp` | Finds an order by number, confirms and removes it |
| `calculateBill()` | `Royal_Food_Hub.cpp` | Calculates subtotal, 16% GST, delivery charges (150 or 0) and grand total |
| `printBill()` | `Royal_Food_Hub.cpp` | Prints the full receipt (invoice, customer, items, GST, delivery, final amount) |
| `customerPanel()` | `Royal_Food_Hub.cpp` | Simple do-while menu for customer actions |
| `adminPanel()` | `Royal_Food_Hub.cpp` | Password-protected switch menu for admin actions |
| `deliveryStatus()` | `Royal_Food_Hub.cpp` | Shows simulated tracking for one order (pickup orders have no delivery) |
| `displayOrders()` | `Royal_Food_Hub.cpp` | Lists all orders with number, customer, phone, type, total and status |

There are also small beginner helpers: `loadSampleMenu()`, `addFood()`, `findOrderIndex()`, `updateOrderStatus()`, `updateDelivery()` and `salesSummary()`.

### 9.4 Beginner concepts only

The file uses only: variables, data types, input/output (`cin`/`cout`), if-else, switch statements, for loops, while loops, do-while loops, functions and arrays. It does **not** use classes, inheritance, templates, pointers or STL containers. (Only `string` and formatting helpers like `setw`/`setprecision` are used for readable text output.)

### 9.5 Good to know

- Sample admin password in the console program: `admin123` (demo only - it is a hard-coded string so replace it before using the code anywhere real).
- The console program keeps orders in arrays in memory, so orders are cleared when the program exits. The website version stores orders in `data/db.json`.
- Sample items and prices in the console match the website's seed menu (editable in `loadSampleMenu()` in C++ and in Admin → Foods on the website).

---

<h2 id="how-the-c-two-parts-relate">10. How the two parts relate</h2>

| Concept | Website | C++ console program |
|---|---|---|
| Menu | `/menu` fetched from database | `showMenu()` from sample arrays |
| Add food to order | Cart (`/cart`) | `addOrder()` |
| Remove food | Cart remove button | `removeOrder()` / enter 0 to finish |
| Billing | Server `calculateBill()` (16% GST + Rs. 150 delivery) | `calculateBill()` (same rules) |
| Receipt | `/receipt/:orderNumber` | `printBill()` |
| Customer account | Register / Login with hashed password | Name + phone entered with each order |
| Admin access | Protected admin dashboard + admin API role check | `adminPanel()` with password |
| Order status | Admin → Orders dropdown | Admin panel → Update Order Status |
| Delivery | Admin → Delivery (rider + status) | Admin panel → Update Delivery |
| Tracking | `/track` (simulated) | `deliveryStatus()` (simulated) |
| Reports | Admin → Reports | Admin panel → Sales Summary Report |
| Storage | `data/db.json` (persistent file) | Arrays in memory |

**In short:** the C++ program is the simple console version that a first-semester student can explain line by line, and the website is the same system with a database, login, a modern UI and a protected admin dashboard.

---

## 11. Testing summary

| Check | Command | Result |
|---|---|---|
| Production build | `npm run build` | Passes |
| Website/API end-to-end tests | `npm test` | Passes - 143 checks |
| C++ compile + console scenarios | `npm run test:cpp` | Passes - 3 scenarios |
| Dependency security scan | AppJet security preset | Passed - 115 npm packages checked, 0 high/critical findings (only known advisories; does not prove source or OS security) |

### What the API test covers (`tests/api.test.js`)

Homepage/menu APIs (18 categories, seeded foods, PKR prices, no zero prices, read-only `/api/menu` alias of `/api/foods`), registration validation, duplicate email rejection, login/logout, session persistence, admin permissions (customers blocked from admin APIs), cart order placement with delivery and pickup, bill calculation and GST, receipt data, unique invoice numbers, order tracking, admin food add/edit/price update/availability/delete, category add/rename/delete, order status updates, cancellation restocking, payment updates, delivery assignment and status flow, customer history, hall booking submit/approve/reject, admin overview and sales reports.

### What the C++ test covers (`tests/test_cpp.sh`)

1. Full ordering workflow: Chicken Biryani × 2 + Cold Drink × 2 → receipt INV-1001, subtotal 1140.00, GST 182.40, total 1472.40; admin updates status and assigns rider Bilal (Out for Delivery); sales summary total matches.
2. Pickup order: Pizza × 1 → GST 192.00, delivery 0.00, total 1392.00; menu display works.
3. Wrong admin password rejected; admin removes order 1001; order list is empty; sales summary shows 0 orders.

### Manual/browser checks

The live deployed site was checked in a real browser for the customer ordering workflow (register/login → menu → cart → checkout → confirmation → tracking), the admin login and order/delivery status update, and mobile responsiveness.

### Points to fix before any real-world use

- Replace seeded demo admin credentials (`admin@royalfoodhub.pk` / `admin123`).
- Connect a real payment provider if online payments are needed.
- Connect real GPS/delivery tracking if live tracking is needed.
- Host on a plan with a persistent disk (or move `data/db.json` to a database) so data survives restarts.
- Replace the C++ demo password `admin123`.

---

## 12. Project file map

```
Royal_Food_Hub.cpp        Beginner C++ console program (same restaurant system)
README.md                 This file
PRESENTATION_GUIDE.md     Demo script, viva questions and answers
package.json              Scripts: dev, server, build, start, test, test:cpp
vite.config.js            React/Vite build config (proxies /api in dev)
index.html                Website entry page
public/images/            Food photography for menu categories
server/
  index.js                Express-style Node server: API + serves built website
  adminRoutes.js          Admin-only API routes (foods, orders, delivery, bookings, reports)
  auth.js                 Password hashing (scrypt), session tokens, role guard
  db.js                   Simple JSON file database (data/db.json)
  seed.js                 Seed data: 18 categories, foods with PKR sample prices, admin account
src/
  App.jsx                 Routes for customer website and protected admin dashboard
  api.js                  Fetch helper, token handling, money/date formatting
  context/AppContext.jsx  Shared app state: auth, cart, toast
  components/             Navbar, Footer, StatusBadge, Modal, Loader...
  pages/                  Customer pages (Home, Menu, Cart, Checkout, ...)
  pages/admin/            Admin dashboard pages
tests/
  api.test.js             End-to-end API tests (real server + temporary database)
  test_cpp.sh             Compiles Royal_Food_Hub.cpp and runs scripted console sessions
```
