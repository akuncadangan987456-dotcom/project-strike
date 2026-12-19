import { it,expect } from 'vitest';
import { PerspectiveCamera } from 'three';
import { PlayerController } from './player';
import { GameInput } from './input';
it('movement, jumping and crouching update the first-person camera',()=>{
 const p=new PlayerController(),i=new GameInput(),c=new PerspectiveCamera();i.keys.add('KeyW');p.step(c,i,i.command(),.05);expect(p.z).toBeLessThan(7);expect(c.position.z).toBe(p.z);
 i.keys.clear();i.jump=true;p.step(c,i,i.command(),.05);expect(c.position.y).toBeGreaterThan(1.7);i.jump=false;for(let n=0;n<30;n++)p.step(c,i,i.command(),.05);expect(p.height).toBe(0);i.crouch=true;p.step(c,i,i.command(),.05);expect(c.position.y).toBe(1.05);
});
it('the player cannot walk into a crate or through the range boundary',()=>{
 const p=new PlayerController(),i=new GameInput(),c=new PerspectiveCamera();p.x=-9;p.z=-2;i.keys.add('KeyW');for(let n=0;n<20;n++)p.step(c,i,i.command(),.05);expect(p.z).toBeGreaterThan(-2.2);
 p.x=0;p.z=-27.1;for(let n=0;n<20;n++)p.step(c,i,i.command(),.05);expect(p.z).toBeGreaterThan(-27.3);
});