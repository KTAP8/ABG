import { Suspense, lazy } from 'react'
import { BrowserRouter, Routes, Route } from 'react-router-dom'
import { AuthProvider } from './lib/auth-context'
import { AuthToasts } from './lib/auth-toasts'
import { ConsentBanner } from './components/ConsentBanner'
import { CartProvider } from './lib/cart-context'
import { CartDrawer } from './components/cart/CartDrawer'
import { ToastProvider } from './lib/toast-context'
import Home from './pages/Home'
import DropPage from './pages/DropPage'
import Products from './pages/Products'
import ProductDetail from './pages/ProductDetail'
import Waitlist from './pages/Waitlist'
import Iykyk from './pages/Iykyk'
import Archive from './pages/Archive'
import About from './pages/About'
import Terms from './pages/Terms'
import Privacy from './pages/Privacy'
import Shipping from './pages/Shipping'
import Returns from './pages/Returns'
import Login from './pages/Login'
import Onboarding from './pages/Onboarding'
import Profile from './pages/Profile'
import Cart from './pages/Cart'
import CheckoutSuccess from './pages/CheckoutSuccess'

// Lazy and DEV-only, so production builds leave the admin out.
const AdminApp = import.meta.env.DEV ? lazy(() => import('./pages/admin/AdminApp')) : null

export default function App() {
  return (
    <BrowserRouter>
      <ToastProvider>
        <AuthProvider>
          <CartProvider>
            <AuthToasts />
            <Routes>
              <Route path="/" element={<Home />} />
              <Route path="/drop/:slug" element={<DropPage />} />
              <Route path="/products" element={<Products />} />
              <Route path="/products/:slug" element={<ProductDetail />} />
              <Route path="/waitlist" element={<Waitlist />} />
              <Route path="/iykyk" element={<Iykyk />} />
              <Route path="/archive" element={<Archive />} />
              <Route path="/about" element={<About />} />
              <Route path="/terms" element={<Terms />} />
              <Route path="/privacy" element={<Privacy />} />
              <Route path="/shipping" element={<Shipping />} />
              <Route path="/returns" element={<Returns />} />
              <Route path="/login" element={<Login />} />
              <Route path="/onboarding" element={<Onboarding />} />
              <Route path="/profile" element={<Profile />} />
              <Route path="/cart" element={<Cart />} />
              <Route path="/checkout/success" element={<CheckoutSuccess />} />
              {AdminApp && (
                <Route
                  path="/admin/*"
                  element={
                    <Suspense fallback={null}>
                      <AdminApp />
                    </Suspense>
                  }
                />
              )}
            </Routes>
            <CartDrawer />
            <ConsentBanner />
          </CartProvider>
        </AuthProvider>
      </ToastProvider>
    </BrowserRouter>
  )
}
