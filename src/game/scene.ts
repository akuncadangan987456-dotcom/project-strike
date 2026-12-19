import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// Original three-lane tactical arena: two bomb sites, a contested mid lane,
// covered rotations and distinct attacker/defender approaches.
export function buildFacility(renderer:THREE.WebGLRenderer) {
 const scene=new THREE.Scene();
 scene.background=new THREE.Color('#202b32'); scene.fog=new THREE.Fog('#202b32',34,82);
 const pmrem=new THREE.PMREMGenerator(renderer); const room=new RoomEnvironment();
 const env=pmrem.fromScene(room,.04); scene.environment=env.texture; scene.environmentIntensity=.42; room.dispose(); pmrem.dispose();
 const floorMat=new THREE.MeshStandardMaterial({color:'#777f7c',roughness:.94});
 const floor=new THREE.Mesh(new THREE.BoxGeometry(27,.5,44),floorMat); floor.position.set(0,-.25,-9); floor.receiveShadow=true; scene.add(floor);
 const mat={
  wall:new THREE.MeshStandardMaterial({color:'#46575c',roughness:.88}),
  concrete:new THREE.MeshStandardMaterial({color:'#84908b',roughness:.9}),
  steel:new THREE.MeshStandardMaterial({color:'#273b43',metalness:.62,roughness:.48}),
  orange:new THREE.MeshStandardMaterial({color:'#bd6744',metalness:.25,roughness:.68}),
  sand:new THREE.MeshStandardMaterial({color:'#b8a17a',roughness:.92}),
  paint:new THREE.MeshStandardMaterial({color:'#e1c48b',roughness:.8}),
  lamp:new THREE.MeshBasicMaterial({color:'#d5e9df'})
 };
 const batches=new Map<THREE.Material,THREE.BufferGeometry[]>();
 const box=(x:number,y:number,z:number,w:number,h:number,d:number,m:THREE.Material)=>{
  const g=new THREE.BoxGeometry(w,h,d); g.translate(x,y,z);
  const a=batches.get(m)??[]; a.push(g); batches.set(m,a);
 };
 // Outer perimeter and entry gates.
 box(-13.35,3.2,-9,.7,6.4,43,mat.wall); box(13.35,3.2,-9,.7,6.4,43,mat.wall);
 box(0,3.2,-31,27,6.4,.7,mat.wall); box(0,3.2,13,27,6.4,.7,mat.wall);
 // Three routes: west/A, central MID and east/B, with connecting rotations.
 box(-4.9,1.55,-11.2,.42,3.1,13,mat.wall);
 box(4.9,1.55,-11.2,.42,3.1,13,mat.wall);
 box(-9.7,1.4,-23,6.3,2.8,.45,mat.wall);
 box(9.7,1.4,-23,6.3,2.8,.45,mat.wall);
 // Mid lane pillars and hard cover.
 for(const [x,z,w,d] of [[-2.2,-10,1.7,2.2],[2.2,-10,1.7,2.2],[0,-16,2.2,1.7],[-2.3,-20,1.5,2.4],[2.3,-20,1.5,2.4]] as const){
  box(x,.95,z,w,1.9,d,mat.steel); box(x,1.94,z,w+.1,.12,d+.1,mat.orange);
 }
 // A site (west) and B site (east): raised site markings, crates and back walls.
 for(const [cx,cz] of [[-8,-22],[8,-22]] as const){
  box(cx, .018, cz-4.2, 8,.035,.12,mat.orange); box(cx,.018,cz+4.2,8,.035,.12,mat.orange);
  box(cx-4,.018,cz,.12,.035,8.4,mat.orange); box(cx+4,.018,cz,.12,.035,8.4,mat.orange);
  box(cx,.03,cz,2.1,.04,.12,mat.paint); box(cx,.03,cz,.12,.04,2.1,mat.paint);
  box(cx-2.45,.95,cz-1.3,1.8,1.9,1.8,mat.concrete);
  box(cx+2.4,.72,cz+1.45,2.2,1.44,1.6,mat.steel);
  box(cx+2.4,1.48,cz+1.45,2.3,.1,1.7,mat.orange);
  box(cx,.9,cz+3.5,3.2,1.8,.8,mat.wall);
 }
 // Spawn-side cover, short connectors and elevated visual structures.
 for(const [x,z,w,d] of [[-8,3,3,1.8],[8,3,3,1.8],[-6,-7,2.4,1.4],[6,-7,2.4,1.4],[-10,-14,2,2],[10,-14,2,2],[-7,-28,2.2,1.6],[7,-28,2.2,1.6]] as const){
  box(x,.82,z,w,1.64,d,mat.steel); box(x,1.67,z,w+.08,.1,d+.08,mat.orange);
 }
 // Industrial trim, site lighting and readable navigation signage.
 for(let z=8;z>-29;z-=8){box(0,5.5,z,1.8,.22,.65,mat.steel);box(0,5.35,z,1.35,.06,.35,mat.lamp);}
 for(const [x,z,t] of [[-8,-17,'SITE A'],[8,-17,'SITE B'],[0,-8,'MID'] ] as const){
  const c=document.createElement('canvas');c.width=512;c.height=128;const ctx=c.getContext('2d');
  if(ctx){ctx.fillStyle='#f1d6a2';ctx.font='bold 68px sans-serif';ctx.textAlign='center';ctx.fillText(t,256,88);}
  const tex=new THREE.CanvasTexture(c);tex.colorSpace=THREE.SRGBColorSpace;
  const sign=new THREE.Mesh(new THREE.PlaneGeometry(3.5,.88),new THREE.MeshBasicMaterial({map:tex,transparent:true,depthWrite:false}));
  sign.position.set(x,3.2,z); scene.add(sign);
 }
 for(const [m,geos] of batches){const merged=mergeGeometries(geos);if(merged){const mesh=new THREE.Mesh(merged,m);mesh.castShadow=true;mesh.receiveShadow=true;scene.add(mesh);}geos.forEach(g=>g.dispose());}
 const sun=new THREE.DirectionalLight('#f3e7d1',3.0);sun.position.set(-8,16,7);sun.castShadow=true;
 sun.shadow.mapSize.set(1024,1024);sun.shadow.normalBias=.04;sun.shadow.bias=-.0002;
 Object.assign(sun.shadow.camera,{left:-24,right:24,top:28,bottom:-28,near:.5,far:70});
 sun.target.position.set(0,0,-12);scene.add(sun,sun.target);
 const fill=new THREE.PointLight('#a9d5dc',58,38,2);fill.position.set(0,5,-14);scene.add(fill);
 const warm=new THREE.PointLight('#f0a16d',34,24,2);warm.position.set(-8,4,-23);scene.add(warm);
 return {scene,env,sun};
}
