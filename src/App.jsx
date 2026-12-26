import { useEffect } from 'react';
import { Link, Navigate, Outlet, Route, Routes, useLocation } from 'react-router-dom';
import Navbar from './components/Navbar.jsx';
import Footer from './components/Footer.jsx';
import { Loader } from './components/StatusBadge.jsx';
import { useApp } from './context/AppContext.jsx';

import Home from './pages/Home.jsx';
import Menu from './pages/Menu.jsx';
import Categories from './pages/Categories.jsx';
import Deals from './pages/Deals.jsx';
import About from './pages/About.jsx';
import Contact from './pages/Contact.jsx';
import Cart from './pages/Cart.jsx';
import Checkout from './pages/Checkout.jsx';
import Receipt from './pages/Receipt.jsx';
import Login from './pages/Login.jsx';
import Register from './pages/Register.jsx';
import Account from './pages/Account.jsx';
import Track from './pages/Track.jsx';
import HallBooking from './pages/HallBooking.jsx';

import AdminLogin from './pages/admin/AdminLogin.jsx';
import AdminLayout from './pages/admin/AdminLayout.jsx';
import AdminOverview from './pages/admin/AdminOverview.jsx';
import AdminFoods from './pages/admin/AdminFoods.jsx';
import AdminCategories from './pages/admin/AdminCategories.jsx';
import AdminOrders from './pages/admin/AdminOrders.jsx';
import AdminDelivery from './pages/admin/AdminDelivery.jsx';
import AdminCustomers from './pages/admin/AdminCustomers.jsx';
import AdminBookings from './pages/admin/AdminBookings.jsx';
import AdminReports from './pages/admin/AdminReports.jsx';

// Scrolls to the top whenever the page changes.
function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

// The small popup message shown after cart / order / admin actions.
function Toast() {
  const { toast } = useApp();
  if (!toast) return null;
  return (
    <div className={`toast ${toast.type === 'error' ? 'error' : ''}`} role="status">
      {toast.text}
    </div>
  );
}

// Customer website layout: navbar + page + footer.
function SiteLayout() {
  return (
    <div className="site">
      <Navbar />
      <main>
        <Outlet />
      </main>
      <Footer />
      <Toast />
    </div>
  );
}

// Only logged in customers can open these pages.
function CustomerRoute() {
  const { user, checkingAuth } = useApp();
  const location = useLocation();
  if (checkingAuth) return <Loader text="Checking your account..." />;
  if (!user) return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  if (user.role !== 'customer') return <Navigate to="/admin" replace />;
  return <Outlet />;
}

// Only a logged in ADMIN can open the dashboard.
function AdminRoute() {
  const { user, checkingAuth } = useApp();
  if (checkingAuth) return <Loader text="Checking admin session..." />;
  if (!user || user.role !== 'admin') return <Navigate to="/admin/login" replace />;
  return <Outlet />;
}

function NotFound() {
  return (
    <div className="container section center">
      <p className="eyebrow">Error 404</p>
      <h1>This page is not on the menu</h1>
      <p className="muted">The page you are looking for does not exist or was moved.</p>
      <Link to="/" className="btn btn-gold">Back to Home</Link>
    </div>
  );
}

export default function App() {
  return (
    <>
      <ScrollToTop />
      <Routes>
        {/* Customer website */}
        <Route element={<SiteLayout />}>
          <Route path="/" element={<Home />} />
          <Route path="/menu" element={<Menu />} />
          <Route path="/categories" element={<Categories />} />
          <Route path="/deals" element={<Deals />} />
          <Route path="/about" element={<About />} />
          <Route path="/contact" element={<Contact />} />
          <Route path="/cart" element={<Cart />} />
          <Route path="/checkout" element={<Checkout />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/track" element={<Track />} />
          <Route path="/track/:orderNumber" element={<Track />} />
          <Route path="/hall-booking" element={<HallBooking />} />
          <Route element={<CustomerRoute />}>
            <Route path="/account" element={<Account />} />
            <Route path="/receipt/:orderNumber" element={<Receipt />} />
          </Route>
          <Route path="*" element={<NotFound />} />
        </Route>

        {/* Admin login (own layout, no site navbar) */}
        <Route path="/admin/login" element={<AdminLogin />} />

        {/* Admin dashboard (protected) */}
        <Route element={<AdminRoute />}>
          <Route path="/admin" element={<AdminLayout />}>
            <Route index element={<AdminOverview />} />
            <Route path="foods" element={<AdminFoods />} />
            <Route path="categories" element={<AdminCategories />} />
            <Route path="orders" element={<AdminOrders />} />
            <Route path="delivery" element={<AdminDelivery />} />
            <Route path="customers" element={<AdminCustomers />} />
            <Route path="bookings" element={<AdminBookings />} />
            <Route path="reports" element={<AdminReports />} />
          </Route>
        </Route>
      </Routes>
    </>
  );
}
