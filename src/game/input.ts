import type { PlayerCommand } from './sim/session';
export class GameInput {
  keys=new Set<string>(); forward=0; strafe=0; yaw=0; pitch=0; fire=false; fireQueued=false; jump=false; reload=false; crouch=false;
  clear() { this.keys.clear(); this.forward=0; this.strafe=0; this.fire=false; this.fireQueued=false; this.jump=false; this.reload=false; this.crouch=false; }
  pressFire() { this.fire=true; this.fireQueued=true; }
  releaseFire() { this.fire=false; }
  consumeFire() { this.fireQueued=false; }
  look(dx:number,dy:number,sensitivity:number) { this.yaw-=dx*sensitivity; this.pitch=Math.max(-1.4,Math.min(1.4,this.pitch-dy*sensitivity)); }
  command():PlayerCommand { return { forward:Math.max(-1,Math.min(1,this.forward+(this.keys.has('KeyW')?1:0)-(this.keys.has('KeyS')?1:0))), strafe:Math.max(-1,Math.min(1,this.strafe+(this.keys.has('KeyD')?1:0)-(this.keys.has('KeyA')?1:0))), fire:this.fire||this.fireQueued, jump:this.jump||this.keys.has('Space'), reload:this.reload||this.keys.has('KeyR'), crouch:this.crouch||this.keys.has('ControlLeft')||this.keys.has('KeyC') }; }
}