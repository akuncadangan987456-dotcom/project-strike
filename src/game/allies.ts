import * as THREE from 'three';
import type { TargetVisual } from './targets';
export interface AllyVisual { group:THREE.Group; phase:number; nextShot:number; health:number; respawnAt:number }
export function createAllies(scene:THREE.Scene):AllyVisual[] {
 const armor=new THREE.MeshStandardMaterial({color:'#287b91',metalness:.35,roughness:.58});
 const dark=new THREE.MeshStandardMaterial({color:'#1e3038',metalness:.55,roughness:.5});
 const visor=new THREE.MeshStandardMaterial({color:'#9ce4dc',emissive:'#1b7777',emissiveIntensity:.45,metalness:.5,roughness:.28});
 return Array.from({length:4},(_,i)=>{
  const group=new THREE.Group();
  const body=new THREE.Mesh(new THREE.CapsuleGeometry(.34,.62,4,10),armor);body.position.y=1.35;body.castShadow=true;group.add(body);
  const head=new THREE.Mesh(new THREE.SphereGeometry(.23,14,12),dark);head.position.y=2.08;head.castShadow=true;group.add(head);
  const face=new THREE.Mesh(new THREE.BoxGeometry(.3,.07,.035),visor);face.position.set(0,2.1,.2);group.add(face);
  const pack=new THREE.Mesh(new THREE.BoxGeometry(.38,.48,.2),dark);pack.position.set(0,1.45,-.27);group.add(pack);
  for(const side of [-1,1]){
   const arm=new THREE.Mesh(new THREE.CapsuleGeometry(.075,.42,3,7),dark);arm.position.set(side*.42,1.32,.05);arm.rotation.z=side*-.12;group.add(arm);
   const leg=new THREE.Mesh(new THREE.CapsuleGeometry(.105,.48,3,7),dark);leg.position.set(side*.16,.48,0);group.add(leg);
  }
  const rifle=new THREE.Mesh(new THREE.BoxGeometry(.11,.12,.82),dark);rifle.position.set(.28,1.16,.38);rifle.rotation.x=-.12;group.add(rifle);
  const stripe=new THREE.Mesh(new THREE.BoxGeometry(.42,.07,.025),visor);stripe.position.set(0,1.55,.34);group.add(stripe);
  group.position.set((i%2===0?-1:1)*1.8,0,7+Math.floor(i/2)*1.7);
  scene.add(group);return {group,phase:i*1.7,nextShot:1+i*.22,health:100,respawnAt:0};
 });
}
/** Four squadmates follow the player and autonomously engage visible hostile targets. */
export function updateAllies(allies:AllyVisual[],player:THREE.Vector3,yaw:number,time:number,dt:number,targets:TargetVisual[]=[],onHit?:(id:number)=>void,occluders:THREE.Object3D[]=[]) {
 const forwardX=-Math.sin(yaw),forwardZ=-Math.cos(yaw),rightX=Math.cos(yaw),rightZ=-Math.sin(yaw);
 const ray=new THREE.Raycaster();
 for(let i=0;i<allies.length;i++){
  const ally=allies[i];const row=Math.floor(i/2),side=i%2===0?-1:1;
  const tx=player.x-forwardX*(2.8+row*2.3)+rightX*side*1.55;
  const tz=player.z-forwardZ*(2.8+row*2.3)+rightZ*side*1.55;
  const dx=tx-ally.group.position.x,dz=tz-ally.group.position.z;
  const dist=Math.hypot(dx,dz);const step=Math.min(dist,Math.max(0,dt)*4.2);
  if(dist>.15){ally.group.position.x+=dx/dist*step;ally.group.position.z+=dz/dist*step;}
  ally.group.position.x=THREE.MathUtils.clamp(ally.group.position.x,-11.7,11.7);
  ally.group.position.z=THREE.MathUtils.clamp(ally.group.position.z,-28.5,10.5);
  ally.group.position.y=Math.abs(Math.sin(time*7+ally.phase))*.025;

  // Prioritize the closest living enemy. A clear ray is required before firing.
  let target:TargetVisual|undefined;let nearest=25;
  for(const candidate of targets){
   if(candidate.state.health<=0||!candidate.group.visible)continue;
   const d=ally.group.position.distanceTo(candidate.group.position);
   if(d<nearest){nearest=d;target=candidate;}
  }
  if(target&&time>=ally.nextShot){
   const origin=new THREE.Vector3(ally.group.position.x,1.55,ally.group.position.z);
   const aim=target.group.position.clone().add(new THREE.Vector3(0,1.35,0));
   const direction=aim.sub(origin);const distance=direction.length();
   ray.set(origin,direction.normalize());
   const obstruction=occluders.length?ray.intersectObjects(occluders,false)[0]:undefined;
   const intersections=ray.intersectObjects(target.group.children,true);
   const hit=intersections.find(h=>h.object.userData['targetId']===target!.state.id);
   if(hit&&distance<25&&(!obstruction||obstruction.distance>=distance-.5)){
    ally.group.rotation.y=Math.atan2(target.group.position.x-ally.group.position.x,target.group.position.z-ally.group.position.z);
    onHit?.(target.state.id);
    ally.nextShot=time+1.05+(i%3)*.18;
   }else{
    ally.group.rotation.y=Math.atan2(player.x-ally.group.position.x,player.z-ally.group.position.z);
   }
  }else{
   ally.group.rotation.y=Math.atan2(player.x-ally.group.position.x,player.z-ally.group.position.z);
  }
 }
}
