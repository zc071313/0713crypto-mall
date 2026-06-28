import React from 'react'
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { useStore } from './store'

// Pages
import Login from './pages/Login'
import Register from './pages/Register'
import Landing from './pages/Landing'

// User Pages
import UserLayout from './pages/user/Layout'
import UserHome from './pages/user/Home'
import Category from './pages/user/Category'
import ProductDetail from './pages/user/ProductDetail'
import Cart from './pages/user/Cart'
import Checkout from './pages/user/Checkout'
import Orders from './pages/user/Orders'
import OrderDetail from './pages/user/OrderDetail'
import Promotion from './pages/user/Promotion'
import Profile from './pages/user/Profile'
import Addresses from './pages/user/Addresses'
import WalletConnect from './pages/user/Wallet'

// Merchant Pages
import MerchantLayout from './pages/merchant/Layout'
import MerchantHome from './pages/merchant/Home'
import MerchantProducts from './pages/merchant/Products'
import MerchantProductEdit from './pages/merchant/ProductEdit'
import MerchantOrders from './pages/merchant/Orders'
import MerchantFinance from './pages/merchant/Finance'
import MerchantWithdraw from './pages/merchant/Withdraw'
import MerchantStats from './pages/merchant/Stats'
import MerchantShop from './pages/merchant/Shop'

// Admin Pages
import AdminLayout from './pages/admin/Layout'
import AdminDashboard from './pages/admin/Dashboard'
import AdminMerchants from './pages/admin/Merchants'
import AdminProducts from './pages/admin/Products'
import AdminOrders from './pages/admin/Orders'
import AdminUsers from './pages/admin/Users'
import AdminFinance from './pages/admin/Finance'
import AdminBanners from './pages/admin/Banners'
import AdminSettings from './pages/admin/Settings'

import Search from './pages/user/Search'

// Protected route wrapper
const ProtectedRoute = ({ children, allowedRoles = [] }) => {
  const { isAuthenticated, user } = useStore()
  if (!isAuthenticated) return <Navigate to="/login" replace />
  if (allowedRoles.length && !allowedRoles.includes(user?.role)) {
    return <Navigate to="/" replace />
  }
  return children
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Public */}
        <Route path="/" element={<Landing />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/search" element={<Search />} />

        {/* User Routes - merchants also have user privileges */}
        <Route path="/user" element={<ProtectedRoute allowedRoles={['user', 'merchant']}><UserLayout /></ProtectedRoute>}>
          <Route index element={<UserHome />} />
          <Route path="category" element={<Category />} />
          <Route path="product/:id" element={<ProductDetail />} />
          <Route path="cart" element={<Cart />} />
          <Route path="checkout" element={<Checkout />} />
          <Route path="orders" element={<Orders />} />
          <Route path="order/:id" element={<OrderDetail />} />
          <Route path="promotion" element={<Promotion />} />
          <Route path="profile" element={<Profile />} />
          <Route path="addresses" element={<Addresses />} />
          <Route path="wallet" element={<WalletConnect />} />
        </Route>

        {/* Merchant Routes - allow both user and merchant to access */}
        <Route path="/merchant" element={<ProtectedRoute allowedRoles={['user', 'merchant']}><MerchantLayout /></ProtectedRoute>}>
          <Route index element={<MerchantHome />} />
          <Route path="products" element={<MerchantProducts />} />
          <Route path="product/add" element={<MerchantProductEdit />} />
          <Route path="product/edit/:id" element={<MerchantProductEdit />} />
          <Route path="orders" element={<MerchantOrders />} />
          <Route path="finance" element={<MerchantFinance />} />
          <Route path="withdraw" element={<MerchantWithdraw />} />
          <Route path="stats" element={<MerchantStats />} />
          <Route path="shop" element={<MerchantShop />} />
        </Route>

        {/* Admin Routes */}
        <Route path="/admin" element={<ProtectedRoute allowedRoles={['admin']}><AdminLayout /></ProtectedRoute>}>
          <Route index element={<AdminDashboard />} />
          <Route path="merchants" element={<AdminMerchants />} />
          <Route path="products" element={<AdminProducts />} />
          <Route path="orders" element={<AdminOrders />} />
          <Route path="users" element={<AdminUsers />} />
          <Route path="finance" element={<AdminFinance />} />
          <Route path="banners" element={<AdminBanners />} />
          <Route path="settings" element={<AdminSettings />} />
        </Route>

        {/* Fallback */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  )
}
