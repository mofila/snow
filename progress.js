const prizes={bloom:['小白花',1,'30'],spark:['星星',2,'star'],parcel:['禮物',3,'gift']}
const unit=300000
let storageScope='bucket.';let readyToSave=false,saveTimer,previous='',storageError=false
function readLocal(key,fallback){
  try{return JSON.parse(localStorage.getItem(storageScope+key))??fallback}
  catch{storageError=true;return fallback}
}
function storeLocal(key,data){
  try{localStorage.setItem(storageScope+key,data);window.cloudChanged?.(key);return true}
  catch{storageError=true;notifyArtist('瀏覽器無法儲存，請先下載作品備份。');return false}
}
const record=readLocal('focus',{days:{},owned:[]})
function drawingData(){
  return JSON.stringify(histories.map(h=>h.slice(h.findLastIndex(o=>o.kind==='clear')+1)
    .filter(o=>!o.deleted&&!['edit','move'].includes(o.kind))))
}
function saveDrawing(){
  clearTimeout(saveTimer)
  if(!readyToSave)return
  const data=drawingData()
  if(data!==previous&&storeLocal('draft',data))previous=data
}
function queueDrawingSave(){
  if(!readyToSave)return
  clearTimeout(saveTimer)
  saveTimer=setTimeout(saveDrawing,250)
}
function restoreDrawing(){
  const data=readLocal('draft',null)??readLocal('saved',null)
  if(data){
    histories.splice(0,2,...data)
    previous=drawingData()
  }
  readyToSave=true
  if(storageError)notifyArtist('無法讀取本機儲存，請下載圖片保留作品。')
  refreshStats()
}
$('#saveBuddy').onclick=()=>{
  if(!cropDrawing())return
  saveDrawing()
  if(storeLocal('saved',drawingData()))notifyArtist('已儲存！可在「專注紀錄」找回這隻雪人。')
}
window.addEventListener('pagehide',saveDrawing)
document.addEventListener('visibilitychange',()=>{if(document.hidden)saveDrawing()})
function dayKey(date=new Date()){
  return [date.getFullYear(),String(date.getMonth()+1).padStart(2,'0'),String(date.getDate()).padStart(2,'0')].join('-')
}
function totalTime(){return Object.values(record.days).reduce((a,b)=>a+b,0)}
function balance(){return Math.floor(totalTime()/unit)-record.owned.reduce((n,k)=>n+prizes[k][1],0)}
function durationText(ms=0){
  const s=Math.floor(ms/1000)
  return (s>=3600?Math.floor(s/3600)+' 小時 ':'')+Math.floor(s/60)%60+' 分 '+s%60+' 秒'
}
function addFocus(from,to){
  if(to<=from)return
  const before=balance()
  while(from<to){
    const day=new Date(from),k=dayKey(day)
    const end=Math.min(to,day.setHours(24,0,0,0))
    record.days[k]=(record.days[k]||0)+end-from
    from=end
  }
  storeLocal('focus',JSON.stringify(record))
  refreshStats()
  if(balance()>before)$('#today').animate([{scale:'1.08'},{scale:'1'}],450)
}
function refreshStats(){
  $('#journal').textContent='紀錄・雪球 '+balance()
  $('#today').textContent='今日 '+durationText(record.days[dayKey()])+'　雪球 '+balance()+(storageError?'（未儲存）':'')
}
function openJournal(){
  const saved=readLocal('saved',null)
  const keys=Array.from(new Set([dayKey(),...Object.keys(record.days)])).sort().reverse()
  show(`<section id="logbook">
  <h2>我的專注紀錄</h2>
  <p>今天已專注 ${durationText(record.days[dayKey()])}</p>
  <div class="rewardMeter"><b>可用雪球　${balance()} 顆</b>
  <progress max="${unit}" value="${totalTime()%unit}"></progress>
  <small>每累積 5 分鐘得 1 顆，還差 ${durationText(unit-totalTime()%unit)}</small></div>
  <div id="shop"></div>
  <small id="rewardHint" role="status">解鎖後可重複使用，點選配件再到畫布放置。</small>
  <h3>累積專注　${durationText(totalTime())}</h3>
  <div id="dayList"></div>
  <p class="localNote">訪客資料保存在此瀏覽器。登入後請在切換裝置前確認雲端同步狀態。</p>
  <button id="restore" ${saved?'':'disabled'}>載入上次手動儲存的雪人</button></section>`)
  for(const k of keys){
    const row=document.createElement('div')
    row.textContent=k+'　'+durationText(record.days[k])
    $('#dayList').append(row)
  }
  $('#restore').onclick=()=>{
    if(!confirm('載入會取代目前畫布，確定要繼續嗎？'))return
    histories.splice(0,2,...saved)
    modal.close()
    if(!$('#focusRoom').hidden)$('#leaveRoom').click()
    route();saveDrawing()
  }
  for(const [id,[label,cost,img]] of Object.entries(prizes)){
    const b=document.createElement('button')
    const owned=record.owned.includes(id)
    b.innerHTML=art(img)+label+'<small>'+(owned?'使用配件':'用 '+cost+' 顆解鎖')+'</small>'
    if(id==='bloom'){
      const flower=document.createElement('canvas')
      flower.width=75;flower.height=78
      flower.getContext('2d').drawImage(images[30],31,36,75,78,0,0,75,78)
      b.firstChild.src=flower.toDataURL()
    }
    if(id==='spark')b.firstChild.src=images.cleanStar.toDataURL()
    b.onclick=()=>{
      if(!owned){
        if(balance()<cost){
          $('#rewardHint').textContent='再累積 '+durationText((cost-balance())*unit-totalTime()%unit)+' 就能解鎖'+label+'！'
          return
        }
        record.owned.push(id)
        storeLocal('focus',JSON.stringify(record))
        refreshStats();openJournal()
        $('#rewardHint').textContent='已解鎖'+label+'，點一下就能使用！'
        return
      }
      modal.close()
      if(!$('#focusRoom').hidden)$('#leaveRoom').click()
      choose(id)
      encourage('在畫布上拖曳，放上你的'+label+'吧！')
    }
    $('#shop').append(b)
  }
}
$('#journal').onclick=openJournal
$('#today').onclick=openJournal


