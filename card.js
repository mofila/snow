const wishes=[
  '今天的我，又往前滾了一點。\n小小的努力，也值得開心。',
  '走得慢也沒關係。\n我會照自己的步調，慢慢長大。',
  '謝謝沒有放棄的自己。\n看，我把一點點努力堆成了笑臉！',
  '一開始，我也只是一小團雪。\n謝謝你，陪我滾了這麼遠。',
  '今天最勇敢的一刻，\n是我決定再試一次。',
  '有些進步很安靜，\n像窗外的雪，回頭才發現積了這麼厚。',
  '今天先做到這裡。\n剩下的，明天的我會接住。',
  '給努力了一整天的自己，\n一個冰冰涼涼的擁抱。',
  '雪球滾歪了也沒關係，\n我可以從這裡轉個彎。',
  '先深呼吸，再喝口水。\n我也值得被自己好好照顧。',
  '今天只完成了一件小事，\n也想替自己拍拍手。',
  '每次分心後又回來，\n都是我重新出發的證明。',
  '我的雪人有點歪，笑得倒是很甜。\n我也可以這樣喜歡自己。',
  '寫給明天的我，\n今天已經幫你開了個好頭。',
  '風雪再大，也可以停下來等一等。\n等我準備好了，再往前走。'
]
let message=wishes[0], signature='', choice=0
$('#makeCard').onclick=()=>{
  const drawing=cropDrawing()
  if(!drawing)return
  show(`<section id="cardEditor">
    <h2>給自己一張小卡</h2>
    <canvas id="postcard" width="1080" height="1350" aria-label="鼓勵小卡預覽"></canvas>
    <label>想對自己說的話 <button id="another">換一句 ↻</button></label>
    <textarea aria-label="想對自己說的話" maxlength="52" rows="2"></textarea>
    <input aria-label="署名" placeholder="署名（選填）" maxlength="14">
    <section class="cardActions"><button class="pill" id="saveCard">下載小卡</button><button class="pill" id="shareCard">分享給朋友</button></section>
    <small id="cardStatus" role="status"></small>
  </section>`)
  const card=$('#postcard'),g=card.getContext('2d')
  const note=$('#cardEditor textarea'),name=$('#cardEditor input'),status=$('#cardStatus')
  note.value=message;name.value=signature
  function textLine(str,x,y,size,color='#171c2b',max=920){
    g.font='bold '+size+'px "Microsoft JhengHei", sans-serif'
    g.fillStyle=color;g.textAlign='center'
    g.fillText(str,x,y,max)
  }
  function drawCard(){
    message=note.value
    signature=name.value
    status.textContent=''
    g.fillStyle='#d7f2ff';g.fillRect(0,0,1080,1350)
    g.strokeStyle='#15171a';g.lineWidth=7
    g.beginPath();g.roundRect(36,36,1008,1278,56);g.fillStyle='#fffaf0';g.fill();g.stroke()
    g.save()
    g.clip()
    g.fillStyle='#c7ecff'
    g.beginPath();g.moveTo(0,0);g.lineTo(1080,0);g.lineTo(1080,815);g.bezierCurveTo(720,895,470,760,0,859);g.closePath();g.fill();g.stroke()
    for(let i=0;i<20;i++){
      const s=16+i%4*5
      g.drawImage(images.ball,75+i*347%906,100+i*179%660,s,s*.84)
    }
    g.restore()
    g.save();g.translate(540,145);g.rotate(-.042)
    g.beginPath();g.roundRect(-323,-57,646,114,29);g.fillStyle='#ffe167';g.fill();g.stroke()
    textLine('小小的努力，慢慢滾大',0,19,53)
    g.restore()
    g.drawImage(images.cleanStar,98,250,104,104)
    g.drawImage(images.heart,865,560,106,90)
    const scale=Math.min(844/drawing.width,630/drawing.height)
    const w=drawing.width*scale,h=drawing.height*scale
    g.drawImage(drawing,540-w/2,548-h/2,w,h)
    const lines=[]
    for(const para of (message.trim()||wishes[0]).split(/\n+/)){
      const chars=Array.from(para)
      while(chars.length)lines.push(chars.splice(0,17).join(''))
    }
    const space=Math.min(81,265/lines.length)
    lines.forEach((line,i)=>textLine(line,540,1020+(i-(lines.length-1)/2)*space,Math.min(53,space*.78)))
    g.setLineDash([13,13]);g.lineWidth=3
    g.beginPath();g.moveTo(122,1174);g.lineTo(958,1174);g.stroke();g.setLineDash([])
    textLine(signature.trim()?'— '+signature.trim()+'  ·  鐵桶雪人':'鐵桶雪人  ·  '+new Date().toLocaleDateString('zh-TW'),540,1250,34,'#47596b')
  }
  note.oninput=name.oninput=drawCard
  $('#another').onclick=()=>{note.value=wishes[++choice%wishes.length];drawCard()}
  drawCard()
  function download(){
    const link=document.createElement('a')
    link.href=card.toDataURL('image/png')
    link.download='鐵桶雪人-給自己的小卡.png'
    link.click()
  }
  $('#saveCard').onclick=download
  $('#shareCard').onclick=async()=>{
    try{
      const blob=await new Promise(resolve=>card.toBlob(resolve,'image/png'))
      const files=[new File([blob],'鐵桶雪人小卡.png',{type:'image/png'})]
      if(navigator.share && navigator.canShare?.({files})){
        await navigator.share({files,title:'鐵桶雪人小卡'})
      }else{
        download()
        status.textContent='這個瀏覽器無法直接分享圖片，請將下載的小卡傳給朋友。'
      }
    }catch(error){
      if(error.name!=='AbortError')status.textContent='這次無法開啟分享，請下載小卡再傳給朋友。'
    }
  }
}
