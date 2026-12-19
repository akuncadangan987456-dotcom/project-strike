import * as THREE from 'three';
/** Original block-machined training carbine, intentionally not a real or licensed weapon design. */
export function createWeapon(camera:THREE.Camera) {
 const group=new THREE.Group();const steel=new THREE.MeshStandardMaterial({color:'#263236',metalness:.7,roughness:.38});const trim=new THREE.MeshStandardMaterial({color:'#b2b4a8',metalness:.5,roughness:.5});const accent=new THREE.MeshStandardMaterial({color:'#d66641',metalness:.3,roughness:.4});
 const box=(x:number,y:number,z:number,w:number,h:number,d:number,mat=steel)=>{const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat);m.position.set(x,y,z);group.add(m);return m;};
 box(0,0,0,.13,.15,.5);box(0,.03,-.35,.09,.09,.32);box(0,.105,-.12,.035,.035,.38,trim);box(0,-.12,.1,.08,.2,.1);box(0,-.14,-.08,.09,.2,.12);box(0,0,.3,.11,.12,.25);box(0,.145,.035,.085,.06,.09);box(0,.12,-.34,.02,.07,.03,accent);
 for(let i=0;i<5;i++)box(.07,.018,-.15+i*.046,.009,.055,.012,trim);
 box(.015,.01,.18,.135,.045,.08,accent);
 // Abstract gloved support and trigger hand silhouettes.
 const glove=new THREE.MeshStandardMaterial({color:'#42483e',roughness:.95});box(.06,-.2,.17,.115,.15,.17,glove);box(-.06,-.09,-.22,.11,.1,.17,glove);
 group.position.set(.28,-.28,-.65); camera.add(group);
 const flash=new THREE.Mesh(new THREE.OctahedronGeometry(.095),new THREE.MeshBasicMaterial({color:'#ffca74',transparent:true,opacity:.9}));flash.position.set(0,.02,-.58);group.add(flash);flash.visible=true;
 return {group,flash};
}