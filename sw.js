const SHELL={"apple-touch-icon.png":"2e308672580e0136b326127847b8f15dffdd3b96019d276aae273cc7a1e77067","icon-192.png":"ce4e68f5515a8f76d77a4f4eecc746bd7ea1feb046b8c980d2ad23b99fbd7965","icon-512.png":"b9086966e2ae8e639cf7db05bc4828e257685514b268ca4443faef41f6e5021d","manifest.webmanifest":"c7381e05d162e63a42d2b97148d5c89210b0193310391d323476ee8352397dc4","index.html":"48027a3928f841c70f62460a72db27519b8c45baecdfde11ff68e2a6bcf1b06c","catalog.json":"86ca2d4c52a10601c9a8de8a24566c871bf5ea413bedee1eef59ee5e95b5589f"}, BUILD="db55e68e42dd6dfb"
const root=self.registration.scope, url=p=>new URL(p,root).href
const ns='zx:'+root, shellName=ns+'shell:'+BUILD, dataName=ns+'data'
const openData=()=>caches.open(dataName)
const keyOf=k=>url('pool/'+k)
async function digest(buffer){
 const bytes=new Uint8Array(await crypto.subtle.digest('SHA-256',buffer))
 return Array.from(bytes,b=>b.toString(16).padStart(2,'0')).join('')
}
async function checked(path,expected){
 const ac=new AbortController(),timer=setTimeout(()=>ac.abort(),60000)
 try{
  const r=await fetch(url(path),{cache:'no-store',signal:ac.signal})
  if(!r.ok)throw Error('下载失败 '+r.status)
  const bytes=await r.arrayBuffer()
  if(await digest(bytes)!==expected)throw Error('文件校验失败')
  return new Response(bytes,{headers:{'Content-Type':r.headers.get('Content-Type')||'application/octet-stream'}})
 }finally{clearTimeout(timer)}
}
const essential=['index.html','catalog.json']
async function fill(paths){
 const cache=await caches.open(shellName)
 await Promise.all(paths.map(async p=>{
  if(await cache.match(url(p)))return
  for(let attempt=0;attempt<2;attempt++){
   try{return await cache.put(url(p),await checked(p,SHELL[p]))}
   catch(e){if(attempt||!essential.includes(p))throw e}
  }
 }))
}
// Icons should not block the first visit on slow networks.
self.addEventListener('install',e=>e.waitUntil(fill(essential)))
self.addEventListener('activate',e=>e.waitUntil((async()=>{
 await self.clients.claim()
})()))
const stateURL=url('installed.json')
let currentMap
async function state(cache){
 const r=await cache.match(stateURL)
 currentMap=r?await r.json():{}
 return {...currentMap}
}
const unique=c=>new Set(Object.values(c.files))
const objects=async cache=>new Set((await cache.keys()).filter(r=>r.url.startsWith(url('pool/'))).map(r=>r.url.split('/').pop()))
async function collect(cache,installed){
 const used=new Set(Object.values(installed).flatMap(c=>Object.values(c.files)))
}
let directory
async function catalog(){
 if(directory)return directory
 const r=await (await caches.open(shellName)).match(url('catalog.json'))
 if(!r)throw Error('目录缺失，请联网刷新')
 directory=await r.json()
 return directory
}
async function snapshot(cache,installed){
 const stored=await objects(cache)
 const valid={},used=new Set()
 for(const [id,c] of Object.entries(installed)){
  const keys=[...unique(c)]
  if(keys.every(k=>stored.has(k)))valid[id]=c.version
  for(const k of keys)if(stored.has(k))used.add(k)
 }
 let bytes=0
 const sizes=Object.assign({},...Object.values(installed).map(c=>c.sizes))
 for(const k of used)bytes+=sizes[k]
 return {valid,bytes,stored:[...stored],installed:Object.keys(installed),build:BUILD}
}
// Only commit a complete map. Failed staging never replaces the installed map.
// Only an explicit, compatible repair may carry an active lesson forward.
const recoverable={
 "poly": {
  "461f9ea1bb062d27": "2350e92b7c80293b1dd32c2a96ec5141a6eace3b38cb6da8c8fa60c547d01a3a",
  "c70ad8b63323ec0c": "995ca9e4c80bbeed684ac10ddef4c6252857bf9562e479ccd314b1ecda502b47",
  "e8bcc75a4c306370": "330007334e9b9c59d70bec75c13c7dcb49f4f21870293eaa9ceb5a1033e951bd",
  "a4b5455cc67db549": "22740c8f6f4b4925f928a9490e98a89323aafb669c9b9daa47e7f81694633a3c"
 },
 "rev": {
  "d4098fbeb0074fdc": "68a174fcc4c3ad07e0bbe29e303e99ace2552b00fa95356cc6a926271d660d10",
  "d8a851370959b73c": "6d1a6cd79c1ef1d6055ce1460b480f0aa8f79619486cf4873db8387d8b31b59b",
  "404635e325779293": "6ea7923d6a523ec142e6332d17c25a7aef54da2e3250abc9615859d9e025a02a",
  "ba473c34b136e77b": "8d5efa956bdd5f0ea2fd1c172124b1369a8603c616b16630f0fc2435ee4256f5"
 },
 "sine": {
  "2661bba0a36aa19c": "9ab82d393471e97c233cf4252fc0b261d12a565b294282a861324cda7dede1a2",
  "77086f8cfcd8b061": "785da923dc2a6210dab8bafb3432f43b89aa410b99259bf2622537a8f03e0d82",
  "386a0d28f5e33655": "27bb44b9f46d9dcd5e651fd234fe19e0c4a94b688b493b06d0904f36c85d8f82",
  "e612758317d6a6b1": "34eee83627eb79dffcf8d1c895104b3e82a10d18d45aee711e391b63eb2c54bc"
 },
 "tri": {
  "e95079da9b0d0c70": "6e910fde3f70c0759f4b33f2d1c6aaf9ed66bbf56e7145e5c6ec2c36f39a8def",
  "c4db3e0528bfff1d": "938cc9326b33ac35112cea2a4270873085458460cec8259b3c4759ca9602f894",
  "5c5681185b174d8e": "b593799e7d9808cc727a6a5b1184ac78cf051d78bc59c1c35126dbf8d0b6cb2a",
  "11ba96b76bd5fcd7": "625a2418e1815c2ad1548dd704ca37d3f0c03dc446bd38b20bd5b75b1ef64ec2"
 },
 "cosine": {
  "8163a20690c6d481": "3a24f0cc38c70cc30ccdce8dae630991c70788fbfb5eaede0f6b2ed46b8a4747",
  "787074e36a37436c": "51dad54fc1621d8dd3d2204a70905b9482f90124f39dcfcdcdeeb97305674d05",
  "a7fcf9eae23fc7fa": "38af1328c4aed4dc727dc5fdbc2cf6fc57e9a73b4d2a4b08bbd3092268e0043f",
  "9a81aa0dbc859b2f": "91bdf462e5256602efb3f28a9630864a226f4736819d632256573359071daf75"
 }
}
async function transact({op,id,expected:from,target},port,exclusive=false){
 if(op==='repair'&&!exclusive){
  if(!navigator.locks)throw Error('此浏览器无法安全更新，请保留原课包')
  const name='zx-classroom/zx:'+new URL(root).pathname+':'+id+':'
  return navigator.locks.request(name,{ifAvailable:true},lock=>{
   if(!lock)throw Error('请先返回课堂首页并关闭其他上课窗口')
   return transact({op,id,expected:from,target},port,true)
  })
 }
 const cache=await openData(),installed=await state(cache)
 if(op==='status')return snapshot(cache,installed)
 if((op==='repair'||op==='save')&&target){
  if((await catalog()).courses.find(c=>c.id===id)?.version!==target||from&&installed[id]?.version!==from)
   throw Error('目录或本机课包已变更，请回首页刷新核对')
 }
 if(installed[id]){
  const active=await new Promise((resolve,reject)=>{
   const request=indexedDB.open('zx:'+new URL(root).pathname+':'+id+':draftB')
   request.onupgradeneeded=()=>request.transaction.abort()
   request.onerror=()=>request.error.name==='AbortError'?resolve(false):reject(request.error)
   request.onsuccess=()=>{
    const db=request.result,r=db.transaction('meta').objectStore('meta').get('head')
    r.onerror=()=>reject(r.error);r.onsuccess=()=>{db.close();resolve(r.result?.active?r.result:null)}
   }
  })
  if(active){
   const expected=recoverable[id]?.[installed[id].version]
   if(op==='remove'||active.active!==true||!expected||active.engine!==expected||active.schema!==1||
      !Number.isSafeInteger(active.rev)||active.rev<1||typeof active.lesson!=='string'||!/^[a-z0-9]+-[a-z0-9]+$/.test(active.lesson))
    throw Error('本堂草稿受保护，已保留原课包')
   if(op!=='repair')throw Error('本堂可保留草稿更新')
  }
  await cache.put(url('history/'+id+'/'+installed[id].version),new Response(JSON.stringify(installed[id])))
 }
 if(op==='remove')delete installed[id]
 else if(op==='save'||op==='repair'){
  const {courses,sizes}=await catalog(),course=courses.find(c=>c.id===id)
  if(!course)throw Error('课件已变更，请刷新')
  const keys=[...unique(course)],total=keys.reduce((a,k)=>a+sizes[k],0)
  let done=0,error
  const pending=keys.slice()
  async function run(){
   while(!error&&pending.length){
    const k=pending.shift(),expected=k.split('.')[0]
    try{
     const hit=await cache.match(keyOf(k))
     if(!hit||await digest(await hit.arrayBuffer())!==expected){
      for(let attempt=0;attempt<3;attempt++){
       try{
        await cache.put(keyOf(k),await checked('pool/'+k,expected))
        break
       }catch(e){
        if(attempt===2||e.name==='QuotaExceededError')throw e
        await new Promise(resolve=>setTimeout(resolve,300*(attempt+1)))
       }
      }
     }
     done+=sizes[k]
     port.postMessage({progress:done,total})
    }catch(e){error=e}
   }
  }
  const heartbeat=setInterval(()=>port.postMessage({progress:Math.max(1,done),total}),15000)
  try{await Promise.all(Array.from({length:5},run))}
  finally{clearInterval(heartbeat)}
  if(error){await collect(cache,installed);throw error}
  installed[id]={version:course.version,files:course.files,sizes:Object.fromEntries(keys.map(k=>[k,sizes[k]]))}
 }else throw Error('无效操作')
 try{await cache.put(stateURL,new Response(JSON.stringify(installed)))}
 catch(err){await collect(cache,await state(cache));throw err}
 currentMap=installed
 await collect(cache,installed)
 return snapshot(cache,installed)
}
let queue=Promise.resolve()
self.addEventListener('message',e=>{
 if(e.data.op==='activate'){e.waitUntil(self.skipWaiting());return}
 if(e.data.op==='status')e.waitUntil(Promise.allSettled(Object.keys(SHELL).filter(p=>!essential.includes(p)).map(p=>fill([p]))))
 const port=e.ports[0]
 queue=queue.then(()=>transact(e.data,port)).then(result=>port.postMessage({result})).catch(err=>port.postMessage({error:err.name==='QuotaExceededError'?'设备空间不足':err.message}))
 e.waitUntil(queue)
})
async function lesson(p){
 const [,id,v,...rest]=p.split('/'),cache=await openData()
 let course=(currentMap||await state(cache))[id]
 if(course?.version!==v)course=await (await cache.match(url('history/'+id+'/'+v)))?.json()
 if(course?.version===v){
  const k=course.files[rest.join('/')]
  if(k){
   const r=await cache.match(keyOf(k))
   if(r)return r
  }
 }
 return new Response('课件缺失，请返回首页重新下载',{status:404,headers:{'Content-Type':'text/plain;charset=utf-8'}})
}
self.addEventListener('fetch',e=>{
 if(e.request.method!=='GET'||!e.request.url.startsWith(root))return
 const path=e.request.url.slice(root.length).split('?')[0]||'index.html'
 if(path.startsWith('lesson/'))e.respondWith(lesson(path))
 else if(Object.hasOwn(SHELL,path))e.respondWith(caches.open(shellName).then(async c=>{
  const stored=await c.match(url(path))
  if(stored)return stored
  const r=await checked(path,SHELL[path])
  await c.put(url(path),r.clone())
  return r
 }))
})
