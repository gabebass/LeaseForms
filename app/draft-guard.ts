// A client-side route change skips the browser's beforeunload warning.
const pending=new Set<()=>void>();
export function protectDraft(warn:(event:BeforeUnloadEvent)=>void){
  const marker=()=>{};
  pending.add(marker);
  window.addEventListener("beforeunload",warn);
  return ()=>{
    pending.delete(marker);
    window.removeEventListener("beforeunload",warn);
  };
}
export function mayLeave(){
  return !pending.size||window.confirm("Leave this page? Unsaved changes may be lost.");
}
