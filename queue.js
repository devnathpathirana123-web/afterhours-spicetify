// Use Spotify's queue entries, including uid, so two plays of one song stay distinct.
export function queueControls(root,S,normalize,action){
 const $=s=>root.querySelector(s),P=S.Player,api=S.Platform.PlayerAPI||P.origin
 const icons={
   shuffle:'M3 6h3c5 0 7 12 12 12h3m-4-4 4 4-4 4M3 18h3c2 0 3-2 4-3m4-6c1-2 2-3 4-3h3m-4-4 4 4-4 4',
   repeat:'M4 11V9a4 4 0 0 1 4-4h12m-4-3 4 3-4 4m4 4v2a4 4 0 0 1-4 4H4m4 3-4-3 4-4',
   previous:'M6 5v14M19 5 8 12l11 7Z',next:'M18 5v14M5 5l11 7-11 7Z',
   play:'M7 4v16l13-8Z',pause:'M8 5v14M16 5v14'
 }
 const icon=k=>'<svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true"><path fill="'+(['play','previous','next'].includes(k)?'currentColor':'none')+'" stroke="currentColor" stroke-width="'+(k==='pause'?4:1.8)+'" stroke-linejoin="round" stroke-linecap="round" d="'+icons[k]+'"/></svg>'
 const transport=$('#transport')
 transport.innerHTML=['shuffle','previous','play','next','repeat'].map(k=>'<button data-key="'+k+'">'+icon(k)+'</button>').join('')
 const panel=$('#upcoming')
 panel.innerHTML=`<h1>Up next</h1><div id="stack" tabindex="0" role="region" aria-label="Upcoming vinyl records">
 <div id="records"></div><button id="left" aria-label="Previous record">‹</button><button id="right" aria-label="Next record">›</button></div>
 <div id="count"></div><h2></h2><div id="artist"></div>
 <div id="edit"><button id="earlier">← Earlier</button><button id="first">Play next</button><button id="now">Play now</button><button id="laterQ">Later →</button><button id="remove">Remove</button></div>
 <div id="empty"><button id="pick">Browse shelves</button></div><div id="feedback" role="status"></div>`
 let items=[],at=0,signature='',locked=false,timer,lastState=''
 function message(msg){
   clearTimeout(timer)
   $('#feedback').textContent=msg
   timer=setTimeout(()=>$('#feedback').textContent='',3400)
 }
 function controls(){
   const repeat=P.getRepeat?.()||0,shuffle=!!P.getShuffle?.(),playing=P.isPlaying()
   const state=[repeat,shuffle,playing].join()
   if(state===lastState)return
   lastState=state
   for(const b of transport.children){
     const k=b.dataset.key
     const title=({previous:'Previous',next:'Next',play:playing?'Pause':'Play',repeat:['Repeat off','Repeat all','Repeat one'][repeat],shuffle:shuffle?'Shuffle on':'Shuffle off'})[k]
     b.setAttribute('aria-label',title);b.title=title
     if(k==='shuffle'||k==='repeat')b.setAttribute('aria-pressed',k==='shuffle'?shuffle:!!repeat)
     if(k==='repeat')b.classList.toggle('single',repeat===2)
     if(k==='play')b.innerHTML=icon(playing?'pause':'play')
   }
 }
 transport.onclick=async e=>{
   const k=e.target.closest('button')?.dataset.key
   if(!k)return
   try{
     if(k==='shuffle')await (api?.setShuffle?api.setShuffle(!P.getShuffle()):P.toggleShuffle())
     else if(k==='repeat')await (api?.setRepeat?api.setRepeat((P.getRepeat()+1)%3):P.toggleRepeat())
     else action(k)
     controls();setTimeout(controls,180)
   }catch{S.showNotification('Spotify could not change playback on this device',true)}
 }
 const key=x=>x.uri+'|'+(x.uid||'')
 const ref=x=>({uri:x.uri,uid:x.uid||null})
 function read(){
   const q=api?.getQueue?.()||api?._queue?._queueState||S.Queue
   return [...q?.queued||[],...q?.nextUp||q?.nextTracks||[]].map(x=>x.contextTrack||x).filter(x=>x.uri&&!x.uri.includes('delimiter'))
 }
 function refresh(reset=false){
   controls()
   if(locked||(!reset&&(panel.hidden||$('section').hidden)))return
   let list
   try{list=read()}catch{message('Queue is temporarily unavailable');return}
   const sig=list.map(x=>key(x)+x.name+x.provider+x.metadata?.image_url).join('\n')
   if(!reset&&sig===signature)return
   const old=items[at]
   signature=sig;items=list
   const found=old?items.findIndex(x=>key(x)===key(old)):-1
   show(reset?0:found<0?at:found)
 }
 function show(n){
   at=Math.max(0,Math.min(items.length-1,n))
   const t=items[at],view=t&&normalize(t),rail=$('#records')
   $('#empty').hidden=!!t;$('#edit').hidden=!t;$('#stack').hidden=!t
   $('#count').textContent=t?String(at+1).padStart(2,'0')+'  /  '+items.length+'    ·    '+(t.provider==='queue'?'Queued':'Coming up'):''
   $('#upcoming h2').textContent=view?.title||(t?'Untitled track':'Your queue is empty')
   $('#artist').textContent=view?.artist||''
   if(!t){rail.replaceChildren();return}
   const identifiable=x=>items.every(y=>y===x||y.uri!==x.uri||(x.uid&&y.uid&&x.uid!==y.uid))
   const ids=new Set()
   for(let j=Math.max(0,at-3);j<=Math.min(items.length-1,at+3);j++){
     const song=normalize(items[j]),offset=j-at
     let b=rail.querySelector('[data-n="'+j+'"]')
     if(!b){
       b=document.createElement('button');b.className='lp';b.dataset.n=j
       b.innerHTML='<img alt=""><span></span>'
       b.onclick=()=>j===at?edit('now'):show(j);b.ondragstart=()=>false
       rail.append(b)
     }
     ids.add(b)
     const url=song.art||$('#artwork').src
     if(b.firstChild.src!==url)b.firstChild.src=url
     b.lastChild.textContent=String(j+1).padStart(2,'0')
     b.setAttribute('aria-label',(j+1)+'. '+song.title)
     b.setAttribute('aria-current',offset===0)
     b.style.setProperty('--i',offset);b.style.setProperty('--d',Math.abs(offset))
     b.style.zIndex=5-Math.abs(offset)
   }
   for(const b of [...rail.children])if(!ids.has(b))b.remove()
   $('#left').disabled=at===0;$('#right').disabled=at===items.length-1
   $('#earlier').disabled=!at||!identifiable(t)||!identifiable(items[at-1])
   $('#first').disabled=!at||!identifiable(t)||!identifiable(items[0])
   $('#laterQ').disabled=at===items.length-1||!identifiable(t)||!identifiable(items[at+1])
   $('#remove').disabled=$('#now').disabled=!identifiable(t)
 }
 async function edit(op){
   if(locked||$('#'+op).disabled)return
   const t=items[at]
   if(!t)return
   try{
     const actual=read()
     if(actual.map(key).join()!==items.map(key).join()){refresh();message('Queue updated. Select your record again.');return}
     locked=true
     const track=ref(t)
     if(op==='now'){await api.skipToNext(track);if(!P.isPlaying())P.play?.();action('close')}
     else if(op==='remove')await api.removeFromQueue([track])
     else if(op==='laterQ')await api.reorderQueue([track],{after:ref(items[at+1])})
     else await api.reorderQueue([track],{before:ref(items[op==='first'?0:at-1])})
     if(op!=='now'){
       for(let i=0;i<12&&read().map(key).join()===actual.map(key).join();i++)await new Promise(r=>setTimeout(r,110))
       if(read().map(key).join()===actual.map(key).join())message('Spotify has not confirmed this change.')
     }
   }catch{message('Spotify could not edit this queue. Check the active device.')}
   finally{locked=false;refresh()}
 }
 $('#pick').onclick=()=>action('crate')
 $('#left').onclick=()=>show(at-1);$('#right').onclick=()=>show(at+1)
 for(const b of $('#edit').children)b.onclick=()=>edit(b.id)
 panel.onkeydown=e=>{
   if(['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();show(at+(e.key==='ArrowRight'?1:-1))}
 }
 let wheel=0,last=0,lastStep=-Infinity
 $('#stack').onwheel=e=>{
   e.preventDefault();e.stopPropagation()
   const now=performance.now()
   if(now-last>240)wheel=0
   last=now
   if(now-lastStep<115)return
   wheel+=(Math.abs(e.deltaX)>Math.abs(e.deltaY)?e.deltaX:e.deltaY)*(e.deltaMode?36:1)
   if(Math.abs(wheel)>=32){show(at+Math.sign(wheel));wheel=0;lastStep=now}
 }
 let mouseStart
 $('#records').addEventListener('mousedown',e=>{if(e.button===0)mouseStart=e.clientX})
 $('#records').addEventListener('click',e=>{
   if(e.detail&&mouseStart!=null&&Math.abs(e.clientX-mouseStart)>34){
     e.stopImmediatePropagation()
     show(at+Math.sign(mouseStart-e.clientX))
   }
   mouseStart=null
 },true)
 let x
 $('#stack').addEventListener('touchstart',e=>x=e.touches[0].clientX,{passive:true})
 $('#stack').addEventListener('touchend',e=>{const d=x-e.changedTouches[0].clientX;if(Math.abs(d)>40){e.preventDefault();show(at+Math.sign(d))}})
 return {refresh,add:async t=>{
   try{
     if(api?.addToQueue)await api.addToQueue([ref(t)])
     else await S.addToQueue([ref(t)])
     return true
   }catch{S.showNotification('Could not queue '+t.title,true);return false}
 }}
}
