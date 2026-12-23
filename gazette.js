const splitter=new Intl.Segmenter(undefined,{granularity:'grapheme'})
const glyphs=value=>Array.from(splitter.segment(value),x=>x.segment)
// Keep each timed syllable intact, even when several syllables make up one word.
function liquidWords(part){
 const words=[]
 let w
 for(const s of part.Syllables){
   const value=String(s.Text||'').trim()
   if(!value)continue
   if(!w){w={value:'',time:s.StartTime,end:s.EndTime,parts:[]};words.push(w)}
   w.parts.push({value,time:s.StartTime,end:s.EndTime})
   w.value+=value;w.end=s.EndTime
   if(!s.IsPartOfWord)w=null
 }
 return words
}
function letters(w){
 return (w.parts||[w]).flatMap(p=>{
   const units=glyphs(p.value)
   const span=Math.max(1,p.end-p.time)
   return units.map((value,i)=>({value,time:p.time+i*span/units.length,end:p.time+(i+1)*span/units.length}))
 })
}
// Liquid Lyrics custom-sync timestamps take precedence over line-synced providers.
async function source(S,t){
 const id=t.uri.split(':')[2]
 for(const key of [t.uri,id]){
   const custom=JSON.parse(localStorage.getItem('liquid-lyrics-custom-sync:'+key)||'null')?.lyrics
   if(custom?.Type==='Syllable')return ['Liquid Lyrics · word sync',custom.Content.filter(l=>l.Lead).map(l=>({
     time:l.Lead.StartTime,words:liquidWords(l.Lead)
   }))]
   if(custom?.Type==='Line')return ['Liquid Lyrics',custom.Content.map(l=>({time:l.StartTime,value:l.Text}))]
 }
 let plain
 try{
   const {lyrics:r}=await S.CosmosAsync.get('https://spclient.wg.spotify.com/color-lyrics/v2/track/'+id+'?format=json&vocalRemoval=false&market=from_token')
   if(r?.lines?.length){
     if(r.syncType==='LINE_SYNCED')return ['Spotify',r.lines.map(l=>({time:Number(l.startTimeMs),value:l.words}))]
     plain=r.lines.map(l=>l.words)
   }
 }catch{}
 try{
   const duration=Math.round(S.Player.getDuration()/1000)
   const p=new URLSearchParams({artist_name:t.artist.split(', ')[0],track_name:t.title,duration})
   if(t.album)p.set('album_name',t.album)
   const get=async path=>(await fetch('https://lrclib.net/api/'+path+'?'+p,{signal:AbortSignal.timeout(5500)})).json()
   let r=await get('get')
   if(!r.syncedLyrics&&!r.plainLyrics&&!r.instrumental){
     p.delete('duration');p.delete('album_name')
     r=(await get('search')).filter(m=>Math.abs(m.duration-duration)<4).sort((a,b)=>Number(!!b.syncedLyrics)-Number(!!a.syncedLyrics))[0]||{}
   }
   if(r.instrumental)return ['Instrumental',[]]
   if(r.syncedLyrics)return ['LRCLIB',[...r.syncedLyrics.matchAll(/\[(\d+):(\d+(?:\.\d+)?)\](.*)/g)].map(m=>({time:(60*Number(m[1])+Number(m[2]))*1000,value:m[3]}))]
   if(r.plainLyrics&&!plain)return ['LRCLIB · manual pages',r.plainLyrics.split('\n').map(value=>({value}))]
 }catch{}
 return plain?['Spotify · manual pages',plain.map(value=>({value}))]:['Lyrics unavailable',[]]
}
export function gazette($,S){
 const body=$('#lines'),status=$('#credit')
 let pages=[],index=-1,version=0,following=true,visible=[],sync=false
 function show(n){
   if(!pages.length)return
   n=Math.max(0,Math.min(pages.length-1,n))
   if(n===index)return
   const prev=index;index=n
   const sheet=document.createElement('div');sheet.className='leaf'
   visible=[]
   for(const l of pages[n]){
     const row=document.createElement('div');row.dir='auto'
     for(const w of l.words){
       const el=document.createElement('span')
       const chars=letters(w)
       for(const ch of chars){
         ch.node=document.createElement('em');ch.node.textContent=ch.value;el.append(ch.node)
       }
       el.setAttribute('aria-label',w.value)
       el.style.setProperty('--pop',String(1+Math.min(.25,1.1/chars.length)))
       row.append(el,' ');visible.push({el,w,chars})
     }
     sheet.append(row)
   }
   body.replaceChildren(sheet);body.scrollTop=0
   if(prev!==-1&&!matchMedia('(prefers-reduced-motion: reduce)').matches)
     sheet.animate([{transform:'perspective(850px) rotateY('+((prev<n?1:-1)*63)+'deg)',filter:'brightness(.7)',opacity:.3},{transform:'perspective(850px) rotateY(0)',filter:'brightness(1)',opacity:1}],{duration:390,easing:'ease-out'})
   $('#folio').textContent='Page '+(n+1)+' / '+pages.length
   $('#prior').disabled=n===0;$('#later').disabled=n===pages.length-1
 }
 function follow(v){following=v;$('#follow').hidden=v||!sync}
 $('#prior').onclick=()=>{follow(false);show(index-1)}
 $('#later').onclick=()=>{follow(false);show(index+1)}
 $('#follow').onclick=()=>follow(true)
 function tick(ms){
   if(!sync||!pages.length)return
   if(following)show(Math.max(0,pages.findLastIndex(p=>p[0].time<=ms)))
   for(const {el,w,chars} of visible){
     const state=ms<w.time?'':ms<w.end?'sing':'read'
     if(el.className!==state){
       el.className=state
       if(state==='sing'&&following){
         const box=el.getBoundingClientRect(),area=body.getBoundingClientRect()
         if(box.bottom>area.bottom-5||box.top<area.top+5)body.scrollTop+=box.top-area.top-area.height*.4
       }
     }
     if(state!=='sing')continue
     for(const ch of chars){
       const part=ms<ch.time?'':ms<ch.end?'lit':'sung'
       if(ch.node.className!==part)ch.node.className=part
       if(part==='lit')ch.node.style.setProperty('--fill',(ms-ch.time)*100/(ch.end-ch.time)+'%')
     }
   }
 }
 async function load(t){
   const v=++version
   index=-1;pages=[];visible=[];sync=false;follow(true)
   $('#prior').disabled=$('#later').disabled=true
   $('#folio').textContent='';$('#by').textContent=t.artist;$('#headline').textContent=t.title
   $('#portrait').src=t.art||$('#artwork').src
   status.textContent='Evening edition';body.textContent='Finding lyrics…'
   if(!t.uri?.startsWith('spotify:track:')){body.textContent='Pick a song from Shelves to begin.';return}
   let label,lines
   try{[label,lines]=await source(S,t)}catch{label='Lyrics unavailable';lines=[]}
   if(v!==version)return
   if(!lines.length){body.textContent=label;return}
   sync=Number.isFinite(lines[0].time)
   status.textContent=label+(sync?(lines[0].words?' · interpolated letters':' · estimated word & letter timing'):'')
   let page=[],size=0
   for(const [i,l] of lines.entries()){
     if(!l.words){
       const words=(l.value||'').trim().split(/\s+/).filter(Boolean)
       const weights=words.map(w=>Math.sqrt(glyphs(w).length)),sum=weights.reduce((a,b)=>a+b,0)
       const span=Math.min((lines[i+1]?.time??S.Player.getDuration())-l.time,Math.max(1700,words.length*600))
       let pos=l.time
       l.words=words.map((value,j)=>{const time=pos;pos+=span*weights[j]/sum;return {time,end:pos,value}})
     }
     if(!l.words.length)continue
     const cost=Math.ceil(l.words.reduce((n,w)=>n+w.value.length+1,0)/32)
     if(page.length&&(size+cost>10||page.length>=7||(page.length>=4&&l.time-page.at(-1).time>5500))){
       pages.push(page);page=[];size=0
     }
     page.push(l);size+=cost
   }
   if(page.length)pages.push(page)
   if(!pages.length){body.textContent='Lyrics unavailable';return}
   show(sync?Math.max(0,pages.findLastIndex(p=>p[0].time<=S.Player.getProgress())):0)
 }
 return {load,tick}
}
