const $=s=>document.querySelector(s)
const url='https://store.line.me/stickershop/product/27190677/zh-Hant'
const modal=$('#modal'), panel=$('#panel')
const art=id=>'<img src="art/'+id+'.png" alt="">'
document.querySelectorAll('.store').forEach(a=>{
  a.href=url
  a.target='_blank'
  a.rel='noopener'
})
const buy=$('footer .store').outerHTML
for(let i=0;i<58;i++){
  const flake=new Image()
  flake.src='art/snow.png'
  flake.alt=''
  flake.style.cssText='width:'+(12+i%5*5)+'px;left:'+((i*37.3)%100)+'%;--rest:'+((i*61.7)%94)+'%;--speed:'+(10+i%13)+'s;--delay:-'+((i*13.17)%(10+i%13))+'s;--wind:'+(i%2?38:-38)+'px'
  $('#snow').append(flake)
}
document.querySelectorAll('.peek').forEach(btn=>{
  let i=0
  btn.onclick=()=>btn.innerHTML=art([3,1,18,0][i++%4])
})
let frame
function show(html){
  cancelAnimationFrame(frame)
  panel.innerHTML=html
  if(!modal.open) modal.showModal()
  modal.scrollTop=0
}
$('#close').onclick=()=>modal.close()
modal.onclose=()=>cancelAnimationFrame(frame)
function preview(i){
  show(art(i)+'<div><button aria-label="上一張">←</button>'+(i+1)+' / 40<button aria-label="下一張">→</button></div>'+buy)
  $('#panel div button').onclick=()=>preview((i+39)%40)
  $('#panel div button:last-child').onclick=()=>preview((i+1)%40)
}
for(let i=0;i<40;i++){
  const button=document.createElement('button')
  button.innerHTML=art(i)
  button.ariaLabel='貼圖 '+(i+1)
  button.onclick=()=>preview(i)
  $('#grid').append(button)
}
$('#more').onclick=e=>{
  e.target.textContent=$('#grid').classList.toggle('all')?'收起貼圖 ↑':'展開全部 40 張 ↓'
  if(!$('#grid').classList.contains('all'))$('#gallery').scrollIntoView()
}
function christmas(){
  const d=new Date()
  return d.getMonth()===11 && d.getDate()===25
}
document.querySelectorAll('.play').forEach(btn=>btn.onclick=()=>{
  show('<h2>聖誕接禮物</h2>'+art(26)+'<p>移動滑鼠、手指或按 ← → 控制雪人<br>20 秒內接住禮物，每個得 1 分。<br>'+(christmas()?'今天限定！接住金星得 3 分！':'12 月 25 日會出現三倍分數的金星！')+'</p><button class="pill start">準備好了！</button>')
  $('#panel button').onclick=game
})
function playerArt(){
  // Trim empty space before fitting the drawing into the catch area.
  const source=$('#stage canvas')
  const small=document.createElement('canvas')
  const scale=600/Math.max(source.width,source.height)
  const w=small.width=Math.round(source.width*scale)
  const h=small.height=Math.round(source.height*scale)
  const g=small.getContext('2d')
  g.drawImage(source,0,0,w,h)
  const pixels=g.getImageData(0,0,w,h).data
  let left=w,top=h,right=-1,bottom=-1
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    if(pixels[4*(y*w+x)+3]<35)continue
    left=Math.min(left,x);right=Math.max(right,x)
    top=Math.min(top,y);bottom=Math.max(bottom,y)
  }
  if(right<0)return 'art/0.png'
  const avatar=document.createElement('canvas')
  avatar.width=avatar.height=300
  const width=right-left+1,height=bottom-top+1
  const factor=292/Math.max(width,height)
  avatar.getContext('2d').drawImage(small,left,top,width,height,150-width*factor/2,296-height*factor,width*factor,height*factor)
  return avatar.toDataURL()
}
function game(){
  enableAudio()
  const avatar=playerArt()
  const special=christmas()
  show('<h2>聖誕接禮物</h2><div id="score"></div><section id="field" tabindex="0"><img id="player" alt="雪人"></section>')
  const field=$('#field'), player=$('#player')
  player.src=avatar
  let x=50,points=0,next=0,last=performance.now(),start=last
  const drops=[], keys=new Set()
  function move(value){
    x=Math.min(86.5,Math.max(13.5,value))
    player.style.left=x-13.5+'%'
  }
  move(x)
  field.focus()
  field.onkeydown=e=>keys.add(e.key)
  field.onkeyup=e=>keys.delete(e.key)
  field.onblur=()=>keys.clear()
  field.onpointermove=field.onpointerdown=e=>{
    const r=field.getBoundingClientRect()
    move((e.clientX-r.left)*100/r.width)
  }
  function tick(now){
    if(!modal.open)return
    const t=(now-start)/1000
    if(t>=20){
      show('<h2>你得了 '+points+' 分！</h2>'+art(points>=15?20:16)+'<p>喜歡鐵桶雪人嗎？帶他去 LINE 聊天吧！</p>'+buy+'<br><button id="again">再玩一次 ↻</button>　<button id="browse">看全部貼圖 →</button>')
      $('#again').onclick=game
      $('#browse').onclick=()=>{modal.close();$('#grid').classList.add('all');$('#more').textContent='收起貼圖 ↑';location.hash='gallery';$('#gallery').scrollIntoView()}
      return
    }
    move(x+(keys.has('ArrowRight')-keys.has('ArrowLeft'))*Math.min(now-last,50)*.09)
    last=now
    if(t>=next && t<18.8){
      const star=special && drops.length%4===0
      const el=new Image(),pos=7+86*Math.random()
      el.src=star?'art/star.png':'art/gift.png'
      el.style.left=pos-6+'%'
      field.append(el)
      drops.push({pos,el,time:t,value:star?3:1})
      next=t+.8-t*.016
    }
    for(const d of drops){
      if(!d.el.isConnected)continue
      const y=(t-d.time)*(53+t*1.6)-12
      d.el.style.top=y+'%'
      const bottom=field.clientHeight*(1-y/100)-d.el.offsetHeight
      if(bottom<player.offsetHeight*.76 && bottom>0 && Math.abs(x-d.pos)<15){
        d.el.remove()
        points+=d.value
        giftChime(d.value===3)
        player.animate([{scale:'1.15'},{scale:'1'}],180)
      }else if(y>100)d.el.remove()
    }
    $('#score').textContent='剩下 '+Math.ceil(20-t)+' 秒　｜　'+points+' 分'
    frame=requestAnimationFrame(tick)
  }
  frame=requestAnimationFrame(tick)
}


