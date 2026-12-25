import { h, api, icon } from '../lib.js';
import { S, state } from '../app.js';
import { productCard, catCard, sectionHead, skeletonGrid } from './shared.js';

export async function render({ mode, params, query }) {
  const root = h('div', {});
  const title = mode === 'category' ? (state.categories.find(x => x.slug === params[0])?.name || 'القسم') :
    mode === 'categories' ? 'كل الأقسام' : mode === 'favorites' ? 'المفضلة' : (query.get('q') ? 'نتائج البحث' : 'تسوق المنتجات');
  root.append(h('section',{class:'container section'},h('div',{class:'page-heading'},h('h1',{},title),h('p',{class:'muted'},mode==='favorites'?'المنتجات التي أضفتها إلى المفضلة': 'اكتشف منتجات سوبر ماركت سكر'))));
  if(mode==='categories'){
    const cats=state.categories.filter(c=>c.is_active!==0);
    root.append(h('section',{class:'container section'},h('div',{class:'cats'},cats.map(c=>catCard(c)))));
    return root;
  }
  const holder=h('section',{class:'container section'},skeletonGrid(8));root.append(holder);
  const paramsQ=new URLSearchParams();
  paramsQ.set('limit','48');
  if(mode==='category')paramsQ.set('category',params[0]);
  if(mode==='search'&&query.get('section'))paramsQ.set('section',query.get('section'));
  if(mode==='search'&&query.get('q'))paramsQ.set('q',query.get('q'));
  if(mode==='favorites'){
    const ids=state.favs||[];
    if(!ids.length){holder.replaceChildren(h('div',{class:'empty'},icon('heart'),h('h3',{},'قائمة المفضلة فارغة'),h('p',{class:'muted'},'أضف المنتجات التي تعجبك لتجدها هنا.')));return root;}
    paramsQ.set('ids',ids.join(','));
  }
  const data=await api('/api/products?'+paramsQ.toString());
  holder.replaceChildren();
  if(!data.items?.length){holder.append(h('div',{class:'empty'},icon('box'),h('h3',{},'لا توجد منتجات هنا بعد'),h('p',{class:'muted'},'ستظهر المنتجات بمجرد إضافتها من لوحة التحكم.')));return root;}
  holder.append(h('div',{class:'grid'},data.items.map(productCard)));
  if(data.pages>1)holder.append(h('p',{class:'muted',style:{textAlign:'center'}},'يتم عرض أول 48 منتجًا. استخدم البحث للوصول إلى منتج محدد.'));
  return root;
}