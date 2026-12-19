import { PerspectiveCamera } from 'three';
import { movement, type PlayerCommand } from './sim/session';
import type { GameInput } from './input';
export const OBSTACLES = [ {x:-4.9,z:-11.2,w:.7,d:13.4}, {x:4.9,z:-11.2,w:.7,d:13.4}, {x:-9.7,z:-23,w:6.3,d:.7}, {x:9.7,z:-23,w:6.3,d:.7}, {x:-2.2,z:-10,w:1.7,d:2.2}, {x:2.2,z:-10,w:1.7,d:2.2}, {x:0,z:-16,w:2.2,d:1.7}, {x:-2.3,z:-20,w:1.5,d:2.4}, {x:2.3,z:-20,w:1.5,d:2.4}, {x:-8,z:3,w:3,d:1.8}, {x:8,z:3,w:3,d:1.8}, {x:-6,z:-7,w:2.4,d:1.4}, {x:6,z:-7,w:2.4,d:1.4}, {x:-10,z:-14,w:2,d:2}, {x:10,z:-14,w:2,d:2}, {x:-7,z:-28,w:2.2,d:1.6}, {x:7,z:-28,w:2.2,d:1.6} ];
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