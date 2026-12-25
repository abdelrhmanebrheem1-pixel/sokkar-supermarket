import { h, api, icon, toast } from '../lib.js';
import { state, go, clearCart, replaceCart } from '../app.js';

const field=(label,type,name,required=true)=>h('label',{class:'form-field'},h('span',{},label),h('input',{name,type,required,autocomplete:type==='password'?'current-password':'on',dir:name==='phone'?'ltr':'rtl'}));
export async function render({mode,params}){
  const root=h('section',{class:'container section account-view'});
  if(mode==='auth'){
    let registering=location.pathname==='/register';
    const form=h('form',{class:'card form-card'});
    const msg=h('p',{class:'form-message',hidden:true});
    const switcher=h('button',{type:'button',class:'btn btn-ghost'});
    const paint=()=>{form.replaceChildren(h('h1',{},registering?'إنشاء حساب جديد':'تسجيل الدخول'),registering?field('الاسم','text','name'):null,field('رقم الهاتف','tel','phone'),registering?field('الهاتف البديل (اختياري)','tel','alt_phone',false):null,field('كلمة المرور','password','password'),msg,h('button',{class:'btn btn-primary',type:'submit'},registering?'إنشاء الحساب':'دخول'),switcher);switcher.textContent=registering?'لديك حساب؟ تسجيل الدخول':'ليس لديك حساب؟ إنشاء حساب';};
    switcher.addEventListener('click',()=>{registering=!registering;msg.hidden=true;paint();});
    form.addEventListener('submit',async e=>{e.preventDefault();const data=Object.fromEntries(new FormData(form).entries());const btn=form.querySelector('[type=submit]');btn.disabled=true;try{const result=await api(registering?'/api/account/register':'/api/account/login',{method:'POST',body:data});state.user=result.customer;toast('تم تسجيل الدخول بنجاح','ok');go(new URLSearchParams(location.search).get('next')||'/account');}catch(err){msg.textContent=err.message||'تعذر إتمام العملية';msg.hidden=false;}finally{btn.disabled=false;}});
    paint();root.append(form);return root;
  }
  if(!state.user){const {customer}=await api('/api/account/session');state.user=customer;}
  if(!state.user){go('/login');return root;}
  const [{customer},{addresses},{orders}]=await Promise.all([api('/api/account/me'),api('/api/account/addresses'),api('/api/account/orders')]);
  root.append(h('div',{class:'page-heading'},h('h1',{},'حسابي'),h('p',{class:'muted'},'مرحبًا '+(customer?.name||state.user.name||''))));
  const logout=h('button',{class:'btn btn-ghost',onclick:async()=>{await api('/api/account/logout',{method:'POST'});state.user=null;go('/');}},'تسجيل الخروج');
  root.append(h('div',{class:'card'},h('h2',{},'بيانات الحساب'),h('p',{},customer?.name||''),h('p',{},customer?.phone||''),logout));
  root.append(h('div',{class:'card'},h('h2',{},'عناويني'),...(addresses||[]).map(a=>h('p',{},[a.label,a.address,a.area].filter(Boolean).join(' — '))),...(addresses||[]).length?[]:[h('p',{class:'muted'},'لم تضف عناوين بعد.')]));
  root.append(h('div',{class:'card'},h('h2',{},'طلباتي'),...(orders||[]).map(o=>h('a',{class:'order-row',href:'/account/orders/'+encodeURIComponent(o.order_no),'data-link':''},'طلب '+o.order_no+' — '+(o.status_label||o.status))),...(orders||[]).length?[]:[h('p',{class:'muted'},'لا توجد طلبات حتى الآن.')]));
  return root;
}