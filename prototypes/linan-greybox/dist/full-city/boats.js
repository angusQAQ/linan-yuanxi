export function boatPose(time,motion){
 const span=motion.to-motion.from,travel=time*motion.speed+motion.phase;
 const cycle=Math.floor(travel/span),x=motion.from+((travel%span)+span)%span;
 return {x,y:motion.waterY,z:motion.lane,yaw:-Math.PI/2,cycle,visible:x>motion.from+8&&x<motion.to-8};
}
