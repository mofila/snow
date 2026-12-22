// Visible bounds of the 40 original 370 × 320 sticker drawings.
const stickerBounds=[
 [36,28,316,268],[72,48,340,296],[32,24,312,268],[60,32,324,280],[92,24,296,304],
 [28,24,328,300],[24,28,284,300],[72,32,288,284],[44,32,284,292],[84,20,328,292],
 [52,48,276,292],[52,72,332,280],[88,24,276,292],[100,24,300,296],[136,28,236,296],
 [12,12,356,308],[92,24,292,300],[88,24,328,304],[52,12,348,304],[12,12,356,304],
 [20,20,352,304],[116,24,260,276],[96,60,296,280],[12,12,356,304],[12,12,328,296],
 [24,16,352,300],[28,20,352,292],[84,24,288,304],[52,56,328,284],[100,24,292,292],
 [36,24,324,284],[44,24,288,304],[72,52,316,288],[104,44,288,268],[116,48,244,260],
 [84,68,316,256],[72,76,248,188],[96,60,304,280],[80,44,288,292],[68,64,284,204]
]

function stickerShower(room,onHit,onThrow){
  const layer=document.createElement('div')
  layer.id='stickers'
  layer.setAttribute('aria-hidden','true')
  room.insertBefore(layer,$('#friend'))
  const bodies=[]
  const hint=document.createElement('div')
  hint.id='dropHint'
  hint.setAttribute('role','status')
  hint.hidden=true
  hint.textContent='專注越久，降落的可愛夥伴越多。'
  room.append(hint)
  let hintTimer,held=null,hero=null,depth=0,previousMs=0,restDepth=null
  const bank=$('#driftSnow'),pen=bank.getContext('2d'),cuts=new Float32Array(121)
  const shovel=$('#dig')
  let grabbing=null,paintFrame=0
  function ground(x){
    const i=Math.max(0,Math.min(119.99,x*120/(w||1)))
    const k=Math.floor(i)
    return floor+cuts[k]*(1-i+k)+cuts[k+1]*(i-k)+Math.sin(x/75)*2+Math.sin(x/23)*1.4
  }
  function paintBank(){
    paintFrame=0
    if(room.hidden)return
    const height=room.clientHeight
    pen.clearRect(0,0,w,height)
    pen.beginPath()
    for(let i=0;i<=120;i++){
      const x=w*i/120
      pen.lineTo(x,ground(x))
    }
    pen.strokeStyle='#171616';pen.lineWidth=5;pen.lineJoin='round';pen.stroke()
    pen.lineTo(w,height);pen.lineTo(0,height);pen.closePath()
    pen.fillStyle='white';pen.fill()
  }
  function snowLevel(){
    if(room.hidden)return
    room.style.setProperty('--bankHeight',(8+depth*14)+'%')
    floor=room.clientHeight*(.92-depth*.14)-4
    if(!paintFrame)paintFrame=requestAnimationFrame(paintBank)
    wake()
  }
  function rest(fraction){
    if(restDepth===null)restDepth=depth
    depth=restDepth*(1-fraction)
    if(fraction>=1)cuts.fill(0)
    else for(let i=0;i<cuts.length;i++)cuts[i]=Math.min(cuts[i],(1-fraction)*room.clientHeight*.16)
    snowLevel()
  }
  function puff(x,y,dir){
    for(let n=0;n<5;n++){
      const flake=new Image()
      flake.src='art/ball.png';flake.className='spray';flake.alt=''
      flake.style.left=x+'px';flake.style.top=y+'px'
      flake.style.width=6+Math.random()*10+'px'
      room.append(flake)
      const dx=dir*(20+Math.random()*70)
      const anim=flake.animate([{transform:'translate(0,0)'},{transform:'translate('+dx/2+'px,-'+(20+Math.random()*55)+'px)',offset:.48},{transform:'translate('+dx+'px,16px)',opacity:0}],450+Math.random()*210)
      anim.onfinish=()=>flake.remove()
    }
  }
  function dig(x,y,dir,helper=false){
    const top=ground(x)
    if(y<top-30)return
    const maxCut=helper?depth*room.clientHeight*.14:room.clientHeight*.97-floor
    for(let i=0;i<cuts.length;i++){
      const weight=Math.max(0,1-((i*w/120-x)/48)**2)
      if(cuts[i]<maxCut)cuts[i]=Math.min(maxCut,cuts[i]+weight*(helper?4:10))
    }
    snowLevel();puff(x,top,dir)
    if(!helper)crunch(false,12)
  }
  shovel.onpointerdown=e=>{
    if(grabbing||e.button!==0)return
    enableAudio()
    shovel.setPointerCapture(e.pointerId)
    grabbing={id:e.pointerId,x:e.clientX,time:-100}
    shovel.classList.add('digging')
    shovel.onpointermove(e)
  }
  shovel.onpointermove=e=>{
    if(grabbing?.id!==e.pointerId)return
    const x=e.clientX,y=e.clientY
    shovel.style.left=x+'px';shovel.style.top=y+'px'
    if(performance.now()-grabbing.time>45){
      dig(x,y+24,x>=grabbing.x?1:-1)
      grabbing.time=performance.now();grabbing.x=x
    }
  }
  function release(){
    grabbing=null;shovel.classList.remove('digging')
    shovel.style.left=shovel.style.top=''
  }
  shovel.onpointerup=shovel.onpointercancel=shovel.onlostpointercapture=release

  const launch=document.createElement('button')
  launch.id='launchSnow'
  launch.innerHTML='<img src="art/35.png" alt=""><span>砸雪球</span>'
  launch.title='點一下丟向雪人，或拖到目標再放手'
  launch.setAttribute('aria-label',launch.title)
  const path=document.createElement('canvas')
  path.id='snowAim'
  room.append(path,launch)
  let aim=null
  const shots=new Set()
  function target(){
    const r=$('#friend').getBoundingClientRect()
    return {x:r.left+r.width/2,y:r.bottom-(hero?.height||r.height)*.48}
  }
  function at(start,end,t){
    const arc=Math.min(room.clientHeight*.29,55+Math.abs(start.x-end.x)*.16)
    return {x:start.x+(end.x-start.x)*t,y:start.y+(end.y-start.y)*t-4*arc*t*(1-t)}
  }
  function fire(end){
    enableAudio()
    const start=origin()
    const el=new Image()
    el.src='art/35.png';el.className='flyingSnow';el.alt=''
    room.append(el);shots.add(el)
    const begin=performance.now()
    const duration=350+Math.abs(start.x-(end||target()).x)*.28
    let prev=0
    function fly(now){
      if(!shots.has(el))return
      const dest=end||target()
      const progress=Math.min(1,(now-begin)/duration)
      const center=target()
      const n=Math.max(1,Math.ceil((progress-prev)*(w+room.clientHeight)/10))
      for(let i=1;i<=n;i++){
        const t=prev+(progress-prev)*i/n
        const {x,y}=at(start,dest,t)
        const dir=Math.sign(dest.x-start.x)||1
        el.style.transform='translate('+x+'px,'+y+'px) translate(-50%,-50%) rotate('+dir*t*400+'deg)'
        const friendHit=hero&&Math.hypot((x-center.x)/(hero.width*.42+12),(y-center.y)/(hero.height*.47+12))<1
        const hit=bodies.find(b=>b!==held?.b&&Math.hypot(x-b.x,y-b.y)<b.r+12)
        if(friendHit||hit||y>=ground(x)-9||t>=1){
          if(friendHit){
            hitFriend()
          }
          else{
            if(hit){
              hit.vx=dir*390;hit.vy=-330;hit.spin=dir*8
              wake()
            }
            stickerPop(420,false)
          }
          puff(x,y,1);puff(x,y,-1)
          el.remove();shots.delete(el)
          return
        }
      }
      prev=progress
      requestAnimationFrame(fly)
    }
    requestAnimationFrame(fly)
  }
  function origin(){
    const rect=launch.getBoundingClientRect()
    const x=rect.left+rect.width/2
    return {x,y:Math.min(rect.top+20,ground(x)-24)}
  }
  function cancelAim(){
    aim=null;path.hidden=true
    launch.classList.remove('aiming')
  }
  cancelAim()
  launch.onpointerdown=e=>{
    if(e.button!==0||!e.isPrimary)return
    launch.setPointerCapture(e.pointerId)
    aim={id:e.pointerId,x:e.clientX,y:e.clientY}
    launch.classList.add('aiming')
    path.width=w;path.height=room.clientHeight
  }
  launch.onpointermove=e=>{
    if(aim?.id!==e.pointerId)return
    if(Math.hypot(e.clientX-aim.x,e.clientY-aim.y)<10){path.hidden=true;aim.end=null;return}
    path.hidden=false
    const g=path.getContext('2d'),start=origin()
    const end=aim.end={x:e.clientX,y:Math.min(e.clientY,ground(e.clientX)-10)}
    g.clearRect(0,0,path.width,path.height)
    g.fillStyle='#fff';g.strokeStyle='#283944';g.lineWidth=2
    for(let i=1;i<=16;i++){
      const p=at(start,end,i/16)
      g.beginPath();g.arc(p.x,p.y,i===16?15:3,0,Math.PI*2)
      if(i!==16)g.fill()
      g.stroke()
    }
  }
  launch.onpointerup=e=>{
    if(aim?.id!==e.pointerId)return
    fire(aim.end);cancelAim()
  }
  launch.onpointercancel=launch.onlostpointercapture=cancelAim
  launch.onclick=e=>{if(e.detail===0)fire()}

  function follow(x,width,height,vx){
    hero={x,width,height,vx}
    if(!frame&&bodies.some(b=>Math.abs(b.x-x)<width/2+b.r+3))wake()
  }
  function bumpFriend(b){
    if(!hero||held?.b===b)return
    const {x,width,height,vx}=hero
    const r=Math.min(width*.41,height*.44)
    const baseY=ground(x);const cy=Math.max(baseY-height+r,Math.min(baseY-r,b.y))
    const dx=b.x-x,dy=b.y-cy,d=Math.hypot(dx,dy)
    if(d>=r+b.r)return
    const nx=d?dx/d:1,ny=d?dy/d:0
    const impact=(vx-b.vx)*nx-b.vy*ny
    b.x+=nx*(r+b.r-d)
    b.y+=ny*(r+b.r-d)
    if(impact>0){
      b.vx+=nx*impact*1.55
      b.vy+=ny*impact*1.55
      if(Math.abs(nx)>.7&&b.y>baseY-b.foot-4)b.vy=Math.min(b.vy,-110)
      b.spin+=nx*1.8
      stickerPop(impact,true)
    }
    if(b.x<b.half||b.x>w-b.half){
      b.vy=-Math.sqrt(2.6*floor*(height+radius))
      b.y-=3
    }
  }
  const dt=1/120
  let w=0,floor=0,radius=0,lastId=-1,next=6000,playing=false
  let frame=0,last=0,carry=0,quiet=0
  function size(b){
    const [l,t,r,bottom]=stickerBounds[b.id]
    const scale=2*radius/Math.max(r-l,bottom-t)
    const s=b.el.style
    s.width=370*scale+'px'
    s.height=320*scale+'px'
    s.left=-(l+r)*scale/2+'px'
    s.top=-(t+bottom)*scale/2+'px'
    s.transformOrigin=(l+r)*scale/2+'px '+(t+bottom)*scale/2+'px'
    b.foot=(bottom-t)*scale/2
    b.half=(r-l)*scale/2
    b.r=(b.foot+b.half)*.5
  }
  function resize(){
    if(room.hidden)return
    const oldW=w,oldFloor=floor
    w=room.clientWidth;bank.width=w*2;bank.height=room.clientHeight*2;pen.scale(2,2);snowLevel()
    floor=room.clientHeight*(.92-depth*.14)-4
    radius=Math.max(22,Math.min(w*.071,room.clientHeight*.059,53))
    for(const b of bodies){
      b.x*=w/oldW
      b.y*=floor/oldFloor
      size(b)
      walls(b)
    }
    draw()
    wake()
  }
  function draggable(b){
    const el=b.el
    el.draggable=false
    el.onpointerdown=e=>{
      if(held||e.button!==0||!e.isPrimary)return
      e.preventDefault()
      enableAudio()
      el.setPointerCapture(e.pointerId)
      held={b,id:e.pointerId,dx:e.clientX-b.x,dy:e.clientY-b.y,samples:[[performance.now(),b.x,b.y]]}
      el.classList.add('caught')
      b.vx=b.vy=b.spin=0
      wake()
    }
    function sample(e){
      const {dx,dy,samples}=held
      const t=performance.now()
      b.x=Math.max(b.half,Math.min(w-b.half,e.clientX-dx))
      b.y=Math.max(b.foot,Math.min(ground(b.x)-b.foot,e.clientY-dy))
      if(t-samples.at(-1)[0]>110&&e.type==='pointerup')samples.length=0
      samples.push([t,b.x,b.y])
      while(samples.length>2&&samples[1][0]<t-90)samples.shift()
      const [when,x,y]=samples[0],ms=Math.max(12,t-when)
      const scale=1000/ms
      const cap=Math.min(1,1750/(Math.hypot(b.x-x,b.y-y)*scale||1))
      b.vx=(b.x-x)*scale*cap
      b.vy=(b.y-y)*scale*cap
      draw()
    }
    el.onpointermove=e=>{
      if(held?.b===b&&held.id===e.pointerId)sample(e)
    }
    el.onpointerup=el.onpointercancel=el.onlostpointercapture=e=>{
      if(held?.b!==b||held.id!==e.pointerId)return
      if(e.type==='pointerup')sample(e)
      else b.vx=b.vy=0
      held=null
      b.spin=b.vx*.009
      el.classList.remove('caught')
      wake()
    }
  }
  function drop(){
    if(!w)resize()
    let id=Math.floor(Math.random()*(lastId<0?40:39))
    if(lastId>=0&&id>=lastId)id++
    lastId=id
    const el=new Image()
    el.alt='';el.src='art/'+id+'.png'
    layer.append(el)
    const limit=Math.max(14,Math.floor(w/radius*1.3))
    if(bodies.length>=limit)bodies.splice(bodies[0]===held?.b?1:0,1)[0].el.remove()
    // Often aim near an existing sticker, leaving room for glancing impacts.
    const target=bodies.length && Math.random()<.72?bodies[Math.floor(Math.random()*bodies.length)]:null
    const x=target?target.x+(Math.random()-.5)*radius*1.6:
      w*(Math.random()<.5?.09+Math.random()*.26:.65+Math.random()*.26)
    const b={el,id,x:Math.max(radius,Math.min(w-radius,x)),y:-radius-5,
      vx:(Math.random()-.5)*(target?16:48),vy:0,angle:0,spin:(Math.random()-.5)*1.5}
    size(b);bodies.push(b);draggable(b)
    draw();wake()
  }
  function walls(b){
    if(b.y>=b.foot)b.entered=true
    if(b.entered&&b.y<b.foot){b.y=b.foot;b.vy=Math.abs(b.vy)*.55}
    if(b.x<b.half){b.x=b.half;b.vx=Math.abs(b.vx)*.54}
    if(b.x>w-b.half){b.x=w-b.half;b.vx=-Math.abs(b.vx)*.54}
    const bottom=ground(b.x)-b.foot;if(b.y>=bottom){
      if(b.vy>180)stickerPop(b.vy*.45)
      b.y=bottom
      b.vy=b.vy>40?-b.vy*.37:Math.min(0,b.vy)
      b.vx*=.96
      b.spin=b.vx/radius*.65
    }
  }
  function collide(a,b){
    const dx=b.x-a.x,dy=b.y-a.y
    const d=Math.hypot(dx,dy),overlap=a.r+b.r-d
    if(overlap<=0)return
    const nx=d?dx/d:1,ny=d?dy/d:0
    const ma=held?.b===a?0:1,mb=held?.b===b?0:1
    const shift=overlap/(ma+mb)
    a.x-=shift*nx*ma;a.y-=shift*ny*ma
    b.x+=shift*nx*mb;b.y+=shift*ny*mb
    const speed=(b.vx-a.vx)*nx+(b.vy-a.vy)*ny
    if(speed>=0)return
    stickerPop(-speed)
    const impulse=-speed*(speed<-65?1.56:1)/(ma+mb)
    a.vx-=impulse*nx*ma;a.vy-=impulse*ny*ma
    b.vx+=impulse*nx*mb;b.vy+=impulse*ny*mb
    a.spin-=nx*impulse*.008*ma;b.spin+=nx*impulse*.008*mb
  }
  function step(){
    for(const b of bodies){
      if(held?.b===b)continue
      b.vy+=floor*1.18*dt
      b.x+=b.vx*dt;b.y+=b.vy*dt
      b.angle+=b.spin*dt
      b.spin+=(-12*b.angle-4*b.spin)*dt
    }
    for(let pass=0;pass<5;pass++){
      for(let i=0;i<bodies.length;i++){
        for(let j=0;j<i;j++)collide(bodies[i],bodies[j])
      }
      for(const b of bodies)if(held?.b!==b){bumpFriend(b);walls(b)}
    }
  }
  function draw(){
    for(const b of bodies)b.el.style.transform='translate3d('+b.x+'px,'+b.y+'px,0) rotate('+b.angle+'rad)'
  }
  function tick(now){
    frame=0
    if(held&&performance.now()-held.samples.at(-1)[0]>110)held.b.vx=held.b.vy=0
    carry+=last?Math.min(.08,(now-last)/1000):0
    last=now
    while(carry>=dt){step();carry-=dt}
    draw()
    quiet=bodies.every(b=>Math.abs(b.vx)+Math.abs(b.vy)<6&&Math.abs(b.spin)<.03)?quiet+1:0
    if(held||quiet<30)frame=requestAnimationFrame(tick)
  }
  function wake(){
    quiet=0
    if(playing&&!frame&&bodies.length){last=0;frame=requestAnimationFrame(tick)}
  }
  let heat=0,cooling,volleyUntil=0
  const replies=new Map(),pending=new Set()
  function displayMood(){
    const level=heat>=6?3:heat>=4?2:heat>=2?1:0
    room.dataset.anger=level
    return level
  }
  function cool(){
    heat=Math.max(0,heat-1)
    displayMood()
    if(heat)cooling=setTimeout(cool,5000)
  }
  function hitFriend(){
    if(room.classList.contains('asleep')){onHit(0);return}
    heat=Math.min(6,heat+1)
    clearTimeout(cooling)
    cooling=setTimeout(cool,12000)
    const level=displayMood()
    onHit(level)
    if(performance.now()<volleyUntil||Math.random()>=[.35,.5,.65,.8,.9,1][heat-1])return
    const count=Math.max(1,level)
    volleyUntil=performance.now()+1750+(count-1)*650
    const left=Math.random()<.5
    retaliate(level,0,left)
    for(let i=1;i<count;i++){
      const timer=setTimeout(()=>{
        pending.delete(timer)
        retaliate(level,i,i%2?!left:left)
      },1200+(i-1)*650)
      pending.add(timer)
    }
  }
  function retaliate(level,index,left){
    const fx=document.createElement('canvas')
    fx.className='snowReply'
    fx.setAttribute('aria-hidden','true')
    room.append(fx)
    const windup=index?450:1200
    const g=fx.getContext('2d'),start=performance.now()
    const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
    const side=left?.19:.81,altitude=index===2?.68:.29+Math.random()*.16
    const flakes=Array.from({length:32},(_,i)=>{
      const angle=i*2.4,d=i<14?.62+Math.random()*.24:1.12+Math.random()*.65
      return {x:Math.cos(angle)*d,y:Math.sin(angle)*d,r:i<14?.23+Math.random()*.25:.035+Math.random()*.09}
    })
    let from,impact=false,beat=-1
    fx.hidden=false
    room.classList.add('returning')
    function animate(now){
      const t=now-start,w=innerWidth,h=innerHeight
      const ratio=Math.min(devicePixelRatio,1,1440/Math.max(w,h))
      if(fx.width!==Math.round(w*ratio)||fx.height!==Math.round(h*ratio)){
        fx.width=Math.round(w*ratio);fx.height=Math.round(h*ratio)
      }
      g.setTransform(ratio,0,0,ratio,0,0)
      g.clearRect(0,0,w,h)
      const x=w*side,y=h*altitude,r=Math.min(w*.16,h*.15,120)
      const c=target(),s=Math.min(42,hero.height*.32)
      if(t<windup){
        const p=t/windup,cycle=p*6*Math.PI
        const bx=c.x+Math.sin(cycle)*s*.17,by=c.y+s*(.62-.5*p)
        if(beat!==Math.floor(p*3)){beat=Math.floor(p*3);crunch(true)}
        const size=s*(.25+.75*p)
        g.drawImage(images.ball,bx-size/2,by-size/2,size,size)
        for(const sign of [-1,1]){
          const hand=s*.45
          g.drawImage(images.ball,bx+sign*size*.52-hand/2,by+sign*Math.sin(cycle)*hand*.45-hand/2,hand,hand)
        }
      }else if(t<windup+540){
        if(!from){from=c;if(!index)onThrow(level)}
        const p=(t-windup)/540,k=p/(2.5-1.5*p)
        const size=s+(r*2-s)*k
        const bx=from.x+(x-from.x)*k,by=from.y+(y-from.y)*k-Math.sin(Math.PI*p)*h*.12
        if(!reduced)g.drawImage(images.ball,bx-size/2,by-size/2,size,size)
      }else{
        if(!impact){
          impact=true
          if(index===Math.max(1,level)-1&&!pending.size)room.classList.remove('returning')
          stickerPop(780,false);crunch(true)
        }
        const age=t-windup-540,m=Math.max(0,(age-3000)/3000)
        if(m>=1){fx.remove();replies.delete(fx);return}
        const spread=reduced?1:Math.min(1,age/130)
        g.save()
        g.translate(x,y+r*.42*m)
        g.scale(r,r)
        g.globalAlpha=1-m*m
        g.beginPath()
        function blob(a,b,size){
          g.moveTo(a+size,b);g.arc(a,b,size,0,Math.PI*2)
        }
        blob(0,0,.88*(1-m))
        for(const f of flakes)blob(f.x*spread,f.y*spread+f.r*m,f.r*(1-m))
        for(const [a,b] of [[-.46,.61],[.06,.73],[.48,.55]]){
          const length=(.25+m*1.3)*(1+a*.6)
          const width=.095*(1-m)
          g.moveTo(a+width,b*(1-m))
          g.roundRect(a-width,b*(1-m),width*2,length,width)
          blob(a,b*(1-m)+length,.12*(1-m))
        }
        g.shadowColor='#45758b88';g.shadowBlur=9;g.shadowOffsetY=4
        const ice=g.createLinearGradient(0,-1,0,1.3)
        ice.addColorStop(0,'white');ice.addColorStop(.65,'#f8fdff');ice.addColorStop(1,'#bce5fa')
        g.fillStyle=ice;g.fill();g.restore()
      }
      replies.set(fx,requestAnimationFrame(animate))
    }
    replies.set(fx,requestAnimationFrame(animate))
  }
  function stop(){
    for(const [canvas,id] of replies){cancelAnimationFrame(id);canvas.remove()}
    replies.clear()
    for(const timer of pending)clearTimeout(timer)
    pending.clear();volleyUntil=0
    room.classList.remove('returning')
    cancelAim()
    for(const el of shots)el.remove()
    shots.clear()
    held?.b.el.classList.remove('caught')
    held=null
    hint.hidden=true
    cancelAnimationFrame(frame);frame=0;playing=false
  }
  function update(ms,run,completed){
    if(run){
      restDepth=null
      depth=1-(1-depth)*Math.exp(-Math.max(0,ms-previousMs)/1080000)
      previousMs=ms
      snowLevel()
    }
    if(run&&ms>=next){
      if(next===6000&&ms<11000){
        hint.hidden=false
        hintTimer=setTimeout(()=>hint.hidden=true,5000)
      }
      // Avoid a burst of hundreds of objects after a suspended browser tab.
      const count=Math.floor((ms-next)/180000)+1
      next+=count*180000
      for(let i=0;i<Math.min(count,32);i++){
        drop()
        if(count>1){
          const b=bodies.at(-1)
          b.x=radius+(w-2*radius)*((i*.618+.15)%1)
          b.y=ground(b.x)-b.foot
        }
      }
    }
    if(!playing&&!room.hidden){playing=true;wake()}
  }
  function reset(){
    stop();bodies.length=0;layer.replaceChildren()
    clearTimeout(hintTimer)
    next=6000;carry=0;previousMs=0
    release();rest(1);restDepth=null
  }
  window.addEventListener('resize',resize)
  function soothe(){
    heat=Math.max(0,heat-1)
    displayMood()
    return heat
  }
  return {update,reset,resize,stop,follow,rest,ground,dig,release,puff,soothe}
}


