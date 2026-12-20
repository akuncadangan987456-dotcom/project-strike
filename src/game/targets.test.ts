import { it, expect } from 'vitest';
import * as THREE from 'three';
import { createTargets, findCoverPosition, updateTargets } from './targets';
import { LocalTraining } from './sim/session';

it('centered raycast hits the live dummy body and a raised ray hits its head',()=>{
 const session=new LocalTraining(),scene=new THREE.Scene();createTargets(scene,session.targets);scene.updateMatrixWorld(true);
 const ray=new THREE.Raycaster(new THREE.Vector3(0,1.7,7),new THREE.Vector3(0,0,-1));
 const first=()=>ray.intersectObjects(scene.children,true).find(h=>h.object.userData['head']!==undefined);
 const body=first();expect(body?.object.userData['targetId']).toBe(2);expect(body?.object.userData['head']).toBe(false);
 ray.set(new THREE.Vector3(0,2.13,7),new THREE.Vector3(0,0,-1));expect(first()?.object.userData['head']).toBe(true);
});

it('bots do not damage the player through solid cover',()=>{
 const session=new LocalTraining(),scene=new THREE.Scene();
 const bots=createTargets(scene,session.targets);
 const wall=new THREE.Mesh(new THREE.BoxGeometry(4,4,.6),new THREE.MeshBasicMaterial());
 wall.position.set(-7,1.5,-10);scene.add(wall);scene.updateMatrixWorld(true);
 let damage=0;
 updateTargets(bots.slice(0,1),2,new THREE.Vector3(-7,1.7,-7),true,n=>{damage+=n;},false,[wall]);
 expect(damage).toBe(0);
});

it('bots can fire when they have a clear close-range shot',()=>{
 const session=new LocalTraining(),scene=new THREE.Scene();
 const bots=createTargets(scene,session.targets);
 let damage=0;
 updateTargets(bots.slice(0,1),2,new THREE.Vector3(-7,1.7,-7),true,n=>{damage+=n;},false,[]);
 expect(damage).toBe(7);
});


it('finds a nearby bot position hidden behind solid cover',()=>{
 const scene=new THREE.Scene();
 const wall=new THREE.Mesh(new THREE.BoxGeometry(8,4,.6),new THREE.MeshBasicMaterial());
 wall.position.set(0,1.5,-3);scene.add(wall);scene.updateMatrixWorld(true);
 const cover=findCoverPosition(0,-6,new THREE.Vector3(0,1.7,0),[wall]);
 expect(cover).not.toBeNull();
 expect(Math.hypot(cover!.x,cover!.z+6)).toBeLessThan(3.5);
});

it('does not invent cover when no level geometry is available',()=>{
 expect(findCoverPosition(0,-6,new THREE.Vector3(0,1.7,0),[])).toBeNull();
});


it('assigns a different cover pocket when another bot already occupies one',()=>{
 const scene=new THREE.Scene();
 const wall=new THREE.Mesh(new THREE.BoxGeometry(8,4,.6),new THREE.MeshBasicMaterial());
 wall.position.set(0,1.5,-3);scene.add(wall);scene.updateMatrixWorld(true);
 const player=new THREE.Vector3(0,1.7,0);
 const first=findCoverPosition(0,-6,player,[wall]);
 expect(first).not.toBeNull();
 const second=findCoverPosition(0,-6,player,[wall],[first!]);
 expect(second).not.toBeNull();
 expect(Math.hypot(second!.x-first!.x,second!.z-first!.z)).toBeGreaterThanOrEqual(1.8);
});


it('enemy bots can target and damage a visible squadmate instead of only the player',()=>{
 const session=new LocalTraining(),scene=new THREE.Scene();
 const bots=createTargets(scene,session.targets);
 const allyGroup=new THREE.Group();
 const body=new THREE.Mesh(new THREE.CapsuleGeometry(.34,.62,4,10),new THREE.MeshBasicMaterial());
 body.position.y=1.35;allyGroup.add(body);allyGroup.position.set(-8,0,-19);scene.add(allyGroup);scene.updateMatrixWorld(true);
 const squadmates=[{group:allyGroup,health:100}];
 let playerDamage=0,allyDamage=0,hitAlly:number|undefined;
 updateTargets(bots.slice(0,1),2,new THREE.Vector3(10,1.7,8),true,(damage,index)=>{if(index===undefined)playerDamage+=damage;else{allyDamage+=damage;hitAlly=index;}},false,[],squadmates);
 expect(playerDamage).toBe(0);
 expect(allyDamage).toBe(7);
 expect(hitAlly).toBe(0);
});
