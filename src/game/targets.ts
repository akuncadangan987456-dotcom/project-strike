import * as THREE from 'three';
import type { TargetState } from './sim/session';
export interface TargetVisual { group:THREE.Group; material:THREE.MeshStandardMaterial; bar:THREE.Mesh; state:TargetState }
export function createTargets(scene:THREE.Scene,targets:TargetState[]) {
 return targets.map(t=>{
  const group=new THREE.Group(); group.position.set(t.x,0,t.z);
  const material=new THREE.MeshStandardMaterial({color:'#df6848',roughness:.55,metalness:.35});
  const dark=new THREE.MeshStandardMaterial({color:'#252e32',metalness:.6,roughness:.45});
  const part=(geo:THREE.BufferGeometry,mat:THREE.Material,y:number)=>{const m=new THREE.Mesh(geo,mat);m.position.y=y;m.castShadow=geo instanceof THREE.BoxGeometry;m.userData['targetId']=t.id;group.add(m);return m;};
  const body=part(new THREE.BoxGeometry(.82,.95,.48),material,1.4);body.userData['head']=false;
  const head=part(new THREE.BoxGeometry(.44,.44,.44),material,2.13);head.userData['head']=true;
  part(new THREE.CylinderGeometry(.08,.08,.9,8),dark,.5);
  part(new THREE.CylinderGeometry(.55,.65,.12,16),dark,.08);
  const visor=part(new THREE.BoxGeometry(.3,.08,.015),new THREE.MeshBasicMaterial({color:'#ffe4b3'}),2.17);visor.position.z=.23;
  const plate=part(new THREE.BoxGeometry(.35,.43,.02),dark,1.45);plate.position.z=.25;
  const ring=part(new THREE.TorusGeometry(.12,.018,6,16),new THREE.MeshBasicMaterial({color:'#f2b784'}),1.45);ring.position.z=.28;
  const bar=part(new THREE.BoxGeometry(.85,.045,.02),new THREE.MeshBasicMaterial({color:'#bfe3cf'}),2.6);bar.castShadow=false;
  scene.add(group);return {group,material,bar,state:t};
 });
}
export function updateTargets(visuals:TargetVisual[],time:number) { for(const v of visuals){v.group.visible=v.state.health>0; const hit=time-v.state.hitAt; v.material.emissive.set(hit<.12?'#ad3f1b':'#000000'); v.group.rotation.x=hit<.2?-Math.sin(hit*15)*.07:0; v.bar.scale.x=Math.max(.001,v.state.health/100); } }