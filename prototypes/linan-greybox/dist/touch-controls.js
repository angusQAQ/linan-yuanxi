export function chooseDevice({override='',touch=false,width=1280,height=720,agent=''}){
 if(['desktop','ipad','iphone'].includes(override))return override;
 if(!touch)return 'desktop';
 return /iPad|MacIntel/.test(agent)||Math.min(width,height)>=700?'ipad':'iphone';
}
export function stickVector(dx,dy,radius=52){
 const length=Math.hypot(dx,dy);if(length<8)return {right:0,forward:0};
 const scale=Math.min(1,length/radius)/length;return {right:dx*scale,forward:-dy*scale};
}
export function bindTouchControls({canvas,pad,knob,mode,onLook,onTap,blocked,getYaw=()=>0}){
 const state={right:0,forward:0,run:false,basisYaw:null},pointers=new Map();let dashUntil=0;
 const reset=()=>{state.right=state.forward=0;state.run=false;state.basisYaw=null;dashUntil=0;knob.style.transform='translate(-50%,-50%)';if(mode==='iphone')pad.hidden=true;};
 function down(e,stick=false){
  if(blocked())return;e.preventDefault();const move=stick||(mode==='iphone'&&e.clientX<innerWidth*.72);
  const rect=pad.getBoundingClientRect(),x=stick?rect.left+rect.width/2:e.clientX,y=stick?rect.top+rect.height/2:e.clientY;
  pointers.set(e.pointerId,{kind:move?'move':'look',x,y,lastX:e.clientX,lastY:e.clientY,downX:e.clientX,downY:e.clientY,time:performance.now(),moved:false});
  e.currentTarget.setPointerCapture(e.pointerId);dashUntil=0;if(move)state.basisYaw=getYaw();
  if(move&&mode==='iphone'){pad.style.left=x+'px';pad.style.top=y+'px';pad.hidden=false;}
 }
 function motion(e){
  const p=pointers.get(e.pointerId);if(!p)return;if(blocked()){reset();return;}e.preventDefault();
  const dx=e.clientX-p.x,dy=e.clientY-p.y;if(Math.hypot(e.clientX-p.downX,e.clientY-p.downY)>8)p.moved=true;
  if(p.kind==='move'){
   Object.assign(state,stickVector(dx,dy));state.run=false;
   const len=Math.hypot(dx,dy)||1,k=Math.min(52,len)/len;knob.style.transform=`translate(calc(-50% + ${dx*k}px),calc(-50% + ${dy*k}px))`;
  }else if(p.moved)onLook(e.clientX-p.lastX,e.clientY-p.lastY);
  p.lastX=e.clientX;p.lastY=e.clientY;
 }
 function up(e){
  const p=pointers.get(e.pointerId);if(!p)return;pointers.delete(e.pointerId);e.preventDefault();
  if(!p.moved){reset();onTap(e.clientX,e.clientY);return;}
  if(p.kind==='move'){
   const length=Math.hypot(e.clientX-p.downX,e.clientY-p.downY),time=performance.now()-p.time;
   if(mode==='iphone'&&length>50&&time<220){Object.assign(state,stickVector(e.clientX-p.downX,e.clientY-p.downY,1));state.run=true;dashUntil=performance.now()+500;}
   else reset();
  }
 }
 for(const target of [canvas,pad]){
  target.addEventListener('pointerdown',e=>down(e,target===pad));target.addEventListener('pointermove',motion);target.addEventListener('pointerup',up);target.addEventListener('pointercancel',()=>{pointers.clear();reset();});
 }
 window.addEventListener('blur',()=>{pointers.clear();reset();});
 return {state,reset,update(){if(dashUntil&&performance.now()>dashUntil)reset();}};
}
