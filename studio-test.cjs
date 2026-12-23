const { chromium }=require('playwright')
const assert=require('node:assert/strict')
;(async()=>{
 const b=await chromium.launch({args:['--enable-unsafe-swiftshader']})
 try {
 const page=await b.newPage({viewport:{width:1376,height:860}})
 const errors=[]
 page.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
 page.setDefaultTimeout(5500)
 await page.route('**/*',r=>r.fulfill({body:'<div class="Root__main-view"></div>',contentType:'text/html'}))
 await page.goto('https://studio.test')
 await page.evaluate(()=>{
   const names=['After the Rain','Indigo Hours','Low Tide','Glass Elevator','Morning Mist','Sundown','Every December','Orchid','Satellites']
   const arts=names.map((name,i)=>{
     const c=document.createElement('canvas');c.width=c.height=500
     const g=c.getContext('2d'),h=(i*46+178)%360
     g.fillStyle='hsl('+h+' 28% 17%)';g.fillRect(0,0,500,500)
     for(let j=0;j<32;j++){
       g.fillStyle='hsl('+(h+185+j)+' 72% '+(75-j)+'%)'
       g.beginPath();g.arc(250,245+j*6,189-j*3,0,7);g.fill()
     }
     g.fillStyle='#edd7ad';g.font='italic 57px Georgia';g.fillText(name,32,84,428)
     g.font='16px monospace';g.fillText('L   A   T   E     /     S   I   D   E    A',32,474)
     return {name,uri:'spotify:track:'+i,uid:'id'+i,artists:[{name:'The Night Orchestra'}],album:{images:[{url:c.toDataURL('image/jpeg')}]}}
   })
   const many=Array.from({length:130},(_,j)=>({...arts[j%9],name:'Track '+j,uid:'long'+j}))
   window.list=[...arts,{...arts[2],uid:'duplicate'}]
   window.opened=[];window.playing=true;window.shuffle=false;window.repeat=0
   window.WebSocket=class {
      constructor(){opened.push(this);setTimeout(()=>this.onopen(),10)}
      send(data){this.mode=data.endsWith(':wave')?'wave':'ring'; const size=this.mode==='wave'?160:64
        this.timer=setInterval(()=>this.onmessage({data:Uint8Array.from({length:size},(_,i)=>127+82*Math.sin(i*.17)).buffer}),50)}
      close(){this.closed=true;clearInterval(this.timer);this.onclose?.()}
   }
   const key=t=>list.findIndex(x=>x.uid===t.uid)
   const tracks=({offset,limit})=>({items:many.slice(offset,offset+limit),totalLength:many.length})
   const api={
     getQueue:()=>({queued:list.slice(0,3),nextUp:list.slice(3)}),
     addToQueue:([x])=>list.push({...x,name:'Newly queued',uid:'added'}),
     removeFromQueue:([t])=>list.splice(key(t),1),
     reorderQueue:([t],pos)=>{const [entry]=list.splice(key(t),1);list.splice(key(pos.before||pos.after)+(pos.after?1:0),0,entry)},
     skipToNext:t=>window.skipped=t.uid,setShuffle:v=>window.shuffle=v,setRepeat:v=>window.repeat=v
   }
   window.Spicetify={
     Platform:{PlayerAPI:api,History:{location:{pathname:'/'},listen(){}},
      RootlistAPI:{getContents:async()=>({items:many.slice(0,40).map((t,j)=>({...t,name:'Playlist '+j,type:'playlist'}))})},
      LibraryAPI:{getTracks:async o=>tracks(o)},PlaylistAPI:{getContents:async(u,o)=>tracks(o)}},
     Player:{origin:{_state:{item:arts[1]}},data:{item:arts[1]},addEventListener(){},getVolume:()=>.7,getShuffle:()=>window.shuffle,getRepeat:()=>window.repeat,isPlaying:()=>window.playing,getProgress:()=>window.time||1000,getDuration:()=>202000,togglePlay(){window.playing=!window.playing}}
   }
 })
 await page.addScriptTag({path:'theme.js'})
 const $=s=>page.locator(s),click=s=>$(s).click(),shot=path=>page.screenshot({path})
 const wait=async(fn)=>page.waitForFunction(fn)
 await wait(()=>opened.at(-1)?.mode==='ring')
 await click('#weather');await click('#scenes [data-id="1"]');await click('#modes [data-id=wave]')
 await wait(()=>opened.at(-1)?.mode==='wave'&&opened[0].closed)
 await page.waitForTimeout(620);await shot('alpine-preview.jpg')
 await click('#modes [data-id=off]');await wait(()=>opened.every(x=>x.closed))
 assert.equal(await $('#screen').isVisible(),false)
 await click('#scenes [data-id="2"]')
 await click('#weather');await page.waitForTimeout(620)
 await shot('kyoto-preview.jpg')
 assert.equal(await page.evaluate(()=>localStorage.getItem('ah-room')),'2')
 assert.equal(await page.evaluate(()=>localStorage.getItem('ah-visualizer')),'off')
 console.log('rooms, live data routing, off and preference storage passed')
 await click('[data-key=shuffle]');assert.equal(await page.evaluate(()=>window.shuffle),true)
 for(const r of [1,2,0]){await click('[data-key=repeat]');assert.equal(await page.evaluate(()=>window.repeat),r)}
 await click('#queue');await click('#right');await click('#right')
 await page.waitForTimeout(430);await shot('queue-preview.jpg')
 assert.equal(await $('#upcoming h2').innerText(),'Low Tide')
 await click('#earlier');await wait(()=>list[1].uid==='id2')
 await click('#laterQ');await wait(()=>list[2].uid==='id2')
 await click('#first');await wait(()=>list[0].uid==='id2')
 await click('#remove');await wait(()=>!list.some(x=>x.uid==='id2')&&list.some(x=>x.uid==='duplicate'))
 await $('#stack').press('ArrowRight')
 await click('#now')
 assert.equal(await page.evaluate(()=>window.skipped),'id1')
 console.log('carousel, ordered edits with duplicates, shuffle and repeat passed')
 await click('#browse');await click('#tabs button:nth-child(2)')
 await $('.entry').first().waitFor()
 await $('.entry img').first().hover()
 await page.mouse.wheel(0,735)
 const top=()=>$('#results').evaluate(el=>el.scrollTop)
 await page.waitForTimeout(220)
 assert.ok(await top()>500)
 await $('#results').press('End');await click('.more')
 assert.equal(await $('.entry').count(),120)
 await $('#results').press('End');await click('.more')
 assert.equal(await $('.entry').count(),130)
 await $('.entry .add').last().click()
 await wait(()=>list.at(-1).uid==='added')
 await click('#tabs button:nth-child(3)');await $('#results').press('End')
 const pos=await top()
 assert.ok(pos>500)
 await $('.entry .cover').last().click()
 await click('#parent');assert.ok(Math.abs(await top()-pos)<5)
 await click('#close');await click('#queue')
 assert.match(await $('#count').textContent(),/10/)
 await click('#close')
 console.log('cover wheel, 130 tracks, queue add and Back scroll passed')
 await page.evaluate(()=>{
   const Lead={StartTime:500,Syllables:[{StartTime:500,EndTime:1100,Text:'Sta',IsPartOfWord:true},{StartTime:1100,EndTime:1400,Text:'rdust'}]}
   localStorage.setItem('liquid-lyrics-custom-sync:spotify:track:1',JSON.stringify({lyrics:{Type:'Syllable',Content:[{Lead}]}}))
   window.time=990
 })
 await click('#words');await $('.lit').waitFor()
 assert.equal(await $('.sing').textContent(),'Stardust')
 assert.equal(await $('.lit').innerText(),'a')
 await page.evaluate(()=>window.time=1101)
 await page.waitForFunction(()=>document.querySelector('#afterhours').shadowRoot.querySelector('.lit')?.textContent==='r')
 await click('#close');assert.deepEqual(errors,[])
 console.log('syllable grouping and per-letter timing passed')
 }finally{await b.close()}
})()
