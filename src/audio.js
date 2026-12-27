import {clamp} from './math.js';
const music=['gate','garden','forge','tide','spire'];
function trackSource(name){
  const asset=document.getElementById('score-'+name);
  return asset?asset.textContent:'./'+name+'.mp3';
}
// Local instrumental recordings and short synthesized one-shot effects.
// HTMLAudioElement also works over file:// without a fetch or CORS permission.
export class Sound {
  constructor(settings){
    this.settings=settings;
    this.tracks={};this.gains={};
    this.active='';this.desired='gate';this.suspended=false;
    this.last={};this.unlocked=false;this.quiet=false;
  }
  unlock(){
    if(!this.settings.audio||this.unlocked)return;
    try{
      const ctx=this.ctx=new (window.AudioContext||window.webkitAudioContext)();
      const limiter=ctx.createDynamicsCompressor();
      limiter.threshold.value=-15;limiter.knee.value=9;limiter.ratio.value=7;
      limiter.connect(ctx.destination);
      this.out=ctx.createGain();this.out.gain.value=this.settings.fx*.44;
      this.out.connect(limiter);
      this.noise=ctx.createBuffer(1,ctx.sampleRate*2,ctx.sampleRate);
      const data=this.noise.getChannelData(0);
      for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1;
      ctx.resume().catch(()=>{});
      this.unlocked=true;
      this.sync();
    }catch{this.unlocked=false;}
  }
  setTrack(g,overlay){
    this.quiet=!!(g.modal||overlay);
    const id=g.modal==='win'?'gate':g.room.goal==='boss'&&!g.clear&&g.room.act!==4?'warden':music[g.room.act];
    if(id!==this.desired){this.desired=id;this.sync();}
  }
  sync(){
    const playing=this.unlocked&&this.settings.audio&&!this.suspended;
    if(this.ctx){
      this.out.gain.setTargetAtTime(playing?this.settings.fx*.44:0,this.ctx.currentTime,.02);
      if(playing&&this.ctx.state==='suspended')this.ctx.resume().catch(()=>{});
    }
    this.active=playing&&this.settings.music>0?this.desired:'';
    if(this.active){
      const name=this.active;
      let track=this.tracks[name];
      if(!track){
        track=this.tracks[name]=new Audio(trackSource(name));
        track.loop=true;track.volume=0;
      }
      if(track.paused)track.play().catch(()=>{});
    }
    if(!playing)for(const track of Object.values(this.tracks))track.pause();
  }
  suspend(value) {
    this.suspended=value;this.sync();
    if(value&&this.ctx)this.ctx.suspend().catch(()=>{});
  }
  update(dt){
    for(const [name,track] of Object.entries(this.tracks)){
      const dest=this.active===name?this.settings.music*(this.quiet?.58:1):0;
      const d=track.volume+(dest-track.volume)*(1-Math.exp(-dt*2.775));
      if(d<.001&&!dest){track.volume=0;if(!track.paused)track.pause();}
      else track.volume=clamp(d);
    }
  }
  play(name) {
    if(!this.ctx||!this.settings.audio||!this.settings.fx||this.suspended)return;
    const c=this.ctx,t=c.currentTime;
    if(t-(this.last[name]??-1)<(name==='step'?.18:name==='kill'?.125:.055))return;
    this.last[name]=t;
    const pitch=.94+Math.random()*.12;
    const env=(src,amount,duration,start,attack=.007)=>{
      const a=c.createGain(),p=a.gain;
      p.setValueAtTime(.00003,start);p.exponentialRampToValueAtTime(amount,start+attack);
      p.exponentialRampToValueAtTime(.000031,start+duration);
      src.connect(a);a.connect(this.out);
    };
    const tone=(hz,hz2,vol,dur,delay=0,type='sine',fixed=false)=>{
      const o=c.createOscillator(),s=t+delay;
      o.type=type;o.frequency.setValueAtTime(hz*(fixed?1:pitch),s);
      o.frequency.exponentialRampToValueAtTime(hz2*(fixed?1:pitch),s+dur*.711);
      env(o,vol,dur,s);o.start(s);o.stop(s+dur+.02);
    };
    const noise=(hz,hz2,vol,dur,delay=0,attack=.01,q=.79)=>{
      const s=t+delay,b=c.createBufferSource(),f=c.createBiquadFilter();
      b.buffer=this.noise;f.type='bandpass';f.Q.value=q;
      f.frequency.setValueAtTime(hz,s);
      f.frequency.exponentialRampToValueAtTime(hz2,s+dur*.76);
      b.connect(f);env(f,vol,dur,s,attack);
      b.start(s,Math.random()*.44);b.stop(s+dur+.01);
    };
    const bell=(base,amp,length)=>{
      // Inharmonic partials model the strike, hum and shimmer of one casting.
      for(const [ratio,a,len] of [[.51,.35,1],[1,.44,.883],[1.0021,.18,.618],[1.218,.162,.732],[1.578,.124,.618],[2.028,.074,.52],[2.749,.064,.425],[3.31,.041,.26],[4.46,.026,.23],[5.82,.031,.087]]){
        tone(base*ratio,base*ratio*.99998,amp*a,length*len,0,'sine',true);
      }
      noise(3120,490,amp*.461,.13);
    };
    switch(name){
      // A rewind, the two seals and the ratchet have different envelopes.
      // One cue covers the entire fan even when several blades turn at once.
      case 'rewind':
        noise(376,5873,.35,.387,0,.231,1.45);
        for(const d of [0,.078,.181])tone(377,1419,.088*(1-3*d),.326,d);
        noise(5665,1243,.261,.211,.248);break;
      case 'ratchet':
        for(const d of [0,.087,.215])noise(2203,728,.175,.081,d,.002,1.14);
        tone(257,149,.093,.184,.217,'triangle');break;
      case 'return':noise(7621,1241,.183,.285,0,.035);tone(687,335,.067,.224);break;
      case 'lock':bell(141,.492,3.756);tone(106,42,.51,.574);noise(2612,332,.38,.298);break;
      case 'moon':bell(618,.273,1.588);break;
      case 'sun':bell(424,.281,1.833);break;
      case 'unlatch':
        noise(978,4795,.43,.411,0,.149);noise(2923,318,.52,.481,.204);
        tone(181,44,.466,.517,.193);bell(336,.311,2.437);break;
      case 'answer':bell(389,.126,1.465);break;
      case 'bell':case 'win':bell(name==='win'?213:167,.723,4.724);tone(122,36,.61,.553);break;
      case 'start':case 'cleared':bell(311,.268,2.899);break;
      case 'level':case 'ready':case 'rare':bell(663,.246,1.886);break;
      case 'swing':noise(3200,356,.31,.186,0,.027);break;
      case 'hit':case 'critical':case 'cut':
        noise(4813,1080,.45,.138);tone(167,48,.519,.212);
        if(name!=='cut'){tone(1144,791,.092,.317);tone(1571,1323,.081,.243);}
        if(name==='critical')noise(7190,1822,.52,.461);
        break;
      case 'hurt':noise(917,118,.672,.41);tone(156,44,.43,.31,0,'triangle');break;
      case 'star':tone(402,1228,.163,.202,0,'sine');noise(5207,8313,.16,.186);break;
      case 'comet':tone(923,389,.086,.116,0,'sine');noise(1848,4183,.147,.151);break;
      case 'rift':tone(169,39,.312,.783,0,'triangle');noise(1182,271,.286,.777);break;
      case 'nova':bell(481,.217,2.171);noise(4246,279,.595,.712);tone(91,31,.487,.619);break;
      case 'bow':case 'shot':tone(724,195,.144,.118,0,'triangle');noise(6128,736,.25,.231);break;
      case 'kill':noise(965,177,.415,.312);noise(4283,344,.193,.428,.044);break;
      case 'smash':case 'roar':case 'down':case 'lost':
        tone(116,33,.643,.633);noise(1224,145,.732,.643);
        if(name!=='smash'){tone(189,43,.289,1.149,0,'triangle');noise(375,65,.721,1.467,0,.106,2);}
        break;
      case 'dash':noise(812,2970,.454,.294,0,.026);tone(176,51,.297,.251);break;
      case 'volt':for(let j=0;j<5;j++)noise(8320,653,.352,.082,j*.027);break;
      case 'ice':for(let j=0;j<6;j++)tone(1554+j*132,836+j*92,.061,.338,j*.016);noise(5388,9632,.459,.491);break;
      case 'cast':noise(498,6054,.546,.462,0,.139);break;
      case 'step':noise(953,124,.077,.119);break;
      case 'bag':case 'change':noise(1946,466,.221,.142);break;
      case 'coin':case 'loot':tone(1976,1692,.058,.161);tone(2647,2437,.037,.173,.014);break;
      case 'forge':case 'equip':tone(981,912,.184,.487);tone(2021,1993,.073,.517);noise(6722,972,.397,.274);break;
      case 'drink':noise(312,2175,.228,.377);tone(383,672,.144,.261);break;
    }
  }
}
