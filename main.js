import {gazette} from './gazette'
import paperCss from './newspaper.css'
import {room} from './room'
import photo from './night.jpg'
import turntable from './turntable.css'
import style from './style.css'
function init(){
 const S=window.Spicetify,P=S?.Player,H=S?.Platform?.History
 if(!P?.addEventListener||(!P.origin?._state&&S.Platform?.PlayerAPI)||!H?.listen||!document.body)return setTimeout(init,500)
 const host=document.createElement('div');host.id='afterhours'
 const root=host.attachShadow({mode:'open'})
 root.innerHTML=`<style>${turntable}${style}${paperCss}</style><main>
 <div id="stage">
 <canvas id="screen" width="768" height="480"></canvas>
 <div id="slot"><div id="jacket"><img id="artwork"></div></div>
 <button class="hit" data-act="crate" title="Browse shelves"></button>
 <button class="hit" data-act="lyrics" title="Lyrics and live spectrum"></button>
 <button class="hit" data-act="turn" title="Open Turntable"></button>
 <button class="dial" id="scrub" role="slider" aria-label="Seek" title="Seek · drag or scroll"></button>
 <button class="dial" id="volume" role="slider" aria-label="Volume" title="Volume · drag or scroll"></button>
 <button id="clock" data-act="play" title="Play or pause"></button>
 </div><div id="rain"></div>
 <header><button id="words" title="Lyrics and visualizer">Lyrics</button><button id="browse">Shelves</button><button id="queue">Queue</button><button id="weather" title="Toggle drifting rain">Atmosphere</button><button id="focus" aria-label="Return to regular Spotify" title="Return to regular Spotify">↗</button></header>
 <footer><div><strong></strong><small></small></div></footer>
 <section hidden><article><button id="close" aria-label="Close">×</button>
 <div id="turn"><button id="fad-art" data-act="play"><img id="fad-art-image"></button><div id="details"><em>NOW SPINNING</em><h3></h3><small></small><input id="seek" type="range" min="0" max="1000" aria-label="Track position"><div><button data-act="previous">⏮</button> <button data-act="play" id="toggle">▶</button> <button data-act="next">⏭</button></div><button data-act="lyrics">Lyrics</button> <button data-act="crate">Shelves</button></div></div>
 <div id="library"><h1>Record shelves</h1><input placeholder="Search songs or artists" aria-label="Search songs or artists"><nav id="tabs"><button>Recent</button><button>Liked Songs</button><button>Playlists</button><button>Shelves</button></nav><p></p><div id="results"></div></div>
 <div id="music"><div id="mast">The Afterhours Gazette</div>
 <div id="strap"><div>Jazz &amp; Rhythm</div><div id="credit"></div></div>
 <div id="columns"><aside><img id="portrait"><div id="headline"></div><div id="by"></div><canvas width="768" height="480"></canvas></aside><div id="lines"></div></div>
 <div id="pager"><button id="prior">← Prev</button><div id="folio"></div><button id="follow">Follow song</button><button id="later">Next →</button></div></div>
 </article></section></main>`
 const $=s=>root.querySelector(s),text=(s,v)=>$(s).textContent=v
 $('main').style.backgroundImage='url('+photo+')'
 document.body.append(host)
 const restore=document.createElement('button')
 restore.textContent='↙  Studio';restore.style.cssText='position:fixed;right:22px;bottom:105px;z-index:9999;padding:9px 16px;border:1px solid #876948;border-radius:20px;background:#211912;color:#ffdfad;cursor:pointer'
 document.body.append(restore)
 function regular(value){standard=value;localStorage.setItem('ah-normal',value?'1':'0');layout()}
 restore.onclick=()=>regular(false)
 const stage=room($('#stage'),action)
 for(let i=0;i<45;i++){
   const d=document.createElement('i');d.style.cssText='left:'+Math.random()*100+'%;animation-delay:-'+Math.random()*9+'s;animation-duration:'+(3+Math.random()*7)+'s';$('#rain').append(d)
 }
 let raf,current,modal='',active=false,standard=localStorage.getItem("ah-normal")==="1",ws,stamp=0,last=0,levels=new Uint8Array(64),seq=0,pending
 const image=u=>u?.replace('spotify:image:','https://i.scdn.co/image/')||''
 let history=[]
 try{history=JSON.parse(localStorage.getItem('ah-recent')||'[]')}catch{}
 function update(force=false){
   const item=S.Player.origin?._state?.item||S.Player.data?.item,m=item?.metadata||{}
   if(current&&!force&&current.uri===item?.uri&&(current.art||!m.image_url))return
   let first=!current||!active
   current={uri:item?.uri,title:item?.name||m.title||'Choose a record',artist:item?.artists?.map?.(a=>a.name).join(', ')||m.artist_name||'Open the shelf to search',art:image(m.image_xlarge_url||m.image_large_url||m.image_url||item?.album?.images?.[0]?.url),album:m.album_title||item?.album?.name}
   if(current.uri?.startsWith('spotify:track:')){
     history=[current,...history.filter(a=>a.uri!==current.uri)].slice(0,32)
     try{localStorage.setItem('ah-recent',JSON.stringify(history))}catch{}
   }
   text('strong',current.title);text('small',current.artist)
   text('h3',current.title);text('#details small',current.artist)
   stage.change(current.art,!first&&active&&!!current.uri)
   if(modal==='lyrics')lyrics()
 }
 async function search(){
   const n=++seq,q=$('#library input').value.trim()
   $('#results').replaceChildren()
   text('p',q?'Searching…':history.length?'Recently played':'Find your first record above')
   let tracks=history
   if(cache.has(q)){text('p','Songs');rows(cache.get(q));return}
   if(q)try{
     const G=S.GraphQL,def=G.Definitions.searchTracks||{name:'searchTracks',operation:'query',sha256Hash:'b02683192a98dde7966b5e6655a79eeb62713eab703eda9902c932818dd52751',value:null}
     const r=await G.Request(def,{searchTerm:q,offset:0,limit:24,topHitPageToken:null,includeAudiobooks:true,includePreReleases:false,includeAlbumPreReleases:false,includeAuthors:false,includeEpisodeContentRatingsV2:false})
     if(n!==seq)return
     tracks=r.data.searchV2.tracksV2.items.map(x=>x.item?.data||x.track?.data||x.track||x.data||x.item||x).filter(x=>x?.uri&&x.name).map(x=>({title:x.name,uri:x.uri,artist:(x.artists?.items||[]).map(a=>a.profile?.name||a.name).join(', '),art:x.albumOfTrack?.coverArt?.sources?.[0]?.url}))
     if(cache.size>40)cache.delete(cache.keys().next().value)
     cache.set(q,tracks)
     text('p',tracks.length?'Songs':'No songs found')
   }catch{if(n===seq)text('p','Spotify search unavailable. Open Spotify Search once, then retry.');return}
   rows(tracks)
 }
 const cache=new Map()
 const normalize=x=>{
   const t=x.track||x
   return {uri:t.uri,title:t.name||t.title,artist:t.artists?.map?.(a=>a.name).join(', ')||t.artist?.name||'',art:image(t.album?.images?.[0]?.url||t.images?.[0]?.url||t.image?.url||t.imageUrl)}
 }
 function rows(tracks,append=false){
   if(!append)$('#results').replaceChildren()
   for(const t of tracks){
     const b=document.createElement('button'),img=new Image(),name=document.createElement('b'),artist=document.createElement('small')
     img.loading='lazy';img.decoding='async'
     if(t.art)img.src=t.art
     else img.src=$('#artwork').src
     name.textContent=t.title;artist.textContent=t.artist;b.append(img,name,artist)
     b.onclick=t.open||async function(){
       close()
       try{let same=t.uri===current.uri;await S.Player.playUri(t.uri);if(same)update(true)}
       catch{S.showNotification('Could not play this song',true)}
     }
     $('#results').append(b)
   }
 }
 async function shelf(kind,node,offset=0){
   clearTimeout(pending);$('input').value=''
   const id=++seq,api=S.Platform
   const title=node?.name||kind
   text('p',title)
   if(!offset)rows([])
   try{
     if(kind==='Playlists'||kind==='Shelves'){
       const all=node?.items||(await api.RootlistAPI.getContents()).items
       if(seq!==id)return
       const flatten=a=>a.flatMap(x=>x.type==='folder'?flatten(x.items||[]):[x])
       const list=(kind==='Playlists'?flatten(all):all).filter(x=>['playlist','folder'].includes(x.type))
       rows(list.map(x=>{
         const folder=x.type==='folder'
         return {...normalize(x),title:x.name,artist:folder?'Shelf':'Playlist',open:()=>shelf(folder?'Shelves':'Tracks',x)}
       }))
       if(!list.length)text('p','This shelf is empty')
     }else{
       const opts={limit:60,offset}
       const res=await (kind==='Tracks'?api.PlaylistAPI.getContents(node.uri,opts):api.LibraryAPI.getTracks(opts))
       if(id!==seq)return
       const list=res.items.map(normalize).filter(x=>x.uri)
       rows(list,offset>0)
       if(!list.length&&!offset)text('p','This shelf is empty')
       if(res.items.length>=60&&offset+res.items.length<(res.totalLength??res.total??Infinity)){
         const more=document.createElement('button');more.textContent='More records →'
         more.onclick=()=>{more.remove();shelf(kind,node,offset+res.items.length)}
         $('#results').append(more)
       }
     }
   }catch{if(seq===id)text('p','Could not load '+title+'. Try again.')}
 }
 $('#tabs').onclick=e=>{
   if(e.target.tagName!=='BUTTON')return
   $('input').value=''
   if(e.target.textContent==='Recent')search()
   else shelf(e.target.textContent)
 }
 let hint='',until=0
 const fmt=v=>Math.floor(v/60000)+":"+String(Math.floor(v/1000)%60).padStart(2,"0")
 function knob(selector,volume){
   const el=$(selector)
   let start,ratio=0,hold=0
   const show=v=>{
     if(!Number.isFinite(v))return
     ratio=Math.min(1,Math.max(0,v))
     el.style.transform='rotate('+(ratio*280-140)+'deg)'
     el.setAttribute('aria-valuenow',Math.round(ratio*100))
   }
   const change=(v,commit=true)=>{
     show(v);until=hold=performance.now()+900
     hint=volume?'VOL '+Math.round(ratio*100)+'%':fmt(ratio*(P.getDuration()||0))
     if(volume)P.setVolume(ratio)
     else if(commit&&P.getDuration())P.seek(Math.round(ratio*P.getDuration()))
   }
   el.onpointerdown=e=>{el.setPointerCapture(e.pointerId);start={x:e.clientX,y:e.clientY,value:ratio}}
   el.onpointermove=e=>{if(start)change(start.value+(e.clientX-start.x+start.y-e.clientY)/190,false)}
   el.onpointerup=e=>{if(start&&(start.x!==e.clientX||start.y!==e.clientY))change(ratio);start=null}
   el.onlostpointercapture=()=>start=null
   el.onwheel=e=>{e.preventDefault();change(ratio-Math.sign(e.deltaY)*.02)}
   el.onkeydown=e=>{if(e.key.startsWith('Arrow')){e.preventDefault();change(ratio+(['ArrowRight','ArrowUp'].includes(e.key)?.02:-.02))}}
   return ()=>{if(!start&&performance.now()>hold)show(volume?P.getVolume?.():P.getProgress()/(P.getDuration()||1))}
 }
 const scrub=knob('#scrub',false),volume=knob('#volume',true)
 for(const b of root.querySelectorAll('[data-act]'))b.onclick=()=>action(b.dataset.act)
 $('#seek').oninput=e=>P.seek(Math.round(P.getDuration()*e.target.value/1000))
 function close(){clearTimeout(pending);modal='';$('section').hidden=true;seq++}
 function action(a){
   if(a==='exit')return regular(true)
   if(a==='previous')return P.back()
   if(a==='next')return P.next()
   if(a==='play')return current.uri?P.togglePlay():action('crate')
   if(!a)return
   if(a==='lyrics')update()
   $('#turn').hidden=a!=='turn';modal=a;$('section').hidden=false;$('#library').hidden=a!=='crate';$('#music').hidden=a!=='lyrics'
   if(a==='crate'){$('#library input').focus();search()}else if(a==='lyrics')lyrics()
 }
 const paper=gazette($,S)
 function lyrics(){paper.load(current)}
 window.addEventListener('liquid-lyrics:custom-sync-changed',()=>{if(modal==='lyrics')lyrics()})
 function connect(){
   if(!active||ws||!P.isPlaying())return
   let s=ws=new WebSocket('ws://127.0.0.1:48726')
   s.binaryType='arraybuffer';s.onopen=()=>s.send('AFTERHOURS_LOCAL_KEY')
   s.onmessage=e=>{if(s===ws&&e.data.byteLength===64){levels=new Uint8Array(e.data);stamp=performance.now()}}
   s.onclose=()=>{if(s===ws)ws=null}
 }
 function paint(canvas){
   const c=canvas.getContext('2d'),live=stamp&&performance.now()-stamp<250&&P.isPlaying()
   c.fillStyle='#0c0c14';c.fillRect(0,0,768,480);c.save();c.translate(384,226)
   c.lineWidth=5;c.lineCap='round';c.shadowBlur=15
   for(let i=0;i<128;i++){
     let k=i<64?i:127-i,v=live?levels[k]/255:0
     c.strokeStyle=c.shadowColor='hsl('+(32-k*1.85)+' 92% 70%)'
     c.beginPath();c.moveTo(0,119);c.lineTo(0,121+v*92);c.stroke();c.rotate(Math.PI/64)
   }
   c.textAlign='center';c.fillStyle='#ffe3c1';c.font='italic 40px Georgia';c.fillText('Afterhours',0,12)
   c.restore();c.fillStyle='#e6cdb9';c.textAlign='center';c.font='19px monospace'
   let status=!P.isPlaying()?'PAUSED':live?'LIVE   /   64 BANDS':'NO AUDIO SIGNAL'
   c.fillText(status,384,454)
   if(modal==='lyrics'){
     $('#music canvas').getContext('2d').drawImage(canvas,0,0)

   }
 }
 function frame(now){
   if(!active)return
   raf=requestAnimationFrame(frame)
   if(modal==='crate'||now-last<1000/45)return
   let progress=Math.max(0,P.getProgress()||0)
   if(modal==='turn'){
     last=now;$('#fad-art').style.animationPlayState=P.isPlaying()?'running':'paused'
     text('#toggle',P.isPlaying()?'Ⅱ':'▶')
     if(!$('#seek').matches(':active'))$('#seek').value=1000*progress/(P.getDuration()||1)
     return
   }
   if(modal==='lyrics'){paint($('#screen'));last=now}else{
   scrub();volume()
   stage.render(Math.min(.08,(now-last)/1000),P.isPlaying(),progress/(P.getDuration()||1),paint,now<until?hint:fmt(progress)+" / "+fmt(P.getDuration()||0));last=now}
   if(modal==='lyrics')paper.tick(progress)
 }
 function layout(){
   let view=document.querySelector('.Root__main-view, [data-testid="main-view"]')
   let home=H.location.pathname==='/'&&!!view&&!document.hidden
   restore.hidden=!home||!standard
   if(standard)home=false
   Object.assign(host.style,{inset:'0',zIndex:'9999'})
   host.hidden=!home
   if(home!==active){
     active=home
     if(home){update();raf=requestAnimationFrame(frame)}
     else{cancelAnimationFrame(raf);close()}
   }
   if(active&&P.isPlaying())connect()
   else if(ws){ws.close();ws=null;stamp=0}
   if(active)update()
 }
 root.addEventListener('click',e=>e.stopPropagation())
 $('#browse').onclick=()=>action('crate');$('#words').onclick=()=>action('lyrics')
 $('#focus').onclick=()=>regular(true)
 $('#queue').onclick=()=>{regular(true);H.push('/queue')}
 $('#weather').onclick=()=>{$('#rain').hidden=!$('#rain').hidden;$('main').classList.toggle('quiet')}
 $('#close').onclick=close;$('section').onclick=e=>{if(e.target===$('section'))close()}
 $('#library input').oninput=()=>{seq++;clearTimeout(pending);pending=setTimeout(search,90);const q=$('#library input').value.trim().toLowerCase();text('p',q?'Searching…':'Recently played');rows(history.filter(t=>(t.title+' '+t.artist).toLowerCase().includes(q)))}
 host.onkeydown=e=>{if(e.key==='Escape'){if(modal)close();else regular(true)}e.stopPropagation()}
 P.addEventListener('songchange',()=>update());H.listen(()=>setTimeout(layout));window.addEventListener('resize',layout)
 document.addEventListener('visibilitychange',layout);setInterval(layout,1000);layout()
}
init()
