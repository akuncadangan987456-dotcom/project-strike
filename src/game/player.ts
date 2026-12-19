import { PerspectiveCamera } from 'three';
import { movement, type PlayerCommand } from './sim/session';
import type { GameInput } from './input';
export const OBSTACLES = [ {x:-9,z:-4,w:3,d:3}, {x:9,z:-7,w:3,d:4}, {x:-10,z:-19,w:2,d:3}, {x:10,z:-22,w:2,d:3} ];
export class PlayerController {
  x=0; z=7; height=0; velocity=0;
  reset(input:GameInput) { this.x=0; this.z=7; this.height=0; this.velocity=0; input.yaw=0; input.pitch=0; }
  step(camera:PerspectiveCamera,input:GameInput,c:PlayerCommand,dt:number) {
    const m=movement(c.forward,c.strafe,input.yaw,dt,c.crouch);
    const valid=(x:number,z:number)=>Math.abs(x)<12.1&&z>-27.3&&z<10.5&&!OBSTACLES.some(o=>Math.abs(x-o.x)<o.w/2+.35&&Math.abs(z-o.z)<o.d/2+.35);
    if(valid(this.x+m.x,this.z))this.x+=m.x; if(valid(this.x,this.z+m.z))this.z+=m.z;
    if(c.jump&&this.height===0){this.velocity=5.8;}
    this.velocity-=17*dt; this.height=Math.max(0,this.height+this.velocity*dt); if(this.height===0)this.velocity=0;
    camera.position.set(this.x,(c.crouch?1.05:1.7)+this.height,this.z); camera.rotation.order='YXZ'; camera.rotation.set(input.pitch,input.yaw,0);
  }
}