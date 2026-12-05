import assert from 'node:assert/strict';
import {bindTouchControls,chooseDevice,stickVector,phoneMoveSpeed} from '../dist/full-city/touch-controls.js';
import {followPhoneYaw,phoneFollowTarget} from '../dist/full-city/camera-steering.js';
const close=(a,b,tolerance=1e-5)=>assert(Math.abs(a-b)<tolerance,`${a} != ${b}`);
const angle=(a,b)=>Math.atan2(Math.sin(a-b),Math.cos(a-b));
let groups=0;
class Surface{
 constructor(rect={left:0,top:0,width:390,height:844}){this.rect=rect;this.style={};this.hidden=false;this.listeners=new Map();this.captured=new Set();}
 addEventListener(name,fn){if(!this.listeners.has(name))this.listeners.set(name,[]);this.listeners.get(name).push(fn);}
 fire(name,data={}){const e={pointerId:1,clientX:100,clientY:700,pointerType:'touch',button:0,timeStamp:0,cancelable:true,preventDefault(){},...data,currentTarget:this};for(const fn of this.listeners.get(name)||[])fn(e);}
 getBoundingClientRect(){return {...this.rect,right:this.rect.left+this.rect.width,bottom:this.rect.top+this.rect.height};}
 setPointerCapture(id){this.captured.add(id);}
 hasPointerCapture(id){return this.captured.has(id);}
 releasePointerCapture(id){this.captured.delete(id);}
}
function harness(mode='iphone'){
 const win=new Surface(),doc=new Surface();doc.body={dataset:{}};doc.hidden=false;win.visualViewport=new Surface();
 globalThis.window=win;globalThis.document=doc;
 const canvas=new Surface(),pad=new Surface({left:20,top:600,width:120,height:120}),knob=new Surface();
 const h={win,doc,canvas,pad,knob,yaw:0,blocked:false,taps:[],looks:[],resets:0};
 h.input=bindTouchControls({canvas,pad,knob,mode,blocked:()=>h.blocked,getYaw:()=>h.yaw,onLook:(x,y)=>{h.looks.push([x,y]);h.yaw-=x*.002;},onTap:(x,y)=>h.taps.push([x,y]),onReset:()=>h.resets++});
 h.down=(id,x,y,time=0,element=canvas)=>element.fire('pointerdown',{pointerId:id,clientX:x,clientY:y,timeStamp:time});
 h.move=(id,x,y,time=100)=>win.fire('pointermove',{pointerId:id,clientX:x,clientY:y,timeStamp:time});
 h.up=(id,x,y,time=200)=>win.fire('pointerup',{pointerId:id,clientX:x,clientY:y,timeStamp:time});
 h.settle=()=>{for(let n=0;n<40;n++)h.input.update(1/60);};return h;
}
assert.equal(chooseDevice({touch:true,width:390,height:844}),'iphone');
assert.equal(chooseDevice({touch:true,width:1024,height:768}),'ipad');
assert.equal(chooseDevice({touch:false}),'desktop');groups++;
assert.equal(stickVector(5,5).strength,0);assert.equal(stickVector(0,-84,84).strength,1);
for(let n=0;n<200;n++){const v=stickVector(n,n*.7,84);assert(Math.hypot(v.forward,v.right)<=1.000001);}
let previous=0;for(let n=0;n<=1000;n++){const speed=phoneMoveSpeed(n/1000);assert(speed>=previous);assert(speed-previous<.03);previous=speed;}
close(phoneMoveSpeed(.55),3.6);close(phoneMoveSpeed(1),7.6);close(phoneMoveSpeed(0),0);assert(phoneMoveSpeed(.35)>2);groups++;
{
 const h=harness();h.down(1,100,700);h.move(1,100,665);h.settle();assert(h.input.state.forward>.3);assert(h.input.state.forward<.5);assert(!h.input.state.run);
 h.move(1,100,610);h.settle();assert(h.input.state.run);close(h.input.state.strength,1);h.up(1,100,610);assert.equal(h.input.state.strength,0);assert(h.pad.hidden);assert.equal(h.canvas.captured.size,0);groups++;
}
{
 const h=harness();h.down(1,100,700);h.move(1,100,300);h.settle();assert(h.input.state.forward>0);assert.equal(h.looks.length,0);assert(!h.input.state.looking);h.up(1,100,300);assert.equal(h.taps.length,0);groups++;
}
{
 const h=harness();h.down(1,100,700);h.move(1,100,640);h.settle();const forward=h.input.state.forward;
 h.down(2,200,650);h.move(2,300,650);h.up(2,300,650);h.input.update(1/60);close(h.input.state.forward,forward);assert.equal(h.input.state.basisYaw,0);assert.equal(h.taps.length,0);groups++;
}
{
 const h=harness();h.down(1,100,700);h.move(1,100,640);h.settle();h.yaw=.4;h.input.update();assert.equal(h.input.state.basisYaw,0,'automatic follow cannot rotate a held move reference');
 h.down(2,200,200);h.move(2,250,240);assert(h.input.state.looking);close(h.input.state.basisYaw,-.1);assert.deepEqual(h.looks[0],[50,40]);h.up(2,250,240);h.input.update();assert(!h.input.state.looking);assert(h.input.state.forward>.5);h.up(1,100,640);groups++;
}
{
 const h=harness();h.down(1,100,700);h.move(1,100,640);h.settle();h.down(2,200,200);h.up(2,200,200,100);assert.equal(h.taps.length,1);assert(h.input.state.forward>.5,'an upper tap must not kill the held walking channel');h.down(3,200,200);h.up(3,200,200,700);assert.equal(h.taps.length,1,'long holds are not NPC taps');groups++;
}
for(const event of ['pointercancel','lostpointercapture']){
 const h=harness();h.down(1,100,700);h.move(1,100,640);h.settle();h.down(2,200,200);h.win.fire(event,{pointerId:2});assert(h.input.state.forward>.5);assert(!h.input.state.looking);h.win.fire(event,{pointerId:1});assert.equal(h.input.state.strength,0);assert.equal(h.taps.length,0);groups++;
}
for(const event of ['blur','pagehide','orientationchange']){
 const h=harness();h.down(1,100,700);h.move(1,100,620);h.settle();h.win.fire(event);assert.equal(h.input.state.strength,0);assert.equal(h.input.state.basisYaw,null);h.move(1,150,650);h.input.update();assert.equal(h.input.state.strength,0);groups++;
}
{
 const h=harness();h.down(1,100,700);h.move(1,100,640);h.settle();h.blocked=true;h.input.update();h.blocked=false;h.move(1,200,640);h.input.update();assert.equal(h.input.state.strength,0);assert(!h.input.state.active);assert(h.resets);groups++;
}
{
 const h=harness();h.down(1,100,700);h.move(1,100,640);h.settle();h.doc.hidden=true;h.doc.fire('visibilitychange');assert.equal(h.input.state.strength,0);groups++;
}
{
 const h=harness();h.canvas.rect={left:0,top:100,width:390,height:600};h.down(1,100,420);h.move(1,100,380);h.settle();assert(h.input.state.forward>0,'split must use the actual canvas, not a global window height');groups++;
}
{
 const h=harness();h.down(1,100,700);h.move(1,100,640);h.settle();h.canvas.rect.height=790;h.win.fire('resize');assert(h.input.state.active,'Safari toolbar height changes must not interrupt a held gesture');h.canvas.rect={left:0,top:0,width:844,height:390};h.win.fire('resize');assert.equal(h.input.state.strength,0);groups++;
}
{
 const h=harness();h.down(1,100,700);h.move(1,350,700);h.settle();assert(h.input.state.right>.9);assert(parseFloat(h.pad.style.left)<=332);h.move(1,170,700);h.settle();assert(h.input.state.right<0,'an overextended thumb must be able to reverse without returning to its old origin');groups++;
}
{
 const h=harness('ipad');h.down(1,80,660,0,h.pad);h.move(1,80,610);h.input.update();assert(h.input.state.forward>.5);h.down(2,300,700);h.move(2,320,680);assert(h.input.state.looking);h.up(2,320,680);assert(h.input.state.forward>.5);h.up(1,80,610);assert.equal(h.input.state.strength,0);assert(!h.pad.hidden);groups++;
}
{
 for(const forward of [-1,-.05,-.005])assert.equal(phoneFollowTarget(0,forward,0),null,'backpedalling must not trigger a 180-degree camera spin');
 close(phoneFollowTarget(.3,0,1),.3-Math.PI/2);
 const outcomes=[];
 for(const hz of [30,60,120]){
  let yaw=0;const target=-Math.PI/2;
  for(let n=0;n<hz*2;n++){const next=followPhoneYaw(yaw,target,1/hz);assert(Math.abs(angle(next,yaw))<=1.05/hz+1e-8);assert(Math.abs(angle(target,next))<=Math.abs(angle(target,yaw))+1e-8);yaw=next;}
  assert(Math.abs(angle(target,yaw))<.03);outcomes.push(yaw);
 }
 assert(Math.max(...outcomes)-Math.min(...outcomes)<.025);
 let yaw=Math.PI-.1;for(let n=0;n<90;n++)yaw=followPhoneYaw(yaw,-Math.PI+.1,1/60);assert(Math.abs(angle(-Math.PI+.1,yaw))<.02);groups++;
}
{
 const h=harness();h.down(1,100,700);h.move(1,180,700);h.settle();const basis=h.input.state.basisYaw;
 for(let n=0;n<300;n++){h.yaw=followPhoneYaw(h.yaw,phoneFollowTarget(h.input.state.basisYaw,h.input.state.forward,h.input.state.right),1/60);h.input.update(1/60);}
 close(h.input.state.basisYaw,basis);assert(Math.abs(angle(h.yaw,-Math.PI/2))<.02,'holding one direction must converge instead of endlessly orbiting');groups++;
}
console.log(JSON.stringify({version:51,scenarioGroups:groups,continuousSpeed:true,frameRateIndependentFollow:true,multiPointerOwnership:true,cancellationStopsImmediately:true,portraitLandscape:true,ipadRegression:true},null,2));
