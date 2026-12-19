import { it, expect } from 'vitest';
import * as THREE from 'three';
import { createTargets } from './targets';
import { LocalTraining } from './sim/session';
it('centered raycast hits the live dummy body and a raised ray hits its head',()=>{
 const session=new LocalTraining(),scene=new THREE.Scene();createTargets(scene,session.targets);scene.updateMatrixWorld(true);
 const ray=new THREE.Raycaster(new THREE.Vector3(0,1.7,7),new THREE.Vector3(0,0,-1));
 const first=()=>ray.intersectObjects(scene.children,true).find(h=>h.object.userData['head']!==undefined);
 const body=first();expect(body?.object.userData['targetId']).toBe(2);expect(body?.object.userData['head']).toBe(false);
 ray.set(new THREE.Vector3(0,2.13,7),new THREE.Vector3(0,0,-1));expect(first()?.object.userData['head']).toBe(true);
});