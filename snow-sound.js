// Short overlapping grains of filtered noise, triggered only by snow contact.
let audio, noise, volume, lastGrain=-1, audible=true
let whiteNoiseOn=true,whiteNoiseSource,whiteNoiseBuffer,focusActive=false
function updateNoise(active=focusActive){
  focusActive=active
  if(!active||!whiteNoiseOn||!audible||!audio){
    if(whiteNoiseSource){
      const {source,gain}=whiteNoiseSource
      gain.gain.setTargetAtTime(0,audio.currentTime,.035)
      source.stop(audio.currentTime+.25)
      whiteNoiseSource=null
    }
    return
  }
  if(whiteNoiseSource)return
  if(!whiteNoiseBuffer){
    whiteNoiseBuffer=audio.createBuffer(1,audio.sampleRate*6,audio.sampleRate)
    const samples=whiteNoiseBuffer.getChannelData(0)
    for(let i=0;i<samples.length;i++)samples[i]=Math.random()*2-1
  }
  const source=audio.createBufferSource(),gain=audio.createGain()
  source.buffer=whiteNoiseBuffer
  source.loop=true
  gain.gain.value=0
  gain.gain.setTargetAtTime(.075,audio.currentTime,.2)
  source.connect(gain).connect(volume)
  source.start()
  whiteNoiseSource={source,gain}
}
$('#ambience').onclick=()=>{
  whiteNoiseOn=!whiteNoiseOn
  $('#ambience').textContent=whiteNoiseOn?'白噪音 開':'白噪音 關'
  $('#ambience').setAttribute('aria-pressed',whiteNoiseOn)
  if(whiteNoiseOn)enableAudio()
  updateNoise()
}
$('#focusSound').onclick=$('#sound').onclick=()=>{
  audible=!audible
  if(audible)enableAudio()
  $('#focusSound').textContent=audible?'聲音 開':'已靜音'
  $('#focusSound').setAttribute('aria-pressed',audible)
  $('#sound').textContent=audible?'音效 開':'音效 關'
  $('#sound').setAttribute('aria-pressed',audible)
  if(volume)volume.gain.setTargetAtTime(audible?.36:0,audio.currentTime,.015)
  updateNoise()
}
function enableAudio(){
  if(!audible || !window.AudioContext)return
  if(!audio){
    audio=new AudioContext()
    noise=audio.createBuffer(1,Math.floor(audio.sampleRate*.6),audio.sampleRate)
    const data=noise.getChannelData(0)
    for(let i=0;i<data.length;i++)data[i]=(Math.random()*2-1)*(.65+.35*Math.random())
    volume=audio.createGain()
    volume.gain.value=.36
    volume.connect(audio.destination)
  }
  if(audio.state==='suspended')audio.resume()
}
function giftChime(bonus,alarm=false){
  if(!audio || !audible)return
  const notes=alarm?(bonus?[659,784,988,1319,988,1319]:[1047,784,1047,1319,1568]):bonus?[659,831,988,1319]:[784,1047]
  notes.forEach((hz,i)=>{
    const at=audio.currentTime+i*(alarm?.19:.065)
    const tone=audio.createOscillator(), gain=audio.createGain()
    tone.frequency.value=hz
    gain.gain.setValueAtTime(0,at)
    gain.gain.linearRampToValueAtTime(.24,at+.008)
    gain.gain.exponentialRampToValueAtTime(.0001,at+.42)
    tone.connect(gain).connect(volume)
    tone.start(at);tone.stop(at+.43)
  })
}
function crunch(first=false,speed=0){
  if(!audible || !window.AudioContext)return
  enableAudio()
  const t=audio.currentTime
  if(!first && t-lastGrain<.045)return
  lastGrain=t
  function grain(delay,hz,duration,level,type){
    const source=audio.createBufferSource(), filter=audio.createBiquadFilter(), gain=audio.createGain()
    const at=t+delay
    source.buffer=noise
    source.playbackRate.value=.8+Math.random()*.35
    filter.type=type
    filter.frequency.setValueAtTime(hz,at)
    filter.frequency.exponentialRampToValueAtTime(hz*.42,at+duration)
    filter.Q.value=.8
    gain.gain.setValueAtTime(0,at)
    gain.gain.linearRampToValueAtTime(level,at+.009)
    gain.gain.exponentialRampToValueAtTime(.0001,at+duration)
    source.connect(filter).connect(gain).connect(volume)
    source.start(at,Math.random()*.12)
    source.stop(at+duration)
  }
  grain(0,650+Math.random()*400,first?.38:.25,first?.92:.48+Math.min(speed/80,.25),'lowpass')
  for(let i=0;i<6;i++)grain(i*.014,1800+Math.random()*3600,.04+Math.random()*.05,.055+Math.random()*.065,'bandpass')
}
let popTime=-1
function stickerPop(speed,friend=false){
  if(!audible||!audio||speed<55||audio.currentTime-popTime<.15)return
  const t=popTime=audio.currentTime
  const hz=(friend?680:470)+Math.random()*80
  const tone=audio.createOscillator(),gain=audio.createGain()
  tone.frequency.setValueAtTime(hz*.72,t)
  tone.frequency.exponentialRampToValueAtTime(hz*1.65,t+.045)
  tone.frequency.exponentialRampToValueAtTime(hz,t+.14)
  gain.gain.setValueAtTime(0,t)
  gain.gain.linearRampToValueAtTime(Math.min(.22,.07+speed/3200),t+.009)
  gain.gain.exponentialRampToValueAtTime(.0001,t+.18)
  tone.connect(gain).connect(volume)
  tone.start(t);tone.stop(t+.19)
}

let purrVoice,purrEnd,purrBuffer
function stopPurr(){
  clearTimeout(purrEnd)
  if(!purrVoice)return
  const {source,gain}=purrVoice
  gain.gain.setTargetAtTime(0,audio.currentTime,.055)
  source.stop(audio.currentTime+.32)
  purrVoice=null
}
function purr(){
  enableAudio()
  if(!audio||!audible)return
  if(!purrBuffer){
    purrBuffer=audio.createBuffer(1,audio.sampleRate*4,audio.sampleRate)
    const data=purrBuffer.getChannelData(0)
    let air=0
    for(let i=0;i<data.length;i++){
      const t=i/audio.sampleRate*Math.PI*2
      const breath=Math.sin(t/4),phase=25*t+4*breath
      air=air*.94+.06*(Math.random()*2-1)
      const pulse=.35+.65*((1+Math.sin(phase))/2)**2
      data[i]=(.48+.52*Math.abs(breath))*pulse*(.38*Math.sin(phase*4)+.2*Math.sin(phase*6)+air*.55)
    }
  }
  if(!purrVoice){
    const source=audio.createBufferSource(),gain=audio.createGain()
    source.buffer=purrBuffer;source.loop=true
    gain.gain.value=0;gain.gain.setTargetAtTime(.72,audio.currentTime,.1)
    source.connect(gain).connect(volume);source.start()
    purrVoice={source,gain}
  }
  clearTimeout(purrEnd)
  purrEnd=setTimeout(stopPurr,1450)
}
