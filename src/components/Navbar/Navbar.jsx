import { useContext, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { Search, ShoppingCart, User, Heart, LogOut, Package, Sun, Moon } from 'lucide-react'
import { useLanguage } from '../../context/languageState'
import { useTheme } from '../../context/themeState'
import { StoreContext } from '../../context/storeState'
import { signOutCustomer } from '../../utils/axiosClient'
import logo from '@/assets/logo-horizontal.svg'
import { fold, productName } from '../../catalog'

function ModelSearch({initial, ar, products}) {
  const [query, change] = useState(initial)
  const navigate = useNavigate()
  const label = ar ? 'ابحث باسم القطعة أو كود البوردة أو الموديل' : 'Search parts, board codes or models'
  return <form role="search" className="model-search" onSubmit={e=>{
    e.preventDefault()
    navigate('/search?q='+encodeURIComponent(query.trim()))
    e.currentTarget.querySelector('input').blur()
  }}>
    <input type="search" dir="auto" list="codes" autoComplete="off" maxLength={72} aria-label={label} placeholder={label} value={query} onChange={e=>change(e.target.value)}/>
    <datalist id="codes">{fold(query).length>=2 && products.filter(p=>fold(productName(p,ar)).includes(fold(query))).slice(0,6).map(p=><option key={p.id} value={productName(p,ar)}/>)}</datalist>
    <button aria-label={ar?'بحث':'Search'}><Search size={21}/></button>
  </form>
}
export default function Navbar(){
  const {language,setLanguage}=useLanguage()
  const ar=language==='ar'
  const {theme,toggleTheme}=useTheme()
  const {getTotalCartCount,product_list,token,setToken,setUserData,getWishlistCount,categories}=useContext(StoreContext)
  const loc=useLocation()
  const navigate=useNavigate()
  async function logout(){
    try {await signOutCustomer()} catch {window.alert(ar?'تعذر تسجيل الخروج':'Sign out failed');return}
    setToken('');setUserData(null);navigate('/');window.location.reload()
  }
  return <header className="parts-nav" data-purchase={/^\/(?:order|order-success|cart|product)(?:\/|$)/.test(loc.pathname)}>
    <a href="#content" className="skip">{ar?'تخطى للقائمة':'Skip navigation'}</a>
    <div className="mast">
      <Link to="/"><img src={logo} width="172" height="52" alt="El-Masry Electronics"/></Link>
      <ModelSearch key={loc.key} ar={ar} initial={new URLSearchParams(loc.search).get('q')||''} products={product_list}/>
      <div className="tools">
        <button onClick={()=>setLanguage(ar?'en':'ar')}>{ar?'EN':'عربي'}</button>
        <button aria-label={ar?'تبديل المظهر':'Switch theme'} onClick={toggleTheme}>{theme==='dark'?<Sun/>:<Moon/>}</button>
        <Link aria-label={ar?'المفضلة':'Wishlist'} to="/wishlist"><Heart/>{getWishlistCount()||''}</Link>
        {token && <Link aria-label={ar?'طلباتي':'Orders'} to="/my-orders"><Package/></Link>}
        <Link to={token?'/profile':'/login'}><User/>{ar?(token?'حسابي':'دخول'):(token?'Account':'Sign in')}</Link>
        {token && <button onClick={logout} aria-label={ar?'تسجيل الخروج':'Sign out'}><LogOut/></button>}
        <Link to="/cart" aria-label={ar?'السلة':'Cart'}><ShoppingCart/>{getTotalCartCount()}</Link>
      </div>
    </div>
    <nav aria-label={ar?'الأقسام':'Departments'}><Link to="/search">{ar?'كل القطع':'All parts'}</Link>
    {categories.map(c=><Link key={c.slug} aria-current={loc.pathname==='/category/'+c.slug?'page':undefined} to={'/category/'+encodeURIComponent(c.slug)}>{(ar?c.nameAr:c.nameEn)||c.nameAr||c.slug}</Link>)}
    <Link to="/search?offers=1">{ar?'العروض':'Offers'}</Link></nav>
  </header>
}
