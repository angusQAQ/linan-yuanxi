import assert from 'node:assert/strict';
import * as T from '../dist/vendor/three.module.js';
import {createWorld,REGION_POINTS} from '../dist/world.js';
import {findPath} from '../dist/navigation.js';
import {OBSERVATIONS,REGIONS,POEM} from '../dist/content.js';
// Texture canvas is stubbed only for the non-rendering navigation test.
global.document={createElement:()=>({width:0,height:0,getContext:()=>({createRadialGradient:()=>({addColorStop(){}}),fillRect(){},beginPath(){},arc(){},fill(){}})})};
const world=createWorld(new T.Scene());
assert.equal(OBSERVATIONS.length,12);assert.equal(REGIONS.length,6);assert.equal(new Set(OBSERVATIONS.map(o=>o.id)).size,12);
for(const ev of world.events){assert.ok(OBSERVATIONS.find(o=>o.id===ev.id));const path=findPath({x:-24,z:36},ev,world.isWalkable);assert.ok(path?.length,`No route: ${ev.id}`);const end=path.at(-1);assert.ok(Math.hypot(end.x-ev.x,end.z-ev.z)<4,`Out of interaction range: ${ev.id}`);for(let i=1;i<path.length;i++){const a=path[i-1],b=path[i];for(let t=0;t<=1;t+=.1)assert.ok(world.isWalkable(a.x+(b.x-a.x)*t,a.z+(b.z-a.z)*t),`Blocked segment ${ev.id}`);}}
for(const r of REGION_POINTS)assert.ok(findPath({x:-24,z:36},r,world.isWalkable)?.length);
assert.match(POEM.lines.join(''),/蛾兒雪柳黃金縷/);
console.log('PASS: 12 observation routes, 6 district routes, all route segments walkable, complete and unique content.');
