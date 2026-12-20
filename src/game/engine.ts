import * as THREE from 'three';
import { buildFacility } from './scene';
import { LocalTraining, type Snapshot, type WeaponId, WEAPON_PROFILES } from './sim/session';
import { TacticalMatch } from './sim/match';
import { GameInput } from './input';
import { PlayerController } from './player';
import { createTargets, updateTargets } from './targets';
import { createAllies, updateAllies } from './allies';
import { getShotSpread } from './sim/session';
import { createWeapon } from './weapon';
import { createPostprocessing } from './postprocessing';
export interface Settings { quality:'low'|'balanced'|'high'; sensitivity:number; volume:number; touch:boolean }
export class StrikeEngine {
 input=new GameInput(); session=new LocalTraining(); player=new PlayerController(); mode:'menu'|'playing'|'paused'='menu';
 private tactical:TacticalMatch|null=null;private roundTransition=0;private post:ReturnType<typeof createPostprocessing>; private renderer:THREE.WebGLRenderer; private camera:THREE.PerspectiveCamera; private facility:ReturnType<typeof buildFacility>; private targets:ReturnType<typeof createTargets>; private allies:ReturnType<typeof createAllies>; private weapon:ReturnType<typeof createWeapon>; private ray=new THREE.Raycaster();private direction=new THREE.Vector3();private tracer:THREE.Line;private last=0;private frame=0;private uiTime=0;private recoil=0;private recoilKick=0;private flashTime=0;private frames=0;private previousHealth=100;private resizeObserver:ResizeObserver;private audio:AudioContext|null=null;
 constructor(private canvas:HTMLCanvasElement,private onSnapshot:(s:Snapshot)=>void,private onPause:()=>void,public settings:Settings) {
  this.renderer=new THREE.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});this.renderer.setPixelRatio(Math.min(window.devicePixelRatio,1.5));this.renderer.shadowMap.enabled=true;this.renderer.shadowMap.type=THREE.PCFShadowMap;this.renderer.toneMapping=THREE.ACESFilmicToneMapping;this.renderer.toneMappingExposure=1.12;
  this.camera=new THREE.PerspectiveCamera(70,1,.1,80);this.facility=buildFacility(this.renderer);this.facility.scene.add(this.camera);this.targets=createTargets(this.facility.scene,this.session.targets);this.allies=createAllies(this.facility.scene);this.weapon=createWeapon(this.camera);
  this.post=createPostprocessing(this.renderer,this.facility.scene,this.camera);
  this.tracer=new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0,1,-2),new THREE.Vector3(0,1,-3)]),new THREE.LineBasicMaterial({color:'#ffca84',transparent:true,opacity:.7}));this.facility.scene.add(this.tracer);
  this.resizeObserver=new ResizeObserver(this.resize);this.resizeObserver.observe(canvas);this.resize();this.configure(settings);
  document.addEventListener('keydown',this.keydown);document.addEventListener('keyup',this.keyup);document.addEventListener('mousemove',this.mousemove);document.addEventListener('pointerlockchange',this.lockchange);canvas.addEventListener('mousedown',this.down);document.addEventListener('mouseup',this.up);window.addEventListener('blur',this.blur);document.addEventListener('visibilitychange',this.visibility);
  this.frame=requestAnimationFrame(this.tick);
 }
 private resize=()=>{const w=this.canvas.clientWidth,h=this.canvas.clientHeight;this.renderer.setSize(w,h,false);this.post.composer.setPixelRatio(this.renderer.getPixelRatio());this.post.composer.setSize(w,h);this.camera.aspect=w/Math.max(h,1);this.camera.updateProjectionMatrix();};
 configure(settings:Settings){this.settings=settings;this.renderer.setPixelRatio(Math.min(window.devicePixelRatio,settings.quality==='low'?1:settings.quality==='high'?1.5:1.25));this.facility.sun.shadow.mapSize.set(settings.quality==='high'?2048:1024,settings.quality==='high'?2048:1024);this.facility.sun.shadow.map?.dispose();this.facility.sun.shadow.map=null;this.resize();}
 start(tactical=false) {this.session.reset();this.tactical=tactical?new TacticalMatch():null;if(this.tactical){this.tactical.setAlive(5,5);this.session.equipWeapon('sidearm');}this.allies.forEach(a=>{a.health=100;a.respawnAt=0;a.group.visible=true;});this.roundTransition=0;this.previousHealth=100;this.targets.forEach((t,i)=>{const state=this.session.targets[i];if(state)t.state=state;});this.player.reset(this.input);this.mode='playing';this.input.clear();this.initAudio();this.lock();this.onSnapshot({...this.session.snapshot,...(this.tactical?{tactical:{...this.tactical.state}}:{})});}
 buyWeapon(id:WeaponId){if(!this.tactical||this.tactical.state.phase!=='buy')return false;const profile=WEAPON_PROFILES[id];if(id==='sidearm'||!this.tactical.buy(profile.price))return false;this.session.equipWeapon(id);this.onSnapshot({...this.session.snapshot,tactical:{...this.tactical.state}});return true;}
 resume(){this.mode='playing';this.input.clear();this.lock();this.initAudio();}
 pause(){if(this.mode!=='playing')return;this.mode='paused';this.input.clear();if(document.pointerLockElement)document.exitPointerLock();this.onPause();}
 menu(){this.mode='menu';this.input.clear();if(document.pointerLockElement)document.exitPointerLock();}
 private lock(){if(!this.settings.touch){const promise=this.canvas.requestPointerLock();if(promise)promise.catch(()=>{/* Browser may deny lock; canvas drag-look remains available. */});}}
 private keydown=(e:KeyboardEvent)=>{if(this.mode!=='playing')return;if(['Space','KeyW','KeyA','KeyS','KeyD','ControlLeft'].includes(e.code))e.preventDefault();if(e.code==='Escape'||e.code==='KeyP'){this.pause();return;}if(e.code==='Space')this.input.jump=true;if(e.code==='KeyR')this.input.reload=true;this.input.keys.add(e.code);};
 private keyup=(e:KeyboardEvent)=>{this.input.keys.delete(e.code);};
 private mousemove=(e:MouseEvent)=>{if(this.mode==='playing'&&(document.pointerLockElement===this.canvas||this.input.fire))this.input.look(e.movementX,e.movementY,this.settings.sensitivity*.001);};
 private down=(e:MouseEvent)=>{if(this.mode==='playing'&&e.button===0){this.input.pressFire();if(document.pointerLockElement!==this.canvas)this.lock();}};
 private up=()=>{this.input.releaseFire();};
 private lockchange=()=>{if(!document.pointerLockElement&&this.mode==='playing'&&!this.settings.touch)this.pause();};
 private blur=()=>{this.pause();};private visibility=()=>{if(document.hidden)this.pause();};
 private initAudio(){if(!this.audio){try{this.audio=new AudioContext();}catch{/* Audio is optional. */}}void this.audio?.resume();}
 private sound(hit=false){if(!this.audio||this.settings.volume===0)return;const a=this.audio;const o=a.createOscillator(),g=a.createGain();o.type=hit?'sine':'sawtooth';o.frequency.setValueAtTime(hit?850:120,a.currentTime);o.frequency.exponentialRampToValueAtTime(hit?550:40,a.currentTime+.09);g.gain.setValueAtTime(this.settings.volume*(hit?.06:.025),a.currentTime);g.gain.exponentialRampToValueAtTime(.0001,a.currentTime+.1);o.connect(g);g.connect(a.destination);o.start();o.stop(a.currentTime+.12);}
 private shoot(){if(!this.session.fire()){if(this.session.snapshot.reloadLeft>0||this.session.snapshot.ammo===0)this.input.consumeFire();return;}this.input.consumeFire();this.sound();this.recoil=.075;this.recoilKick=Math.min(.08,this.recoilKick+.018);this.flashTime=.065;
  this.input.pitch=Math.min(1.4,this.input.pitch+.008+this.recoilKick*.035);
  this.camera.getWorldDirection(this.direction);
  const command=this.input.command();
  const spread=getShotSpread(command.forward,command.strafe,command.crouch,this.player.height>0,this.recoilKick);
  const right=new THREE.Vector3(1,0,0).applyQuaternion(this.camera.quaternion);
  const up=new THREE.Vector3(0,1,0).applyQuaternion(this.camera.quaternion);
  this.direction.addScaledVector(right,(Math.random()-.5)*2*spread).addScaledVector(up,(Math.random()-.5)*2*spread).normalize();
  this.ray.set(this.camera.position,this.direction);
  const objects=this.targets.filter(t=>t.state.health>0).map(t=>t.group);const intersections=this.ray.intersectObjects(objects,true);const hit=intersections.find(h=>h.object.userData['targetId']!==undefined&&h.object.userData['head']!==undefined);
  const end=hit?.point??this.camera.position.clone().addScaledVector(this.direction,45);
  // Static facility geometry occludes shots; a crate cannot be shot through.
  const wall=this.ray.intersectObjects(this.facility.scene.children.filter(o=>o instanceof THREE.Mesh),false)[0];
  if(hit&&(!wall||wall.distance>hit.distance)){const previousKills=this.session.snapshot.kills;this.session.hitTarget(Number(hit.object.userData['targetId']),Boolean(hit.object.userData['head']));if(this.tactical&&this.session.snapshot.kills>previousKills)this.tactical.eliminate('defense');this.sound(true);}
  const start=new THREE.Vector3(.28,-.26,-1.18).applyMatrix4(this.camera.matrixWorld);const attr=this.tracer.geometry.getAttribute('position');attr.setXYZ(0,start.x,start.y,start.z);const endpoint=wall&&(!hit||wall.distance<hit.distance)?wall.point:end;attr.setXYZ(1,endpoint.x,endpoint.y,endpoint.z);attr.needsUpdate=true;this.tracer.geometry.computeBoundingSphere();
 }
 private tick=(now:number)=>{this.frame=requestAnimationFrame(this.tick);const dt=Math.min((now-(this.last||now))/1000,.05);this.last=now;
  if(this.mode==='menu'){this.camera.position.set(10.5,5.5,12);this.camera.lookAt(-1,1.6,-13);this.weapon.group.visible=false;this.tracer.visible=false;this.weapon.flash.visible=false;}
  else {this.weapon.group.visible=true;if(this.mode==='playing'){const c=this.input.command();this.session.step(dt,!this.tactical);if(this.previousHealth>0&&this.session.snapshot.health<=0&&this.tactical)this.tactical.eliminate('attack');if(this.previousHealth<=0&&this.session.snapshot.health>0&&!this.tactical){this.player.reset(this.input);}this.previousHealth=this.session.snapshot.health;if(this.tactical){this.tactical.step(dt);if(this.tactical.state.phase==='ended'){this.roundTransition+=dt;if(this.roundTransition>=2.5&&this.tactical.nextRound()){this.roundTransition=0;this.session.reset(true);this.allies.forEach(a=>{a.health=100;a.respawnAt=0;a.group.visible=true;});this.targets.forEach((t,i)=>{const state=this.session.targets[i];if(state){t.state=state;t.group.position.set(state.x,0,state.z);t.homeX=state.x;t.homeZ=state.z;t.nextShot=this.session.snapshot.time+1.5;}});this.player.reset(this.input);this.previousHealth=100;}}}this.player.step(this.camera,this.input,c,dt);if(c.reload)this.session.reload();this.input.reload=false;this.camera.updateMatrixWorld();if(c.fire&&(!this.tactical||this.tactical.state.phase==='live'))this.shoot();this.input.jump=false;this.recoil=Math.max(0,this.recoil-dt*.32);this.recoilKick=Math.max(0,this.recoilKick-dt*.045);this.flashTime=Math.max(0,this.flashTime-dt);const bob=Math.sin(this.session.snapshot.time*11)*(Math.abs(c.forward)+Math.abs(c.strafe))*.006;const reload=this.session.snapshot.reloadLeft;this.weapon.group.position.set(.28,-.28+bob-(reload>0?.16:0),-.65+this.recoil);this.weapon.group.rotation.set(reload>0?-.4:0,0,reload>0?-.3:0);}
   this.weapon.flash.visible=this.flashTime>0;this.weapon.flash.rotation.z=now*.02;this.tracer.visible=this.flashTime>0;
  }
  updateAllies(this.allies,this.camera.position,this.input.yaw,this.session.snapshot.time,dt,this.targets,(id)=>{const kills=this.session.snapshot.kills;this.session.hitTarget(id,false);if(this.tactical&&this.session.snapshot.kills>kills)this.tactical.eliminate('defense');},this.facility.scene.children.filter(o=>o instanceof THREE.Mesh));
  updateTargets(this.targets,this.session.snapshot.time,this.camera.position,this.mode==='playing'&&(!this.tactical||this.tactical.state.phase==='live'),(damage,allyIndex)=>{if(allyIndex===undefined){this.session.damagePlayer(damage);return;}const ally=this.allies[allyIndex];if(!ally||ally.health<=0)return;ally.health=Math.max(0,ally.health-damage);if(ally.health===0){ally.respawnAt=this.tactical?Number.POSITIVE_INFINITY:this.session.snapshot.time+5;if(this.tactical)this.tactical.eliminate('attack');}},!this.tactical,this.facility.scene.children.filter(o=>o instanceof THREE.Mesh),this.allies);this.uiTime+=dt;if(this.uiTime>.075){this.onSnapshot({...this.session.snapshot,...(this.tactical?{tactical:{...this.tactical.state}}:{})});this.uiTime=0;}
  this.post.composer.render();this.frames++;if(this.frames===2){this.canvas.setAttribute('data-scene-ready','true');this.weapon.flash.visible=false;this.tracer.visible=false;}
 };
 destroy(){cancelAnimationFrame(this.frame);this.resizeObserver.disconnect();document.removeEventListener('keydown',this.keydown);document.removeEventListener('keyup',this.keyup);document.removeEventListener('mousemove',this.mousemove);document.removeEventListener('pointerlockchange',this.lockchange);this.canvas.removeEventListener('mousedown',this.down);document.removeEventListener('mouseup',this.up);window.removeEventListener('blur',this.blur);document.removeEventListener('visibilitychange',this.visibility);if(document.pointerLockElement===this.canvas)document.exitPointerLock();this.facility.scene.traverse(o=>{if(o instanceof THREE.Mesh||o instanceof THREE.Line){o.geometry.dispose();const materials=Array.isArray(o.material)?o.material:[o.material];materials.forEach(m=>{for(const value of Object.values(m))if(value instanceof THREE.Texture)value.dispose();m.dispose();});}});this.facility.env.dispose();this.post.dispose();this.renderer.dispose();void this.audio?.close();}
}