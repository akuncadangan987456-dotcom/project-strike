import { describe,it,expect } from 'vitest';
import { LocalTraining,movement,WEAPON,WEAPON_PROFILES,getShotSpread } from './session';
import { GameInput } from '../input';
describe('local training weapon rules',()=>{
 it('starts with magazine and reserve, consumes one round per accepted shot',()=>{const g=new LocalTraining();expect(g.snapshot.ammo).toBe(24);expect(g.snapshot.reserve).toBe(120);expect(g.fire()).toBe(true);expect(g.snapshot.ammo).toBe(23);expect(g.fire()).toBe(false);g.step(WEAPON.interval);expect(g.fire()).toBe(true);expect(g.snapshot.ammo).toBe(22);});
 it('cannot fire during reload; transfers only the missing ammo after reload timing',()=>{const g=new LocalTraining();g.fire();g.reload();expect(g.fire()).toBe(false);g.step(1.6);expect(g.snapshot.ammo).toBe(23);g.step(.11);expect(g.snapshot.ammo).toBe(24);expect(g.snapshot.reserve).toBe(119);expect(g.snapshot.reloadLeft).toBe(0);});
 it('empty weapons cannot fire and empty reserves cannot reload',()=>{const g=new LocalTraining();for(let i=0;i<24;i++){g.fire();g.step(.12);}expect(g.snapshot.ammo).toBe(0);expect(g.fire()).toBe(false);g.snapshot.reserve=0;g.reload();expect(g.snapshot.reloadLeft).toBe(0);});
 it('three body hits eliminate a target and increment kills only once',()=>{const g=new LocalTraining();g.hitTarget(0,false);expect(g.targets[0]?.health).toBe(60);g.hitTarget(0,false);expect(g.targets[0]?.health).toBe(20);g.hitTarget(0,false);expect(g.snapshot.kills).toBe(1);g.hitTarget(0,true);expect(g.snapshot.kills).toBe(1);g.step(2.9);expect(g.targets[0]?.health).toBe(0);g.step(.11);expect(g.targets[0]?.health).toBe(100);});
 it('a headshot eliminates a dummy and reset starts a fresh session',()=>{const g=new LocalTraining();g.hitTarget(2,true);expect(g.snapshot.kills).toBe(1);g.fire();g.step(2);g.reset();expect(g.snapshot.kills).toBe(0);expect(g.snapshot.time).toBe(0);expect(g.snapshot.ammo).toBe(24);expect(g.targets.every(t=>t.health===100)).toBe(true);});
});
it('equips distinct tactical weapons with their own magazine sizes',()=>{
  const g=new LocalTraining();
  g.equipWeapon('sidearm');
  expect(g.snapshot.weapon).toBe(WEAPON_PROFILES.sidearm.label);
  expect(g.snapshot.ammo).toBe(12);
  g.equipWeapon('smg');
  expect(g.snapshot.ammo).toBe(30);
  expect(g.snapshot.reserve).toBe(150);
  g.fire(); expect(g.snapshot.ammo).toBe(29);
  g.reset(); expect(g.snapshot.weapon).toBe(WEAPON_PROFILES.rifle.label);
});
describe('input abstraction and movement',()=>{
 it('retains a quick mouse or touch tap until a frame accepts the shot',()=>{for(const source of ['mouse','touch']){const input=new GameInput();const game=new LocalTraining();input.pressFire();input.releaseFire();expect(input.fire,source).toBe(false);expect(input.command().fire,source).toBe(true);expect(game.fire(),source).toBe(true);input.consumeFire();expect(input.command().fire,source).toBe(false);expect(game.snapshot.ammo,source).toBe(23);}});
 it('holding fire continues after a queued shot is consumed and pause clears queued taps',()=>{const input=new GameInput();input.pressFire();input.consumeFire();expect(input.command().fire).toBe(true);input.releaseFire();expect(input.command().fire).toBe(false);input.pressFire();input.releaseFire();input.clear();expect(input.command().fire).toBe(false);});
 it('keyboard and touch map forward and strafe the same way',()=>{const keyboard=new GameInput();keyboard.keys.add('KeyW');keyboard.keys.add('KeyD');const touch=new GameInput();touch.forward=1;touch.strafe=1;expect(keyboard.command()).toEqual(touch.command());});
 it('moves camera-relative and normalizes diagonal movement',()=>{expect(movement(1,0,0,.05).z).toBeCloseTo(-.29);expect(movement(1,0,Math.PI/2,.05).x).toBeCloseTo(-.29);const m=movement(1,1,0,.05);expect(Math.hypot(m.x,m.z)).toBeCloseTo(.29);expect(movement(0,1,0,.05).x).toBeGreaterThan(0);});
 it('crouching is slower and long frame deltas are capped',()=>{expect(movement(1,0,0,1)).toEqual(movement(1,0,0,.05));expect(Math.abs(movement(1,0,0,.05,true).z)).toBeLessThan(Math.abs(movement(1,0,0,.05).z));});
 it('clears held input on pause and clamps vertical look',()=>{const i=new GameInput();i.keys.add('KeyW');i.fire=true;i.forward=1;i.crouch=true;i.look(0,10000,.002);expect(i.pitch).toBe(-1.4);i.clear();expect(i.command().forward).toBe(0);expect(i.command().fire).toBe(false);expect(i.command().crouch).toBe(false);});
});

describe('weapon handling accuracy',()=>{
 it('is more accurate while crouching than standing still',()=>{
  expect(getShotSpread(0,0,true,false,0)).toBeLessThan(getShotSpread(0,0,false,false,0));
 });
 it('penalizes moving and airborne shots',()=>{
  const still=getShotSpread(0,0,false,false,0);
  expect(getShotSpread(1,0,false,false,0)).toBeGreaterThan(still);
  expect(getShotSpread(0,0,false,true,0)).toBeGreaterThan(still);
 });
 it('adds recoil spread and caps extreme recoil input',()=>{
  expect(getShotSpread(0,0,false,false,.06)).toBeGreaterThan(getShotSpread(0,0,false,false,0));
  expect(getShotSpread(0,0,false,false,9)).toBe(getShotSpread(0,0,false,false,.08));
 });
});
