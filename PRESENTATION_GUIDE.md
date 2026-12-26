# ROYAL FOOD HUB — Simple Presentation Guide

For the First Semester Computer Science project demonstration / viva.
Keep this sheet next to you during the presentation.

---

## 1. Opening line (20 seconds)

"Royal Food Hub is a complete restaurant management and online food ordering system. It has two parts that use the same restaurant rules: a web application with a customer website and a protected admin dashboard, and a standalone beginner-level C++ console program called `Royal_Food_Hub.cpp`."

---

## 2. Demo order (what to show, in this order)

### Part A — C++ console program (compile first, 2 minutes)

1. Compile in front of the teacher:
   `g++ -std=c++17 -o royal_food_hub Royal_Food_Hub.cpp`
2. Run it and show **Main Menu**.
3. Choose **3. Show Food Menu** — show the categories, prices in PKR and that Chow Mein is marked unavailable.
4. Choose **1. Customer Panel → 2. Add Order**:
   - Name: `Ali Khan`, Phone: `03001234567`
   - Order type: `1` (Delivery)
   - Item `1` (Chicken Biryani) × quantity `2`
   - Item `15` (Cold Drink) × quantity `2`
   - `0` to finish
   - Show the printed receipt: **INV-1001**, Subtotal 1140.00, GST 16% 182.40, Delivery 150.00, **Grand Total 1472.40**.
5. Go back (`0`), choose **2. Admin Panel**:
   - Wrong password first → "Access denied"
   - Correct password `admin123`
   - **1. Display All Orders** → order 1001 shows as Pending
   - **2. Update Order Status** → 1001 → status `1` (Confirmed)
   - **3. Update Delivery** → 1001 → delivery person `Bilal` → status `3` (Out for Delivery)
   - **6. Sales Summary Report** → Total Sales PKR 1472.40
6. Go back to **1. Customer Panel → 4. Order Tracking** → 1001 shows Out for Delivery with Bilal.
7. For a quick pickup example: add a Pizza order with type `2` (Pickup) → delivery charges 0.00.

### Part B — Website (3 minutes)

1. Open the live website. Show **Home** (black & gold theme, featured dishes, deals, categories).
2. Go to **Menu**: search and category filter; add an item to the cart; show the cart icon counter.
3. Open **Cart**: increase/decrease quantity, remove an item, show Subtotal / GST 16% / Delivery / Total updating.
4. **Register** a new customer (name, phone, email, password, address) and login.
5. **Checkout**: choose Delivery, Cash on Delivery, place the order → show the order confirmation and **Receipt** (Print Bill / Download Receipt buttons).
6. Open **Track** and enter the order number → shows Pending status.
7. Open **Hall Booking** → submit a booking request for a date and guests.
8. Logout, then open **`/admin/login`**:
   - Sign in as admin: `admin@royalfoodhub.pk` / `admin123`
   - **Dashboard** → total orders, pending orders, total sales
   - **Orders** → open the new order → change status to Confirmed, then Preparing, then Ready → Out for Delivery
   - **Delivery** → assign a rider and set "Out for Delivery"
   - Go back to the customer **Track** page → refresh → status matches (simulated tracking)
   - **Delivery** → mark Delivered → order shows Paid (Cash on Delivery)
   - **Foods** → edit a price, mark an item unavailable, add a new item
   - **Bookings** → approve the hall booking request
   - **Reports** → show sales summary and best-selling items
9. Show the website on a narrow window (or phone) to prove the responsive layout.

---

## 3. Key explanations (what to say if asked "explain this")

### Billing (both parts)

- `subtotal = sum of price × quantity`
- `GST = subtotal × 16%`
- `delivery = 150 for delivery, 0 for pickup`
- `grand total = subtotal + GST + delivery`

Example from the demo: 450×2 + 120×2 = 1140 → GST 16% = 182.40 → delivery 150 → total 1472.40.

### How the website calculates the bill

The bill is calculated **on the server** when the order is placed (`server/index.js`), using prices stored in the database. The browser does not send the total, so a customer cannot change the price by editing the page.

### How login and admin protection work

- Customer password is salted and hashed with scrypt (`server/auth.js`) — never stored as plain text.
- Login returns a random session token; the token is sent in the `Authorization: Bearer` header.
- Admin API routes check the user role on the server. A customer gets "access denied", even if they type `/admin` in the browser.

### How the C++ program is organised

- Arrays store the menu (`foodName`, `foodPrice`, `foodAvailable`), orders (`orderItems`, `orderQty`, `orderStatus`, ...).
- The 9 required functions are separated by job: display (`showMenu`, `displayOrders`), order (`addOrder`, `removeOrder`), billing (`calculateBill`, `printBill`), panels (`customerPanel`, `adminPanel`), tracking (`deliveryStatus`).
- Only if-else, switch, for/while/do-while loops, functions and arrays are used. No classes, pointers, templates or STL containers.

### How the website and C++ program relate

They implement the **same restaurant system**: same menu categories and sample prices, same billing rules, same order statuses, same delivery statuses, same admin functions and the same customer workflow. The website adds a UI, database storage, hashed passwords and real user accounts; the C++ program is the simple console version kept in memory.

---

## 4. Likely viva questions & short answers

| Question | Short answer |
|---|---|
| What is the GST rate and delivery charge? | GST is 16% of the subtotal; delivery is Rs. 150 for delivery orders and Rs. 0 for pickup. Both are stored in settings and shown on every receipt. |
| What happens if a customer enters the wrong password? | Login fails with a safe message; the admin panel also rejects wrong password in the C++ program. |
| How is the password protected? | The password is hashed with a random salt using Node's scrypt. Only the hash is stored. |
| Can a customer open the admin dashboard? | No. The page redirects to admin login, and every admin API checks the user's role on the server. |
| What are the order statuses? | Pending → Confirmed → Preparing → Ready → Out for Delivery → Delivered, plus Cancelled. |
| What are the delivery statuses? | Waiting, Assigned, Picked Up, Out for Delivery, Delivered. |
| What happens when an order is cancelled? | Stock/availability is restored in the admin order test; the order is kept with status Cancelled and excluded from sales totals. |
| What happens when an order is delivered and paid Cash on Delivery? | Payment status automatically becomes "Paid (Cash on Delivery)". |
| Is the tracking real GPS? | No. It is simulated tracking updated by the admin from delivery status changes. |
| Where is data stored? | `data/db.json` for the website; arrays in memory for the C++ program. |
| What is the difference between Delivery and Pickup? | Pickup has delivery charges 0.00 and no rider/delivery status. |
| How do you add a new food item? | Admin → Foods → Add Food (name, category, description, price, image, availability). |
| Why is there a C++ program if there is a website? | It is the university C++ component; it demonstrates the same logic with only beginner concepts and does not run inside the website. |
| What is the unique order number? | Each order gets the next number from a counter, starting at 1001 (shown as Invoice INV-1001 on the receipt). |

---

## 5. Files to show when asked "where is this in the code?"

| Feature | File |
|---|---|
| Main C++ program | `Royal_Food_Hub.cpp` |
| Billing (C++) | `calculateBill()`, `printBill()` in `Royal_Food_Hub.cpp` |
| Billing (website server) | `calculateBill` logic in `server/index.js` |
| Password hashing + admin guard | `server/auth.js` |
| Seed menu (18 categories, sample PKR prices) | `server/seed.js` |
| Data storage | `server/db.js` → `data/db.json` |
| Admin API routes | `server/adminRoutes.js` |
| Website pages | `src/pages/` |
| Admin dashboard pages | `src/pages/admin/` |
| Routes / page protection | `src/App.jsx` |
| Tests | `tests/api.test.js`, `tests/test_cpp.sh` |

---

## 6. Closing line

"Royal Food Hub connects every module end to end — menu, cart, billing, receipt, admin order control, delivery, hall booking and reports — and both the website and the C++ console program follow the same simple restaurant rules."
