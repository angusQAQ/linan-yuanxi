export function chooseDevice({override='',touch=false,width=1280,height=720,agent=''}){
 if(['desktop','ipad','iphone'].includes(override))return override;if(!touch)return 'desktop';return /iPad|MacIntel/.test(agent)||Math.min(width,height)>=700?'ipad':'iphone';
}
export function stickVector(dx,dy,radius=76){
 const length=Math.hypot(dx,dy),dead=10;if(length<=dead)return {right:0,forward:0,run:false,strength:0};
 const strength=Math.min(1,(length-dead)/(radius-dead)),scale=strength/length;return {right:dx*scale,forward:-dy*scale,run:length>=radius,strength};
}
export function bindTouchControls({canvas,pad,knob,mode,onLook,onTap,blocked,getYaw=()=>0}){
 const state={right:0,forward:0,run:false,strength:0,basisYaw:null,looking:false},pointers=new Map();let lookMode=false;
 const reset=()=>{state.right=state.forward=state.strength=0;state.run=false;state.basisYaw=null;state.looking=false;knob.style.transform='translate(-50%,-50%)';if(mode==='iphone')pad.hidden=true;document.body.dataset.touchStrength='0';document.body.dataset.touchRunning='false';};
 function down(e,stick=false){
  if(blocked())return;e.preventDefault();const move=stick||(mode==='iphone'&&e.clientY>=innerHeight*.5);
  const rect=pad.getBoundingClientRect(),x=stick?rect.left+rect.width/2:e.clientX,y=stick?rect.top+rect.height/2:e.clientY;
  pointers.set(e.pointerId,{kind:move?'move':'look',x,y,lastX:e.clientX,lastY:e.clientY,downX:e.clientX,downY:e.clientY,moved:false});
  document.body.dataset.touchRegion=move?'lower-move':'upper-look';e.currentTarget.setPointerCapture(e.pointerId);if(move)state.basisYaw=getYaw();else state.looking=true;
  if(move&&mode==='iphone'){pad.style.left=x+'px';pad.style.top=y+'px';pad.hidden=false;}
 }
 function motion(e){const p=pointers.get(e.pointerId);if(!p)return;if(blocked()){reset();return;}e.preventDefault();const dx=e.clientX-p.x,dy=e.clientY-p.y;if(Math.hypot(e.clientX-p.downX,e.clientY-p.downY)>8)p.moved=true;
  if(p.kind==='move'){const next=stickVector(dx,dy,mode==='iphone'?80:66);if(state.run&&Math.hypot(dx,dy)>(mode==='iphone'?68:56))next.run=true;Object.assign(state,next);document.body.dataset.touchPeakStrength=String(Math.max(Number(document.body.dataset.touchPeakStrength||0),next.strength));if(next.run)document.body.dataset.touchRunEvents=String(Number(document.body.dataset.touchRunEvents||0)+1);else if(next.strength>0)document.body.dataset.touchWalkEvents=String(Number(document.body.dataset.touchWalkEvents||0)+1);const len=Math.hypot(dx,dy)||1,k=Math.min(58,len)/len;knob.style.transform=`translate(calc(-50% + ${dx*k}px),calc(-50% + ${dy*k}px))`;document.body.dataset.touchStrength=state.strength.toFixed(3);document.body.dataset.touchRunning=String(state.run);}
  else if(p.moved)onLook(e.clientX-p.lastX,e.clientY-p.lastY);
  p.lastX=e.clientX;p.lastY=e.clientY;
 }
 function up(e){const p=pointers.get(e.pointerId);if(!p)return;pointers.delete(e.pointerId);e.preventDefault();if(!p.moved){reset();onTap(e.clientX,e.clientY);return;}if(p.kind==='move')reset();else state.looking=false;}
 for(const target of [canvas,pad]){target.addEventListener('pointerdown',e=>down(e,target===pad));target.addEventListener('pointermove',motion);target.addEventListener('pointerup',up);target.addEventListener('pointercancel',()=>{pointers.clear();reset();});}
 window.addEventListener('blur',()=>{pointers.clear();reset();});return {state,reset,update(){},setLookMode(value){pointers.clear();reset();lookMode=!!value;document.body.dataset.touchMode=lookMode?'look':'move';},get lookMode(){return lookMode;}};
}
