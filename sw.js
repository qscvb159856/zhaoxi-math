const SHELL={"apple-touch-icon.png":"2e308672580e0136b326127847b8f15dffdd3b96019d276aae273cc7a1e77067","icon-192.png":"ce4e68f5515a8f76d77a4f4eecc746bd7ea1feb046b8c980d2ad23b99fbd7965","icon-512.png":"b9086966e2ae8e639cf7db05bc4828e257685514b268ca4443faef41f6e5021d","manifest.webmanifest":"c7381e05d162e63a42d2b97148d5c89210b0193310391d323476ee8352397dc4","index.html":"dcbd599f0c85976769c5e5dc4fee4f0af92d5e45b76eeda84700a49155126c10","catalog.json":"9023d30182e7176c3db64fc3d6f330448f5b99d60fa716482b0b9364ea815aa0"}, BUILD="70225ed9fc06dfdf"
const currentEngines={"poly":"7b064b584422443859b10c29c628fb8ef0fdfafe5086f806bb07bf4d8b0d93bf","rev":"220e245bea4f85f44c078172bcccaa45f3931c879689ac45bf2364871278f70b","sine":"5a9e2fc38e2453b59befdf51f7fe276f9200e404068d1a90fbf29d88168cc510","tri":"9d3e34394192dad926684b2659cc68b16e807750f4b7c983a06817a3131b5257","cosine":"10e98d86788b3cb0f6a6bd7da190b59dc81a53c213347c7a6dc41ffc1a4c3bed"}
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
  "9d1f92cbeb0ac20b": "42e128afb3240cf50027f1b97b523b0952746f9b2b02ffe7857ac121e63a7b0e",
  "c55735d20c8ae0ca": "0357df941347036053525f7e8f53e8c42246f18a09cc1372c08a6d48aa9958dc",
  "dfe52171fce087b3": "631822092a02c600dae871106318162e438feb979aed1bf9e72c36c30abb184a",
  "d2c077a29e75904f": "551a3c3f14ce246dd2231f065ffeb884cff88b7ce75a623aa392a673d6ac0d0e",
  "b15bd2b865ea9bee": "0467b0f805a6bc6644db7ba171c848801b5a88d4cf0d8cd8b15b269534b80656",
  "cf9bb5560ac2e977": "d04177eaea2733778765598749b4544483e60025adda648c86f126bd061705f2",
  "cfaa259a0604c17f": "f94aaca90e6801c7597adae17bef6f09f4232ed3ec549803b4f22e0fb99a5e6e",
  "bae32abe037bb3d6": "be57b19cf983938f8020c47f872675cc7da7ed625619e5c25f51c4d30e9f88e5",
  "461f9ea1bb062d27": "2350e92b7c80293b1dd32c2a96ec5141a6eace3b38cb6da8c8fa60c547d01a3a",
  "c70ad8b63323ec0c": "995ca9e4c80bbeed684ac10ddef4c6252857bf9562e479ccd314b1ecda502b47",
  "e8bcc75a4c306370": "330007334e9b9c59d70bec75c13c7dcb49f4f21870293eaa9ceb5a1033e951bd",
  "a4b5455cc67db549": "22740c8f6f4b4925f928a9490e98a89323aafb669c9b9daa47e7f81694633a3c"
 },
 "rev": {
  "cb865dc3e8ba0f20": "64a7fe837ae80faa863e638e6ce8adf7862cb9ba31c069f8c01fd68d46ee42bc",
  "4d7c86dc31c978bf": "6a6c5c25940afdaddfc5e4e4744968331f42d4e248144c654b1fb40fa2a3a752",
  "20f1ab1fa7a81832": "faf2437219e3a8c279fe836265af564d092b8d49fd2e17b64072cccd729b3b3b",
  "3fb9df5796c1b278": "18e8615e977cd043ff0c365938cc1432c00e605bd7d53f58a175d879c9fb3213",
  "7bf13b6f32c6fbfd": "2e6111266913b2b3ed7113501d6fd0210c9b76ffb7db9227ba7a7967c046c64f",
  "4ab971f34fbbeb14": "c118ea77e334ddf05185598665815845c30c0c7050303f0d0876c321a6da5834",
  "cd6f6d260a74d4a9": "86618894e0235cb25e7cba5366dc5cd8d460cd61aeda425e8af5f342e8303849",
  "45087369fa5cc691": "ae822cb2b19f0b942a3a4115a78c410a6c02479a248c6f4d4d71c0d39c62f60e",
  "f18da150527cd7e6": "99b1c1f0b18d7778c237465d6d83a738957dd11e8a587589df483e258a831c8c",
  "6547937f237eb93c": "368382daffdb234053d502cfc8a52de7bf1057bc3a0f6cb2f28ffb972ae5e9ce",
  "d4098fbeb0074fdc": "68a174fcc4c3ad07e0bbe29e303e99ace2552b00fa95356cc6a926271d660d10",
  "d8a851370959b73c": "6d1a6cd79c1ef1d6055ce1460b480f0aa8f79619486cf4873db8387d8b31b59b",
  "404635e325779293": "6ea7923d6a523ec142e6332d17c25a7aef54da2e3250abc9615859d9e025a02a",
  "ba473c34b136e77b": "8d5efa956bdd5f0ea2fd1c172124b1369a8603c616b16630f0fc2435ee4256f5"
 },
 "sine": {
  "aa14df7a1d81515e": "5d5adc96d5c3b8b0a68512c5439b7747d32f300f04a55307c66d73fa1bf52e83",
  "f37171ef0c5214d0": "bc3a409400264f54747020eea29f47b68cbdb6f8e669306af38f72ccff3c9c33",
  "95def47f31ad3d08": "a2921302accaf89dc2a3c90625b8c74cd0e583087b6c649c3b5215106398418d",
  "683e411a1bb5ac5e": "3066ccb33cfc5f85cfdf714373df3802a5f8421581828063a1a8c4047df8e784",
  "5f17f350a02e3480": "4f78c435b9203b63f64d7100f2b3e05f487e13b574495d759285aacce0b2f149",
  "eaa9ee0eb0c219b2": "c04332705a7c6269d02051bd22c88482e3287a5884350433355e0e1177673f93",
  "05bf31973792f0ae": "83fcdb3efa30f3feb76c50caffeb5651d3aab47b7e7748d63ca59120b03a5256",
  "f45ed991bad3debb": "2b470fa93c44ac9cd8961fb76142db50851dc9ba95edfbc80e26d16cd167d662",
  "2661bba0a36aa19c": "9ab82d393471e97c233cf4252fc0b261d12a565b294282a861324cda7dede1a2",
  "77086f8cfcd8b061": "785da923dc2a6210dab8bafb3432f43b89aa410b99259bf2622537a8f03e0d82",
  "386a0d28f5e33655": "27bb44b9f46d9dcd5e651fd234fe19e0c4a94b688b493b06d0904f36c85d8f82",
  "e612758317d6a6b1": "34eee83627eb79dffcf8d1c895104b3e82a10d18d45aee711e391b63eb2c54bc"
 },
 "tri": {
  "1fc3ddbf35f72241": "bfe7c2f6fb94458f05a0af96ebd136c3db61a9361ae1762b72ffc6efe27469ca",
  "764ebb0ec9b1096f": "1d57fb58fbe0aacb32d524678b8a6f62aab417da0a42173376de9c64f3643281",
  "933a1c397c2616d0": "510280eb89bbd9ac5f6af95acb7d952dd3f4baa2dbc1dc4d5afe79467525aafa",
  "df4e7a3eacd1f3d2": "8e13199b5525b49a119e406fddc3d3ce13d8a8a982cc9b7c16ff335949e5eff9",
  "aa96fe8b439a8aed": "0da48bef1cb6c5c6164a6cc2f9556b9ed106569b2b1f80f1c3c82d995baabc5f",
  "f7a34632feb48fa8": "f40f3180a5f2a550720451ab1a6f4a53356d6db12cd9f0475614b6244c1f9313",
  "bd78d889bb09da4f": "6f7f6d2c8a3b265fe31e2fe7c88727c4cfb26e2a73f014ca39b7d8af3e28ef0e",
  "8b5903cb85e22140": "43c16de152012e39eeddea6c20f725641cd6463c900b20dd7a254de042289a66",
  "e95079da9b0d0c70": "6e910fde3f70c0759f4b33f2d1c6aaf9ed66bbf56e7145e5c6ec2c36f39a8def",
  "c4db3e0528bfff1d": "938cc9326b33ac35112cea2a4270873085458460cec8259b3c4759ca9602f894",
  "5c5681185b174d8e": "b593799e7d9808cc727a6a5b1184ac78cf051d78bc59c1c35126dbf8d0b6cb2a",
  "11ba96b76bd5fcd7": "625a2418e1815c2ad1548dd704ca37d3f0c03dc446bd38b20bd5b75b1ef64ec2"
 },
 "cosine": {
  "1b4fd694eebe529d": "6b9bafef4027874b9993b93f7cea652f47d9a6d2754513e96d3e8f4751fda76f",
  "7a4dfe1cea67034b": "dec7fbde652a2bdf3c94159bec98ed8cf10fa6510e954261087748426404acf9",
  "2f13346149a8f778": "0a7ff9870bc920cffef54d391c9b1400a89b549a5161fe072a3c46262db3a222",
  "eee05fa2e74731c5": "2b9d0c39b86741c12195cb113887b47fe7ddb713017632bcc730da6d50cd79bc",
  "a38b32c7fedd27fa": "cab572c5d9e5bca3d6262f38f51b71b5848e2fbec11857278e56e81c69ee56f8",
  "18af0215e73cfb13": "86dc48051d06227d193607785a26435bf7c39e01bdaf3aaeb1ae0b532aff55a6",
  "c12efc05d63b3538": "ef162cb12a72c13649f36e8956628053f8038594edb11b4564f46c0ada8618e0",
  "5fd154b4e578815d": "e7b2f20e3dbd194104c6f99aed84bb9b741f81b488801b42b14b8762f386f1d9",
  "8163a20690c6d481": "3a24f0cc38c70cc30ccdce8dae630991c70788fbfb5eaede0f6b2ed46b8a4747",
  "787074e36a37436c": "51dad54fc1621d8dd3d2204a70905b9482f90124f39dcfcdcdeeb97305674d05",
  "a7fcf9eae23fc7fa": "38af1328c4aed4dc727dc5fdbc2cf6fc57e9a73b4d2a4b08bbd3092268e0043f",
  "9a81aa0dbc859b2f": "91bdf462e5256602efb3f28a9630864a226f4736819d632256573359071daf75"
 }
}
async function transact({op,id,expected:from,target},port,exclusive=false){
 if(['save','repair','remove'].includes(op)&&!exclusive&&(from||op!=='save')){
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
   request.onblocked=()=>reject(Error("数据库被占用"))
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
 queue=queue.then(()=>['inspect','sweep'].includes(e.data.op)?storageReview(e.data,e.source):transact(e.data,port)).then(result=>port.postMessage({result})).catch(err=>port.postMessage({error:err.name==='QuotaExceededError'?'设备空间不足':err.message}))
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

let previewTicket
async function storageReview({op,id:ticket},client){
 function check(ok,msg='状态不明或文件损坏，已停止清理'){if(!ok)throw Error(msg)}
 const guard=async()=>{
  const windows=(await clients.matchAll({includeUncontrolled:true,type:'window'})).filter(w=>w.url.startsWith(root))
  check(windows.length===1&&windows[0].id===client.id&&client.frameType==='top-level'&&!self.registration.waiting&&!self.registration.installing,'请关闭其他窗口，完成更新并返回首页')
 }
 await guard()
 check(navigator.locks&&indexedDB.databases)
 const cat=await catalog(),ids=cat.courses.map(c=>c.id),prefix='zx:'+new URL(root).pathname+':'
 check(ids.length===5)
 async function lock(i){
  if(i===ids.length)return run()
  return navigator.locks.request('zx-classroom/'+prefix+ids[i]+':',{ifAvailable:true},l=>{
   check(l,'有课堂窗口或活跃锁');return lock(i+1)
  })
 }
 async function scan(){
  await guard()
  const cache=await openData(),keys=await cache.keys(),keep=new Set(Object.keys(cat.sizes)),required=new Map(),pool=[],trace=[]
  const installed=await cache.match(stateURL)
  check(installed||!keys.length)
  const map=installed?await installed.json():{}
  check(map&&map.constructor===Object)
  async function protect(id,c){
   check(ids.includes(id)&&/^[a-f0-9]{16}$/.test(c.version)&&c.files?.constructor===Object&&c.files['index.html']&&c.files['bridge.js'])
   check((await digest(new TextEncoder().encode(JSON.stringify(c.files)))).slice(0,16)===c.version)
   const values=[...unique(c)]
   check(values.length===Object.keys(c.sizes).length)
   for(const k of values){
    check(Number.isSafeInteger(c.sizes[k])&&c.sizes[k]>0&&(!required.has(k)||required.get(k)===c.sizes[k]))
    keep.add(k);required.set(k,c.sizes[k])
   }
   trace.push([id,c])
  }
  for(const [id,c] of Object.entries(map))await protect(id,c)
  for(const r of keys){
   if(r.url===stateURL)continue
   const path=r.url.slice(root.length)
   check(r.url.startsWith(root))
   if(/^pool\/[a-f0-9]{64}\.[a-z0-9]+$/.test(path)){pool.push(path.slice(5));continue}
   const [,id,v]=path.split('/')
   check(path==='history/'+id+'/'+v)
   const c=await (await cache.match(r)).json()
   check(c.version===v);await protect(id,c)
  }
  for(const name of await caches.keys())if(name.startsWith(ns+'shell:')){
   const r=await (await caches.open(name)).match(url('catalog.json'))
   check(r)
   if(name===shellName)check(await digest(await r.clone().arrayBuffer())===SHELL['catalog.json'])
   const d=await r.json()
   check(d.courses.length===5)
   for(const c of d.courses)for(const k of unique(c)){check(d.sizes[k]);keep.add(k)}
  }
  for(const {name} of await indexedDB.databases()){
   if(!name?.startsWith(prefix))continue
   const [id,n,...rest]=name.slice(prefix.length).split(':');check(!rest.length)
   check(ids.includes(id))
   if(n.startsWith('notebooks/')||n==='notebooks'){check(map[id]);continue}
   check(n==='draftB'||/^recovered\/[a-f0-9]{32}$/.test(n))
   const h=await new Promise((resolve,reject)=>{
    const r=indexedDB.open(name)
    r.onupgradeneeded=()=>r.transaction.abort()
    r.onerror=r.onblocked=()=>reject(Error('草稿状态不明'))
    r.onsuccess=()=>{
     const db=r.result
     try{
      const q=db.transaction('meta').objectStore('meta').get('head')
      q.onsuccess=()=>resolve(q.result);q.onerror=()=>reject(q.error)
     }catch(e){reject(e)}finally{db.close()}
    }
   })
   check(!h||h.schema===1&&Number.isSafeInteger(h.rev)&&h.rev>0&&typeof h.active==='boolean'&&/^[a-z0-9]+-[a-z0-9]+$/.test(h.lesson)&&(!h.active||map[id]&&(currentEngines[id]===h.engine||Object.values(recoverable[id]).includes(h.engine))))
   if(n.startsWith('recovered/'))check(h?.active)
   trace.push([name,h])
  }
  let bytes=0
  const free=[]
  for(const k of pool){
   const r=await cache.match(keyOf(k)),buf=await r.arrayBuffer()
   check(r.ok&&await digest(buf)===k.split('.')[0]&&(!required.has(k)||required.get(k)===buf.byteLength))
   required.delete(k)
   if(!keep.has(k)){free.push(k);bytes+=buf.byteLength}
  }
  check(!required.size)
  return {cache,free,bytes,count:free.length,sample:free.slice(0,4).map(k=>k.slice(0,10)),stamp:await digest(new TextEncoder().encode(JSON.stringify([trace,free,bytes])))}
 }
 async function run(){
  const before=await scan()
  let removed=0
  if(op==='sweep'){
   check(ticket&&ticket===previewTicket?.token&&previewTicket.client===client.id&&previewTicket.stamp===before.stamp&&Date.now()<previewTicket.until,'预览已失效')
   previewTicket=null
   for(const k of before.free){await guard();check(await before.cache.delete(keyOf(k)))}
   removed=before.bytes
  }
  const s=removed?await scan():before
  if(removed)check(!s.count)
  const token=crypto.randomUUID()
  previewTicket={token,stamp:s.stamp,client:client.id,until:Date.now()+120000}
  return {token,removed,bytes:s.bytes,count:s.count,sample:s.sample}
 }
 return lock(0)
}
