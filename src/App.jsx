import React, { useState, lazy, Suspense } from 'react'
import { ToastContainer } from 'react-toastify'
import { useTheme } from './context/themeState'
import Navbar from './components/Navbar/Navbar'
import { Route, Routes, Navigate, useLocation, useNavigationType } from 'react-router-dom'
import Home from './pages/Home/Home'
import Footer from './components/Footer/Footer'
import './workshop.css'
import Breadcrumbs from './components/Breadcrumbs/Breadcrumbs'
import MobileNavbar from './components/MobileNavbar/MobileNavbar'
import { Helmet } from 'react-helmet-async'
import { StoreContext } from './context/storeState'
import { useContext } from 'react'

const Cart = lazy(() => import('./pages/Cart/Cart'))
const Checkout = lazy(() => import('./pages/Checkout/Checkout'))
const ProductDetails = lazy(() => import('./pages/ProductDetails/ProductDetails'))
const CategoryPage = lazy(() => import('./pages/CategoryPage/CategoryPage'))
const Login = lazy(() => import('./pages/Login/Login'))
const Register = lazy(() => import('./pages/Register/Register'))
const Profile = lazy(() => import('./pages/Profile/Profile'))
const Search = lazy(() => import('./pages/Search/Search'))
const OrderSuccess = lazy(() => import('./pages/OrderSuccess/OrderSuccess'))
const MyOrders = lazy(() => import('./pages/MyOrders/MyOrders'))
const OrderDetail = lazy(() => import('./pages/OrderDetail/OrderDetail'))
const Wishlist = lazy(() => import('./pages/Wishlist/Wishlist'))
const PrivacyPolicy = lazy(() => import('./pages/PrivacyPolicy/PrivacyPolicy'))
const AuthCallback = lazy(() => import('./pages/AuthCallback/AuthCallback'))

const ProtectedRoute = ({ children }) => {
  const { token } = useContext(StoreContext);
  if (!token) {
    return <Navigate to="/login" replace />;
  }
  return children;
};

const App = () => {

  const { theme } = useTheme();
  const {pathname,search}=useLocation();
  const action=useNavigationType();
  React.useLayoutEffect(()=>{if(action!=='POP')window.scrollTo({top:0,behavior:'instant'})},[pathname,search,action]);

  const [selectedProduct, setSelectedProduct] = useState(null);

  return (
    <>
      <ToastContainer theme={theme === 'dark' ? 'dark' : 'light'} />
      <Helmet>
        <title>المصري للإلكترونيات | قطع غيار شاشات، كوفات، ليدات وتيكونات في مصر</title>
        <meta name="description" content="قطعة غيار للشاشات والكاميرات: COF، LED، T-CON، بوردات. بحث بكود الموديل وتوصيل لحد الورشة." />
      </Helmet>
      <div className='app'>
        <Navbar setSelectedProduct={setSelectedProduct} />
        <span id="content" tabIndex={-1}/><Breadcrumbs />
        <Suspense fallback={<div className="page-spinner" />}>
          <Routes>
            <Route path='/' element={<Home selectedProduct={selectedProduct} setSelectedProduct={setSelectedProduct} />} />
            <Route path='/product' element={<Navigate to="/" />} />
            <Route path='/product/:id' element={<ProductDetails />} />
            <Route path='/category' element={<Navigate to="/" />} />
            <Route path='/category/:categorySlug' element={<CategoryPage />} />
            <Route path='/cart' element={<Cart />} />
            <Route path='/order' element={<Checkout />} />
            <Route path='/login' element={<Login />} />
            <Route path='/register' element={<Register />} />
            <Route path='/profile' element={<ProtectedRoute><Profile /></ProtectedRoute>} />
            <Route path='/search' element={<Search />} />
            <Route path='/order-success' element={<OrderSuccess />} />
            <Route path='/my-orders' element={<ProtectedRoute><MyOrders /></ProtectedRoute>} />
            <Route path='/orders/:id' element={<ProtectedRoute><OrderDetail /></ProtectedRoute>} />
            <Route path='/wishlist' element={<Wishlist />} />
            <Route path='/privacy' element={<PrivacyPolicy />} />
            <Route path='/auth/callback' element={<AuthCallback />} />
          </Routes>
        </Suspense>
      </div>
      <Footer />
      {!/^\/(?:order|order-success|cart|product)(?:\/|$)/.test(pathname)&&<MobileNavbar />}
    </>
  )
}

export default App
