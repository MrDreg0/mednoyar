export function openingRoom() {
  return {id:'bell',name:'Сторожевая звонница',act:0,opening:true,seed:76365,
    left:-7.9,right:12,back:-6.12,front:9.21,
    centre:{x:0,z:0},radius:5,bell:{x:0,z:0,yaw:0},
    start:{x:-3.56,z:6.18},gates:[{x:11.88,z:3.53,width:3.42,yaw:-Math.PI*.5}],
    blocks:[{x:0,z:0,r:1.61},{x:-2.87,z:0,r:.87},{x:2.87,z:0,r:.87}]
  };
}

import {rng,dist,clamp,angle,shift,TAU} from '../math.js';
import {districts} from './catalog.js';

export const rewards={
  spire:{label:'Полночь',icon:'hourglass',text:'Именная вещь башни'},
  river:{label:'Дно',icon:'boat',text:'Именная вещь посада'},
  steel:{label:'Оружейная',icon:'sword',text:'Оружие с чарами или лучше'},
  copper:{label:'Казна',icon:'coin',text:'50 медяков и запасной глоток'},
  heart:{label:'Купель',icon:'heart',text:'Полное исцеление и +18 к запасу здоровья до конца похода'},
  altar:{label:'Песнопение',icon:'star',text:'Ещё один выбор таланта'},
  vault:{label:'Реликварий',icon:'charm',text:'Реликвия или именная вещь'},
  ward:{label:'Доспешная',icon:'chest',text:'Доспех либо сапоги с чарами'},
  boss:{label:'Смотритель',icon:'crown',text:'Именная вещь и голос колокола'}
};
export const curses={
  none:{label:'Без клятвы',text:'Враги в обычном строю'},
  haste:{label:'Быстрая кровь',text:'Противники движутся на 24% быстрее'},
  sparks:{label:'Погребальный огонь',text:'Убитые враги взрываются через секунду'},
  scales:{label:'Чугунная кожа',text:'У противников на 28% больше здоровья'},
  thunder:{label:'Гнев неба',text:'Точки под ногами поражает молния'},
  oath:{label:'Без милости',text:'Зелье возвращает половину обычного здоровья'}
};
export const goals={
  hands:{label:'Куранты',text:'Одолейте три волны на движущемся циферблате'},
  twins:{label:'Двойники',text:'Убейте второго за 9 с, иначе первый возродится. Всего две попытки возрождения.'},
  comets:{label:'Звездолов',text:'Поймайте три падучие звезды в голубых кругах'},
  lights:{label:'Маяки',text:'Стойте у маяков, чтобы зажечь все три огня'},
  ferry:{label:'Переправа',text:'Ведите лодку, держась в круге света'},
  brine:{label:'Глубина',text:'Отбейте три волны у водоворотов'},
  hunt:{label:'Дозор',text:'Уничтожьте отряды дозора'},
  seal:{label:'Якоря',text:'Разбейте три якоря и добейте стражу'},
  chase:{label:'Гон',text:'Сразите двух вожаков и их свиту'},
  chime:{label:'Отзвук',text:'Бейтесь в круге, чтобы наполнить его светом'},
  boss:{label:'Смотритель',text:'Одолейте смотрителя'},
  intro:{label:'Звонница',text:'Одолейте рогача'}
};
const titles=[
  ['Дозорный мост','Склеп присяги','Птичья галерея','Тесовый двор','Звонница зверя','Барбакан'],
  ['Пролёт дождя','Сад каменных рыб','Корни водопада','Двор чаш','Водосбор','Мокрый неф'],
  ['Тропа углей','Чертог золы','Литейный ряд','Расплавленные врата','Подножие горна','Галерея мехов']
];
export const crossingStage=12;
export const finalStage=16;
export const stageCount=stage=>stage>crossingStage?finalStage+1:crossingStage+1;
const quays={
  lights:['Лампадная улица','Огни на сваях','Дальний створ'],
  ferry:['Плёс фонарщика','Пустая пристань','Тихая протока'],
  brine:['Солёный рынок','Затворы канала','Водоворот'],
  boss:['У последнего причала']
};
export function riverRoutes(random,stage){
  if(stage<crossingStage||stage>=finalStage)return [];
  const leg=stage-crossingStage;
  const options=[['lights','brine'],['ferry','lights'],['brine','ferry'],['boss']][leg];
  return options.map((goal,i)=>({
    act:3,stage:stage+1,goal,layout:{lights:6,ferry:7,brine:8,boss:9}[goal],
    title:quays[goal][leg]||quays[goal][0],seed:random.int(1,1e8),
    curse:i?random.pick(['sparks','thunder','haste','scales']):'none',
    rewards:['river',...(i?[leg===2?'heart':'altar']:[])]
  }));
}

const rooftops={
  hands:['Циферблат востока','Куранты высоты','Медное полуденье'],
  twins:['Зеркальный пролёт','Галерея близнецов','Путь отражений'],
  comets:['Мост звездолова','Лунный акведук','Осколки неба'],
  boss:['Последняя минута']
};
export function spireRoutes(random,stage){
  if(stage<crossingStage||stage>=finalStage)return [];
  const leg=stage-crossingStage;
  const pair=[['hands','comets'],['twins','hands'],['comets','twins'],['boss']][leg];
  return pair.map((goal,i)=>({
    act:4,stage:stage+1,goal,layout:{hands:10,twins:11,comets:12,boss:13}[goal],
    title:rooftops[goal][leg]||rooftops[goal][0],seed:random.int(1,1e8),
    curse:i?random.pick(['thunder','sparks','haste','scales']):'none',
    rewards:['spire',...(i?[leg===2?'heart':'altar']:[])]
  }));
}
export function nextRoutes(random,stage,history=[]){
  const to=stage+1;
  if(to>crossingStage&&history.at(-1)?.act===4)return spireRoutes(random,stage);
  if(to>crossingStage)return riverRoutes(random,stage);
  const act=Math.floor((to-1)/4),step=(to-1)%4;
  if(step===3)return [{stage:to,act,goal:'boss',curse:'none',rewards:['boss'],layout:4,seed:random.int(1,1e8),title:titles[act][4]}];
  const seen=new Set(history.filter(r=>r.act===act).map(r=>r.layout));
  const layouts=[0,1,2,3,5].filter(i=>!seen.has(i)),take=a=>a.splice(random.int(0,a.length-1),1)[0];
  const routes=step===0?['hunt','chase']:step===1?['seal','chime']:['chase',random.pick(['seal','hunt','chime'])];
  const prize=step===0?['steel','ward','copper']:step===2?['steel','heart','ward']:['steel','heart','ward','copper'];
  return routes.map((goal,i)=>{
    const layout=take(layouts);
    const offers=i?[step===1?'altar':'vault']:[take(prize)];
    if(step===2&&i===0)offers.push('copper');
    if(step===2&&i===1)offers.push('steel');
    return {stage:to,act,goal,layout,rewards:[...new Set(offers)],title:titles[act][layout],
      seed:random.int(1,1e8),curse:i?random.pick(Object.keys(curses).slice(1)):'none'};
  });
}

export function makeRoom(route) {
  if(!route||!route.stage){
    const r=openingRoom();
    return {...r,goal:'intro',curse:'none',stage:0,title:r.name,features:[],exit:{x:2.1,z:2.09},rewards:[]};
  }
  const random=rng(route.seed), {act,layout,goal}=route;
  const [w,d]=[[29,15.8],[22,21],[26,19.6],[24,18.7],[23,19.9],[31,17.2],[26,21],[30,17.6],[23.6,21.3],[25.2,22],[24.8,21.6],[31,17.8],[27.2,20.52],[25.64,23.4]][layout];
  const left=-w*.5,right=w*.5,back=-d*.5,front=d*.5;
  const z=goal==='boss'?0:random.range(-1.55,1.55);
  const room={...route,id:route.seed,left,right,back,front,arcades:(act+layout)%3,
    centre:{x:0,z:0},radius:goal==='boss'?5.79:goal==='chime'?4.67:4.22,
    blocks:[],features:[],start:{x:left+3.07,z:2.1},
    exit:{x:right-2.43,z},gates:[{x:right-.27,z,width:3.62,yaw:-Math.PI*.5}]};
  const feature=(type,x,z,r,scale=1)=>{
    const f={type,x,z,r,scale,yaw:random.range(-.45,.45),id:room.features.length};
    if(dist(f,room.start)<r+2.2||dist(f,room.exit)<r+2)return;
    room.features.push(f);
    if(r>0)room.blocks.push({x,z,r});
  };
  const themeProp=['statue','willow','crucible','beacon'][act];
  if(act===4){
    const sign=random.pick([-1,1]);
    room.reflection=sign;
    if(layout===13)room.start={x:-4.61,z:5.178};
    for(const s of [-1,1]){
      feature('orrery',s*(layout===11?11.693:8.421),-6.214,1,layout===13?1.15:1);
      feature('spire',s*(layout===11?10.72:8.57),6.29,.771);
      if(layout===11){
        for(const side of [-1,1])feature('column',side*3.151,s*4.226,.736,1.187);
        feature('standard',s*7.63,-4.68*sign,.42);
      }else if(layout===12){
        feature('column',s*4.64,-4.357*sign,.673);
        feature('spire',s*4.719,4.886*sign,.726);
      }
    }
    if(layout===11){
      room.bell={x:0,z:0,yaw:0};
      room.blocks.push({x:0,z:0,r:1.61},{x:-2.87,z:0,r:.87},{x:2.87,z:0,r:.87});
    }
  }else if(act===3){
    const sign=random.pick([-1,1]);
    room.reflection=sign;
    if(layout===9)room.start={x:-5.27,z:5.26};
    for(const i of [-1,1]){
      feature('beacon',i*(layout===7?10.17:8.24),-5.25,.765,layout===9?1.29:1.04);
      feature('capstan',i*(layout===7?9.48:8.028),5.18,.657);
      if(layout===6){
        feature('column',i*3.93,1.379*sign,.634,1.05);
        feature('standard',i*4.785,-6.341,.39);
      }else if(layout===7){
        feature('column',i*5.18,4.164*sign,.687);
        feature('capstan',i*4.683,-4.923*sign,.571);
      }else if(layout===8){
        feature('standard',i*3.994,-6.324,.418);
        feature('rubble',i*3.686,6.345,.798);
      }
    }
  }else if(layout===0){
    for(let i of [-1,1]){
      feature(themeProp,i*6.75,-2.55,.926);
      feature('column',i*8.6,2.63,.72);
      feature('rubble',i*5.75,4.73,.79);
      feature('standard',i*2.02,-5.91,.42);
    }
  }else if(layout===1){
    for(let i=0;i<6;i++){
      const a=TAU*(i+.5)/6;
      feature(i%2===0?themeProp:'column',Math.cos(a)*6.68,Math.sin(a)*6.68,.881);
    }
    feature('rubble',-2.7,-6.07,.713);
    feature('rubble',3.46,6.8,.698);
  }else if(layout===2){
    for(let i of [-1,1]){
      for(let j of [-1,1]){
        feature('column',i*4.8,j*3.26,.72,1.47);
        feature(themeProp,i*8.83,j*5.463,1.037);
      }
    }
    feature('rubble',0,-6.5,1);
    feature('rubble',0,6.5,1);
  }else if(layout===3){
    for(let i of [-1,1]){
      feature('rubble',i*5.76,-1.413,.87);
      feature(themeProp,i*5.14,4.17,.954);
      feature('standard',i*7.588,-4.2,.45);
      feature('column',i*2.773,-5.37,.77);
    }
  }else if(layout===4){
    room.start={x:-5.87,z:4.08};
    for(let i of [-1,1])for(let j of [-1,1]){
      feature(j===-1?themeProp:'rubble',i*7.72,j*5.917,.824,1.22);
    }
  }else {
    for(let i of [-1,1]){
      feature('column',i*6.1,-3.55,.82);
      feature('column',i*6.1,3.55,.82);
      feature(themeProp,i*9.08,0,1.108);
      feature('standard',i*3.86,-6.44,.51);
    }
  }
  if(goal==='chime') {
    room.bell={x:0,z:0,yaw:0};
    room.blocks.push({x:0,z:0,r:1.61},{x:-2.87,z:0,r:.87},{x:2.87,z:0,r:.87});
  }
  // Side shrines exchange blood for a temporary blessing. Visiting them is optional.
  if(goal!=='boss'){
    const p=safePoint(room,{x:random.pick([-1,1])*w*.275,z:back+2.32},1.27);
    room.shrine={...p,blessing:random.pick(['wolf','iron','rush'])};
    room.blocks.push({x:p.x,z:p.z,r:.57});
    room.features.push({type:'shrine',x:p.x,z:p.z,r:.57,scale:1,yaw:0,id:room.features.length});
  }
  return room;
}
export function walls(room,r=.35) {
  return {left:room.left+.47+r,right:room.right-1.153-r,back:room.back+1.164+r,front:room.front-.51-r};
}
export function free(room,p,r=.35) {
  const b=walls(room,r);
  if(p.x<b.left||p.x>b.right||p.z<b.back||p.z>b.front)return false;
  return !room.blocks.some(k=>dist(k,p)<k.r+r);
}
export function safePoint(room,pos,r=.4) {
  const b=walls(room,r),seed={x:clamp(pos.x,b.left,b.right),z:clamp(pos.z,b.back,b.front)};
  if(free(room,seed,r))return seed;
  for(let i=1;i<=27;i++)for(let j=0;j<16;j++){
    const v=shift(seed,j*TAU/16,.32*i);
    if(free(room,v,r))return v;
  }
  return {...room.start};
}
export function constrain(room,p,r=p.r) {
  const b=walls(room,r);
  for(let pass=0;pass<2;pass++){
    p.x=clamp(p.x,b.left,b.right);p.z=clamp(p.z,b.back,b.front);
    for(const k of room.blocks){
      const x=p.x-k.x,z=p.z-k.z,R=r+k.r,l=x*x+z*z;
      if(l>=R*R)continue;
      const a=Math.sqrt(l)||.0001;
      p.x=k.x+(x||.0001)*R/a;p.z=k.z+z*R/a;
    }
  }
  p.x=clamp(p.x,b.left,b.right);p.z=clamp(p.z,b.back,b.front);
}
export function clearSight(room,a,b,pad=.09) {
  const x=b.x-a.x,z=b.z-a.z,ll=x*x+z*z||.01;
  for(const k of room.blocks){
    const t=clamp(((k.x-a.x)*x+(k.z-a.z)*z)/ll);
    const dx=a.x+x*t-k.x,dz=a.z+z*t-k.z;
    if(dx*dx+dz*dz<(k.r+pad)**2)return false;
  }
  return true;
}

// Shared shortest paths around large obstacles. Rebuild only when the target
// moves to a new part of the arena. Direct sight avoids grid-aligned movement.
export class Flow {
  constructor(room){
    this.room=room;
    this.step=.625;
    this.cols=Math.ceil((room.right-room.left)/this.step);
    this.rows=Math.ceil((room.front-room.back)/this.step);
    this.nodes=Array.from({length:this.cols*this.rows},(_,i)=>{
      const x=room.left+(i%this.cols+.5)*this.step,z=room.back+(Math.floor(i/this.cols)+.5)*this.step;
      return {x,z,i,ok:free(room,{x,z},.53),cost:Infinity,adj:[]};
    });
    for(const n of this.nodes){
      if(!n.ok)continue;
      for(let dx=-1;dx<2;dx++)for(let dz=-1;dz<2;dz++){
        if(!dx&&!dz)continue;
        const k=this.nodes[n.i+dx+this.cols*dz];
        if(k?.ok&&Math.abs(n.x-k.x)<1&&clearSight(room,n,k,.49))n.adj.push(k);
      }
    }
  }
  closest(p){
    let best,d=Infinity;
    for(const n of this.nodes){
      if(!n.ok)continue;
      const dd=(n.x-p.x)**2+(n.z-p.z)**2;
      if(dd<d){d=dd;best=n;}
    }
    return best;
  }
  refresh(p){
    if(this.last&&dist(this.last,p)<.54)return;
    const base=this.closest(p);
    this.last={x:p.x,z:p.z};
    this.nodes.forEach(n=>{n.cost=Infinity;n.next=null});
    base.cost=0;
    const queue=[base];
    for(let i=0;i<queue.length;i++){
      const n=queue[i];
      for(const adj of n.adj){
        const cost=n.cost+(adj.x===n.x||adj.z===n.z?1:1.414);
        if(adj.cost>cost+.001){
          adj.cost=cost;adj.next=n;queue.push(adj);
        }
      }
    }
  }
  towards(p,target) {
    if(clearSight(this.room,p,target,p.r*.95))return angle(p,target);
    this.refresh(target);
    let n=this.closest(p);
    for(let i=0;i<6&&n.next;i++){
      if(i>0&&!clearSight(this.room,p,n.next,p.r*.77))break;
      n=n.next;
    }
    return angle(p,n);
  }
}
