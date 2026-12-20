/** Client commands are intentionally separate from rendering; a future server can validate them. */
export interface PlayerCommand { forward: number; strafe: number; jump: boolean; crouch: boolean; fire: boolean; reload: boolean }
export interface TargetState { id: number; x: number; z: number; health: number; respawnAt: number; hitAt: number }
export interface TacticalHudState { phase: 'buy'|'live'|'planted'|'ended'|'match-ended'; credits: number; round: number; attackScore: number; defenseScore: number; side: 'attack'|'defense'; buyTime: number; roundTime: number; attackersAlive: number; defendersAlive: number; winner: 'attack'|'defense'|'draw'|null; matchWinner: 'attack'|'defense'|null }
export interface Snapshot { weapon: string; health: number; ammo: number; reserve: number; kills: number; shots: number; hits: number; time: number; reloadLeft: number; hit: number; tactical?: TacticalHudState }
export interface TrainingSession { snapshot: Snapshot; targets: TargetState[]; step(dt: number): void; fire(): boolean; reload(): void; hitTarget(id: number, head: boolean): void; damagePlayer(amount: number): void; reset(): void }
export const WEAPON_PROFILES = {
  sidearm: { label: 'PX-9 SIDEARM', magazine: 12, reserve: 72, reload: 1.35, interval: 0.26, bodyDamage: 50, headDamage: 100, price: 0 },
  smg: { label: 'VX-7 SMG', magazine: 30, reserve: 150, reload: 1.8, interval: 0.085, bodyDamage: 25, headDamage: 100, price: 700 },
  rifle: { label: 'AR-01 RIFLE', magazine: 24, reserve: 120, reload: 1.7, interval: 0.115, bodyDamage: 40, headDamage: 100, price: 2500 },
  marksman: { label: 'MR-4 MARKSMAN', magazine: 8, reserve: 40, reload: 2.1, interval: 0.55, bodyDamage: 100, headDamage: 100, price: 4500 },
} as const;
export type WeaponId = keyof typeof WEAPON_PROFILES;
export const WEAPON = WEAPON_PROFILES.rifle;
export class LocalTraining implements TrainingSession {
  private weapon: (typeof WEAPON_PROFILES)[WeaponId] = WEAPON_PROFILES.rifle;
  snapshot: Snapshot = this.initial();
  targets: TargetState[] = [];
  private nextShot = 0;
  private lastDamageAt = -10;
  private respawnAt = -1;
  constructor() { this.reset(); }
  private initial(): Snapshot { return { weapon: this.weapon.label, health: 100, ammo: this.weapon.magazine, reserve: this.weapon.reserve, kills: 0, shots: 0, hits: 0, time: 0, reloadLeft: 0, hit: 0 }; }
  reset(preserveWeapon = false) {
    if (!preserveWeapon) this.weapon = WEAPON_PROFILES.rifle;
    this.snapshot = this.initial(); this.nextShot = 0; this.lastDamageAt = -10; this.respawnAt = -1;
    this.targets = [{x:-8,z:-20},{x:-5,z:-25},{x:0,z:-17},{x:5,z:-25},{x:8,z:-20}].map((p,id)=>({ ...p, id, health:100, respawnAt:0, hitAt:-10 }));
  }
  step(dt: number, allowRespawn = true) {
    const s = this.snapshot; const elapsed = Math.max(0,dt); s.time += elapsed; s.hit = Math.max(0,s.hit-elapsed);
    if (s.reloadLeft > 0) { s.reloadLeft = Math.max(0,s.reloadLeft-elapsed); if(s.reloadLeft===0) { const n=Math.min(this.weapon.magazine-s.ammo,s.reserve); s.ammo+=n; s.reserve-=n; } }
    if (allowRespawn && s.health <= 0 && this.respawnAt >= 0 && s.time >= this.respawnAt) {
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
    s.ammo--; s.shots++; this.nextShot=s.time+this.weapon.interval; return true;
  }
  reload() { const s=this.snapshot; if(s.reloadLeft===0 && s.ammo<this.weapon.magazine && s.reserve>0) s.reloadLeft=this.weapon.reload; }
  hitTarget(id:number,head:boolean) { const t=this.targets.find(t=>t.id===id); if(!t || t.health<=0) return; const s=this.snapshot; s.hits++; s.hit=.16; t.hitAt=s.time; t.health=Math.max(0,t.health-(head?this.weapon.headDamage:this.weapon.bodyDamage)); if(t.health===0) { s.kills++; t.respawnAt=s.time+3; } }
  equipWeapon(id: WeaponId) {
    this.weapon = WEAPON_PROFILES[id];
    this.snapshot.weapon = this.weapon.label;
    this.snapshot.ammo = this.weapon.magazine;
    this.snapshot.reserve = this.weapon.reserve;
    this.snapshot.reloadLeft = 0;
    this.nextShot = this.snapshot.time;
  }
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


/** Angular shot spread: movement and airborne shots are less accurate; crouching steadies aim. */
export function getShotSpread(forward:number,strafe:number,crouch:boolean,airborne:boolean,recoil:number) {
  const moving=Math.min(1,Math.hypot(forward,strafe));
  const stance=crouch?0.58:1;
  return (0.0018+moving*0.010+ (airborne?0.018:0))*stance+Math.min(0.08,Math.max(0,recoil))*0.22;
}
