import {dist} from '../math.js';
import {harmonies} from './enamel.js';
import {chain,chill,damage,field,gain,heal,ignite,nearest,shield} from './combat.js';

// Only deliberate actions can fire a pair. A technique with multiple hits
// triggers it once, and the damage from the pair never creates another hit.
export function playHarmony(g,event){
  const h=g.hero,id=g.stats.harmony;
  if(g.clear||harmonies[id]?.trigger!==event)return false;
  let color=0xffc265;
  if(id==='emberember'){
    color=0xff8131;
    field(g,'fire',h,2.97,2.16,.487);
  }else if(id==='frostfrost'){
    color=0x71efff;
    let count=0;
    for(const e of g.foes)if(!e.dead&&!e.stationary&&e.born<.28&&dist(e,h)<3.41+e.r){
      chill(g,e,4);count++;
    }
    if(!count)return false;
    shield(g,g.stats.maxHp*.042*count,3.6,.244);
    g.fx('peal',h,.573,{size:3.43,color});
  }else if(id==='stormstorm'){
    const ids=new Set();
    for(let i=0;i<3;i++){
      const target=nearest(g,h,11.1,ids,true);
      if(!target)break;
      ids.add(target.id);chain(g,h,2,.568,target);
    }
    if(!ids.size)return false;
    color=0xc6a4ff;
  }else if(id==='bellbell'){
    h.smallPeal=(h.smallPeal+1)%3;
    if(h.smallPeal)return false;
    g.peal(h,.567,6.11);
  }else if(id==='emberfrost'){
    const at=nearest(g,h,10.67,null,true);
    if(!at)return false;
    for(const q of g.foes)if(!q.dead&&dist(q,at)<3.16+q.r){
      const heat=q.fire+Math.min(4,q.chill);
      q.fire=0;q.tick=0;q.burn=0;q.chill=0;q.freeze=0;q.iceTime=0;
      damage(g,q,.661+.392*heat,{magic:'frost',passive:true});
    }
    color=0xffdcb2;
    g.fx('peal',at,.535,{size:3.16,color:0x9ae8ff});
    g.fx('burst',at,.513,{size:3.12,color:0xff9a49,count:19});g.emit('smash');
  }else if(id==='emberstorm'){
    const except=new Set(g.foes.filter(q=>q.fire<=0).map(q=>q.id));
    const target=nearest(g,h,11.53,except,true);
    if(!target)return false;
    for(const e of g.foes)if(e!==target&&!e.dead&&dist(target,e)<3.762)ignite(e,1);
    chain(g,h,4,.632,target);color=0xff7532;
    g.fx('burst',target,.4,{color,size:2.72});
  }else if(id==='froststorm'){
    const target=nearest(g,h,11.32,null,true);
    if(!target)return false;
    chill(g,target,2);
    if(target.freeze>0)chain(g,h,4,.845,target);
    color=0x71d9ff;
  }else if(id==='emberbell'){
    let n=0;
    for(const q of g.foes)if(!q.dead&&q.born<.28&&dist(h,q)<=7.763+q.r){ignite(q,2);n++;}
    if(!n)return false;
    color=0xff762b;
    heal(g,Math.min(n,5)*g.stats.maxHp*.03);
  }else if(id==='frostbell'){
    color=0x74edff;
    shield(g,g.stats.maxHp*.2,7);h.charges=2;
  }else if(id==='stormbell'){
    const first=nearest(g,h,11.42,null,true);
    if(!first)return false;
    chain(g,h,5,1.09,first);gain(g,22);color=0xbf99ff;
  }else return false;
  h.chords++;
  g.fx('burst',h,.402,{size:1.589,color,count:12});
  return true;
}
