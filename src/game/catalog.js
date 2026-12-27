import {stamps,pair} from './enamel.js';
import {clamp} from '../math.js';

export const districts=[
  {name:'Каменный дозор',hue:'#edb56b',boss:'stag',opening:'Внизу под мостом спят тысячи людей. Пока медные цепи держат город, есть время вернуть трём колоколам их голоса.',ending:'Из расколотых рогов вырывается низкий гул. Впервые за долгие годы снизу отвечает вода.'},
  {name:'Висячие сады',hue:'#65decf',boss:'matron',opening:'После потопа сады подняли над облаками. Корни обвили второй колокол так тесно, что его голос слышит только вода.',ending:'Вода уходит вниз по пустым лестницам. В небе загорается последняя плавильная печь.'},
  {name:'Горны рассвета',hue:'#ff9160',boss:'founder',opening:'Литейщик переплавляет колокола в якоря. Ещё один удар молота — и весь Меднояр опустится на дно.',ending:'Три голоса сплетаются в один. Под мостами вспыхивают окна. Город просыпается, и вместе с ним просыпаются те, кто давно считал себя потерянным.'},
  {name:'Затонувший посад',hue:'#94dcff',boss:'pilot',opening:'Под первым мостом бьётся о камень пустая лодка. Кто-то зажёг на ней фонарь. Старый посад всё ещё ждёт переправы.',ending:'Из-под воды медленно выходят крыши. На пристани одна за другой загораются лампы. Под первым мостом больше нет пустых лодок.'},
  {name:'Башня Полуночи',hue:'#c3b5ff',boss:'midnight',opening:'Над горном застыла минута, когда город ушёл под воду. На циферблате всё ещё бьются тени тех, кто пытался его спасти.',ending:'Две тени стали золотыми стрижами. С первым взмахом крыльев пошли часы на башне. Со вторым ответили все часы Меднояра.'}
];
export const elements={
  ember:{name:'Искра',skill:'Звездопад',icon:'ember',color:0xff861c,hex:'#ffa559',
    passive:'Каждая третья атака поджигает врага на 3 с. Пламя складывается до трёх раз.',
    action:'Три огненных камня падают у цели и оставляют пылающую землю.',cd:7.4},
  frost:{name:'Иней',skill:'Ледяной хор',icon:'frost',color:0x6decfc,hex:'#82edff',
    passive:'На четвёртом слое инея враг покрывается льдом. Следующий удар раскалывает лёд.',
    action:'Морозная волна сковывает врагов и даёт щит на 6 с. Смотрителей только замедляет.',cd:9},
  storm:{name:'Гроза',skill:'Перунов столп',icon:'storm',color:0xad9dff,hex:'#c2b6ff',
    passive:'Каждая третья атака и каждый критический удар пускают молнию между тремя целями.',
    action:'Ставит на 5 с громоотвод, бьющий цепными разрядами по ближайшим врагам.',cd:9.2}
};
export const weapons={
  staff:{name:'Посох',icon:'staff',swing:'Комета',skill:'Омут',note:'Парящие сгустки маны. Каждый третий взрывается. Приём стягивает врагов к цели на 2,8 с.',reach:10.35,arc:0,rate:.484,base:.835,cd:6.8},
  sword:{name:'Меч',icon:'sword',swing:'Рубящий веер',skill:'Волчок',note:'Два широких взмаха и круговой удар. Приём наносит три удара вокруг на ходу.',reach:2.49,arc:1.24,rate:.386,base:1,cd:3.9},
  pike:{name:'Копьё',icon:'pike',swing:'Сквозной выпад',skill:'Таран',note:'Узкие выпады пронзают строй. Третий удар длиннее. Приём пробивает ряд врагов с рывком.',reach:3.72,arc:.51,rate:.476,base:1.28,cd:3.4},
  crossbow:{name:'Самострел',icon:'crossbow',swing:'Шквал болтов',skill:'Картечь',note:'Каждый третий выстрел пронзает цель. Приём выпускает два веера по пять болтов.',reach:11.6,arc:0,rate:.321,base:.61,cd:4.25}
};
export const linkAction={
  staff:'Три разрывные кометы',
  sword:'Круговой удар и щит на 3 с',
  pike:'Длинный выпад с пробивной волной',
  crossbow:'Веер из пяти пробивных болтов'
};
export const rarity=[
  {label:'Кованое',color:'#d6c4ad',base:1},
  {label:'Зачарованное',color:'#75d6ea',base:1.12},
  {label:'Реликвия',color:'#c89afa',base:1.27},
  {label:'Именное',color:'#ffb857',base:1.41}
];
export const slots={
  weapon:{name:'Оружие',icon:'sword',base:'damage',amount:5,growth:1.63},
  chest:{name:'Доспех',icon:'chest',base:'armor',amount:9,growth:1.61},
  charm:{name:'Оберег',icon:'charm',base:'magic',amount:11,growth:2.19},
  boots:{name:'Сапоги',icon:'boots',base:'maxHp',amount:14,growth:3.42}
};
const makeStats=[
  ['damage','Сила удара','',2.2,.33],['armor','Броня','',5,.99],['maxHp','Здоровье','',10,1.83],
  ['crit','Шанс крита','%',4.5,.41],['critPower','Сила крита','%',19,2.5],['haste','Скорость атаки','%',6,.69],
  ['magic','Урон стихий','%',9,1.48],['speed','Скорость бега','%',5,.45],
  ['cool','Скорость перезарядки','%',6.5,.93],['gain','Прирост звона','%',11,1.74],
  ['leech','Лечение за 5 убийств','',4,.51],['thorns','Ответный урон','',9,1.58]
];
export const stats=Object.fromEntries(makeStats.map(([key,name,unit,base,growth])=>[key,{name,unit,base,growth}]));
export const statText=(key,v)=> (v>0?'+':'')+v+stats[key].unit+' '+stats[key].name.toLowerCase();
export const skyGifts={hands:'pendulum',twins:'mirrorplate',comets:'falling',boss:'key'};
export const riverGifts={lights:'wick',ferry:'sail',brine:'gaff',boss:'wheel'};
const uniqueList=[
  ['pyre','Уголь святого','weapon','Приём оставляет под врагами горящие угли.','ember'],
  ['winter','Последний снег','weapon','Удары по замедленным врагам наносят на 40% больше урона.','frost'],
  ['conductor','Вилка грома','weapon','Каждая молния находит две дополнительные цели и возвращается к одиночной.','storm'],
  ['wake','Медная тень','boots','После рывка остаётся взрывающаяся через миг тень.','dash'],
  ['glass','Стеклянный след','boots','Рывок замораживает встреченных врагов.','frost'],
  ['gale','Ветряной эскарп','boots','Убийства ускоряют восстановление рывка и приёма на 0,45 с.','pike'],
  ['mercy','Плащ привратника','chest','Раз в 24 с смертельный удар оставляет 1 здоровья и щит.','shield'],
  ['thunder','Грозовой панцирь','chest','При получении урона бьёт цепной молнией и даёт 8 звона.','storm'],
  ['cinder','Шкура горна','chest','Гибель горящего врага даёт щит до 25% здоровья.','ember'],
  ['double','Два языка','charm','Большой звон повторяется с половинной силой.','bell'],
  ['prism','Радужное стекло','charm','Критический удар накладывает по слою пламени и инея.','charm'],
  ['hunger','Сердце колокола','charm','Потратив звон, восстанавливаете 16% здоровья.','heart'],
  ['wick','Свеча перевозчика','chest','Навык стихии оставляет у ног целебную росу. Оставайтесь в ней ради трёх волн лечения и щита.','lamp'],
  ['sail','Попутный ветер','boots','Особый приём возвращает заряд рывка и ускоряет бег на 24% на 3 с.','boat'],
  ['gaff','Багор с отмели','weapon','Каждый третий удар притягивает до трёх врагов и ранит их. Багор не сдвигает великанов.','gaff'],
  ['pendulum','Маятник полудня','weapon','После приёма через секунду над целью опустится топор маятника. Поражает врагов в круге.','hourglass'],
  ['mirrorplate','Звёздная броня','chest','Каждые 9 с при получении удара выпускает восемь сквозных осколков и даёт щит на 12% здоровья.','shield'],
  ['falling','Сапоги звездолова','boots','Попав по врагу рывком, обрушьте на него три звезды. Один раз за рывок.','star'],
  ['key','Ключ Полуночи','charm','U призывает эхо последних четырёх секунд в любом районе. В самой башне эхо на треть сильнее.','hourglass'],
  ['wheel','Штурвал лоцмана','charm','Большой звон на 7 с призывает два блуждающих огня. Они вращаются вокруг вас и жгут врагов.','helm']
];
export const uniques=Object.fromEntries(uniqueList.map(([id,name,slot,text,icon])=>[id,{id,name,slot,text,icon}]));
export const vows={
  pilgrim:{name:'Страж',text:'Начните с мечом и двумя запасными глотками.',gear:'sword',icon:'sword',unlock:0},
  mage:{name:'Звездочёт',text:'Маг с посохом. Тратит ману на созвездия. Магия сильнее на 12%, здоровье ниже на 18.',gear:'staff',icon:'staff',unlock:0},
  lance:{name:'Копейщик',text:'Начните с копьём. Первый рывок после приёма вернёт 10 звона.',gear:'pike',icon:'pike',unlock:1},
  scout:{name:'Егерь',text:'Начните с самострелом. Урон в упор выше на 20%.',gear:'crossbow',icon:'crossbow',unlock:2},
  monk:{name:'Схимник',text:'Начните с мечом и полной шкалой звона. Урон стихий выше на 25%, здоровье ниже на 18.',gear:'sword',icon:'bell',unlock:3}
};
const named={
  staff:['Посох небочёта','Глаз сумерек','Веретено ночи','Лунный меридиан'],
  sword:['Сторожевой меч','Клинок стока','Резец облаков','Зуб арки'],
  pike:['Бронзовая пика','Шило охотника','Длинный шип','Копьё ловчего'],
  crossbow:['Костяной самострел','Затвор дозора','Крыло ворона','Самострел моста'],
  chest:['Кираса дозора','Латы мастера','Кольчуга травника','Плащ скитальца'],
  boots:['Сапоги стража','Лёгкие поножи','Сапоги гонца','Медные шпоры'],
  charm:['Язык колокола','Затонувшая звезда','Знак ветвей','Малая печать']
};
const suffix=['пепла','зари','отзвука','врат','высоты','руды','воды','отваги','солнца','кузни','памяти'];
export function initialWeapon(gear='sword'){
  return {id:'origin',level:1,tier:0,slot:'weapon',gear,name:named[gear][0],boost:0,rolls:[['damage',5]]};
}
export function rollItem(random,id,level,options={}){
  const {slot=random.pick(Object.keys(slots)),gear=slot==='weapon'?random.pick(Object.keys(weapons)):undefined}=options;
  const chance=random()+(options.luck||0);
  const tier=options.tier??(chance>.965?3:chance>.767?2:chance>.343?1:0);
  const item={id,level,tier,slot,gear,boost:0,rolls:[]};
  const base=slots[slot];
  const points=(base.amount+(level-1)*base.growth)*random.range(.92,1.1);
  item.rolls.push([base.base,Math.round(points*rarity[tier].base)]);
  if(tier===3) {
    const u=options.unique?uniques[options.unique]:random.pick(Object.values(uniques).filter(x=>x.slot===slot&&!Object.values(riverGifts).includes(x.id)&&!Object.values(skyGifts).includes(x.id)));
    item.unique=u.id;
    item.name=u.name;
  } else item.name=random.pick(named[gear||slot])+(tier>0?' '+random.pick(suffix):'');
  const pool=Object.keys(stats).filter(k=>k!==base.base);
  for(let i=0;i<Math.min(tier,2);i++){
    const key=pool.splice(random.int(0,pool.length-1),1)[0],val=stats[key];
    item.rolls.push([key,Math.round((val.base+val.growth*(level-1))*random.range(.85,1.26))]);
  }
  return item;
}
export function itemStats(item) {
  return item.rolls.map(([k,v],i)=>[k,Math.round(v*(1+item.boost*(i===0?.205:.115)))]);
}
export const salvageValue=item=>[5,9,17,28][item.tier]+Math.floor(item.level*.75)+item.boost*5;
export const smithCost=item=>14+5*item.tier+item.boost*16+item.level;
export const equipIcon=item=>item.gear||slots[item.slot].icon;

const perkList=[
  ['ash','Пороховой прах','ember','Горящие враги взрываются при гибели. Каждый ранг добавляет 75% силы удара.',3],
  ['coal','Тлеющий след','ember','Урон пламени выше на 45%. Приём поджигает цели.',3],
  ['flare','Горячая сталь','ember','Удары по горящим сильнее на 25%. Крит обновляет пламя.',2],
  ['shard','Ломкий лёд','frost','Осколки от раскола льда наносят соседям 110% силы удара за ранг.',3],
  ['chill','Седая сталь','frost','Приём накладывает 2 слоя инея. Урон раскола выше на 70%.',2],
  ['winterguard','Прилив','frost','Раскол льда даёт 4 щита на 3 с за ранг. Урон по смотрителям с инеем выше на 15%.',3],
  ['link','Сухая гроза','storm','Молния находит ещё одну цель и наносит на 30% больше урона.',3],
  ['magnet','Короткая цепь','storm','Каждый пятый крит вызывает столп молний на 2 с за ранг.',2],
  ['spark','Искровой разряд','storm','Молния возвращает 1 звон за цель. Критический шанс выше на 5%.',2],
  ['shock','Медный раскат','bell','Большой звон сильнее на 40% и полностью заряжает приём.',3],
  ['hymn','Напев','bell','Звон накапливается на 25% быстрее. Рывок приносит 5 звона.',3],
  ['orbit','Спутник','star','Вокруг вас кружит осколок, наносящий урон. Ещё один осколок за ранг.',3],
  ['dash','Срез','dash','Рывок режет встречных врагов на 110% силы удара и быстрее заряжается.',3],
  ['thorn','Шиповник','shield','Броня +9. Ответный удар наносит 65% силы удара вокруг вас.',3],
  ['blood','Пульс','heart','Здоровье +20. Один глоток дополнительно лечит 8% здоровья.',3],
  ['blade','Точная грань','sword','Шанс крита выше на 9%, сила крита на 20%.',3],
  ['tempo','Стремительный шаг','boots','Скорость атаки +13%, бега +6%.',3],
  ['respite','Песочные часы','hourglass','Приём и стихийный навык перезаряжаются на 19% быстрее.',3],
  ['echo','Отголосок','wave','Каждая третья атака выпускает пробивную волну на 80% силы удара за ранг.',3],
  ['fury','Рвение','cross','Урон выше на 16%. При здоровье ниже половины прибавка удваивается.',3],
  ['scribe','Переписчик звёзд','staff','Запас маны +16. Мана восстанавливается на 1 в секунду быстрее. Звёзды горят на 1,5 с дольше.',3],
  ['threads','Золотое сечение','weave','Нити созвездия становятся шире и наносят дополнительно 22% силы удара за ранг.',3],
  ['nova','Последняя вспышка','star','Сверхновая возвращает 13 маны и наносит дополнительно 90% силы удара за ранг.',3],
  ['glasswork','Стеклодув','charm','Урон стихий выше на 30%. Приём сокращает перезарядку стихии на 1 с.',3]
];
export const perks=Object.fromEntries(perkList.map(([key,name,icon,text,limit])=>[key,{key,name,icon,text,limit,mage:['scribe','threads','nova'].includes(key),element:elements[icon]?icon:null}]));
export function perkChoices(random,h) {
  const pool=Object.values(perks).filter(p=>(!p.mage||h.vow==='mage')&&(h.perks[p.key]||0)<p.limit&&(!p.element||p.element===h.element));
  const chosen=[];
  function draw(choices) {
    if(!choices.length)return;
    const p=random.pick(choices);
    chosen.push(p.key);
    pool.splice(pool.indexOf(p),1);
  }
  draw(pool.filter(p=>p.element&&p.element===h.element));
  if(h.vow==='mage'&&(h.level%2===0||random()<.35))draw(pool.filter(p=>p.mage));
  if(chosen.length<2)draw(pool.filter(p=>!p.element));
  while(chosen.length<3&&pool.length)draw(pool);
  return chosen;
}
export function derive(h,equipment=h.equip) {
  const s=Object.fromEntries(Object.keys(stats).map(k=>[k,0]));
  const p=k=>h.perks[k]||0;
  const extra=h.level-1;
  Object.assign(s,{damage:12+2.4*extra,armor:3+extra+9*p('thorn'),maxHp:118+(h.maxBonus||0)+8*extra+20*p('blood')-(['monk','mage'].includes(h.vow)?18:0),
    magic:30*p('glasswork')+(h.vow==='monk'?25:h.vow==='mage'?12:0),crit:7+9*p('blade')+5*p('spark'),critPower:165+20*p('blade'),
    gain:25*p('hymn'),speed:6*p('tempo'),haste:13*p('tempo'),cool:19*p('respite'),traits:{}});
  if(uniques[h.memory])s.traits[h.memory]=true;
  for(const item of Object.values(equipment)){
    if(!item)continue;
    for(const [key,value] of itemStats(item))s[key]+=value;
    if(item.unique)s.traits[item.unique]=true;
  }
  s.harmony=pair(equipment.weapon?.stamp,equipment.chest?.stamp);
  for(const slot of ['weapon','chest']){
    const effect=stamps[equipment[slot]?.stamp]?.[slot];
    if(effect)s[effect[0]]+=effect[1];
  }
  s.damage=Math.round(s.damage*(1+p('fury')*.16));
  s.block=s.armor/(s.armor+104);
  s.crit=Math.min(88,s.crit);
  s.move=5.51*(1+s.speed/100);
  s.weapon=weapons[equipment.weapon.gear];
  s.interval=s.weapon.rate/(1+s.haste/100);
  s.techTime=s.weapon.cd/(1+s.cool/100);
  s.spellTime=(elements[h.element]?.cd||8)/(1+s.cool/100);
  s.dashTime=1.93/(1+.147*p('dash')+s.cool*.0025);
  return s;
}
