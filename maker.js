const stage=$('#stage'), canvas=$('canvas'), ctx=canvas.getContext('2d')
ctx.scale(2,2)
const images={}


let dressing=false
function draw(id,...coords){ctx.drawImage(images[id],...coords)}
function shape(path,fill,width=6){
  const p=new Path2D(path)
  ctx.lineWidth=width
  ctx.lineJoin='round'
  ctx.strokeStyle='#100e0f'
  if(fill){ctx.fillStyle=fill;ctx.fill(p)}
  ctx.stroke(p)
}
function scarf(){
  shape('M300 234 Q312 278 370 312 L344 351 Q293 321 274 251 Z','#ef5154')
  shape('M145 215 Q245 254 352 209 Q369 220 357 251 Q255 294 142 254 Q130 232 145 215Z','#ef5154')
  ctx.strokeStyle='#fff7df'
  ctx.lineWidth=8
  ctx.stroke(new Path2D('M165 226 L165 257 M182 231 L182 261 M315 226 L315 260 M330 221 L330 255 M346 303 L322 330'))
}
function star(x,y,size){
  ctx.save()
  ctx.translate(x,y)
  ctx.scale(size/60,size/60)
  draw('cleanStar',0,0,60,60)
  ctx.restore()
}

const toolsList={
  bloom:['小白花',30,60],spark:['星星', 'star',58],parcel:['禮物','gift',78],move:['搬運',null,40],shovel:['鏟雪',null,42],carrot:['胡蘿蔔',33,56],
  snow:['堆雪',35,86],ink:['畫筆',39,7],face:['表情',0,118],bucket:['鐵桶',37,85],erase:['擦除',null,44],
  lights:['燈串','star',26],wrap:['圍巾',null,188],heart:['愛心','heart',58],hat:['雪帽',26,125]
}
function layer(){
  const c=document.createElement('canvas')
  c.width=c.height=1000
  const g=c.getContext('2d')
  g.scale(2,2)
  return g
}
const base=layer(), rim=layer(), fill=layer()
const histories=[[],[]]
let tool='snow', active=null, pointer=null
let rolling=true, messageTimer
function encourage(text){
  clearTimeout(messageTimer)
  $('#encourage').textContent=text
  messageTimer=setTimeout(()=>$('#encourage').textContent='',4300)
}
function isRolling(){return tool==='snow' && rolling}
const log=()=>histories[+dressing]
function stamp({kind,size:s,pts}){
  const {x,y}=pts.at(-1)
  ctx.save()
  ctx.translate(x,y)
  ctx.scale(s/220,s/220)
  if(kind==='bloom')draw(30,31,36,75,78,-105,-110,210,220);else if(kind==='spark')star(-110,-110,220);else if(kind==='parcel')draw('gift',-110,-110,220,220);else if(kind==='face'){
    ctx.translate(-248,-165)
    ctx.clip(new Path2D('M140 180 Q148 142 205 135 L299 118 Q365 118 355 164 Q353 204 300 197 L220 190 Q187 244 140 180 Z'))
    draw(0,84,104,210,112,140,102,216,112)
  }else if(kind==='carrot'){
    ctx.rotate(.72)
    draw(33,100,42,196,232,-95,-110,190,220)
  }else if(kind==='bucket')draw(37,90,55,220,235,-110,-117,220,235)
  else if(kind==='wrap'){ctx.translate(-250,-250);scarf()}
  else if(kind==='heart')draw('heart',-110,-90,220,180)
  else if(kind==='hat'){
    ctx.scale(1.47,1.47);ctx.translate(-75,-44)
    ctx.clip(new Path2D('M0 48 L66 1 H150 V70 L117 67 L103 51 Q62 118 0 48'))
    draw(26,138,12,150,89,0,0,150,89)
  }
  ctx.restore()
}
function segment(a,b,step,fn){
  const count=Math.max(1,Math.ceil(Math.hypot(a.x-b.x,a.y-b.y)/step))
  for(let i=1;i<=count;i++)fn(a.x+(b.x-a.x)*i/count,a.y+(b.y-a.y)*i/count)
}
function snowStep(a,b,s){
  segment(a,b,Math.max(1,s*.065),(x,y)=>{
    for(const g of [rim,fill]){
      const w=s+(g===rim?Math.min(9,s*.17):0)
      g.drawImage(images[35],76,61,248,204,x-w/2,y-w*.42,w,w*.84)
    }
  })
}
function snowLayer(){
  for(const g of [rim,fill]){
    g.globalCompositeOperation='source-in'
    g.fillStyle=g===rim?'#141313':'white'
    g.resetTransform()
    g.fillRect(0,0,canvas.width,canvas.height)
    g.globalCompositeOperation='source-over'
    g.setTransform(ctx.getTransform())
    ctx.save()
    ctx.resetTransform()
    ctx.drawImage(g.canvas,0,0)
    ctx.restore()
  }
}
let selected=null, choices=[]
function centerOf(o){
  if(o.kind!=='lights' && o.kind!=='ink')return o.pts.at(-1)
  let l=Infinity,r=-Infinity,t=Infinity,b=-Infinity
  for(const p of o.pts){l=Math.min(l,p.x);r=Math.max(r,p.x);t=Math.min(t,p.y);b=Math.max(b,p.y)}
  return {x:(l+r)/2,y:(t+b)/2}
}
function selectObject(item){
  $('#transform').hidden=tool!=='move'
  selected=item
  if(tool!=='move')return
  choices=histories.flatMap(h=>h.slice(h.findLastIndex(o=>o.kind==='clear')+1)).filter(o=>!o.deleted && ['roll','ink','carrot','face','bucket','heart','hat','wrap','lights','bloom','spark','parcel'].includes(o.kind))
  const menu=$('#objects')
  menu.replaceChildren(new Option('選取雪球或裝飾',''))
  choices.forEach((o,i)=>menu.add(new Option((i+1)+' · '+(o.kind==='roll'?'雪球':toolsList[o.kind][0]),i)))
  menu.selectedIndex=choices.indexOf(item)+1
  for(const id of ['angle','zoom']){
    const slider=$('#'+id)
    slider.value=item?.[id]??(id==='angle'?0:100)
    slider.disabled=!item
    slider.nextElementSibling.textContent=slider.value+(id==='angle'?'°':'%')
  }
  $('#removePart').disabled=!item
}
$('#objects').onchange=e=>selectObject(choices[e.target.selectedIndex-1]||null)
function editRecord(){
  const {zoom,angle,deleted}=selected
  log().push({kind:'edit',target:selected,before:{zoom,angle,deleted},pts:[],size:0})
}
for(const id of ['angle','zoom']){
  const slider=$('#'+id)
  slider.oninput=()=>{
    if(!selected)return
    if(!slider.editing)editRecord()
    slider.editing=true
    selected[id]=+slider.value
    slider.nextElementSibling.textContent=slider.value+(id==='angle'?'°':'%')
    rebuild()
  }
  slider.onchange=()=>slider.editing=false
}
$('#removePart').onclick=()=>{
  if(!selected)return
  editRecord()
  selected.deleted=true
  selectObject(null)
  rebuild()
}
function pickObject(p){
  const x=Math.floor(p.x*view.scale+view.left),y=Math.floor(p.y*view.scale+view.top)
  let found=null
  for(const o of choices.slice().reverse()){
    ctx.save()
    ctx.resetTransform();ctx.clearRect(0,0,canvas.width,canvas.height);ctx.restore()
    paint(o)
    if(ctx.getImageData(x-2,y-2,5,5).data.some((v,i)=>i%4===3 && v>75)){found=o;break}
  }
  previewStroke()
  return found
}
function paint(op,live=false){
  if(op.deleted||op.kind==='edit'||op.kind==='move')return
  ctx.save()
  if(op.angle||op.zoom){
    const {x,y}=centerOf(op),s=(op.zoom||100)/100
    ctx.translate(x,y);ctx.rotate((op.angle||0)*Math.PI/180);ctx.scale(s,s);ctx.translate(-x,-y)
  }
  paintPart(op,live)
  ctx.restore()
}
function paintPart(op,live=false){
  const {kind,size:s,pts}=op
  if(kind==='move')return
  if(kind==='shovel'){
    ctx.save()
    ctx.globalCompositeOperation='destination-out'
    pts.forEach((p,i)=>segment(pts[i-1]||p,p,Math.max(1,s*.13),(x,y)=>{
      ctx.beginPath()
      ctx.roundRect(x-s*.5,y-s*.42,s,s*.84,[s*.08,s*.08,s*.4,s*.4])
      ctx.fill()
    }))
    ctx.restore()
    return
  }
  if(kind==='roll'){
    const {x,y}=pts[0]
    ctx.save()
    ctx.translate(x,y)
    ctx.rotate(live?op.turn:0)
    draw(35,76,61,248,204,-s/2,-s*.42,s,s*.84)
    ctx.restore()
    return
  }
  if(kind==='clear'){ctx.clearRect(0,0,500,500);return}
  if(kind==='snow'){
    if(!live){
      clearSnow()
      pts.forEach((p,i)=>snowStep(pts[i-1]||p,p,s))
    }
    snowLayer()
    return
  }
  if(!['lights','erase','ink'].includes(kind))return stamp(op)
  ctx.save()
  if(kind==='erase')ctx.globalCompositeOperation='destination-out'
  ctx.lineCap=ctx.lineJoin='round'
  ctx.strokeStyle='#151314'
  ctx.lineWidth=kind==='lights'?Math.max(2,s*.11):s
  ctx.beginPath()
  ctx.moveTo(pts[0].x-.01,pts[0].y)
  for(const p of pts)ctx.lineTo(p.x,p.y)
  ctx.stroke()
  if(kind==='lights'){
    let gap=0,n=0
    const bulb=Math.min(s,70)
    pts.forEach((p,i)=>{
      const a=pts[i-1]||p
      const d=Math.hypot(p.x-a.x,p.y-a.y)
      while(gap<=d){
        const x=a.x+(p.x-a.x)*gap/(d||1), y=a.y+(p.y-a.y)*gap/(d||1)
        ctx.save()
        ctx.translate(x,y);ctx.scale(bulb/28,bulb/28)
        ctx.shadowColor=['#ffef48','#ff7878','#ffffed'][n%3]
        ctx.shadowBlur=bulb*1.15
        if(n%3===0)star(-14,-5,28)
        else draw(n%3===1?'heart':'ball',-14,-5,28,26)
        ctx.restore()
        gap+=bulb*1.57;n++
      }
      gap-=d
    })
  }
  ctx.restore()
}
function previewStroke(){
  ctx.save()
  ctx.resetTransform()
  ctx.clearRect(0,0,canvas.width,canvas.height)
  ctx.drawImage(base.canvas,0,0)
  ctx.restore()
  const visible=active && (active.kind!=='lights'||active.pts.length>1)
  if(visible)paint(active,true)
  $('#empty').hidden=!!visible || histories.some(h=>h.length && h.at(-1).kind!=='clear')
}
function commit(){
  if(!active)queueDrawingSave();base.resetTransform()
  base.clearRect(0,0,canvas.width,canvas.height)
  base.drawImage(canvas,0,0)
  $('#undo').disabled=!log().length
}
let view={scale:2,left:0,top:0}
function clearSnow(){
  for(const g of [rim,fill]){
    g.resetTransform()
    g.clearRect(0,0,canvas.width,canvas.height)
    g.setTransform(ctx.getTransform())
  }
}
function fitCanvas(){
  finish()
  const w=innerWidth,h=innerHeight
  const ratio=Math.min(1000/Math.min(w,h),3000/Math.max(w,h))
  const width=Math.round(w*ratio),height=Math.round(h*ratio)
  let side=Math.min(width,height)
  // Keep artwork drawn near the edges visible after rotating the device.
  if(canvas.width!==width || canvas.height!==height){
    for(const list of histories){
      for(const op of list.slice(list.findLastIndex(o=>o.kind==='clear')+1)){
        for(const p of op.pts){
          const pad=op.size*.6
          side=Math.min(side,width*250/(Math.abs(p.x-250)+pad),height*250/(Math.abs(p.y-250)+pad))
        }
      }
    }
  }else side=view.scale*500
  for(const g of [ctx,base,rim,fill]){
    g.canvas.width=width
    g.canvas.height=height
  }
  view={scale:side/500,left:(canvas.width-side)/2,top:(canvas.height-side)/2}
  ctx.setTransform(view.scale,0,0,view.scale,view.left,view.top)
  rebuild()
}
function rebuild(){
  ctx.save()
  ctx.resetTransform()
  ctx.clearRect(0,0,canvas.width,canvas.height)
  ctx.restore()
  for(const h of histories){
    ctx.save()
    const last=h.findLastIndex(o=>o.kind==='clear')
    for(const op of h.slice(last+1))paint(op)
    ctx.restore()
  }
  commit();previewStroke()
}
function finish(){
  if(!active)return
  if(active.kind==='move'){
    if(active.moved)log().push(active)
    active=null;pointer=null
    rebuild()
    return
  }
  if(active.kind==='roll'){
    const list=histories[0]
    const balls=list.slice(list.findLastIndex(o=>o.kind==='clear')+1).filter(o=>o.kind==='roll'&&!o.deleted)
    const count=balls.length
    const p=active.pts[0]
    for(const ball of balls.reverse()){
      const q=ball.pts[0], height=(ball.size+active.size)*.37
      if(Math.abs(p.x-q.x)<ball.size*.3 && Math.abs(q.y-p.y-height)<height*.45){
        p.y=q.y-height
        break
      }
    }
    active.turn=0
    previewStroke()
    if(active.size<48)encourage('小小一顆也是開始。下次試著多滾一段路。')
    else if(!count)encourage('看，第一顆長大了！再滾一顆，疊在上面吧。')
    else if(count===1)encourage('一顆一顆，慢慢有了模樣。幫它加個表情吧！')
  }else if(active.kind==='face'){
    encourage('從一小團雪，到眼前的笑臉。每一步都是你堆出來的。')
  }
  if(active.kind!=='lights'||active.pts.length>1)log().push(active)
  active=null;pointer=null
  commit()
}
function position(e){
  const r=canvas.getBoundingClientRect()
  const dx=e.clientX-r.left,dy=e.clientY-r.top
  const x=(dx*canvas.width/r.width-view.left)/view.scale
  const y=(dy*canvas.height/r.height-view.top)/view.scale
  const brush=$('#brush')
  brush.style.left=dx+'px';brush.style.top=dy+'px'
  brush.style.width=(isRolling()?16:toolsList[tool][2])*view.scale*r.width/canvas.width+'px'
  brush.style.height=brush.style.width
  return {x,y}
}
function begin(p,id){
  encourage('')
  if(tool==='move'){
    const hit=pickObject(p)
    selectObject(hit)
    if(!hit)return
    active={kind:'move',pts:[],size:0,start:p,group:[{o:hit,before:hit.pts}]}
    pointer=id
    return
  }
  if(tool==='shovel')crunch(true)
  pointer=id
  active={kind:tool,size:toolsList[tool][2],pts:[p]}
  if(isRolling()){
    active={kind:'roll',size:16,turn:0,pts:[p]}
    crunch(true)
  }else if(tool==='snow'){
    clearSnow()
    snowStep(p,p,active.size);crunch(true)
  }
  previewStroke()
}
canvas.onpointerdown=e=>{
  if(e.button!==0 || !e.isPrimary || active)return
  canvas.setPointerCapture(e.pointerId)
  begin(position(e),e.pointerId)
}
canvas.onpointermove=e=>{
  if(!e.isPrimary)return
  const p=position(e)
  if(!active || pointer!==e.pointerId)return
  if(active.kind==='move'){
    const dx=p.x-active.start.x,dy=p.y-active.start.y
    active.moved=true
    for(const {o,before} of active.group)o.pts=before.map(q=>({x:q.x+dx,y:q.y+dy}))
    rebuild()
    return
  }
  const a=active.pts.at(-1), d=Math.hypot(p.x-a.x,p.y-a.y)
  if(d<.8)return
  if(active.kind==='roll'){
    active.turn+=(p.x-a.x)*2/active.size
    active.size=Math.min(255,active.size+d*.45)
    active.pts[0]=p
    crunch(false,d)
    previewStroke()
    return
  }
  if(tool==='shovel')crunch(false,d)
  if(tool==='snow'){snowStep(a,p,active.size);crunch(false,d)}
  active.pts.push(p)
  previewStroke()
}
canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=e=>{
  if(pointer===e.pointerId)finish()
}
window.addEventListener('blur',finish)
function hint(){
  const msg=isRolling()?'按住拖曳，滾得越遠，雪球越大。放開就能疊起來。':
    tool==='move'?'拖動雪球或裝飾，也可以從清單選取。':
    tool==='shovel'?'拖動鏟子挖出造型，調小尺寸能修細節。':
    tool==='carrot'?'把胡蘿蔔拖到臉上，放開插好鼻子。':
    tool==='snow'?'按住拖曳堆出雪塊，放開再堆下一層。':
    tool==='lights'?'按住拖曳掛燈，放開就收尾。':
    tool==='ink'?'自由畫上眼睛、樹枝或想加的小細節。':tool==='erase'?'按住拖曳，擦掉想修改的地方。':'在畫布上拖曳調整位置，放開就能貼上。'
  $(dressing?'#dressHint':'#hint').textContent=msg
}
function choose(k){
  finish()
  tool=k;selectObject(null)
  $('#rolling').hidden=k!=='snow'
  $('#controls > label').style.display=isRolling()||k==='move'?'none':'flex'
  $('#empty span').textContent=isRolling()?'按住拖曳，滾出第一顆雪球':dressing?'按住拖曳畫出燈串':'在畫布上開始創作'
  $('#size').value=toolsList[k][2]
  $('#amount').value=$('#size').value
  stage.dataset.tool=k
  stage.classList.toggle('rolling',isRolling())
  document.querySelectorAll('[data-choice]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.choice===k))
  hint()
}
$('#rolling').onclick=()=>{
  rolling=!rolling
  $('#rolling').textContent=rolling?'滾雪球模式・開':'滾雪球模式・關（自由堆雪）'
  $('#rolling').setAttribute('aria-pressed',rolling)
  choose('snow')
}
$('#size').oninput=e=>{toolsList[tool][2]=+e.target.value;$('#amount').value=e.target.value}
$('#undo').onclick=()=>{
  finish()
  encourage('')
  const op=log().pop()
  if(op?.kind==='move')for(const {o,before} of op.group)o.pts=before
  if(op?.kind==='edit')Object.assign(op.target,op.before);if(op?.saved)histories[1]=op.saved.concat(histories[1])
  selectObject(null)
  rebuild()
}
$('#reset').onclick=()=>{
  finish()
  encourage('')
  if($('#empty').hidden){
    const op={kind:'clear'}
    if(!dressing){op.saved=histories[1];histories[1]=[]}
    log().push(op);rebuild()
    selectObject(null)
  }
}
$('#fold').onclick=()=>{
  const folded=document.body.classList.toggle('folded')
  $('#fold').textContent=folded?'工具 ＋':'收起工具 −'
  $('#fold').setAttribute('aria-expanded',!folded)
}
function route(){
  finish()
  dressing=location.hash==='#christmas'
  document.body.classList.toggle('studio',location.hash!=='#gallery')
  $('#build').hidden=dressing
  $('#dress').hidden=!dressing
  $('#reset').textContent=dressing?'清除裝飾':'清空雪地'
  encourage('')
  document.querySelectorAll('nav a').forEach(a=>a.classList.toggle('active',a.hash===(dressing?'#christmas':'#home')))
  choose(dressing?'lights':'snow')
  fitCanvas()
  if(location.hash==='#gallery')$('#gallery').scrollIntoView()
  else window.scrollTo(0,0)
}
Promise.all([30,'gift',33,35,39,37,0,26,'heart','star','ball'].map(id=>{
  const image=images[id]=new Image()
  image.src=drawingSprites[id]
  return image.decode()
})).then(()=>{
  const clean=document.createElement('canvas')
  clean.width=clean.height=60
  const g=clean.getContext('2d')
  g.clip(new Path2D('M0 19 L18 13 L22 0 H60 V60 H0Z'))
  g.drawImage(images.star,0,0)
  images.cleanStar=clean
  const icons={move:'✥',erase:'◇',shovel:'<svg viewBox="0 0 40 40" height="32"><g transform="rotate(35 20 20)" stroke="#151515" stroke-width="3" stroke-linejoin="round"><path fill="#ffd648" d="M13 3H27L23 12H17Z"/><path d="M20 12V26"/><path fill="#c3c1b7" d="M10 22H30Q31 36 20 38Q9 36 10 22Z"/></g></svg>'}
  const homeTools=['snow','move','shovel','carrot','ink','face','bucket','erase']
  for(const k of [...homeTools,'lights','wrap','heart','hat']){
    const [label,img]=toolsList[k],home=homeTools.includes(k)
    const b=document.createElement('button')
    b.dataset.choice=k
    b.innerHTML=(home?(img!==null?art(img):'<span>'+icons[k]+'</span>'):'')+label
    b.onclick=()=>choose(k)
    $(home?'#parts':'#options').append(b)
  }
  restoreDrawing();choose('snow');rebuild()
  route()
  window.addEventListener('hashchange',route)
  window.addEventListener('resize',fitCanvas)
})


let noticeTimer
function notifyArtist(message){
  clearTimeout(noticeTimer)
  $('#notice').textContent=message
  noticeTimer=setTimeout(()=>$('#notice').textContent='',2600)
}
function cropDrawing(){
  finish()
  const {width:w,height:h}=canvas
  const pixels=base.getImageData(0,0,w,h).data
  let left=w,top=h,right=-1,bottom=-1
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    if(!pixels[4*(y*w+x)+3])continue
    left=Math.min(left,x);right=Math.max(right,x)
    top=Math.min(top,y);bottom=Math.max(bottom,y)
  }
  if(right<0)return notifyArtist('畫布還是空的，先堆一顆雪球吧！')
  const width=right-left+1,height=bottom-top+1
  const margin=Math.max(12,Math.ceil(Math.max(width,height)*.04))
  const png=document.createElement('canvas')
  png.artOrigin={x:view.left-left+margin,y:view.top-top+margin,scale:view.scale}
  png.width=width+margin*2
  png.height=height+margin*2
  png.getContext('2d').drawImage(base.canvas,left,top,width,height,margin,margin,width,height)
  return png
}
$('#download').onclick=()=>{
  const png=cropDrawing()
  if(!png)return
  png.toBlob(blob=>{
    if(!blob)return notifyArtist('無法產生圖片，請再試一次。')
    const link=document.createElement('a')
    link.href=URL.createObjectURL(blob)
    link.download='我的鐵桶雪人.png'
    document.body.append(link)
    link.click()
    link.remove()
    setTimeout(()=>URL.revokeObjectURL(link.href),60000)
  },'image/png')
}


