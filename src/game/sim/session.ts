/** Client commands are intentionally separate from rendering; a future server can validate them. */
export interface PlayerCommand { forward: number; strafe: number; jump: boolean; crouch: boolean; fire: boolean; reload: boolean }
export interface TargetState { id: number; x: number; z: number; health: number; respawnAt: number; hitAt: number }
export interface TacticalHudState { phase: 'buy'|'live'|'planted'|'ended'|'match-ended'; round: number; attackScore: number; defenseScore: number; side: 'attack'|'defense'; buyTime: number; roundTime: number; attackersAlive: number; defendersAlive: number; winner: 'attack'|'defense'|'draw'|null; matchWinner: 'attack'|'defense'|null }
export interface Snapshot { health: number; ammo: number; reserve: number; kills: number; shots: number; hits: number; time: number; reloadLeft: number; hit: number; tactical?: TacticalHudState }
export interface TrainingSession { snapshot: Snapshot; targets: TargetState[]; step(dt: number): void; fire(): boolean; reload(): void; hitTarget(id: number, head: boolean): void; damagePlayer(amount: number): void; reset(): void }
export const WEAPON = { magazine: 24, reserve: 144, reload: 1.7, interval: 0.115, bodyDamage: 40, headDamage: 100 };
export class LocalTraining implements TrainingSession {
  snapshot: Snapshot = this.initial();
  targets: TargetState[] = [];
  private nextShot = 0;
  private lastDamageAt = -10;
  private respawnAt = -1;
  constructor() { this.reset(); }
  private initial(): Snapshot { return { health: 100, ammo: WEAPON.magazine, reserve: WEAPON.reserve, kills: 0, shots: 0, hits: 0, time: 0, reloadLeft: 0, hit: 0 }; }
  reset() {
    this.snapshot = this.initial(); this.nextShot = 0; this.lastDamageAt = -10; this.respawnAt = -1;
    this.targets = [{x:-7,z:-13},{x:-3.5,z:-18},{x:0,z:-11},{x:3.5,z:-18},{x:7,z:-13}].map((p,id)=>({ ...p, id, health:100, respawnAt:0, hitAt:-10 }));
  }
  step(dt: number) {
    const s = this.snapshot; const elapsed = Math.max(0,dt); s.time += elapsed; s.hit = Math.max(0,s.hit-elapsed);
    if (s.reloadLeft > 0) { s.reloadLeft = Math.max(0,s.reloadLeft-elapsed); if(s.reloadLeft===0) { const n=Math.min(WEAPON.magazine-s.ammo,s.reserve); s.ammo+=n; s.reserve-=n; } }
    if (s.health <= 0 && this.respawnAt >= 0 && s.time >= this.respawnAt) {
      s.health = 100;
      this.respawnAt = -1;
      this.lastDamageAt = s.time;
    }
    for(const t of this.targets) if(t.health<=0 && s.time>=t.respawnAt) t.health=100;
    if (s.time - this.lastDamageAt > 3 && s.health < 100) s.health = Math.min(100, s.health + elapsed * 5);
  }
  fire() {
    const s=this.snapshot;
    if(s.reloadLeft>0 || s.ammo<=0 || s.time<this.nextShot) return false;
    s.ammo--; s.shots++; this.nextShot=s.time+WEAPON.interval; return true;
  }
  reload() { const s=this.snapshot; if(s.reloadLeft===0 && s.ammo<WEAPON.magazine && s.reserve>0) s.reloadLeft=WEAPON.reload; }
  hitTarget(id:number,head:boolean) { const t=this.targets.find(t=>t.id===id); if(!t || t.health<=0) return; const s=this.snapshot; s.hits++; s.hit=.16; t.hitAt=s.time; t.health=Math.max(0,t.health-(head?WEAPON.headDamage:WEAPON.bodyDamage)); if(t.health===0) { s.kills++; t.respawnAt=s.time+3; } }
  damagePlayer(amount:number) {
    const s = this.snapshot;
    if (s.health <= 0) return;
    s.health = Math.max(0, s.health - amount);
    this.lastDamageAt = s.time;
    if (s.health === 0) this.respawnAt = s.time + 3;
  }
}
export function movement(forward:number,strafe:number,yaw:number,dt:number,crouch=false) {
  const length=Math.max(1,Math.hypot(forward,strafe)); const speed=(crouch?2.4:5.8)*Math.min(Math.max(dt,0),.05);
  return { x:(strafe*Math.cos(yaw)-forward*Math.sin(yaw))/length*speed, z:(-forward*Math.cos(yaw)-strafe*Math.sin(yaw))/length*speed };
}
