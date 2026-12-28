export const fold = value=>String(value??'').toLowerCase().normalize('NFKD').replace(/[٠-٩]/g,n=>String(n.charCodeAt(0)-1632)).replace(/[أإآ]/g,'ا').replace(/[^\p{L}\p{N}]/gu,'')
export const productName=(p,ar)=>!ar&&p.nameEn?p.nameEn:p.name
export const priceOf=p=>Number(p.effectivePrice??p.price)
export function rank(p,query){
  const key=fold(query)
  if(!key)return 1
  const fields=[p.name,p.nameEn,p.brand,p.compatible_models,p.description,p.variant].flat().map(fold)
  if(fields.includes(key))return 10
  if(fields.some(x=>x.includes(key)))return 5
  return query.split(/\s+/).map(fold).every(w=>fields.some(x=>x.includes(w)))?2:0
}
