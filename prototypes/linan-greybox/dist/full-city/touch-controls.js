export function chooseDevice({override='',touch=false,width=1280,height=720,agent=''}){
 if(['desktop','ipad','iphone'].includes(override))return override;if(!touch)return 'desktop';return /iPad|MacIntel/.test(agent)||Math.min(width,height)>=700?'ipad':'iphone';
}

export function stickVector(dx,dy,radius=76){
 const length=Math.hypot(dx,dy),dead=8;
 if(!Number.isFinite(length)||length<=dead)return {right:0,forward:0,run:false,strength:0};
 const strength=Math.min(1,(length-dead)/Math.max(1,radius-dead)),scale=strength/length;
 return {right:dx*scale,forward:-dy*scale,run:length>=radius,strength};
}

// A short thumb drag reaches a useful walking pace; running joins continuously.
export function phoneMoveSpeed(strength,walk=3.6,run=7.6){
 const value=Math.max(0,Math.min(1,strength));
 if(value<=.55)return walk*value/.55;
 const t=(value-.55)/.45;
 return walk+(run-walk)*t*t*(3-2*t);
}

export function bindTouchControls({canvas,pad,knob,mode,onLook,onTap,blocked,getYaw=()=>0,onReset=()=>{}}){
 const state={right:0,forward:0,run:false,strength:0,basisYaw:null,looking:false,active:false};
 const target={right:0,forward:0,strength:0,run:false},pointers=new Map();
 const radius=mode==='iphone'?84:66;
 let moveId=null,lookId=null,lookMode=false;
 const viewport=()=>canvas.getBoundingClientRect();
 let previousWidth=viewport().width,previousLandscape=viewport().width>viewport().height;
 function paint(){document.body.dataset.touchStrength=state.strength.toFixed(3);document.body.dataset.touchRunning=String(state.run);}
 function stopMove(){
  state.right=state.forward=state.strength=0;state.run=false;state.basisYaw=null;state.active=false;
  Object.assign(target,{right:0,forward:0,strength:0,run:false});
  knob.style.transform='translate(-50%,-50%)';if(mode==='iphone')pad.hidden=true;paint();
 }
 function release(id,p){try{if(p.element.hasPointerCapture?.(id))p.element.releasePointerCapture(id);}catch{}}
 function reset(){
  const captured=[...pointers];pointers.clear();moveId=lookId=null;state.looking=false;stopMove();onReset();
  for(const [id,p] of captured)release(id,p);
 }
 function placePad(p){
  if(mode!=='iphone')return;
  const r=viewport(),margin=58;
  pad.style.left=Math.max(r.left+margin,Math.min(r.right-margin,p.x))+'px';
  pad.style.top=Math.max(r.top+r.height*.5+margin,Math.min(r.bottom-margin,p.y))+'px';pad.hidden=false;
 }
 function down(e,stick=false){
  if(blocked()||pointers.has(e.pointerId)||(e.pointerType==='mouse'&&e.button!==0))return;
  const r=viewport(),move=mode==='ipad'?stick:!lookMode&&e.clientY>=r.top+r.height*.5;
  if((move?moveId:lookId)!==null)return;
  e.preventDefault();
  const rect=pad.getBoundingClientRect();
  const p={kind:move?'move':'look',x:stick?rect.left+rect.width/2:e.clientX,y:stick?rect.top+rect.height/2:e.clientY,
   lastX:e.clientX,lastY:e.clientY,downX:e.clientX,downY:e.clientY,time:e.timeStamp,moved:false,element:e.currentTarget};
  pointers.set(e.pointerId,p);try{p.element.setPointerCapture(e.pointerId);}catch{}
  if(move){moveId=e.pointerId;state.basisYaw=getYaw();state.active=true;placePad(p);}else{lookId=e.pointerId;state.looking=true;}
  document.body.dataset.touchRegion=move?'lower-move':'upper-look';
 }
 function motion(e){
  const p=pointers.get(e.pointerId);if(!p)return;
  if(blocked()){reset();return;}e.preventDefault();
  if(Math.hypot(e.clientX-p.downX,e.clientY-p.downY)>8)p.moved=true;
  if(p.kind==='move'){
   let dx=e.clientX-p.x,dy=e.clientY-p.y,length=Math.hypot(dx,dy);
   // An overextended floating stick follows the thumb, making reversal easier.
   if(mode==='iphone'&&length>radius*1.2){
    const k=radius*1.2/length;p.x=e.clientX-dx*k;p.y=e.clientY-dy*k;dx*=k;dy*=k;length=radius*1.2;placePad(p);
   }
   const next=stickVector(dx,dy,radius);
   next.run=mode==='iphone'?next.strength>=(target.run ? .55 : .66):next.run||(target.run&&length>56);
   Object.assign(target,next);
   const k=Math.min(32,length)/(length||1);
   knob.style.transform=`translate(calc(-50% + ${dx*k}px),calc(-50% + ${dy*k}px))`;
   document.body.dataset.touchPeakStrength=String(Math.max(Number(document.body.dataset.touchPeakStrength||0),next.strength));
   const counter=next.run?'touchRunEvents':'touchWalkEvents';if(next.strength)document.body.dataset[counter]=String(Number(document.body.dataset[counter]||0)+1);
  }else if(p.moved){
   const before=getYaw();onLook(e.clientX-p.lastX,e.clientY-p.lastY);
   // Only manual looking rebases a held move gesture; automatic follow must
   // never feed its own rotation back into the movement direction.
   if(state.basisYaw!==null)state.basisYaw+=Math.atan2(Math.sin(getYaw()-before),Math.cos(getYaw()-before));
  }
  p.lastX=e.clientX;p.lastY=e.clientY;
 }
 function finish(e,cancelled=false){
  const p=pointers.get(e.pointerId);if(!p)return;
  pointers.delete(e.pointerId);if(e.cancelable)e.preventDefault();
  if(p.kind==='move'){moveId=null;stopMove();}else{lookId=null;state.looking=false;}
  release(e.pointerId,p);
  const tap=!cancelled&&!blocked()&&!p.moved&&Math.hypot(e.clientX-p.downX,e.clientY-p.downY)<=8&&e.timeStamp-p.time<350;
  if(tap)onTap(e.clientX,e.clientY);
 }
 for(const element of [canvas,pad])element.addEventListener('pointerdown',e=>down(e,element===pad&&mode==='ipad'),{passive:false});
 // Window listeners cover capture loss and movement beyond the original surface.
 window.addEventListener('pointermove',motion,{passive:false});
 window.addEventListener('pointerup',e=>finish(e),{passive:false});
 window.addEventListener('pointercancel',e=>finish(e,true),{passive:false});
 window.addEventListener('lostpointercapture',e=>finish(e,true));
 window.addEventListener('blur',reset);window.addEventListener('pagehide',reset);
 document.addEventListener('visibilitychange',()=>{if(document.hidden)reset();});
 function resized(){
  const r=viewport(),landscape=r.width>r.height;
  if(landscape!==previousLandscape||Math.abs(r.width-previousWidth)>40)reset();
  previousWidth=r.width;previousLandscape=landscape;
 }
 window.addEventListener('resize',resized);window.addEventListener('orientationchange',reset);
 window.visualViewport?.addEventListener('resize',resized);
 return {state,reset,
  update(dt=1/60){
   if(blocked()){reset();return;}
   if(moveId===null||target.strength===0){state.right=state.forward=state.strength=0;state.run=false;paint();return;}
   const blend=mode==='iphone'?1-Math.exp(-Math.min(.05,Math.max(0,dt))*22):1;
   state.right+=(target.right-state.right)*blend;state.forward+=(target.forward-state.forward)*blend;
   state.strength=Math.min(1,Math.hypot(state.right,state.forward));state.run=target.run&&state.strength>.55;paint();
  },
  setLookMode(value){reset();lookMode=!!value;document.body.dataset.touchMode=lookMode?'look':'move';},
  get lookMode(){return lookMode;}
 };
}
