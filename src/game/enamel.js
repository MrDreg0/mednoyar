// A stamp belongs to an item. The active pair is always derived from
// equipped gear, so moving an item cannot leave its bonus behind.
export const stamps={
  ember:{name:'Жар',icon:'ember',hex:'#ffa15b',weapon:['critPower',26],chest:['thorns',18]},
  frost:{name:'Иней',icon:'frost',hex:'#79ecff',weapon:['magic',19],chest:['armor',13]},
  storm:{name:'Гроза',icon:'storm',hex:'#c7a1ff',weapon:['crit',7],chest:['speed',9]},
  bell:{name:'Медь',icon:'bell',hex:'#f9cf76',weapon:['gain',28],chest:['cool',13]}
};
export const stampList=Object.keys(stamps);
export const harmonies={
  emberember:{name:'Подкова',text:'Рывок оставляет под ногами пламя на 3 с. Заманите в него погоню.',trigger:'roll'},
  frostfrost:{name:'Ледостав',text:'Рывок сковывает врагов в начале пути. Щит растёт за каждую задетую цель.',trigger:'roll'},
  stormstorm:{name:'Перекат',text:'Приём оружия бьёт молнией по трём разным целям. Каждый разряд ищет соседа.',trigger:'tech'},
  bellbell:{name:'Благовест',text:'Каждый третий приём оружия вызывает малый звон. Отражает снаряды.',trigger:'tech'},
  emberfrost:{name:'Паровой молот',text:'Приём раскалывает лёд и гасит огонь в круге у цели. Чем больше слоёв, тем сильнее взрыв.',trigger:'tech'},
  emberstorm:{name:'Огневица',text:'Третий удар пускает молнию из ближайшего горящего врага и поджигает соседей.',trigger:'third'},
  emberbell:{name:'Красный звон',text:'Большой звон поджигает врагов. Каждая цель лечит на 3% здоровья, всего до 15%.',trigger:'ring'},
  froststorm:{name:'Град',text:'Третий удар накладывает два слоя инея на ближайшую цель. Заморозка вызывает молнию.',trigger:'third'},
  frostbell:{name:'Оберег',text:'Большой звон даёт щит в 20% здоровья и восполняет оба заряда рывка.',trigger:'ring'},
  stormbell:{name:'Громовой ход',text:'Удар в связке вызывает цепную молнию и даёт 22 звона. Нужны два разных оружия.',trigger:'link'}
};
export const pair=(a,b)=>a&&b?[a,b].sort((x,y)=>stampList.indexOf(x)-stampList.indexOf(y)).join(''):'';
export const forgeSlots={weapon:'В руках',chest:'Доспех',reserve:'Запас'};
export const markedItem=(h,slot)=>slot==='reserve'?h.reserve:h.equip[slot];
export const smithDefaults=()=>({enamel:0,inscriptions:0,ordeals:0,chords:0,smallPeal:0});
export function previewPair(h,slot,key){
  const w=slot==='chest'?h.equip.weapon?.stamp:key;
  return pair(w,slot==='chest'?key:h.equip.chest?.stamp);
}
export function engrave(g,slot,key){
  const h=g.hero;
  if(!g.clear||g.modal!=='engrave'||!Object.hasOwn(forgeSlots,slot)||!Object.hasOwn(stamps,key)||h.enamel<1)return false;
  const item=markedItem(h,slot);
  if(!item||item.stamp===key)return false;
  item.stamp=key;h.enamel--;h.inscriptions++;
  g.statRefresh();g.emit('forge');g.saveSoon();return true;
}
export function gild(g,slot){
  const h=g.hero;
  if(!g.clear||g.modal!=='engrave'||!Object.hasOwn(forgeSlots,slot)||h.enamel<2)return false;
  const item=markedItem(h,slot);
  if(!item||item.boost>=3)return false;
  h.enamel-=2;item.boost=3;g.statRefresh(true);g.emit('forge');g.saveSoon();return true;
}
export function pledge(g){
  if(g.modal!=='map'||!g.clear||g.routes.length!==2||g.routes[0].act===3)return false;
  g.pledged=!g.pledged;g.saveSoon();return true;
}
