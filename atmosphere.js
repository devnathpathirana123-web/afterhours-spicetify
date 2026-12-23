import night from './night.jpg'
import alpine from './alpine.jpg'
import kyoto from './kyoto.jpg'
const rooms=[
 ['Manhattan',night,'#ffd298','#7acecb'],
 ['Alpine',alpine,'#c4e1ff','#86b9ff'],
 ['Kyoto',kyoto,'#ffccc9','#ed96cc']
]
export function atmosphere($,player,stage,active){
 const menu=$('#settings'),toggle=$('#weather'),view=$('#view'),paper=$('#music canvas')
 let room=Number(localStorage.getItem('ah-room'))||0,mode=localStorage.getItem('ah-visualizer')||'ring'
 let motion=localStorage.getItem('ah-motion')!=='off'
 let ws,stamp=0,values,loading=0
 if(!rooms[room])room=0
 if(!['ring','wave','off'].includes(mode))mode='ring'
 function close(){menu.hidden=true;toggle.setAttribute('aria-expanded','false')}
 toggle.onclick=()=>{menu.hidden=!menu.hidden;toggle.setAttribute('aria-expanded',String(!menu.hidden))}
 $('main').addEventListener('pointerdown',e=>{if(!menu.contains(e.target)&&e.target!==toggle)close()})
 const mark=(p,v)=>{for(const b of $(p).children)b.setAttribute('aria-pressed',String(b.dataset.id===String(v)))}
 function motionSetting(){
   $('#rain').hidden=!motion
   $('#weatherfx').setAttribute('aria-pressed',String(motion))
   $('#weatherfx').textContent='Window motion   ·   '+(motion?'On':'Off')
 }
 $('#weatherfx').onclick=()=>{motion=!motion;localStorage.setItem('ah-motion',motion?'on':'off');motionSetting()}
 function select(i){
   room=i;localStorage.setItem('ah-room',i);mark('#scenes',room)
   $('main').dataset.room=i
   $('main').style.setProperty('--accent',rooms[i][2])
   stage.light(i)
   const img=new Image(),id=++loading
   img.alt='';img.src=rooms[i][1]
   img.onload=()=>{
     if(id!==loading)return
     const old=view.lastElementChild
     view.append(img)
     if(old){
       const fade=img.animate([{opacity:0},{opacity:1}],{duration:470,easing:'ease-out'})
       fade.onfinish=()=>old.remove()
     }
   }
 }
 rooms.forEach(([name,src],i)=>{
   const b=document.createElement('button');b.dataset.id=i
   const thumb=new Image();thumb.src=src;thumb.alt=''
   b.append(thumb,name);b.onclick=()=>select(i);$('#scenes').append(b)
 })
 function stop(){const s=ws;ws=null;stamp=0;values=null;s?.close()}
 function connect(){
   if(!active()||mode==='off'||!player.isPlaying()){stop();return}
   if(ws)return
   const s=ws=new WebSocket('ws://127.0.0.1:48726')
   s.binaryType='arraybuffer'
   s.onopen=()=>{if(s===ws)s.send('AFTERHOURS_LOCAL_KEY'+(mode==='wave'?':wave':''))}
   s.onmessage=e=>{
     if(ws===s&&e.data.byteLength===(mode==='wave'?160:64)){values=new Uint8Array(e.data);stamp=performance.now()}
   }
   s.onclose=()=>{if(ws===s)stop()}
 }
 function choose(k){
   stop();mode=k;localStorage.setItem('ah-visualizer',mode)
   paper.hidden=mode==='off';$('#screen').hidden=mode==='off'
   mark('#modes',k);connect()
 }
 for(const [k,name] of [['ring','Ring'],['wave','Oscilloscope'],['off','Off']]){
   const b=document.createElement('button');b.textContent=name;b.dataset.id=k;b.onclick=()=>choose(k);$('#modes').append(b)
 }
 motionSetting();select(room);choose(mode)
 function paint(canvas){
   if(mode==='off')return
   const c=canvas.getContext('2d'),playing=player.isPlaying(),live=playing&&values&&performance.now()-stamp<250
   const [, ,ink,cold]=rooms[room]
   c.fillStyle='#08090d';c.fillRect(0,0,768,480)
   c.save();c.lineCap='round';c.textAlign='center'
   if(mode==='wave'){
     c.strokeStyle=cold+'26';c.lineWidth=1;c.beginPath()
     for(let x=24;x<=744;x+=40){c.moveTo(x,44);c.lineTo(x,404)}
     for(let y=44;y<=404;y+=40){c.moveTo(24,y);c.lineTo(744,y)}
     c.stroke()
     c.strokeStyle=c.shadowColor=cold;c.lineWidth=4;c.shadowBlur=14
     c.beginPath()
     for(let i=0;i<160;i++){
       const v=live?(values[i]-128)/127:0
       c.lineTo(24+i*720/159,224-v*177)
     }
     c.stroke()
   }else{
     c.translate(384,226);c.lineWidth=5;c.shadowBlur=12
     const gradient=c.createLinearGradient(0,-214,0,214)
     gradient.addColorStop(0,cold);gradient.addColorStop(1,ink)
     c.strokeStyle=gradient;c.shadowColor=cold
     c.beginPath()
     for(let i=0;i<128;i++){
       const k=i<64?i:127-i,v=live?values[k]/255:0
       c.moveTo(0,119);c.lineTo(0,121+v*92);c.rotate(Math.PI/64)
     }
     c.stroke();c.fillStyle=ink;c.font='italic 40px Georgia';c.fillText('Afterhours',0,12)
   }
   c.restore();c.fillStyle=ink;c.textAlign='center';c.font='21px monospace'
   const title=mode==='wave'?'OSCILLOSCOPE':'64 BANDS'
   c.fillText(!playing?'PAUSED':live?'LIVE   /   '+title:'NO AUDIO SIGNAL',384,454)
   if(!$('#music').hidden&&!$('section').hidden)paper.getContext('2d').drawImage(canvas,0,0)
 }
 return {paint,connect,close}
}
