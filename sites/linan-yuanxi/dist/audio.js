export class NightAudio{
 constructor(){this.ctx=null;this.enabled=true;this.last=0;this.n=0;}
 start(){if(!this.enabled)return;try{if(!this.ctx){this.ctx=new (window.AudioContext||window.webkitAudioContext)();this.gain=this.ctx.createGain();this.gain.gain.value=.035;this.gain.connect(this.ctx.destination);}this.ctx.resume();}catch{this.enabled=false;}}
 toggle(){this.enabled=!this.enabled;if(this.enabled)this.start();else this.ctx?.suspend();return this.enabled;}
 note(freq,duration=1.5,type='sine',gain=.4){if(!this.enabled||!this.ctx||this.ctx.state!=='running')return;const t=this.ctx.currentTime,o=this.ctx.createOscillator(),g=this.ctx.createGain();o.type=type;o.frequency.setValueAtTime(freq,t);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(gain,t+.12);g.gain.exponentialRampToValueAtTime(.001,t+duration);o.connect(g);g.connect(this.gain);o.start(t);o.stop(t+duration+.1);}
 tick(time,region){if(time-this.last<2.7)return;this.last=time;const notes=[293.66,329.63,392,440,523.25,440,392,329.63,293.66,261.63];const n=notes[this.n++%notes.length];this.note(n,2.3,'sine',region==='06'?.13:.28);if(this.n%3===0)this.note(n/2,3,'sine',.18);}
 chime(){this.note(659.25,.6,'sine',.55);setTimeout(()=>this.note(783.99,.9,'sine',.45),130);}
}
