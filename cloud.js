(()=>{
  const button=$('#account')
  let api,user,docRef,delay,busy=false,dirty=false,scope='',state='訪客模式',pending=false
  const guest='bucket.'
  const empty=()=>({draft:[[],[]],saved:null,focus:{days:{},owned:[]}})
  function check(data){
    if(!data||!data.focus||!Array.isArray(data.focus.owned)||!data.focus.days)throw Error('format')
    for(const [key,ms] of Object.entries(data.focus.days)){
      if(!/^\d{4}-\d\d-\d\d$/.test(key)||!Number.isSafeInteger(ms)||ms<0)throw Error('format')
    }
    if(!data.focus.owned.every(k=>Object.hasOwn(prizes,k)))throw Error('format')
    if(!data.draft)throw Error('format')
    for(const layers of [data.draft,data.saved]){
      if(layers===null)continue
      if(!Array.isArray(layers)||layers.length!==2)throw Error('format')
      for(const layer of layers){
        if(!Array.isArray(layer))throw Error('format')
        for(const op of layer){
          if(!(op.kind==='roll'||Object.hasOwn(toolsList,op.kind))||op.kind==='move'||!Number.isFinite(op.size)||op.size<1||op.size>300||
            !Array.isArray(op.pts)||!op.pts.length||op.pts.some(p=>!Number.isFinite(p.x)||!Number.isFinite(p.y)||Math.abs(p.x)>10000||Math.abs(p.y)>10000))throw Error('format')
        }
      }
    }
    return data
  }
  const snapshot=()=>({draft:JSON.parse(drawingData()),saved:readLocal('saved',null),focus:structuredClone(record)})
  function status(text){
    state=text
    button.textContent=user?(text==='已同步'?'已同步 ✓':text):'Google 登入'
    if($('#syncStatus'))$('#syncStatus').textContent=text
  }
  function load(data){
    readyToSave=false
    clearTimeout(saveTimer)
    histories.splice(0,2,...structuredClone(data.draft))
    previous=drawingData()
    record.days={...data.focus.days};record.owned=[...data.focus.owned]
    readyToSave=true
    route();refreshStats()
  }
  function cache(data){
    for(const key of ['draft','saved','focus'])localStorage.setItem(scope+key,JSON.stringify(data[key]))
  }
  function merge(local,base,remote){
    const next=structuredClone(remote)
    for(const key of ['draft','saved']){
      const a=JSON.stringify(local[key]),b=JSON.stringify(base[key]),c=JSON.stringify(remote[key])
      if(a!==b){
        if(b!==c&&a!==c)throw Error('conflict')
        next[key]=local[key]
      }
    }
    for(const [day,ms] of Object.entries(local.focus.days)){
      const delta=Math.max(0,ms-(base.focus.days[day]||0))
      next.focus.days[day]=(next.focus.days[day]||0)+delta
    }
    next.focus.owned=[...new Set([...remote.focus.owned,...local.focus.owned])]
    return next
  }
  function queue(key){
    if(!user||!readyToSave)return
    dirty=true
    localStorage.setItem(scope+'pending','1')
    status('待同步')
    if(key!=='focus')clearTimeout(delay)
    else if(delay)return
    delay=setTimeout(sync,key==='focus'?15000:1100)
  }
  window.cloudChanged=queue
  async function sync(force=false){
    clearTimeout(delay);delay=null
    if(!user||busy||!dirty||pending)return
    const target=docRef,atScope=scope
    busy=true
    try{
      const local=snapshot(),base=readLocal('base',empty())
      dirty=false
      status('同步中')
      const result=await api.runTransaction(api.db,async tx=>{
        const snap=await tx.get(target)
        const remote=snap.exists()?check(JSON.parse(snap.data().payload)):empty()
        const result=merge(local,force?{...base,draft:remote.draft,saved:remote.saved}:base,remote)
        const payload=JSON.stringify(result)
        if(new Blob([payload]).size>1000000)throw Error('size')
        tx.set(target,{payload,updatedAt:api.serverTimestamp()})
        return result
      })
      if(scope!==atScope)return
      localStorage.setItem(scope+'base',JSON.stringify(result))
      const now=snapshot()
      const updated=merge(now,local,result)
      cache(updated)
      Object.assign(record,updated.focus)
      refreshStats()
      if(JSON.stringify(now.draft)!==JSON.stringify(updated.draft))load(updated)
      if(!dirty)localStorage.removeItem(scope+'pending')
      status(dirty?'待同步':'已同步')
    }catch(e){
      if(scope!==atScope)return
      dirty=true
      status(e.message==='conflict'?'版本衝突':e.message==='size'?'作品過大':'同步失敗')
    }finally{busy=false;if(dirty&&state==='待同步'&&!delay)delay=setTimeout(sync,1200)}
  }
  window.flushCloud=()=>sync()
  async function connect(next){
    if(next?.uid===user?.uid)return
    window.dispatchEvent(new Event('accountswitch'))
    finish();saveDrawing();clearTimeout(delay);delay=null
    modal.close()
    user=next
    scope=storageScope=user?'bucket.'+user.uid+'.':guest
    const local={draft:readLocal('draft',[[],[]]),saved:readLocal('saved',null),focus:readLocal('focus',empty().focus)}
    dirty=!!readLocal('pending',false)
    load(local)
    if(!user){status('訪客模式');return}
    docRef=api.doc(api.db,'players',user.uid)
    if(dirty){await sync();return}
    await pull(true)
  }
  async function pull(first=false){
    const current=scope
    pending=true
    status('讀取中')
    try{
      const snap=await api.getDocFromServer(docRef)
      if(scope!==current||dirty)return
      let data=snap.exists()?check(JSON.parse(snap.data().payload)):empty()
      if(!snap.exists()&&first){
        const read=(k,f)=>JSON.parse(localStorage.getItem(guest+k)||'null')??f
        const guestData={draft:read('draft',[[],[]]),saved:read('saved',null),focus:read('focus',empty().focus)}
        if((guestData.draft.some(h=>h.length)||guestData.saved||Object.keys(guestData.focus.days).length)&&
          confirm('此帳號尚未有雪人。要複製這台裝置的訪客作品和專注紀錄到 Google 帳號嗎？訪客原檔會保留。')){
          data=guestData
          queue('draft')
        }
      }
      cache(data)
      localStorage.setItem(scope+'base',JSON.stringify(snap.exists()?data:empty()))
      load(data)
      status(dirty?'待同步':'已同步')
    }catch{status('讀取失敗')}
    finally{pending=false;if(dirty)sync()}
  }
  function account(){
    finish();saveDrawing()
    show('<section id="loginPanel"><h2>雪人雲端存檔</h2><p id="syncStatus"></p><div id="actions"></div><p class="localNote">同步雪人、手動存檔、每日專注時間和已解鎖配件。訪客資料只會留在這個瀏覽器。</p></section>')
    const box=$('#actions')
    function action(text,fn){
      const b=document.createElement('button')
      b.className='pill';b.textContent=text;b.onclick=fn;box.append(b)
    }
    status(state)
    if(user){
      const email=document.createElement('p')
      email.textContent=user.email;box.append(email)
      action('立即同步',()=>dirty?sync():pull())
      if(state==='版本衝突'){
        action('以這台的雪人取代雲端版本',()=>{if(confirm('確定覆蓋雲端雪人？'))sync(true)})
        action('改用雲端雪人',()=>{
          if(!confirm('放棄本機雪人變更並保留專注進度？'))return
          const old=readLocal('base',empty())
          load({...old,focus:structuredClone(record)});sync()
        })
      }
      action('登出',async()=>{
        if(busy||pending)return
        await sync()
        if(dirty&&!confirm('尚有未同步的資料，登出後會保留在本機等待下次登入。仍要登出嗎？'))return
        await api.signOut(api.auth)
      })
    }else if(api){
      action('使用 Google 帳號登入',async()=>{
        try{await api.signInWithPopup(api.auth,new api.GoogleAuthProvider())}
        catch(e){status(e.code==='auth/popup-closed-by-user'?'已取消登入':'登入失敗，請確認彈出視窗與 Google 登入設定。')}
      })
    }else{
      $('#syncStatus').textContent=location.protocol==='file:'?'本機檔案只能使用訪客模式。請從已設定 Firebase 的網站網址登入。':'雲端服務尚未連線，請確認網路與 Firebase 設定。'
    }
    action('匯出資料備份',()=>{
      const link=document.createElement('a')
      link.href=URL.createObjectURL(new Blob([JSON.stringify(snapshot())],{type:'application/json'}))
      link.download='鐵桶雪人備份.json';link.click();setTimeout(()=>URL.revokeObjectURL(link.href),30000)
    })
    if(!user)action('匯入訪客備份',()=>{
      const input=document.createElement('input');input.type='file';input.accept='.json'
      input.onchange=async()=>{
        try{
          if(user||!input.files.length)return
          const data=check(JSON.parse(await input.files[0].text()))
          if(user||!confirm('用備份取代此瀏覽器的訪客作品與紀錄？'))return
          cache(data);load(data);modal.close()
        }catch{status('無法匯入，請檢查備份檔案。')}
      };input.click()
    })
  }
  scope=guest
  button.onclick=account
  window.addEventListener('online',()=>{if(user)dirty?sync():pull()})
  document.addEventListener('visibilitychange',()=>{
    if(!user)return
    if(document.hidden)sync()
    else if(!dirty&&!busy&&!pending&&$('#focusRoom').hidden&&!modal.open)pull()
  })
  async function init(){
    if(location.protocol==='file:')return
    try{
      const response=await fetch('/__/firebase/init.json')
      if(!response.ok)return
      const config=await response.json()
      if(!config.projectId||!config.apiKey)return
      const sdk='https://www.gstatic.com/firebasejs/11.10.0/firebase-'
      const [app,auth,db]=await Promise.all(['app','auth','firestore'].map(name=>import(sdk+name+'.js')))
      const project=app.initializeApp(config)
      api={...auth,...db,auth:auth.getAuth(project),db:db.getFirestore(project)}
      auth.onAuthStateChanged(api.auth,async next=>{
        while(!readyToSave)await new Promise(r=>setTimeout(r,50))
        await connect(next)
      })
    }catch{status('無法連線')}
  }
  init()
})()
