import { useRef, useState, type PointerEvent } from 'react';
import { ArrowDown, ArrowUp, Crosshair, RotateCw } from 'lucide-react';
import type { GameInput } from './input';
export function TouchControls({input,sensitivity}:{input:GameInput;sensitivity:number}) {
 const stick=useRef<number|null>(null);const look=useRef<{id:number;x:number;y:number}|null>(null);const [offset,setOffset]=useState({x:0,y:0});const [crouched,setCrouched]=useState(false);
 const move=(e:PointerEvent<HTMLDivElement>)=>{if(stick.current!==e.pointerId)return;const r=e.currentTarget.getBoundingClientRect();let x=e.clientX-r.x-r.width/2,y=e.clientY-r.y-r.height/2;const scale=Math.max(1,Math.hypot(x,y)/44);x/=scale;y/=scale;input.strafe=x/44;input.forward=-y/44;setOffset({x,y});};
 const release=()=>{stick.current=null;input.forward=0;input.strafe=0;setOffset({x:0,y:0});};
 const toggleCrouch=()=>{const next=!input.crouch;input.crouch=next;setCrouched(next);};
 return <div className="touch-controls">
  <div className="look-zone" aria-label="Drag to look" onPointerDown={e=>{e.currentTarget.setPointerCapture(e.pointerId);look.current={id:e.pointerId,x:e.clientX,y:e.clientY};}} onPointerMove={e=>{const p=look.current;if(p?.id===e.pointerId){input.look(e.clientX-p.x,e.clientY-p.y,sensitivity*.002);p.x=e.clientX;p.y=e.clientY;}}} onPointerUp={()=>{look.current=null;}} onPointerCancel={()=>{look.current=null;}} />
  <div className="joystick" aria-label="Movement joystick" role="application" onPointerDown={e=>{if(stick.current!==null)return;stick.current=e.pointerId;e.currentTarget.setPointerCapture(e.pointerId);move(e);}} onPointerMove={move} onPointerUp={release} onPointerCancel={release}><span style={{transform:`translate(${offset.x}px,${offset.y}px)`}}/><small>MOVE</small></div>
  <div className="touch-actions"><button aria-label="Reload" onPointerDown={e=>{e.preventDefault();input.reload=true;}}><RotateCw size={22}/><small>RELOAD</small></button><button className="touch-fire" aria-label="Fire" onPointerDown={e=>{e.currentTarget.setPointerCapture(e.pointerId);input.pressFire();}} onPointerUp={()=>{input.releaseFire();}} onPointerCancel={()=>{input.releaseFire();}}><Crosshair size={30}/><small>FIRE</small></button><button className={`touch-crouch ${crouched?'active':''}`} aria-label="Toggle crouch" aria-pressed={crouched} onPointerDown={e=>{e.preventDefault();toggleCrouch();}}><ArrowDown size={21}/><small>CROUCH</small></button><button aria-label="Jump" onPointerDown={e=>{e.preventDefault();input.jump=true;}}><ArrowUp size={23}/><small>JUMP</small></button></div>
 </div>;
}