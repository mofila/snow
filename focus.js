(()=>{
  const room=$('#focusRoom'), friend=$('#friend'), ball=$('#toss')
  const hitLines=['哎呀！別砸我啦！|○)) ꒪꒫꒪ )','等等！我的鐵桶呢？|Σ(°ロ°)','噗！雪跑進桶子裡了！|Σ(°△°)']
  const protests=[hitLines,
    ['怎麼又是我啦！|( •́︿•̀ )','再惹我就拿雪球砸你喔！|(ง •̀_•́)ง ○'],
    ['哼！我的鐵桶都要冒煙了！|(ꐦ •̀皿•́)','我真的要生氣了喔！|( •̀ ³ •́ )'],
    ['氣噗噗！雪戰開始！|(ง •̀皿•́)ง','連我的胡蘿蔔都生氣了！|(╬ Ò﹏Ó)']]
  const comebacks=[
    ['嘿嘿，看我的！|(っ˙ᗜ˙)っ︵○','換我啦，接招！|(っ•̀ω•́)っ︵○'],
    ['嘿嘿，你先站著別動。|( ˶ｰ̀֊ｰ́ )੭ ○','吃我一記雪球攻擊！|(っ•̀ω•́)っ︵○'],
    ['雪球二連發！|(っ˙ᗜ˙)っ︵○︵○','再送你一顆！|(ง •̀ᴗ•́)ง︵○︵○'],
    ['鐵桶雪人，三連發！|(ง •̀ᴗ•́)ง︵○︵○︵○','看我的暴風雪！|(っ•̀ω•́)っ︵○︵○︵○']]
  let mood=0
  const drops=stickerShower(room,level=>{mood=level;poke(true)},level=>talk(comebacks[level]))
  let lastPoke=-Infinity
  const bubble=document.createElement('div')
  bubble.id='buddyTalk'
  bubble.setAttribute('role','status')
  bubble.hidden=true
  room.append(bubble)
  const daily=['今天也要元氣滿滿！|(๑•̀ㅂ•́)و✧','我只是圓，不是胖！|( •̀ ³ •́ )','有事嗎？我的朋友。|( ͡° ͜ʖ ͡°)','好熱……我要融化了啦！|_(:3」∠)_']
  const focusLines=['小小的努力，也能滾成大大的雪球。|○ → ◯ → ⛄','慢慢來，我會一直陪著你。|(っ˘ω˘ς )','今天的你，也比昨天厲害一點點！|٩(ˊᗜˋ*)و','一起把努力滾大吧！|(っ•̀ω•́)っ ○ ◯ ⛄']
  const restLines=['累了就休息，雪球又不會跑掉。|○˖°','今天也辛苦啦，給你一個冰冰的抱抱！|(つ´∀｀)つ','換我鏟雪，你歇一歇！|٩(ˊᗜˋ*)و']
  const playingLines=['搓一顆圓滾滾的雪球！|( ˶•̀ᴗ•́˶)っ○','接好囉！|(っ˙ᗜ˙)っ︵○','抱緊我的小雪球。|(づ｡◕‿‿◕｡)づ○']
  let lastLine='',lastPlay=-Infinity
  let talkFrame,hideTimer
  function silence(){
    cancelAnimationFrame(talkFrame)
    clearTimeout(hideTimer)
    bubble.hidden=true
  }
  function trackHead(){
    const r=friend.getBoundingClientRect()
    const mid=r.left+r.width/2
    const head=r.bottom-r.height*Math.min(1,friend.naturalHeight/friend.naturalWidth||1)
    const left=Math.max(8,Math.min(mid-bubble.offsetWidth/2,innerWidth-bubble.offsetWidth-8))
    bubble.style.left=left+'px'
    bubble.style.top=Math.max(6,head-bubble.offsetHeight-12)+'px'
    bubble.style.setProperty('--tip',(mid-left)+'px')
    talkFrame=requestAnimationFrame(trackHead)
  }
  function talk(pool=resting?restLines:!running?daily:focusLines,icon){
    const anger=protests.indexOf(pool)
    const sticker=icon??(anger>=0?[2,17,4,8][anger]:comebacks.includes(pool)?5:
      pool===daily?0:pool===focusLines?22:pool===restLines?30:pool===happy?16:pool===cuddles?0:18)
    silence()
    const lines=pool.filter(line=>line!==lastLine)
    lastLine=lines[Math.floor(Math.random()*lines.length)]||pool[0]
    const [words,face]=lastLine.split('|')
    const copy=document.createElement('span')
    copy.textContent=words
    const expression=document.createElement('strong')
    expression.textContent=face||'Σ(°ロ°)'
    copy.append(expression)
    bubble.replaceChildren(copy)
    const avatar=new Image()
    avatar.src='art/'+sticker+'.png'
    avatar.alt=''
    bubble.prepend(avatar)
    bubble.hidden=false
    trackHead()
    hideTimer=setTimeout(silence,3500)
  }
  friend.tabIndex=0
  friend.draggable=false
  friend.title='戳一下，或在頭上左右摸摸我！'
  friend.setAttribute('role','button')
  friend.setAttribute('aria-label','戳戳你的雪人')
  function poke(hit=false){
    if(asleep){
      wakeBuddy()
      enableAudio();stickerPop(850,true)
      talk(hit?['哇！誰把雪丟進我的夢裡！','好冰！我醒了啦！']:['哇啊！我才剛睡著耶！','咦？！我睡了多久？','嚇我一跳！我醒了！'])
      if(!matchMedia('(prefers-reduced-motion: reduce)').matches)
        friend.animate([{translate:'0 0'},{translate:'0 -48px',rotate:'-12deg',offset:.24},{translate:'0 0',scale:'1.12 .86',offset:.68},{scale:'1'}],570)
      lastPoke=performance.now()
      return
    }
    petStart=0;stopPurr()
    if(performance.now()-lastPoke<450){
      if(hit)talk(protests[mood])
      return
    }
    lastPoke=performance.now()
    enableAudio()
    stickerPop(320,true)
    talk(hit?protests[mood]:undefined)
    if(matchMedia('(prefers-reduced-motion: reduce)').matches){
      friend.animate([{filter:'none'},{filter:'drop-shadow(0 0 12px gold)'},{filter:'none'}],480)
      return
    }
    const jump=Math.min(62,friend.offsetHeight*.36)
    const r=friend.getBoundingClientRect()
    for(const dir of [-1,1])drops.puff(r.left+r.width*(.5+dir*.24),r.bottom-r.height*.3,dir)
    const frames=[
      {translate:'0 0',scale:'1',rotate:'0deg'},
      {translate:'0 0',scale:'1.1 .84',offset:.15},
      {translate:'0 -'+jump+'px',scale:'.96 1.06',rotate:Math.random()<.5?'9deg':'-9deg',offset:.48},
      {translate:'0 0',scale:'1.09 .9',rotate:'0deg',offset:.82},
      {translate:'0 0',scale:'1',rotate:'0deg'}
    ]
    for(const item of resting?[friend,spade]:[friend]){
      item.animate(frames,{duration:490,easing:'ease-in-out'})
    }
  }
  let press,stroke,holdUntil=0,lastPet=-Infinity,headY=.32
  const cuddles=['唔……好舒服喔。|(っ˘ω˘ς )','再摸一下嘛～|(｡•́︿•̀｡)','好啦，氣消一點了！|( ˶ᵔ ᵕ ᵔ˶ )','你的手好暖，我快融化了！|(⁄ ⁄•⁄ω⁄•⁄ ⁄)']
  const happy=['不氣了，抱抱你！|(つ´∀｀)つ','雖然我是雪人，但我的心是暖的。|꒰ ˶ᵔ ᵕ ᵔ˶ ꒱♡','嘿嘿，最喜歡你了！|(˶˃ ᵕ ˂˶)','再摸一下嘛～|(｡•́︿•̀｡)','你的手好暖，我快融化了！|(⁄ ⁄•⁄ω⁄•⁄ ⁄)']
  function setBuddy(png){
    const origin=png.artOrigin
    const ops=histories[0].slice(histories[0].findLastIndex(o=>o.kind==='clear')+1).filter(o=>!o.deleted)
    const face=ops.findLast(o=>o.kind==='face')
    const head=face||ops.filter(o=>o.kind==='roll').sort((a,b)=>a.pts[0].y-b.pts[0].y)[0]
    const pt=head?.pts.at(-1)
    headY=pt?(origin.y+pt.y*origin.scale)/png.height:.36
    friend.src=png.toDataURL()
  }
  let asleep=false,petStart=0,petTime=-Infinity
  const dreams=document.createElement('div')
  dreams.id='dreams';dreams.setAttribute('aria-hidden','true')
  dreams.innerHTML='<i>Z</i><i>z</i><i>z</i>'
  room.append(dreams)
  function placeDreams(){
    const r=friend.getBoundingClientRect()
    dreams.style.left=Math.max(12,Math.min(innerWidth-86,r.left+r.width*.68))+'px'
    dreams.style.top=(r.bottom-r.height*Math.min(1,friend.naturalHeight/friend.naturalWidth||1))+'px'
  }
  function wakeBuddy(){
    asleep=false;petStart=0;stroke=null
    stopPurr()
    room.classList.remove('asleep')

    if(!room.hidden)motion()
  }
  function pet(){
    const now=performance.now()
    if(asleep)return
    purr()
    if(!petStart||now-petTime>1500)petStart=now
    petTime=now
    if(now-petStart>=5000){
      silence();
      asleep=true;
      room.classList.add('asleep')
      ball.hidden=true;spade.style.display='none'
      placeDreams()
      return
    }
    if(now-lastPet<650)return
    lastPet=now

    const remaining=drops.soothe()

    talk(now-petStart>2700?['呼嚕……眼皮好重喔。|(˘ω˘) zZ','再摸一下就要睡著了……|(－ω－) zzZ']:remaining?cuddles:happy,now-petStart>2700?15:undefined)
    
    
    const r=friend.getBoundingClientRect()
    const heart=new Image()
    heart.src='art/heart.png';heart.alt=''
    heart.style.cssText='position:absolute;pointer-events:none;width:24px;z-index:6;left:'+(r.left+r.width*.72)+'px;top:'+(r.top+10)+'px'
    room.append(heart)
    heart.animate([{opacity:1},{transform:'translate(8px,-55px)',opacity:0}],950).onfinish=()=>heart.remove()
  }
  friend.style.touchAction='none'
  friend.onpointerdown=e=>{
    if(!e.isPrimary||e.button!==0)return
    friend.setPointerCapture(e.pointerId)
    press={x:e.clientX,y:e.clientY}
    stroke=null
    friend.onpointermove(e)
  }
  friend.onpointermove=e=>{
    if(!e.isPrimary)return
    const r=friend.getBoundingClientRect(),now=performance.now()
    if(press&&Math.hypot(e.clientX-press.x,e.clientY-press.y)>7)press.moved=true
    const height=r.height*Math.min(1,friend.naturalHeight/friend.naturalWidth||1)
    const dy=e.clientY-r.bottom+height
    if(dy< -5||dy>height*Math.max(.52,headY+.1)||e.clientX<r.left||e.clientX>r.right){stroke=null;return}
    if(!stroke||now-stroke.time>800)stroke={x:e.clientX,dir:0}
    stroke.time=now
    const dx=e.clientX-stroke.x
    if(Math.abs(dx)<Math.max(10,r.width*.13))return
    holdUntil=now+850
    if(stroke.dir&&stroke.dir!==Math.sign(dx))pet()
    stroke.dir=Math.sign(dx);stroke.x=e.clientX
  }
  friend.onpointerup=()=>{if(press&&!press.moved)poke();press=null;stroke=null}
  friend.onpointercancel=()=>{press=null;stroke=null}
  friend.onpointerleave=()=>{stroke=null}
  friend.onclick=e=>{if(e.detail===0)poke()}
  friend.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();poke()}}
  const sky=$('#snow').cloneNode(true)
  sky.id='quietSky'
  room.prepend(sky)
  let down=true,running=false,elapsed=0,since=0,timer,resting=false,round=1,credited=0
  let moving=!matchMedia('(prefers-reduced-motion: reduce)').matches,walk=0,last=0,animation
  const fields=['minutes','seconds','breakMin','breakSec'].map(id=>$('#'+id))
  const durations=readLocal('durations',null)
  if(Array.isArray(durations))fields.forEach((el,i)=>el.value=durations[i])
  const lengthAt=i=>1000*(60*Number(fields[i].value)+Number(fields[i+1].value))
  const limit=()=>lengthAt(resting?2:0)
  const valid=()=>fields.every(el=>el.value!==''&&el.validity.valid)&&lengthAt(0)>0&&lengthAt(2)>0
  const phase=$('#phase'),spade=$('#helperSpade')
  let lastScoop=-1,restStartX=0,currentX=12
  const focusDone=[
    '這一輪完成啦！起來伸個懶腰吧。|(ﾉ´ヮ`)ﾉ*:･ﾟ✧',
    '辛苦啦！換我鏟雪，你休息。|( •̀ᴗ•́ )و',
    '又堆好一顆努力的雪球！喝口水吧。|(づ｡◕‿‿◕｡)づ○'
  ]
  const breakDone=[
    '休息結束啦！一起滾下一顆雪球吧。|(っ•̀ω•́)っ ○',
    '雪鏟好囉！下一輪也有我陪你。|٩(ˊᗜˋ*)و',
    '新的一輪，從一件小事開始吧！|(๑•̀ㅂ•́)و✧'
  ]
  const cheerInterval=5*60*1000
  const prepareMs=3000
  let nextCheer=cheerInterval
  function advance(flush=false){
    if(!running)return
    const now=Date.now()
    let changed=false
    while(down&&now-since>=limit()){
      const end=since+limit()
      if(!resting){
        addFocus(credited,end)
        drops.update(limit(),true)
        restStartX=currentX
        drops.rest(0)
      }else{
        drops.reset()
        round++
      }
      resting=!resting
      changed=true
      credited=since=end+(resting?0:prepareMs)
      lastScoop=-1
      if(!moving)motion()
    }
    if(changed){
      nextCheer=cheerInterval
      if(asleep)wakeBuddy()
      talk(resting?focusDone:breakDone,resting?30:22)
      giftChime(resting,true)
      window.flushCloud?.()
    }
    // Negative time is the lead-in. Never credit it as focus time.
    elapsed=now-since
    updateNoise(!resting&&elapsed>=0)
    if(elapsed<0)return
    if(!resting&&!flush&&!document.hidden&&!asleep&&bubble.hidden&&elapsed>=nextCheer){
      talk(focusLines)
      nextCheer=elapsed+cheerInterval
    }
    if(resting)drops.rest(elapsed/limit())
    else{
      if(now-credited>=1000||flush){addFocus(credited,now);credited=now}
      drops.update(elapsed,true)
    }
  }
  function renderClock(){
    const left=down?Math.max(0,limit()-elapsed):elapsed
    const seconds=(down?Math.ceil:Math.floor)(left/1000)
    const format=n=>String(n).padStart(2,'0')
    const preparing=elapsed<0
    const started=running||elapsed!==0||round>1||resting
    phase.hidden=!preparing&&(!down||!started)
    phase.textContent='第 '+round+' 輪 · '+(preparing?'準備專注':resting?'休息':'專注')+(running?'':'（已暫停）')
    room.classList.toggle('resting',resting)
    $('#digits').textContent=preparing?Math.ceil(-elapsed/1000):down&&!valid()?'--:--':format(Math.floor(seconds/60))+':'+format(seconds%60)
    $('#runTimer').textContent=running?'暫停':started?'繼續':'開始專注'
    $('#runTimer').disabled=down&&!valid()
    const note=down&&!valid()?'專注和休息都要至少 1 秒，秒數請填 0 到 59。':
      preparing?'深呼吸，準備一起專注。':resting?'換我來鏟雪，你起來伸個懶腰吧！':running?'慢慢來，我在這裡陪你。':started?'準備好再出發。':down?'專注和休息會自動輪替。':'每一分鐘，都在為自己累積。'
    if($('#clockNote').textContent!==note)$('#clockNote').textContent=note
    $('#duration').hidden=!down||started
    $('#up').disabled=$('#down').disabled=running
    $('#today').disabled=running
    $('#up').setAttribute('aria-pressed',!down)
    $('#down').setAttribute('aria-pressed',down)
  }
  function reset(){
    advance(true)
    updateNoise(false)
    silence()
    nextCheer=cheerInterval
    clearInterval(timer)
    resting=running=false;elapsed=0;round=1
    drops.reset()
    renderClock()
    if(!room.hidden){drops.resize();drops.update(0,false);motion()}
  }
  function pause(){
    if(!running)return
    advance(true)
    updateNoise(false)
    running=false;clearInterval(timer);renderClock();window.flushCloud?.()
  }
  document.addEventListener('visibilitychange',()=>{advance(true);renderClock()})
  window.addEventListener('pagehide',pause)
  window.addEventListener('accountswitch',()=>{if(!room.hidden)$('#leaveRoom').click();reset()})
  $('#restart').onclick=reset
  $('#up').onclick=()=>{if(down){down=false;reset()}}
  $('#down').onclick=()=>{if(!down){down=true;reset()}}
  fields.forEach(input=>input.oninput=()=>{if(valid())storeLocal('durations',JSON.stringify(fields.map(f=>f.value)));renderClock()})
  $('#runTimer').onclick=()=>{
    if(running)return pause()
    if(down&&!valid())return
    enableAudio()
    if(!resting&&elapsed===0&&round===1)elapsed=-prepareMs
    const now=Date.now()
    since=now-elapsed
    credited=Math.max(now,since)
    updateNoise(!resting&&elapsed>=0)
    running=true;renderClock()
    timer=setInterval(()=>{advance();renderClock()},150)
  }

  function stroll(now){
    if(room.hidden)return
    if(asleep){placeDreams();return}
    if(last&&now>holdUntil&&(!resting||running))walk+=Math.min(80,now-last)/1000
    last=now
    const leg=Math.floor(walk/16),t=walk%16,dir=leg%2?-1:1
    const progress=t<6?t/12:t<10?.5:(t-4)/12
    const width=friend.offsetWidth
    let x=12+(innerWidth-width-24)*(dir===1?progress:1-progress)
    const play=!resting&&t>=6&&t<10
    spade.style.display=resting?'block':'none'
    if(resting){
      const travel=walk%20
      const sign=travel<10?1:-1
      const sweep=travel<10?travel/10:2-travel/10
      const blend=Math.min(1,elapsed/1500)
      x=restStartX*(1-blend)+(12+(innerWidth-width-24)*sweep)*blend
      const cycle=walk*1.15,stroke=cycle%1
      const lift=Math.sin(Math.PI*Math.max(0,(stroke-.45)/.55))
      const bladeX=x+width*(.5+sign*(.33+stroke*.16))
      const bladeY=drops.ground(bladeX)+4-lift*width*.29
      spade.style.left=bladeX+'px'
      spade.style.top=bladeY+'px'
      spade.style.transform='translate(-50%,-93%) rotate('+(-sign*(32+lift*44))+'deg)'
      if(moving&&running&&stroke>.5&&lastScoop!==Math.floor(cycle)){
        lastScoop=Math.floor(cycle)
        drops.dig(bladeX,drops.ground(bladeX),sign,true)
      }
    }
    currentX=x
    const offset=drops.ground(x+width/2)-room.clientHeight+parseFloat(getComputedStyle(friend).bottom)+4
    const ratio=friend.naturalWidth/ friend.naturalHeight || 1
    drops.follow(x+width/2,width*Math.min(1,ratio),width/Math.max(1,ratio),moving&&!play?dir*(innerWidth-width-24)/12:0)
    const step=Math.sin(walk*5)
    const u=((t-6)%2)/2
    const arc=4*u*(1-u)
    friend.style.transform='translate('+x+'px,'+(offset-Math.abs(step)*5)+'px) rotate('+(play?dir*8*Math.cos(u*Math.PI*2):step*5)+'deg)'
    ball.hidden=!play
    if(play&&bubble.hidden&&now-lastPlay>60000&&t<6.1&&!room.classList.contains('returning')){
      lastPlay=now
      talk(playingLines,5)
    }
    if(play){
      const side=Math.min(width*.75,innerWidth*.28)
      const bx=x+width/2+dir*side*Math.cos(u*Math.PI)
      const by=friend.offsetHeight*(.42+arc*.85)+arc*26
      ball.style.transform='translate('+(bx-ball.offsetWidth/2)+'px,'+(-by)+'px) rotate('+(u*360)+'deg)'
    }
    if(moving)animation=requestAnimationFrame(stroll)
  }
  function motion(){
    cancelAnimationFrame(animation);last=0
    $('#motion').textContent=moving?'暫停玩雪':'繼續玩雪'
    room.classList.toggle('still',!moving)
    stroll(performance.now())
  }
  $('#motion').onclick=()=>{moving=!moving;motion()}
  $('#leaveRoom').onclick=()=>{
    wakeBuddy()
    silence()
    pause();cancelAnimationFrame(animation)
    drops.release();drops.stop()
    room.hidden=true
    $('main').inert=false
    $('#goFocus').focus()
  }
  $('#goFocus').onclick=()=>{
    const png=cropDrawing()
    if(!png)return
    setBuddy(png)

    room.hidden=false
    drops.resize()
    $('main').inert=true
    drops.update(Math.max(0,elapsed),false);refreshStats();renderClock();motion()
    $('#runTimer').focus({preventScroll:true})
  }
  document.addEventListener('keydown',e=>{
    if(!room.hidden&&!modal.open&&e.key==='Escape')$('#leaveRoom').click()
  })
  window.addEventListener('resize',()=>{if(!room.hidden&&!moving)motion()})
  window.addEventListener('hashchange',()=>{if(!room.hidden)$('#leaveRoom').click()})
})()





