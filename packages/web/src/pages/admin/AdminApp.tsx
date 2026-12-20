import { Navigate, Route, Routes, useParams } from 'react-router-dom'
import { AdminLayout } from '../../components/admin/AdminLayout'
import { CatalogProvider } from '../../components/admin/CatalogProvider'
import DropsPage from './DropsPage'
import ProductPage from './ProductPage'
import ProductsPage from './ProductsPage'
import ShopOrderPage from './ShopOrderPage'

// Remount per product, so tab and loading state don't carry over.
function ProductRoute() {
  const { id } = useParams()
  return <ProductPage key={id} />
}

/** The local-only admin, mounted at /admin/*. */
export default function AdminApp() {
  return (
    <CatalogProvider>
      <Routes>
        <Route element={<AdminLayout />}>
          <Route path="products" element={<ProductsPage />} />
          <Route path="products/:id" element={<ProductRoute />} />
          <Route path="drops" element={<DropsPage />} />
          <Route path="shop-order" element={<ShopOrderPage />} />
          <Route path="shop" element={<Navigate to="/admin/shop-order" replace />} />
          <Route path="*" element={<Navigate to="/admin/products" replace />} />
        </Route>
      </Routes>
    </CatalogProvider>
  )
}
