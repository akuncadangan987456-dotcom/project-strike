import { Crosshair, Shield, Pause, Volume2 } from 'lucide-react';
import type { Snapshot } from './sim/session';
export function Hud({snapshot:s,onPause,touch}:{snapshot:Snapshot;onPause:()=>void;touch:boolean}) {
 const minutes=String(Math.floor(s.time/60)).padStart(2,'0'),seconds=String(Math.floor(s.time%60)).padStart(2,'0');
 return <div className={`hud ${touch?'touch-hud':''}`}>
  <header className="hud-top"><div className="hud-sector"><span className="live-dot"/>TRAINING RANGE <b>SECTOR 07</b></div><div className="session-time"><span>SESSION</span>{minutes}:{seconds}</div><button className="icon-button" aria-label="Pause training" onClick={onPause}><Pause size={20}/></button></header>
  <div className={`crosshair ${s.hit>0?'confirmed':''}`}><i/><i/><i/><i/><span/></div>{s.hit>0&&<div className="hit-marker">×</div>}
  <div className="training-instruction"><Crosshair size={14}/><span>ELIMINATE TARGETS. REFINE YOUR AIM.</span><small>{s.kills===0?'Targets respawn automatically':'TARGET ELIMINATED'}</small></div>
  {s.reloadLeft>0&&<div className="reload-status">RELOADING <div><span style={{width:`${(1-s.reloadLeft/1.7)*100}%`}}/></div></div>}
  <footer className="hud-bottom"><div className="health-readout"><Shield size={25}/><strong>{s.health}</strong><div><span>HEALTH</span><i/></div></div><div className="kill-readout"><Crosshair size={22}/><strong>{s.kills}</strong><span>ELIMINATIONS</span><small>{s.shots?Math.round(s.hits/s.shots*100):0}% ACCURACY</small></div><div className="ammo-readout"><div><span>AR–01</span><small>TRAINING CARBINE</small></div><strong data-testid="ammo">{s.ammo}</strong><b>/ {s.reserve}</b><span className="ammo-bars">{Array.from({length:24},(_,i)=><i key={i} className={i<s.ammo?'loaded':''}/>)}</span></div></footer>
  {!touch&&<div className="desktop-hints"><span><kbd>W A S D</kbd> MOVE</span><span><kbd>R</kbd> RELOAD</span><span><kbd>SPACE</kbd> JUMP</span><span><kbd>C</kbd> CROUCH</span><span><kbd>ESC</kbd> PAUSE</span><Volume2 size={13}/></div>}
 </div>;
}