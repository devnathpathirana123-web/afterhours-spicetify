const {chromium}=require('playwright')
;(async()=>{
const b=await chromium.launch({args:['--enable-unsafe-swiftshader']})
try{
const p=await b.newPage({viewport:{width:1280,height:760}})
const errors=[];p.on('pageerror',e=>errors.push(e.message))
await p.route("**/*",r=>r.fulfill({body:"<html></html>",contentType:"text/html"}));await p.goto("https://local.test/")
await p.setContent('<div class="Root__main-view" style="position:fixed;inset:0"></div>')
await p.evaluate(()=>{
let song
window.Spicetify={Platform:{RootlistAPI:{getContents:async()=>({items:[{name:"Jazz",type:"folder",items:[{type:"playlist",uri:"spotify:playlist:1",name:"Sax"}]}]})},LibraryAPI:{getTracks:async()=>({items:[{uri:"spotify:track:3",name:"Blues"}]})},History:{location:{pathname:'/'},listen(){}}},GraphQL:{Definitions:{},Request:async()=>({data:{searchV2:{tracksV2:{items:[{item:{data:{name:'Golden',uri:'spotify:track:2',artists:{items:[{profile:{name:'Artist'}}]}}}}]}}}})},Player:{setVolume:v=>window.vol=v,getVolume:()=>.45,seek:v=>window.pos=v,addEventListener:(e,f)=>song=f,isPlaying:()=>false,getDuration:()=>100000,getProgress:()=>window.playhead??20000,playUri(uri){this.data={item:{uri,name:'Golden'}};song()}}}
})
await p.addScriptTag({path:'theme.js'})
await p.waitForTimeout(1000)
await p.screenshot({path:'preview.jpg'})
p.setDefaultTimeout(4000)
await p.click('.hit[data-act=turn]');await p.screenshot({path:'turn-test.jpg'});await p.click('#close')
await p.locator('#volume').press('ArrowUp');await p.locator('#scrub').press('ArrowRight')
console.log(await p.evaluate(()=>[window.vol,window.pos]))
await p.click('#browse');await p.getByText('Liked Songs',{exact:true}).click();await p.waitForSelector('#results b')
await p.locator('#tabs button').last().click();await p.getByText('Jazz',{exact:true}).click();await p.waitForSelector('#results b')
await p.fill('#library input','Gold');await p.click('#results button',{timeout:4000})
await p.waitForTimeout(1000);await p.screenshot({path:'motion.jpg'})
await p.waitForTimeout(1750)
await p.evaluate(()=>{
 const Content=Array.from({length:15},(_,i)=>({Lead:{StartTime:i*3000,Syllables:('A little jazz at midnight').split(' ').map((Text,j)=>({Text,StartTime:i*3000+j*600,EndTime:i*3000+j*600+600}))}}))
 localStorage.setItem('liquid-lyrics-custom-sync:spotify:track:2',JSON.stringify({lyrics:{Type:'Syllable',Content}}))
 window.playhead=700
})
await p.click('#words');await p.waitForSelector('#music #mast')
const assert=require('node:assert/strict')
await p.waitForSelector('.sing');assert.equal(await p.locator('.sing').textContent(),'little')
await p.screenshot({path:'gazette-preview.jpg'})
await p.evaluate(()=>window.playhead=23100)
await p.waitForFunction(()=>document.querySelector('#afterhours').shadowRoot.querySelector('#folio').textContent.startsWith('Page 2'))
await p.click('#prior');await p.waitForSelector('#follow');await p.click('#follow')
await p.waitForFunction(()=>document.querySelector('#afterhours').shadowRoot.querySelector('#folio').textContent.startsWith('Page 2'))
await p.click('#close');await p.click('.hit[data-act=lyrics]');await p.waitForSelector('#music #mast')
console.log('word sync, page flip, follow and laptop passed')

console.log(await p.locator('strong').textContent())
await p.click("#close");await p.click("#focus");await p.getByText("Vinyl mode").click({timeout:2500});await p.waitForSelector("#browse")
await p.evaluate(()=>{const h=Spicetify.Platform.History;h.push=path=>h.location.pathname=path;h.push('/playlist/demo');window.dispatchEvent(new Event('resize'))})
await p.getByRole('button',{name:'Vinyl mode'}).click()
await p.waitForSelector('#browse')
assert.equal(await p.evaluate(()=>Spicetify.Platform.History.location.pathname),'/')
await p.click('#queue')
for(const hidden of [true,false]){
 await p.evaluate(v=>{Object.defineProperty(document,'hidden',{value:v,configurable:true});document.dispatchEvent(new Event('visibilitychange'))},hidden)
}
assert.ok(await p.locator('#upcoming').isVisible())
assert.deepEqual(errors,[])
console.log('Vinyl mode from regular Home and playlist, background panel preservation passed')
}finally{await b.close()}
})()
