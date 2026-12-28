// Repeatable mixed campaigns. A legitimate death is a result. Getting stuck,
// skipping a boss or leaving the hero in a non-finite state is a failure.
import assert from 'node:assert/strict';
import {tr} from '../src/locale/index.js';
import {drive} from '../tests/driver.mjs';
import {rng} from '../src/math.js';
import {vows,uniques} from '../src/game/catalog.js';

const sequence=Number(process.env.SWEEP_SEED??314159);
const only=process.env.CASE_NO==null?null:Number(process.env.CASE_NO);
assert.ok(Number.isSafeInteger(sequence));
assert.ok(only===null||Number.isSafeInteger(only)&&only>=1&&only<=240);
const rand=rng(sequence),classes=Object.keys(vows),memories=Object.keys(uniques);
const exits=['city','river','spire','spire','spire','spire'];
const difficulties=[0,1,0,0,0,2,4,5,7,10,10,3,0,0,8,10,1];
const cases=only??(process.argv.includes('--extended')?240:24);
const results={},failures=[];
for(let i=0;i<cases;i++){
  const path=rand.int(0,3),seed=rand.int(1,0x7fffffff),heroClass=classes[i%classes.length];
  const track=exits[i%exits.length],gear=vows[heroClass].gear;
  const element=rand.pick(['ember','frost','storm']);
  const danger=difficulties[i%difficulties.length];
  const echo=i%7!==2,riverDodge=i%11!==4;
  const build=i%5?{}:{duels:['boar','owl','kite'],pets:['moth','newt','rook'],hardPath:true};
  if(i%4){
    build.duels=Array(3).fill(['kite','boar','owl'][i%3]);
    build.pets=Array(3).fill(['rook','newt','moth'][i%3]);
  }
  if(i%3)build.forge=[element,['frost','storm','bell','ember'][i%4]];
  const memory=i%8===3?'key':i%5===2?null:rand.pick(memories);
  const route=rand.int(0,7).toString(2).padStart(3,'0');
  if(only&&i+1!==only)continue;
  const options={seed,heroClass,gear,element,danger,echo,riverDodge,memory,path,...build};
  if(track!=='city')options[track]=route;
  if(only)console.log(options);
  try{
    const {game:g,win,stage}=drive(options);
    const type=track+' '+(win?'win':g.over?'loss':'unfinished');
    results[type]=(results[type]||0)+1;
    if(!win)console.log('Case',i+1,type,heroClass,element,'Fracture',danger,'room',stage,tr(g.room.title));
    assert.ok(g.over,JSON.stringify([stage,g.room.goal,g.hero.x,g.hero.z,g.foes.length,g.roomTime,g.sky]));
    assert.ok(Number.isFinite(g.hero.hp+g.hero.x+g.hero.z+g.time+g.hero.gold));
    if(win){
      assert.equal(stage,track==='city'?12:16);
      assert.equal(g.hero.bosses,track==='city'?3:4);
      if(track==='spire')assert.ok([0,1,2].includes(g.sky.saved)&&!g.sky.lock&&!g.tape?.actor);
    }
  }catch(error){
    console.error('SWEEP_SEED='+sequence,'CASE_NO='+(i+1),'npm run test:expeditions',options,error);
    failures.push(i+1);
  }
  if(!only&&(i+1)%20===0)console.log('Completed',i+1,results);
}
console.log({sequence,results,failures});
assert.deepEqual(failures,[]);
