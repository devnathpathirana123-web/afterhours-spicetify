import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js'
import {gsap} from 'gsap'
export function room(host){
 const scene=new T.Scene(), cam=new T.OrthographicCamera(-7,7,4,-4,.1,80)
 const gl=new T.WebGLRenderer({alpha:true,antialias:true})
 host.append(gl.domElement)
 gl.setPixelRatio(Math.min(devicePixelRatio,2))
 const pm=new T.PMREMGenerator(gl),env=new RoomEnvironment()
 scene.environment=pm.fromScene(env).texture
 scene.environmentIntensity=.23;env.dispose();pm.dispose()
 cam.position.set(0,3.85,21);cam.lookAt(0,0,0)
 const group=(p,x=0,y=0,z=0)=>{let g=new T.Group();p.add(g);g.position.set(x,y,z);return g}
 const deck=group(scene,1.1,-1.81,0)
 const resize=()=>{
   if(!host.clientWidth)return
   Object.assign(cam,{left:-7.93,right:7.93,top:4.96,bottom:-4.96})
   cam.updateProjectionMatrix();gl.setSize(host.clientWidth,host.clientHeight)
 }
 new ResizeObserver(resize).observe(host);resize()
 function mesh(p,geo,m,x,y,z){
   let o=new T.Mesh(geo,m.isMaterial?m:new T.MeshStandardMaterial({color:m}))
   o.position.set(x,y,z);p.add(o);return o
 }
 const box=(p,w,h,d,m,x=0,y=0,z=0,r=.025)=>mesh(p,r?new RoundedBoxGeometry(w,h,d,2,r):new T.BoxGeometry(w,h,d),m,x,y,z)
 const disc=(p,r,h,m,x,y,z)=>mesh(p,new T.CylinderGeometry(r,r,h,96),m,x,y,z)
 const metal=new T.MeshStandardMaterial({color:0xe1ba85,roughness:.29,metalness:.84}),black=0x141314
 function canvas(w,h,paint){
   let c=document.createElement('canvas');c.width=w;c.height=h
   paint(c.getContext('2d'));let t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t
 }
 const shadow=canvas(256,256,c=>{
   let g=c.createRadialGradient(128,128,90,128,128,128)
   g.addColorStop(0,'#000');g.addColorStop(1,'#0000');c.fillStyle=g;c.fillRect(0,0,256,256)
 })
 mesh(deck,new T.PlaneGeometry(4.55,4.55),new T.MeshBasicMaterial({map:shadow,transparent:true,depthWrite:false}),-.49,.51,0).rotation.x=-Math.PI/2
 const bounce=new T.PointLight(0xffac60,62,16);bounce.position.set(-5,5,2);scene.add(bounce)
 const sky=new T.DirectionalLight(0xffdfb4,.9);sky.position.set(3,5,-5);scene.add(sky)
 function light(i){
   bounce.color.setHex([0xffae65,0xff8844,0xffb094][i])
   sky.color.setHex([0xffdfb4,0x9ebfff,0xe2afff][i])
   metal.color.setHex([0xe7b777,0xf4d1a6,0xf4bb93][i])
 }
 const cx=-.49
 for(let [y,r,h,m] of [[.65,1.87,.1,black],[.73,1.84,.11,metal],[.79,1.81,.035,black],[.88,.034,.21,metal]])disc(deck,r,h,m,cx,y,0)
 for(let j=0;j<3;j++)disc(deck,1.845,.009,black,cx,.701+j*.028,0)
 disc(deck,.32,.11,metal,1.93,.63,-1.26)
 disc(deck,.26,.26,black,1.93,.78,-1.26)
 for(let j=0;j<5;j++)disc(deck,.264,.008,metal,1.93,.68+j*.04,-1.26)
 const arm=group(deck,1.93,1.04,-1.26)
 disc(arm,.21,.4,black,0,-.07,0);disc(arm,.16,.06,metal,0,.15,0)
 disc(arm,.17,.35,metal,0,0,-.39).rotation.x=1.57
 disc(arm,.044,2.61,metal,0,0,1.16).rotation.x=1.57
 box(arm,.19,.14,.43,black,-.058,0,2.43).rotation.y=-.32
 box(arm,.13,.09,.19,0xd2682b,-.09,-.11,2.52)
 const vinyl=group(deck,cx,.84,0)
 disc(vinyl,1.76,.045,0x070709,0,0,0)
 const grooves=canvas(1024,1024,c=>{
   c.translate(512,512);let g=c.createConicGradient(0,0,0)
   for(let j=0;j<=8;j++)g.addColorStop(j/8,['#09090b','#46434a','#111014','#16171c'][j%4])
   c.fillStyle=g;c.fillRect(-512,-512,1024,1024)
   for(let i=160;i<512;i+=2){c.strokeStyle=i%58===0?'#000':'#0007';c.beginPath();c.arc(0,0,i,0,7);c.stroke()}
 })
 const face=(p,r,map,y)=>{let o=mesh(p,new T.CircleGeometry(r,128),new T.MeshBasicMaterial({map,side:T.DoubleSide}),0,y,0);o.rotation.x=-Math.PI/2;return o}
 face(vinyl,1.76,grooves,.024)
 const fallback=canvas(512,512,c=>{
   c.fillStyle='#191b28';c.fillRect(0,0,512,512)
   for(let i=0;i<28;i++){c.fillStyle='hsl('+(15+i)+',78%,'+(39+i)+'%)';c.fillRect(85,90+i*10,342,7)}
   c.fillStyle='#ffebca';c.font='italic 62px Georgia';c.fillText('Afterhours',88,449)
 })
 const label=face(vinyl,.585,fallback,.029)
 // The record has a pressed center, a printed paper ring and a separate steel spindle.
 for(const [r,size,color] of [[.583,.008,0x160e0a],[.547,.004,0xe6cc9d],[.145,.007,0x59402c]]){
   mesh(vinyl,new T.TorusGeometry(r,size,6,100),color,0,.035,0).rotation.x=-Math.PI/2
 }
 disc(vinyl,.061,.014,0x201a13,0,.039,0)
 function printLabel(source){
   return canvas(512,512,c=>{
     c.fillStyle='#dec598';c.fillRect(0,0,512,512)
     c.save();c.beginPath();c.arc(256,256,224,0,Math.PI*2);c.clip()
     c.drawImage(source,25,25,462,462)
     c.fillStyle='#76401723';c.fillRect(0,0,512,512);c.restore()
     c.fillStyle='#36251c';c.font='bold 15px monospace';c.textAlign='center'
     const line='A F T E R H O U R S     •     S T E R E O     •     3 3 ⅓     R P M     •     S I D E   A     •     '
     c.translate(256,256)
     for(const letter of line){c.fillText(letter,0,-227);c.rotate(2*Math.PI/line.length)}
   })
 }
 const jacket=host.querySelector('#jacket'),artwork=host.querySelector('#artwork')
 const screen=host.querySelector('#screen')
 let tl,art=fallback,stamp=0,busy=false
 function change(url,animate,title){
   const id=++stamp
   function set(t){if(id!==stamp){t.dispose();return}
     if(art!==fallback)art.dispose()
     if(label.material.map!==fallback)label.material.map.dispose()
     art=t;label.material.map=printLabel(t.image)
     artwork.src=t.image.src||t.image.toDataURL()
     artwork.alt=title||'Afterhours'
     host.getRootNode().querySelector("#fad-art-image").src=artwork.src
   }
   set(fallback)
   if(url)new T.TextureLoader().load(url,t=>{t.colorSpace=T.SRGBColorSpace;set(t)},undefined,()=>{
     if(id===stamp){artwork.src=url;host.getRootNode().querySelector('#fad-art-image').src=url}
   })
   tl?.kill();busy=animate
   vinyl.position.set(cx,.84,0);vinyl.rotation.x=0;gsap.set(jacket,{yPercent:0})
   if(!animate)return
   // Lift the jacket clear of the crate, slide the LP sideways, then lower it.
   vinyl.position.set(5.04,4.36,-.28);vinyl.rotation.set(Math.PI/2,0,0)
   vinyl.scale.setScalar(.70);vinyl.visible=false;arm.rotation.y=-.1
   tl=gsap.timeline({defaults:{ease:'power2.inOut'},onComplete:()=>busy=false})
     .to(jacket,{yPercent:-116,duration:.48})
     .set(vinyl,{visible:true})
     .to(vinyl.position,{x:2.28,duration:.73})
     .to(jacket,{yPercent:0,duration:.68},1.12)
     .to(vinyl.rotation,{x:0,duration:.72},1.15)
     .to(vinyl.scale,{x:1,y:1,z:1,duration:.72},1.15)
     .to(vinyl.position,{x:cx,y:2.65,z:0,duration:.72},1.15)
     .to(vinyl.position,{y:.84,duration:.45,ease:'power2.out'})
 }
 function render(dt,playing,progress,paint,time){
   const clock=host.querySelector('#clock')
   if(clock.textContent!==time)clock.textContent=time
   if(!busy){vinyl.visible=true;vinyl.scale.setScalar(1)
     if(playing)vinyl.rotation.y-=dt*3.49
     arm.rotation.y+=((playing?-.41-.32*progress:-.1)-arm.rotation.y)*Math.min(1,dt*5)
   }
   paint(screen);gl.render(scene,cam)
 }
 return {change,render,light}
}
