import {useContext,useRef,useEffect,useState} from 'react'
import {Link,useLocation,useParams,useSearchParams} from 'react-router-dom'
import {Heart,ShoppingCart,SlidersHorizontal,X,ArrowUpRight} from 'lucide-react'
import {Decor} from '../../Decor'
import {Helmet} from 'react-helmet-async'
import {StoreContext} from '../../context/storeState'
import {useLanguage} from '../../context/languageState'
import {priceOf,rank,productName} from '../../catalog'
import placeholder from '@/assets/logo-mark-mono-light.svg'
import axiosClient from '../../utils/axiosClient'

const imageOf=p=>p.images?.[0]||placeholder
const fallback=e=>{e.currentTarget.src=placeholder}
function Part({p,ar,from}){
  const {addToCart,wishlist,toggleWishlist}=useContext(StoreContext)
  const [busy,setBusy]=useState(false)
  const liked=wishlist.includes(p.id)
  const stock=Number(p.stock)>0
  const offer=p.hasOffer && priceOf(p)<Number(p.price)
  return <article className="part">
    <Link to={'/product/'+encodeURIComponent(p.id)} state={{from}}>
      <div className="plate"><img src={imageOf(p)} alt="" width="340" height="212" loading="lazy" decoding="async" onError={fallback}/></div>
      <div className="spec"><bdi>{p.brand}</bdi><span data-stock={stock}>{stock?(ar?'متاح':'In stock'):(ar?'نفد المخزون':'Sold out')}</span></div>
      <h3 dir="auto">{productName(p,ar).split(' · ').map((v,i)=><bdi key={i}>{v}</bdi>)}</h3>
    </Link>
    <button className="save-part" aria-pressed={liked} aria-label={ar?'حفظ في المفضلة':'Save to wishlist'} onClick={()=>toggleWishlist(p.id)}><Heart size={19} fill={liked?'currentColor':'none'}/></button>
    <div className="part-buy"><span>{offer&&<del>{p.price}</del>} <bdi>{priceOf(p).toLocaleString('en-US')} {ar?'ج.م':'EGP'}</bdi></span>
      <button disabled={!stock||busy} aria-label={ar?'أضف للسلة':'Add to cart'} onClick={async()=>{setBusy(true);try{await addToCart(p.id)}finally{setBusy(false)}}}><ShoppingCart size={19}/></button></div>
  </article>
}
export default function Catalog(){
  const {language}=useLanguage(), ar=language==='ar'
  const {product_list:items,categories,loading,error,storefrontSettings}=useContext(StoreContext)
  const loc=useLocation(), home=loc.pathname==='/'
  const [params,set]=useSearchParams(), q=(params.get('q')||'').slice(0,72)
  const {categorySlug}=useParams(), category=categorySlug||params.get('category')
  const catName=c=>(ar?c?.nameAr:c?.nameEn)||c?.nameAr||c?.slug
  const record=categories.find(c=>c.slug===category)
  const label=catName(record)
  const filter=useRef()
  const [extra,update]=useState([])
  useEffect(()=>{
    const controller=new AbortController()
    if(q.length>1)axiosClient.get('/api/product/search',{params:{q},signal:controller.signal}).then(({data})=>{
      if(!controller.signal.aborted && data.success)update([q,data.data])
    }).catch(()=>{})
    return ()=>controller.abort()
  },[q])
  const apiMatches=extra[0]===q?extra[1]:[]
  const matches=new Map(apiMatches.map(p=>[p.id,p]))
  const sort=params.get('sort')
  const change=(k,v)=>{
    const next=new URLSearchParams(params)
    if(k!=='page')next.delete('page')
    if(v)next.set(k,v);else next.delete(k)
    set(next)
  }
  const flags={stock:ar?'المتاح فقط':'In stock',offers:ar?'عروض':'On offer',fresh:ar?'وصل حديثًا':'New arrivals'}
  const brand=params.get('brand')
  const results=Array.from(new Map([...apiMatches,...items].map(p=>[p.id,p])).values())
    .filter(p=>(!category||[category,record?.nameAr,record?.nameEn].filter(Boolean).includes(p.category))&&(!brand||p.brand===brand)
      &&(!params.has('stock')||Number(p.stock)>0)&&(!params.has('offers')||p.hasOffer)
      &&(!params.has('fresh')||p.isNew))
    .map(p=>({p,r:rank(p,q)||(matches.has(p.id)?1:0)})).filter(x=>x.r)
    .sort((a,b)=>sort==='low'?priceOf(a.p)-priceOf(b.p):sort==='high'?priceOf(b.p)-priceOf(a.p):sort==='latest'?Date.parse(b.p.createdAt)-Date.parse(a.p.createdAt):b.r-a.r)
  const max=Math.ceil(results.length/12)
  const current=Math.max(1,Math.min(max,parseInt(params.get('page'))||1))
  const title=q?(ar?'نتائج البحث عن ':'Results for ')+q:label||(ar?'دليل القطع':'Parts catalog')
  const hero=items.find(p=>p.isFeatured&&p.images?.length&&p.stock>0)||items.find(p=>p.images?.length)
  const skin=storefrontSettings?.appearance||{}
  const {choice,intensity,banner}=skin
  const message=banner?.[language]
  const controls=<>
    {!categorySlug&&<select aria-label={ar?'الأقسام':'Departments'} value={category||''} onChange={e=>change('category',e.target.value)}><option value="">{ar?'كل الأقسام':'All departments'}</option>{categories.map(c=><option key={c.slug} value={c.slug}>{catName(c)}</option>)}</select>}
    <select aria-label={ar?'الماركة':'Brand'} value={brand||''} onChange={e=>change('brand',e.target.value)}><option value="">{ar?'كل الماركات':'All brands'}</option>{[...new Set(items.map(p=>p.brand).filter(Boolean))].sort().map(b=><option key={b}>{b}</option>)}</select>
    {Object.entries(flags).filter(([k])=>k!=='fresh'||!storefrontSettings?.hide_empty_new_arrivals||items.some(p=>p.isNew)).map(([k,n])=><label key={k}><input type="checkbox" checked={params.has(k)} onChange={e=>change(k,e.target.checked?'1':'')}/>{n}</label>)}
  </>
  return <main className="catalog">
    <Helmet><title>{home?(ar?'قطع غيار الشاشات والكاميرات':'Display and camera components'):title} | EL-MASRY</title>
      <link rel="canonical" href={'https://elmasry-electronics.com'+loc.pathname}/>
      {(loc.pathname==='/search'||import.meta.env.DEV)&&<meta name="robots" content="noindex"/>}
    </Helmet>
    {home&&hero&&!loc.search&&<section className="spotlight" data-season={choice}><Decor choice={choice} intensity={intensity}/>
      <div className="headline">
        <span className={message?"season-message":""}>{banner?.image&&<img src={"/symbols/"+banner.image+".svg"} className="banner-symbol" alt=""/>}{message||(ar?"المصري للإلكترونيات":"EL-MASRY ELECTRONICS")}</span>
        <h1>{ar?'قطع غيار الشاشات':'Display components'}<br/>{ar?'حسب كود الموديل':'by model number'}</h1>
        <p>{ar?'طابق الكود المطبوع على قطعتك قبل الطلب.':'Match the code printed on your part before ordering.'}</p>
        {banner?.link?<Link to={banner.link}>{ar?"استكشف":"Explore"} <ArrowUpRight size={18}/></Link>:<a href="#parts">{ar?'تصفّح القطع':'Explore parts'} <ArrowUpRight size={18}/></a>}
      </div>
      <Link className="hero-part" to={'/product/'+encodeURIComponent(hero.id)}>
        <img width="390" height="300" fetchPriority="high" src={imageOf(hero)} alt="" onError={fallback}/>
        <strong dir="auto">{productName(hero,ar).split(" · ").map((s,i)=><bdi key={i}>{s}</bdi>)}</strong>
      </Link>
    </section>}
    <section id="parts">
      <div className="parts-title"><h2>{title}</h2><span role="status">{loading&&!items.length?'…':results.length+(ar?' قطعة':' parts')}</span>
        <button className="drawer-btn" onClick={()=>filter.current.showModal()}><SlidersHorizontal size={16}/>{ar?'تصفية':'Filter'}</button>
        <select value={sort||''} onChange={e=>change('sort',e.target.value)} aria-label={ar?'الترتيب':'Sort'}>
          <option value="">{ar?'الأقرب للبحث':'Best match'}</option>
          <option value="latest">{ar?'الأحدث':'Latest'}</option>
          <option value="low">{ar?'الأقل سعرًا':'Price ↑'}</option>
          <option value="high">{ar?'الأعلى سعرًا':'Price ↓'}</option>
        </select>
      </div>
      <div className="facets">{controls}</div>
      <dialog ref={filter} aria-label={ar?'تصفية':'Filters'}><button onClick={()=>filter.current.close()} aria-label={ar?'إغلاق':'Close'}><X/></button>{controls}
        <button onClick={()=>filter.current.close()}>{ar?'عرض النتائج':'Show results'} ({results.length})</button></dialog>
      <div className="chips">{['category','brand',...Object.keys(flags),'q'].filter(k=>params.get(k)).map(k=><button key={k} onClick={()=>change(k,'')}>{flags[k]||(k==='category'?label:params.get(k))}<X size={14}/></button>)}</div>
      {error&&<p role="alert">{ar?'تعذر تحديث القطع':'Catalog refresh failed'} <button onClick={()=>location.reload()}>{ar?'حاول تاني':'Retry'}</button></p>}
      {loading&&!items.length?<div className="page-spinner"/>:results.length?<div className="parts-grid">{results.slice((current-1)*12,current*12).map(({p})=><Part key={p.id} ar={ar} p={p} from={loc.pathname+loc.search}/>)}</div>:!error&&<div className="empty-parts"><p>{ar?'مفيش نتائج مطابقة. جرّب جزء من كود الموديل.':'No matches. Try a shorter model code.'}</p><Link to="/search">{ar?'إلغاء التصفية':'Clear filters'}</Link></div>}
      {max>1&&<div className="pager"><button disabled={current===1} onClick={()=>change('page',current-1)}>{ar?'السابق':'Previous'}</button>{current} / {max}<button disabled={current===max} onClick={()=>change('page',current+1)}>{ar?'التالي':'Next'}</button></div>}
    </section>
  </main>
}
