import { readonly, ref } from 'vue';

const current=ref(window.location.pathname);
window.addEventListener('popstate',()=>{current.value=window.location.pathname});
export const path=readonly(current);
export function navigate(target:string){
  if(target===current.value)return;
  window.history.pushState({},'',target);
  current.value=target;
  window.scrollTo(0,0);
}
