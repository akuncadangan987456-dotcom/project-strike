import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { OBSTACLES } from './player';
export function buildFacility(renderer:THREE.WebGLRenderer) {
 const scene=new THREE.Scene();scene.background=new THREE.Color('#263337');scene.fog=new THREE.Fog('#263337',28,80);
 const pmrem=new THREE.PMREMGenerator(renderer);const room=new RoomEnvironment();const env=pmrem.fromScene(room,.04);scene.environment=env.texture;scene.environmentIntensity=.38;room.dispose();pmrem.dispose();
 const floorCanvas=document.createElement('canvas');floorCanvas.width=floorCanvas.height=256;const ctx=floorCanvas.getContext('2d');
 if(ctx){ctx.fillStyle='#646e6c';ctx.fillRect(0,0,256,256);for(let i=0;i<8000;i++){const n=Math.random();ctx.fillStyle=n>.5?'rgba(220,229,217,.055)':'rgba(12,26,28,.06)';ctx.fillRect(Math.random()*256,Math.random()*256,2,2);}ctx.strokeStyle='#475350';ctx.lineWidth=2;ctx.strokeRect(1,1,254,254);}
 const texture=new THREE.CanvasTexture(floorCanvas);texture.wrapS=texture.wrapT=THREE.RepeatWrapping;texture.repeat.set(12,20);texture.colorSpace=THREE.SRGBColorSpace;texture.anisotropy=4;
 const concrete=new THREE.MeshStandardMaterial({color:'#9aaba5',map:texture,roughness:.92});
 const floor=new THREE.Mesh(new THREE.BoxGeometry(26,.4,42),concrete);floor.position.set(0,-.2,-9);floor.receiveShadow=true;scene.add(floor);
 const materials={wall:new THREE.MeshStandardMaterial({color:'#667575',map:texture,roughnessMap:texture,roughness:.9}),steel:new THREE.MeshStandardMaterial({color:'#263a40',metalness:.65,roughness:.5}),orange:new THREE.MeshStandardMaterial({color:'#ae5838',metalness:.3,roughness:.7}),dark:new THREE.MeshStandardMaterial({color:'#34454b',map:texture,roughnessMap:texture,metalness:.35,roughness:.65}),paint:new THREE.MeshStandardMaterial({color:'#d0b379',roughness:.9}),lamp:new THREE.MeshBasicMaterial({color:'#deeee8'})};
 const batches=new Map<THREE.Material,THREE.BufferGeometry[]>();
 const box=(x:number,y:number,z:number,w:number,h:number,d:number,material:THREE.Material)=>{const geo=new THREE.BoxGeometry(w,h,d);geo.translate(x,y,z);const list=batches.get(material)??[];list.push(geo);batches.set(material,list);};
 box(-13,4,-9,.6,8,42,materials.wall);box(13,4,-9,.6,8,42,materials.wall);box(0,4,-30,26,8,.6,materials.wall);
 box(0,7.8,-9,26,.3,42,materials.dark);
 for(let z=9;z>=-29;z-=6){box(-12.6,4,z,.6,8,.7,materials.steel);box(12.6,4,z,.6,8,.7,materials.steel);box(0,7.3,z,26,.5,.4,materials.steel);box(0,7.03,z,16,.045,.16,materials.lamp);}
 // Back-wall shutters, modular wall panels, and catwalk.
 for(let x=-9;x<=9;x+=6){box(x,2.4,-29.6,4.8,4.8,.22,materials.orange);for(let y=.5;y<4.8;y+=.25)box(x,y,-29.4,4.8,.035,.05,materials.dark);box(x,5.8,-29.3,4.8,1.1,.1,materials.steel);}
 box(0,5,-27,25,.25,2.3,materials.steel);box(0,6,-25.9,25,.07,.06,materials.paint);box(0,5.55,-25.9,25,.06,.06,materials.steel);
 for(let x=-12;x<=12;x+=1.5)box(x,5.55,-25.9,.045,1.1,.045,materials.steel);
 for(let z=6;z>-29;z-=4){box(-12.63,2,z,.09,2.5,3.4,materials.dark);box(12.63,2,z,.09,2.5,3.4,materials.dark);box(-12.55,3.8,z,.1,.07,3.4,materials.orange);box(12.55,3.8,z,.1,.07,3.4,materials.orange);}
 // Floor boundaries and numbered shooting lanes (above ground, not coplanar).
 for(const x of [-8,-4,0,4,8]){box(x,.013,-14,.045,.02,24,materials.paint);box(x,.014,2,2.7,.02,.08,materials.paint);}
 box(0,.013,1,20,.022,.08,materials.orange);for(let x=-10;x<10;x+=.7)box(x,.016,1.25,.35,.02,.22,materials.paint);
 for(const o of OBSTACLES){box(o.x,1.05,o.z,o.w,2.1,o.d,materials.dark);box(o.x,2.13,o.z,o.w+.05,.08,o.d+.05,materials.steel);for(let i=-1;i<=1;i++)box(o.x+i*o.w*.3,1.05,o.z+o.d/2+.02,.06,1.9,.045,materials.steel);box(o.x,1.5,o.z+o.d/2+.05,.6,.18,.035,materials.orange);}
 // Tactical lane dressing: hazard borders, numbered cover blocks, and light housings.
 for (const x of [-11.7,11.7]) {
   box(x,.025,-7, .12,.035,30,materials.orange);
   for(let z=-20;z<7;z+=1.2) box(x,.05,z,.16,.04,.42,materials.paint);
 }
 // Low modular cover blocks give the range a more tactical, readable layout.
 for (const [x,z,w,d] of [[-6,-5,2.4,1.1],[6,-5,2.4,1.1],[-2,-21,2.1,1.2],[3,-24,2.2,1.1]] as const) {
   box(x,.72,z,w,1.44,d,materials.steel);
   box(x,1.47,z,w+.08,.08,d+.08,materials.orange);
   box(x,.78,z-d/2-.025,w*.72,.42,.035,materials.dark);
   for(let k=-1;k<=1;k++) box(x+k*w*.28,.72,z+d/2+.03,.045,1.1,.045,materials.paint);
 }
 // Two original objective-site layouts establish readable A/B spaces for the future round mode.
 for (const [cx, cz, tag] of [[-6,-11,'A'],[6,-21,'B']] as const) {
   const w=7.2, d=6.2;
   box(cx-w/2,.025,cz,w,.035,.12,materials.orange);
   box(cx+w/2,.025,cz,w,.035,.12,materials.orange);
   box(cx,.025,cz-d/2,.12,.035,d,materials.orange);
   box(cx,.025,cz+d/2,.12,.035,d,materials.orange);
   for (let i=-2;i<=2;i++) {
     box(cx+i*1.15,.03,cz-d/2+.45,.58,.035,.09,materials.paint);
     box(cx+i*1.15,.03,cz+d/2-.45,.58,.035,.09,materials.paint);
   }
   box(cx,.035,cz,2.1,.035,.12,materials.paint);
   box(cx,.035,cz, .12,.035,2.1,materials.paint);
   // Low cover at each site's approach keeps the silhouette readable from the main lane.
   for (const side of [-1,1]) {
     box(cx+side*4.4,.62,cz,1.05,1.24,2.25,materials.dark);
     box(cx+side*4.4,1.27,cz,1.12,.08,2.32,materials.orange);
   }
 }
 // Ceiling-mounted light housings add depth without expensive dynamic lights.
 for(let z=5;z>-28;z-=8) {
   box(0,7.55,z,3.2,.18,.72,materials.steel);
   box(0,7.43,z,2.7,.045,.38,materials.lamp);
 }
 // Training consoles close to the player.
 box(-8,.7,6,2.5,1.4,1.2,materials.steel);box(-8,1.45,6,2.6,.1,1.3,materials.dark);box(-8,1.51,6,1.2,.035,.6,materials.lamp);
 for(const [mat,geos] of batches){const merged=mergeGeometries(geos);if(merged){const mesh=new THREE.Mesh(merged,mat);mesh.castShadow=mat!==materials.lamp&&mat!==materials.paint;mesh.receiveShadow=true;scene.add(mesh);}geos.forEach(g=>g.dispose());}
 const label=(text:string,x:number,y:number,z:number,size:number,color='#dfdbcb')=>{const c=document.createElement('canvas');c.width=512;c.height=128;const cx=c.getContext('2d');if(cx){cx.fillStyle=color;cx.font='bold 64px sans-serif';cx.textAlign='center';cx.fillText(text,256,88);}const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;const m=new THREE.Mesh(new THREE.PlaneGeometry(size,size/4),new THREE.MeshBasicMaterial({map:t,transparent:true,depthWrite:false}));m.position.set(x,y,z);scene.add(m);};
 label('SITE A',-6,3.25,-11,2.2,'#e7bd85');label('SITE B',6,3.25,-21,2.2,'#e7bd85');
 label('SECTOR 07',0,6,-29.12,5);label('STRIKE / TRAINING DIVISION',0,7.02,-29.1,8,'#b4c3c0');
 [-8,-4,0,4,8].forEach((x,i)=>label(`0${i+1}`,x,.7,-29.05,1.2));
 const sun=new THREE.DirectionalLight('#e6e8d5',3.2);sun.position.set(-7,13,8);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);sun.shadow.normalBias=.04;sun.shadow.bias=-.0002;Object.assign(sun.shadow.camera,{left:-22,right:22,top:25,bottom:-25,near:.5,far:65});sun.target.position.set(0,0,-10);scene.add(sun,sun.target);
 const fill=new THREE.PointLight('#b5d9e3',65,35,2);fill.position.set(6,5,-16);scene.add(fill);
 const warm=new THREE.PointLight('#ee9a65',38,20,2);warm.position.set(-8,4,-25);scene.add(warm);
 return {scene,env,sun};
}