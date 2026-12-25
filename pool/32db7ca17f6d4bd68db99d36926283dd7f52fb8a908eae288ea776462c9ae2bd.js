(() => {
 const [,base,id]=location.pathname.match(/^(.*\/)lesson\/([^/]+)\//)
 const prefix=window.zxPrefix='zx:'+base+':'+id+':'
 const notify=type=>parent.postMessage({type,id},location.origin)
window.zxClean=on=>parent.postMessage({type:'projection',id,on},location.origin)
 try{window.zxInk=new Map(JSON.parse(localStorage.getItem(prefix+'ink')||'[]'))}
 catch{window.zxInk=new Map();notify('storage')}
 let timer,dirty=false
 function flush(){
  if(!dirty)return
  try{
   localStorage.setItem(prefix+'ink',JSON.stringify([...window.zxInk],(k,v)=>k==='el'?undefined:v))
   dirty=false
  }catch{notify('storage')}
 }
 window.zxSave=()=>{dirty=true;clearTimeout(timer);timer=setTimeout(flush,200)}
 window.zxFlush=flush
 addEventListener('pagehide',flush)
 document.addEventListener('visibilitychange',()=>{if(document.hidden)flush()})
 let failed=false
 addEventListener('error',e=>{
  if(e.message||['LINK','SCRIPT','IMG'].includes(e.target?.tagName)){failed=true;notify('error')}
 },true)
 addEventListener('load',()=>{
  let tries=0
  function check(){
   if(failed)return
   if(id==='poly'||id==='rev'){
    if(!window.__course?.desk){
     if(++tries<100)return setTimeout(check,80)
     return notify('error')
    }
   }
   notify('ready')
  }
  check()
 })
})()
