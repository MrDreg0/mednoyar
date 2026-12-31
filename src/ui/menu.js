import {language,tr,quote,decimal,touchMode} from '../locale/index.js';
import {districtAt,invitation} from '../game/court.js';
import {masks,maskKeys,rank} from '../game/masks.js';
import {forgeSlots,harmonies,markedItem,previewPair,stamps,stampList} from '../game/enamel.js';
import {familiars,birdNames} from '../game/flock.js';
import {icon,sigil} from './icons.js';
import {el,tool,keycap,countTime} from './hud.js';
import {vows,slots,derive,itemStats,rarity,weapons,linkAction,uniques,smithCost,salvageValue,elements,perks,districts,equipIcon,stats} from '../game/catalog.js';
import {needed,blessings,maxPotions,capacity} from '../game/run.js';
import {enemies} from '../game/encounters.js';
import {skyGifts,riverGifts} from '../game/catalog.js';
import {goals,curses,rewards,makeRoom,stageCount,crossingStage} from '../game/rooms.js';
import {floorPlan} from './chart.js';
export const btn=(action,label,mark='',style='',disabled=false)=>`<button class="button ${style}" data-act="${action}" ${disabled?'disabled':''}>${mark?icon(mark,20):''}<span>${label}</span></button>`;
const statText=(key,v)=>(v>0?'+':'')+v+stats[key].unit+' '+tr(stats[key].name).toLowerCase();
const gold=n=>`<span class="gold">${icon('coin',16)}${n}</span>`;
const back=()=>btn('back',tr('Назад'),'','quiet');
const close=()=>tool('back','close',tr('Закрыть'),'Esc');
const numbered=i=>keycap(i+1);
const roman=['I','II','III','IV','V','VI','VII','VIII','IX','X'];
const actionRow=(...actions)=>`<footer>${actions.join('')}</footer>`;
const title=(small,big,desc='')=>`<div class="kicker">${small}</div><h1>${big}</h1>${desc?'<p class="lead">'+desc+'</p>':''}`;
const art=(name,c='#eac68b')=>`<div class="emblem" style="--accent:${c}">${icon(name,45)}</div>`;
const framed=(content,kind='',canClose=true)=>`<section class="panel ${kind}">${canClose?close():''}${content}</section>`;
const trait=(p,h)=>`<div class="trait" title="${tr(p.text)}">${icon(p.icon,18)} <span>${tr(p.name)}</span>${h?'<b>'+roman[(h.perks[p.key]||1)-1]+'</b>':''}</div>`+
  (touchMode?'<p class="note">'+tr(p.text)+'</p>':'');
const cue=(key,description)=>`<div class="hint"><strong>${key.split('|').map(keycap).join(' ')}</strong><span>${description}</span></div>`;

function languages(){
  const option=(id,name)=>`<button data-act="language:${id}" title="${name}" aria-label="${name}" aria-pressed="${language===id}">${id.toUpperCase()}</button>`;
  return `<div class="languages" role="group" aria-label="${tr('Язык')}">${option('en',tr('Английский'))}${option('ru',tr('Русский'))}</div>`;
}

export function landing(a){
  const save=a.resume,profile=a.profile,selected=vows[a.vow],danger=a.danger;
  return `<header class="wordmark">
    <div class="fillet"><i></i>${sigil}<i></i></div>
    <h1>${tr('Меднояр')}</h1><p>${tr('Последний звонарь')}</p>
  </header>
  <aside class="landing-tools">${languages()}${tool('audio',a.settings.audio?'sound':'mute',tr('Звук'),'M')}${tool('settings','gear',tr('Настройки'))}${tool('fullscreen','expand',tr('На весь экран'))}</aside>
  <div class="landing-bottom">
    <div class="landing-left">
    ${save?btn('restart',tr('Новый поход'),'restart','simple'):btn('character',(a.vow==='pilgrim'?tr('Выбор героя'):tr(selected.name))+(danger?tr(' · Излом ')+danger:''),selected.icon,'simple')}
    ${btn('chronicle',tr('Летопись'),'manual','simple')}
    </div>
    <div class="start-area">
      <button id="play" data-act="play"><i></i><span>${save?tr('Продолжить'):tr('Вступить в бой')}</span><i></i></button>
      <small>${save?tr(save.room.title)+tr(' · Ур. ')+save.hero.level:touchMode?tr('Стик слева · удерживайте оружие справа'):'Enter'}</small>
    </div>
    <div class="landing-right">${btn('help',tr('Управление'),'manual','simple')}</div>
  </div>`;
}

const stampIcon=(key,size=17)=>key?'<span class="stamp" style="color:'+stamps[key].hex+'">'+icon(stamps[key].icon,size)+'</span>':'';
const stampTag=item=>item?.stamp?'<div class="stamp-text" style="color:'+stamps[item.stamp].hex+'">'+stampIcon(item.stamp)+' '+tr(stamps[item.stamp].name)+' · '+statText(...stamps[item.stamp][item.slot])+'</div>':'';
const smithLink=h=>btn('smith',tr('Клейма ')+keycap('N')+' · '+h.enamel,'enamel','minor');
function smith(a){
  const g=a.run,h=g.hero,slot=a.forgeSlot,chosen=markedItem(h,slot);
  const current=chosen?.stamp,preview=a.stamp||current;
  const canApply=preview&&preview!==current&&h.enamel>0;
  const tabs=Object.entries(forgeSlots).map(([k,label])=>{
    const item=markedItem(h,k);
    return `<button class="forge-slot ${k===slot?'picked':''}" data-act="slot:${k}" ${item?'':'disabled'}>
      ${item?stampIcon(item.stamp,22)||icon(equipIcon(item),22):icon(k==='chest'?'chest':'cross',22)}
      <span><small>${tr(label)}${item?.stamp?' · '+tr(stamps[item.stamp].name):''}</small>${item?tr(item.name)+(item.boost?' +'+item.boost:''):tr('Нет вещи')}</span></button>`;
  }).join('');
  const cards=stampList.map((key,i)=>{
    const p=stamps[key],duet=harmonies[previewPair(h,slot,key)];
    return `<button class="choice ${key===preview?'picked':''}" style="--accent:${p.hex}" data-act="stamp:${key}">
      ${numbered(i)}${art(p.icon,p.hex)}<h3>${tr(p.name)}</h3>
      <p>${statText(...p[chosen.slot])}</p>
      <div class="pair-name">${key===current?tr('Нанесено'):tr(duet?.name)||tr('Первое клеймо')}</div>
    </button>`;
  }).join('');
  const pair=harmonies[previewPair(h,slot,preview)];
  let suffix=slot==='reserve'?tr('После смены оружия · '):preview===current?tr('Действует · '):tr('Откроется · ');
  const note=pair?'<b>'+suffix+tr(pair.name)+'</b> · '+tr(pair.text):
    !h.equip.chest?tr('Наденьте доспех. Клейма на нём и на оружии вместе откроют особый эффект.'):
    !preview?tr('Выберите клеймо, чтобы увидеть эффект сочетания.'):
    slot==='chest'?tr('Теперь выберите клеймо для оружия.'):tr('Для сочетания нужно клеймо на доспехе.');
  return framed(title(tr('Кузница · Эмаль в запасе ')+h.enamel,tr('Клейма мастеров'))+`
    <div class="forge-slots">${tabs}</div>
    <div class="choices stamps">${cards}</div>
    <p class="pair-note">${note}</p>
    <p class="muted">${tr('Клеймо заменит прежнее. Переплавьте вещь в сумке, чтобы вернуть 1 эмаль.')}<br>${tr('Эмаль дают за победы над смотрителями и за Пробу огнём.')}</p>
    ${actionRow(btn('inscribe',(current?tr('Заменить'):tr('Нанести'))+tr(' · 1 эмаль'),'enamel','primary',!canApply),
      btn('gild',chosen.boost===3?tr('Уже закалено до +3'):tr('Закалить до +3 · 2 эмали'),'forge','',h.enamel<2||chosen.boost>=3),
      btn('back',tr('Вернуться ')+keycap('N'),'arrow','quiet'))}`,'engraving');
}

function comparison(h,item,base) {
  if(!item||!base)return '';
  const old=derive(h),candidate=derive(h,{...h.equip,[item.slot]:item});
  return Object.keys(stats).map(k=>{
    const n=candidate[k]-old[k];
    if(!n)return '';
    return '<span class="'+(n>0?'up':'down')+'">'+statText(k,n)+'</span>';
  }).join('');
}
function itemCard(g,item,caption='',compare=false){
  if(!item)return `<article class="item empty-item">${caption?'<small>'+caption+'</small>':''}${art('seal','#856d56')}<h3>${tr('Пустой слот')}</h3></article>`;
  const h=g.hero,rank=rarity[item.tier],u=uniques[item.unique];
  return `<article class="item" style="--accent:${rank.color}">
    ${caption?'<small>'+caption+'</small>':''}
    ${art(equipIcon(item),rank.color)}
    <h3>${tr(item.name)}${item.boost?' +'+item.boost:''}</h3>
    <div class="item-sub">${tr(rank.label)} · ${item.gear?tr(weapons[item.gear].name):tr(slots[item.slot].name)}${tr(' · Ур. ')}${item.level}</div>
    <div class="stats">${itemStats(item).map(([k,v])=>'<div>'+statText(k,v)+'</div>').join('')}</div>
    ${stampTag(item)}
    ${u?'<div class="unique">'+icon(u.icon,18)+tr(u.text)+'</div>':''}
    ${item.gear?'<p class="note">'+tr(weapons[item.gear].note)+'</p>':''}
    ${compare?'<div class="delta">'+comparison(h,item,h.equip[item.slot])+'</div>':''}
  </article>`;
}
function loot(g) {
  const h=g.hero,item=g.item;
  if(!item)return framed(title(tr('Меднояр'),tr('Вещь уже подобрана'))+back());
  const old=h.equip[item.slot],full=h.bag.length>=capacity;
  return framed(title(tr('Находка'),tr('Выбор снаряжения'))+`
    <div class="compare">${itemCard(g,old,tr('Надето'))}${itemCard(g,item,tr('Найдено'),true)}</div>
    <div class="muted">${full?tr('В сумке нет места'):old?tr('Снятая вещь отправится в сумку'):tr('Свободное место для новой вещи')} · ${h.bag.length} / ${capacity}</div>
    ${actionRow(btn('take:equip',tr('Надеть ')+keycap('1'),'check','primary',!!old&&full),btn('take:bag',tr('В сумку ')+keycap('2'),'bag','',full),btn('take:smelt',tr('Переплавить ')+gold(salvageValue(item))+' '+keycap('3'),'forge'),item.gear?btn('take:reserve',tr('В запас ')+keycap('4'),'cross','',!!h.reserve&&full):'')}`, 'loot');
}
function displayStats(g) {
  const h=g.hero,s=g.stats;
  const pairs=[
    [tr('Здоровье'),Math.ceil(h.hp)+' / '+s.maxHp],[tr('Сила удара'),s.damage],[tr('Атак в секунду'),decimal(1/s.interval,2)],
    [tr('Броня'),s.armor+' · −'+Math.round(s.block*100)+'%'],[tr('Крит'),s.crit+'% × '+decimal(s.critPower/100,2)],
    [tr('Урон стихий'),'+'+s.magic+'%'],[tr('Перезарядка'),'+'+s.cool+'%'],[tr('Скорость бега'),'+'+s.speed+'%'],[tr('Прирост звона'),'+'+s.gain+'%'],
    [tr('До уровня'),needed(h.level)-h.xp+tr(' опыта')]
  ];
  return pairs.map(([k,v])=>'<div class="stat-row"><span>'+k+'</span><b>'+v+'</b></div>').join('');
}
function shop(g,full=false){
  const s=g.shop,h=g.hero;
  if(!s||!g.clear)return '';
  return `<div class="store">${btn('buy:potion',tr('Глоток ')+gold(10),'potion','minor',h.potions>=maxPotions||h.gold<10)}
  ${btn('buy:rest',tr('Отдых ')+gold(12),'heart','minor',s.rest||h.hp>=g.stats.maxHp||h.gold<12)}
  ${full&&s.offer?btn('offer',tr(s.offer.name)+' '+gold(32),equipIcon(s.offer),'minor'):''}
  ${full?btn('buy:refresh',tr('Новый товар ')+gold(g.refreshCost),'restart','minor',h.gold<g.refreshCost):''}</div>`;
}
function bag(a){
  const g=a.run,h=g.hero;
  const equip=Object.values(h.equip).filter(Boolean),offer=g.shop?.offer;
  const viewOffer=a.focusItem==='offer'&&offer;
  const selected=viewOffer?offer:[...equip,...h.bag,h.reserve].filter(Boolean).find(it=>String(it.id)===String(a.focusItem))||h.equip.weapon;
  a.focusItem=viewOffer?'offer':selected.id;
  const equipped=equip.includes(selected),reserved=selected===h.reserve,tier=rarity[selected.tier];
  const slotButton=(item,slot)=>`<button data-act="select:${item?.id??''}" class="item-slot ${item===selected?'selected':''}" ${item?'':'disabled'} style="--accent:${item?rarity[item.tier].color:'#8d785a'}" title="${tr(item?.name||slot?.name)}" aria-label="${tr(item?.name||slot?.name)}">
   ${icon(item?equipIcon(item):slot?.icon||'seal',26)}
   ${stampIcon(item?.stamp,15)}${item?.boost?'<small>+'+item.boost+'</small>':''}${slot?'<span>'+tr(slot.name)+'</span>':''}</button>`;
  return framed(`<div class="panel-head"><h1>${tr('Снаряжение')}</h1><span>${tr(vows[h.vow].name)}${tr(' · Ур. ')}${h.level} &nbsp; ${gold(h.gold)}</span>${btn('portrait',tr('Осмотреть героя'),'seal','minor')}</div>
    <div class="inventory">
      <div class="things"><h4>${tr('Надето')}</h4><div class="wear">${Object.entries(slots).map(([k,slot])=>slotButton(h.equip[k],slot)).join('')}${slotButton(h.reserve,{name:'Запас',icon:'cross'})}</div>
      <h4>${tr('Сумка ')}<span>${h.bag.length} / ${capacity}</span></h4><div class="pack">${Array.from({length:capacity},(_,j)=>h.bag[j]?slotButton(h.bag[j]):'<i></i>').join('')}</div>
      <h4>${tr('Кузня')}</h4>${g.forge?shop(g,true):'<p class="note">'+tr('После боя здесь можно закалить вещь, купить глоток или отдохнуть.')+'</p>'}</div>
      <div class="inspect">${itemCard(g,selected,viewOffer?tr('У кузнеца'):equipped?tr('Надето'):reserved?tr('Запас • V'):tr('В сумке'),!equipped)}
        ${selected.gear?'<p class="link-note"><b>'+tr('Связка • ')+'</b>'+tr(linkAction[selected.gear])+'</p>':''}
        <div class="item-actions">
          ${viewOffer?btn('buy:gear',tr('Купить за ')+gold(32),'coin','primary',h.bag.length>=capacity||h.gold<32):reserved?btn('item:equip',tr('Сменить'),'cross','primary',!g.clear&&h.switchCd>0)+btn('item:store',tr('В сумку'),'bag','',h.bag.length>=capacity):!equipped?btn('item:equip',tr('Надеть'),'check','primary')+btn('item:smelt',tr('Переплавить ')+gold(salvageValue(selected))+(selected.stamp?tr(' +1 эмаль'):''),'forge')+(selected.gear?btn('item:reserve',tr('В запас'),'cross'):''):''}
          ${!viewOffer&&g.forge?btn('item:upgrade',selected.boost>=3?tr('Максимальная закалка'):tr('Закалить ')+gold(smithCost(selected)),'forge','',selected.boost>=3||h.gold<smithCost(selected)):''}
        </div>
      </div>
      <div class="hero-stats"><h4>${tr('Показатели')}</h4>${displayStats(g)}
      ${h.memory&&uniques[h.memory]?'<h4>'+tr('Память')+'</h4>'+trait(uniques[h.memory]):''}
      ${touchMode&&h.companion?trait(familiars[h.companion]):''}
      ${touchMode&&g.stats.harmony?trait({...harmonies[g.stats.harmony],icon:stamps[h.equip.weapon.stamp].icon}):''}
      ${learned(h)}<h4>${h.element?tr(elements[h.element].name):tr('Таланты')}</h4><div class="traits">${Object.keys(h.perks).map(k=>trait(perks[k],h)).join('')||'<p class="note">'+tr('Первый талант откроется на втором уровне.')+'</p>'}</div></div>
    </div>
    ${actionRow(g.clear?smithLink(h):'',h.companion?btn('pet',tr(familiars[h.companion].name)+' · '+h.friends[h.companion]+(g.clear&&h.rescues>1?tr(' • Сменить'):''),familiars[h.companion].icon,'minor',!g.clear||Object.keys(h.friends).length<2):'',btn('back',tr('Вернуться ')+keycap('I'),'arrow','quiet'))}`,'equipment');
}
function rescue(g){
  const h=g.hero,t=g.trial;
  const hazard=[tr('За ловчими идут гончие.'),tr('Клетка гонит волны воды.'),tr('Вокруг клетки вспыхивают угли.')][g.room.act];
  const intro=tr('За ')+t.duration+tr(' с одолейте двух ловчих, подберите оба ключа и вернитесь к клетке. ')+hazard;
  const cards=birdNames.map((k,i)=>{
    const p=familiars[k],rank=(h.friends[k]||0)+1;
    return `<button class="choice" style="--accent:${p.hex}" data-act="free:${k}">
      ${numbered(i)}${art(p.icon,p.hex)}<h3>${tr(p.name)}</h3>
      <small>${tr(p.gift)}${tr(' · Ранг ')}${rank}</small><p>${tr(p.text)}</p>
    </button>`;
  }).join('');
  return framed(title(tr('Вылазка • По желанию'),tr('Кого освободить?'),intro)+
    '<div class="choices">'+cards+'</div><p class="muted">'+tr('Выберите спутника, чтобы начать бой. Если время выйдет, путь останется открыт. Между боями спутников можно менять клавишей Y.')+'</p>'+
    actionRow(btn('back',tr('Вернуться'),'arrow','quiet')),'rescue-panel');
}
function crossing(){
  return framed(title(tr('Три голоса · Развилка'),tr('Огни под мостом'),tr('Под мостом качается фонарь. Над горном замерли часы. Меднояр спасён. Куда понесёте последний звон?'))+`
    <div class="choices crossing">
      <button class="choice" data-act="ending" style="--accent:#ffd38a">
        ${numbered(0)}${art('bell','#ffd38a')}<h3>${tr('Поднять город')}</h3>
        <p>${tr('Созвать горожан к колоколам и встретить рассвет на мосту.')}</p><small>${tr('Завершить поход')}</small>
      </button>
      <button class="choice" data-act="descend" style="--accent:#a5ecff">
        ${numbered(1)}${art('boat','#a5ecff')}<h3>${tr('Спуститься к воде')}</h3>
        <p>${tr('Провести лодки через затонувший посад и одолеть Лоцмана.')}</p><small>${tr('Ещё четыре площадки · Новые дары')}</small>
      </button>
      <button class="choice" data-act="ascend" style="--accent:#cdb8ff">
        ${numbered(2)}${art('hourglass','#cdb8ff')}<h3>${tr('Подняться в башню')}</h3>
        <p>${tr('Призвать своё эхо и запустить часы Полуночницы.')}</p><small>${tr('Ещё четыре площадки · Эхо на U')}</small>
      </button>
    </div>
    <p class="muted">${tr('Город спасён. Даже если вы падёте в посаде или башне, победа на мосту останется в Летописи.')}</p>
    ${actionRow(btn('back',tr('Вернуться за добычей'),'arrow','quiet'))}`,'crossing-panel');
}
function learned(h){
  return maskKeys.filter(id=>rank(h,id)).map(id=>{
    const m=masks[id],n=rank(h,id);
    return '<div class="lesson" style="--accent:'+m.hex+'"><b>'+icon(m.icon,17)+tr(m.name)+' '+roman[n-1]+'</b>'+m.skills.slice(0,n).map(tr).join(' ')+'</div>';
  }).join('');
}
function court(g){
  const h=g.hero;
  const cards=maskKeys.map((id,i)=>{
    const m=masks[id],n=rank(h,id);
    const path=m.skills.map((skill,j)=>'<span class="rank '+(j<n?'known':j===n?'offered':'')+'"><b>'+roman[j]+'</b>'+tr(skill)+'</span>').join('');
    return `<button class="choice" data-act="duel:${id}" style="--accent:${m.hex}">
      ${numbered(i)}<span class="vow-seat" data-portrait="${id}" aria-hidden="true"></span>
      <h3>${tr(m.name)}</h3><span class="master">${tr(m.master)}</span>
      <span class="rites">${path}</span><small>${tr('Вызвать на бой · ')}${roman[n]}</small>
    </button>`;
  }).join('');
  return framed(title(tr(districts[districtAt(g.stage)].name)+tr(' · Поединок на 42 секунды'),tr('Палата масок'),
    tr('Один вызов в каждом районе. За победу выучите приём до конца похода. В следующем районе можно усилить его или освоить другой.'))+
    '<div class="choices mask-cards">'+cards+'</div>'+
    '<p class="muted">'+tr('В начале боя у вас полное здоровье и один глоток. После вернутся прежние запасы. Поражение не отнимет жизнь.')+'</p>'+
    actionRow(btn('back',tr('К карте пути'),'route','quiet')),'court-panel');
}
function verdict(g){
  const h=g.hero,d=h.duels.at(-1),m=masks[d.id],n=rank(h,d.id);
  const future=d.stage<8?tr('Новый вызов откроется в следующем районе.'):tr('Это был последний поединок похода.');
  return framed(art(m.icon,m.hex)+title(tr(m.master),d.won?tr('Маска ')+quote(tr(m.name))+' · '+roman[n-1]:tr('Мастер устоял'),
    d.won?tr(m.skills[n-1]):tr(m.tactic))+
    (d.countered?'<p class="master">'+tr('Стойка мастера разбита точным рывком')+'</p>':'')+
    '<p class="muted">'+tr('Запасы восстановлены. ')+future+'</p>'+
    actionRow(btn('back',tr('К карте пути ')+keycap('Enter'),'route','primary')),'narrow verdict');
}
function routeMap(g) {
  const h=g.hero,boss=g.room.goal==='boss',act=g.routes[0].act;
  const map=g.routes.map((r,i)=>{
    const gift=r.act===4?uniques[skyGifts[r.goal]]:r.act===3?uniques[riverGifts[r.goal]]:null;
    const curse=curses[r.curse],risk=r.curse!=='none';
    return `<button data-act="route:${i}" class="choice path ${risk?'risk':''}">
      ${numbered(i)}${floorPlan(makeRoom(r),i)}
      <span class="route-glyph">${icon(gift?gift.icon:r.goal==='boss'?'crown':r.goal==='chime'?'bell':r.goal==='seal'?'seal':r.goal==='hunt'?'cross':'sword',22)}</span>
      <small>${tr(goals[r.goal].label)} · ${r.stage+1}/${stageCount(r.stage)}</small>
      <h3>${tr(r.title)}</h3><p>${tr(goals[r.goal].text)}</p>
      ${risk?'<div class="oath">'+tr(curse.label)+' · '+tr(curse.text)+'</div>':''}
      <div class="prizes">${r.rewards.map(k=>k==='river'||k==='spire'?'<span class="river-prize">'+icon(gift.icon,19)+tr(gift.name)+'</span><small>'+tr(gift.text)+'</small>':'<span>'+icon(rewards[k].icon,17)+tr(rewards[k].text)+'</span>').join('')}</div></button>`;
  }).join('');
  const district=districts[act];
  const subtitle=act===4?(boss?tr('В башне нажмите U, чтобы призвать эхо. Оно повторит ваш путь, удары и заклинания за последние четыре секунды.'):
    g.routes.length===1?tr('Когда остановятся часы, встаньте в голубую луну и нажмите U. Бегите к золотому солнцу, пока эхо идёт по вашим следам. Солнце защитит от удара.'):
    tr('Вещи башни можно запомнить в Летописи. Призванное клавишей U эхо тоже ловит звёзды.')):act===3?(boss?tr(district.opening):g.routes.length===1?tr('Во время девятого вала встаньте в круг у лодки. Спасённые лодки дают залп по Лоцману с вашим большим звоном.'):tr('Две пристани, два дара. Каждый можно унести в новый поход через Летопись.')):boss?tr(districts[g.room.act].ending)+' '+tr(district.opening):g.stage===0?tr(district.opening):
    g.routes.length===1?tr('За этими воротами вас ждёт ')+tr(enemies[district.boss].name)+'.':tr('Оба пути ведут к смотрителю. Светлая метка показывает, где вы появитесь.');
  return framed(title(tr(district.name)+tr(' · Глава ')+roman[Math.min(act,3)],act===4?(boss?tr('К замершим часам'):g.routes.length===1?tr('Бьёт полночь'):tr('Выше крыш')):act===3?(boss?tr('В затонувший посад'):g.routes.length===1?tr('Последний причал'):tr('Куда править?')):boss?(g.room.act?tr('Возвращён второй голос'):tr('Возвращён первый голос')):g.routes.length===1?tr('Врата смотрителя'):tr('Куда дальше?'),subtitle)+`
    <div class="progress-map">${Array.from({length:stageCount(g.routes[0].stage)},(_,i)=>'<i class="'+(i<=g.stage?'done ':'')+(i&&i%4===0?'watcher ':'')+'" title="'+(i+1)+'"></i>').join('')}</div>
    ${g.trial?.status==='ready'?'<div class="rescue-offer">'+btn('rescue',tr('Вылазка • Освободить спутника'),'rook','minor')+'<span>'+tr('Необязательно · ')+g.trial.duration+tr(' с')+'</span></div>':''}
    ${invitation(g)||act<3&&g.routes.length===2?`<div class="pledge">
      ${invitation(g)?btn('court',tr('Палата масок ')+keycap('O'),'helm','minor audition'):''}
      ${act<3&&g.routes.length===2?btn('pledge',g.pledged?tr('Проба огнём включена'):tr('Проба огнём'),g.pledged?'check':'forge',g.pledged?'minor burning':'minor')+'<span>'+tr('Ещё два мастера · 1 эмаль и реликвия или именная вещь')+'</span>':'<span>'+tr('Последний вызов в этом районе · по желанию')+'</span>'}
    </div>`:''}
    <div class="choices routes">${map}</div>
    <div class="map-tools">${gold(h.gold)} ${smithLink(h)} ${btn('bag',tr('Снаряжение ')+keycap('I'),'bag','minor')}${shop(g)}</div>
    <div class="muted">${g.drops.length?tr('На земле осталось вещей — ')+g.drops.length+tr('. В пути они дадут ')+gold(g.salvageLeft)+'. ':''}${tr('Esc — вернуться на площадку')}</div>`, 'route-panel');
}
function powers(g){
  const h=g.hero,elem=g.modal==='element';
  const head=elem?title(tr('Голос бронзы'),tr('Выберите стихию'),tr('Её сила изменит удары и откроет новый навык на Q до конца похода.')):title(tr('Уровень ')+h.level,tr('Вплетите талант'),tr('Выберите один дар. Одинаковые таланты усиливают друг друга.'));
  const nova={ember:tr('Звёзды оставят 3 очага пламени.'),frost:tr('Вторая волна льда даст 24% щита и 28 маны.'),storm:tr('Три цепи молний. Перезарядка Q на 32% короче.')};
  const choices=(elem?Object.keys(elements):g.choices).map((key,i)=>{
    const p=elem?elements[key]:perks[key];
    const rank=h.perks[key]||0;
    const accent=p.hex||elements[p.element]?.hex||'#eac58b';
    return `<button class="choice" style="--accent:${accent}" data-act="${elem?'element':'talent'}:${key}">
      ${numbered(i)}${art(p.icon,accent)}
      <h3>${tr(p.name)}</h3>
      ${elem?'<p>'+tr(p.passive)+'</p><div class="prizes"><b>'+(touchMode?'':'Q · ')+tr(p.skill)+'</b><p>'+tr(p.action)+'</p></div>':'<small>'+tr('Ранг ')+(rank+1)+tr(' из ')+p.limit+'</small><p>'+tr(p.text)+'</p>'}
      ${elem&&h.vow==='mage'?'<p class="nova-copy"><b>'+tr('Сверхновая')+'</b> · '+nova[key]+'</p>':''}
      </button>`;
  }).join('');
  return framed(head+'<div class="choices">'+choices+'</div>'+(!elem?actionRow(btn('reroll',tr('Сменить дары · ')+g.reroll,'restart','quiet',!g.reroll)):''),
    'attune',elem);
}

function touchGuide(g){
  const row=(glyph,description)=>`<div class="hint"><strong>${icon(glyph,24)}</strong><span>${description}</span></div>`;
  const tech={sword:'spin',pike:'ram',crossbow:'volley',staff:'spin'};
  return row('stick',tr('Ведите стик для движения'))+
    row(g.weapon,tr('Удерживайте для атак с автоприцелом'))+
    row(tech[g.weapon],tr('Особый приём оружия'))+
    row('dash',tr('Рывок с неуязвимостью, 2 заряда'))+
    (g.hero.vow==='mage'?row('weave',tr('Поставить звезду • 32 маны')):'')+
    row(elements[g.hero.element]?.icon||'storm',tr('Навык выбранной стихии'))+
    row('bell',tr('Большой звон при полном заряде'))+
    row('potion',tr('Глоток живой крови'))+
    row(g.hero.reserve?.gear||'cross',tr('Сменить основное и запасное оружие'))+
    row('hourglass',tr('Эхо пути в Башне Полуночи'))+
    row('seal',tr('Взять предмет или действовать рядом'))+
    row('route',tr('Удерживайте для карты'))+
    row('bag',tr('Между боями клейма или смена спутника'))+
    row('pause',tr('Пауза и настройки'))+
    row('expand',tr('Скрыть интерфейс · касание для возврата'));
}

function guide(a) {
  const g=a.run,w=weapons[g.weapon],el=elements[g.hero.element];
  return framed(title(tr('Памятка звонаря'),tr('Управление'))+`
   <div class="guide-body">
     <div>
       ${touchMode?touchGuide(g):`
       ${cue('WASD|↑↓←→',tr('Движение по экрану'))}
       ${cue(tr('ЛКМ|J'),tr('Удерживать для серии атак'))}
       ${cue(tr('ПКМ|K'),tr('Особый приём оружия'))}
       ${g.hero.vow==='mage'?cue('T|L',tr('Поставить звезду • 32 маны')):''}
       ${cue('V',tr('Сменить основное и запасное оружие'))}
       ${cue(tr('Пробел'),tr('Рывок с неуязвимостью, 2 заряда'))}
       ${cue('Q',tr('Навык выбранной стихии'))}
       ${cue('E',tr('Большой звон при полном заряде'))}
       ${cue('U',tr('Эхо пути в Башне Полуночи'))}
       ${cue('R',tr('Глоток живой крови'))}
       ${cue('F',tr('Взять предмет или действовать рядом'))}
       ${cue('I|Tab',tr('Снаряжение или план площадки'))}
       ${cue('G',tr('После боя сразу открыть карту пути'))}
       ${cue('N|Y',tr('Между боями клейма или смена спутника'))}
       ${cue('Esc|M|H',tr('Пауза, звук, фоторежим'))}`}
     </div>
     <div class="guide-page">
       <h3>${tr('Три голоса')}</h3><p>${tr('Пройдите три района и победите их смотрителей. Выбирайте путь у ворот. Розовые алтари дают силу на одну площадку за часть здоровья.')}</p>
       <h4>${tr('Бой')}</h4><p>${tr('Мышь задаёт направление. Для автоматического прицеливания удерживайте J. Красная разметка предупреждает об ударе. Выйдите из неё или пройдите сквозь удар рывком.')}</p>
       <p><b>${tr(w.name)} • ${tr(w.skill)}.</b> ${tr(w.note)}</p>
       ${el?'<p><b>'+tr(el.skill)+'.</b> '+tr(el.action)+' '+tr(el.passive)+'</p>':''}
       ${g.hero.vow==='mage'?'<h4>'+tr('Звездочёт')+'</h4><p>'+tr('Удары восстанавливают 6 маны. Нажмите T или L, чтобы за 32 маны оставить у ног звезду на 10 с. Она бьёт ближайшего врага. Отойдите на два шага и поставьте вторую. Светящиеся нити режут проходящих сквозь них врагов.')+'</p><p>'+tr('Когда горят три звезды, Q погасит их и вызовет сверхновую. Искра оставит огонь, Иней вернёт ману и даст щит, Гроза ударит цепными молниями и быстрее перезарядится.')+'</p>':''}
       <p><b>${tr('Встречный звон.')}</b>${tr(' Нажмите Пробел перед самым попаданием. На месте рывка останется на 2,8 с золотая печать. Следующий обычный удар вызовет оттуда ответ. Меч бьёт вокруг и за попадание даёт щит, копьё оглушает ряд обычных врагов, самострел выпускает три сквозных болта, посох взрывает цель и возвращает Звездочёту 16 маны. Можно успеть сменить оружие.')}</p>
       <p><b>${tr('Связка.')}</b>${tr(' Положите второе оружие в запас через 4 при находке или через сумку. После приёма или третьего удара нажмите V в течение 2,8 с. Если сменили тип оружия, следующая атака в течение 3 с усилится.')}</p>
       <h4>${tr('Палата масок')}</h4><p>${tr('После выбора стихии на карте пути нажмите O. В каждом из первых трёх районов можно вызвать одного мастера. Победите за 42 с, чтобы освоить его приём. Повторная победа повышает ранг. На половине здоровья мастер ставит защиту на четыре секунды. Точный рывок ломает её, восстанавливает приём и сокращает ожидание Q на 3 с. Увидеть свои приёмы можно в снаряжении. После поединка здоровье, глотки, мана и звон вернутся к прежним значениям.')}</p>
       <h4>${tr('Спутники')}</h4><p>${tr('В каждом из первых трёх районов на карте пути и на площадке появится клетка. Выберите, кого спасать. Подберите два золотых ключа и успейте назад до конца отсчёта. Рывок рвёт сеть ловчего. Повторный выбор того же спутника повышает его ранг. Между боями Y меняет спутника.')}</p>
       <h4>${tr('Мастерская')}</h4><p>${tr('N открывает клейма после боя. Клеймо на доспехе и на оружии в руках дают особый эффект. Смена оружия меняет и пару. Проба огнём на карте добавит двух мастеров и награду за победу.')}</p>
       <h4>${tr('Башня Полуночи')}</h4><p>${tr('После третьего голоса можно взойти на башню. U раз в 12 с призывает эхо, повторяющее последние 4 с ваших движений, ударов, Q и E. Удары эха слабее ваших. Стрелка бьёт по красной полосе. Близнецы связаны нитью, победите второго за 9 с. Звёзды можно ловить самому или послать за ними эхо.')}</p>
       <h4>${tr('Две печати')}</h4><p>${tr('На вершине часы дважды замрут. Пройдите по голубой луне, нажмите U и бегите в золотое солнце. Когда эхо повторит ваш путь через луну, вы вернёте городу минуту и оглушите Полуночницу. Даже одно солнце убережёт от удара. При каждой остановке U готово снова.')}</p>
       <h4>${tr('Затонувший посад')}</h4><p>${tr('После третьего голоса вас ждёт выбор. Внизу держитесь у маяков, пока они не зажгутся. Лодка плывёт, пока вы в круге её света. От водоворотов уходите рывком. Следите за бирюзовыми стрелками на краю экрана.')}</p>
       <h4>${tr('Девятый вал')}</h4><p>${tr('Две лодки попадают в бурю по очереди. К концу отсчёта войдите в круг у лодки. Рывок и звон спасут вас, но не лодку. Спасённые лодки сами обстреливают врагов и по сигналу E бьют по Лоцману.')}</p>
       <h4>${tr('Звон и добыча')}</h4><p>${tr('Бейте врагов, чтобы наполнить золотую шкалу. Большой звон прерывает атаки и отражает снаряды. Настоящий колокол можно ударить оружием или клавишей F.')}</p>
       <p>${tr('После боя щёлкните по добыче, чтобы подойти и осмотреть её. В снаряжении откроется кузня. При переходе оставленные на земле вещи превратятся в медь.')}</p>
       <p>${tr('Колесо мыши меняет масштаб. Состояние похода сохраняется в этом браузере, если доступно локальное хранилище.')}</p>
     </div>
   </div>`+actionRow(back()),'guide-panel');
}
function settings(a){
  const s=a.settings;
  const toggle=(k,label)=>`<button class="setting" data-act="toggle:${k}"><span>${label}</span><strong>${s[k]?tr('Вкл.'):tr('Выкл.')}</strong></button>`;
  const slider=(k,label)=>`<label class="setting"><span>${label}</span><input data-setting="${k}" type="range" min="0" max="100" value="${Math.round(s[k]*100)}"><output>${Math.round(s[k]*100)}%</output></label>`;
  return framed(languages()+title(tr('Меднояр'),tr('Настройки'))+`<div class="settings">
  ${toggle('audio',tr('Весь звук [M]'))}${slider('music',tr('Музыка'))}${slider('fx',tr('Эффекты'))}
  ${toggle('quality',tr('Детальный рендер'))}${toggle('weather',tr('Погода и зарницы'))}${toggle('bright',tr('Светлые тени'))}${toggle('shake',tr('Тряска камеры'))}${toggle('numbers',tr('Числа урона'))}
  <div class="setting"><span>${tr('Масштаб')}</span><button data-act="zoom:out">−</button><output>${Math.round(s.zoom*100)}%</output><button data-act="zoom:in">+</button></div>
  ${a.run.started?'':toggle('assist',tr('Щадящий режим для нового похода'))}
  </div>`+actionRow(btn('fullscreen',tr('Во весь экран'),'expand','quiet'),back()),'settings-panel');
}
function portrait(g){
  const h=g.hero,oath=vows[h.vow];
  const row=(label,item)=>item?`<div class="wardrobe" style="--accent:${rarity[item.tier].color}">${icon(equipIcon(item),27)}<div><small>${label}</small>${tr(item.name)}${item.boost?' +'+item.boost:''}</div></div>`:'';
  return framed(title(tr('Уровень ')+h.level+(h.element?'  ·  '+tr(elements[h.element].name):''),tr(oath.name))+
    `<div class="turntable"><div class="vow-seat" data-portrait="${h.vow}" aria-hidden="true"></div>
    <div><h4>${tr('В походе')}</h4>${Object.entries(slots).map(([k,s])=>row(tr(s.name),h.equip[k])).join('')}${row(tr('Запас'),h.reserve)}
    <p class="muted">${tr(weapons[g.weapon].note)}</p>
    ${h.duels.some(d=>d.won)?'<div class="mask-record">'+maskKeys.filter(k=>rank(h,k)).map(k=>'<span style="color:'+masks[k].hex+'">'+icon(masks[k].icon,16)+tr(masks[k].name)+' '+roman[rank(h,k)-1]+'</span>').join('')+'</div>':''}</div></div>`+
    actionRow(btn('turn:left','←','', 'minor'),btn('back',tr('К снаряжению'),'bag','primary'),btn('turn:right','→','','minor')),'portrait-panel');
}
function character(a){
  const p=a.profile;
  const cards=Object.entries(vows).map(([key,v])=>{
    const locked=p.voices<v.unlock;
    const chosen=a.vow===key;
    return `<button class="choice oath-${key} ${chosen?'picked':''}" data-act="vow:${key}" aria-pressed="${chosen}" ${locked?'disabled':''}>
      <span class="vow-seat" data-portrait="${key}" aria-hidden="true"></span>
      <h3>${tr(v.name)}</h3><p>${tr(v.text)}</p><small>${locked?tr('Голосов нужно · ')+v.unlock:chosen?tr('◆ Выбран ◆'):tr('Выбрать')}</small></button>`;
  });
  return framed(languages()+title(tr('Новый поход'),tr('Выбор героя'),a.vow==='mage'?tr('T ставит звезду. Нити ранят врагов. Три звезды и Q дают сверхновую.'):p.voices>=3?tr('Открыты все пять клятв. В походе можно сменить оружие.'):tr('Каждый возвращённый голос открывает новую клятву.'))+
    '<div class="choices characters">'+cards.join('')+'</div>'+
    (p.wins>0?'<div class="danger">'+btn('danger:less','−')+tr('Излом ')+a.danger+btn('danger:more','+')+'</div><p class="muted">'+tr('За ступень противники получают +23% здоровья и +14% урона.')+'</p>':'')+
    '<div class="run-options"><label>'+tr('Зерно мира ')+'<input id="worldNumber" value="'+a.worldNumber+'" type="text" inputmode="numeric" placeholder="'+tr('Случайное')+'" maxlength="10" autocomplete="off"></label>'+
    (p.wins>0?btn('chronicle',p.memory?tr('Память · ')+tr(uniques[p.memory]?.name):tr('Выбрать память'),'manual','minor'):'')+'</div>'+
    actionRow(btn('play',tr('Вступить в бой'),'play','primary')),'select-panel');
}
function medalList(p){
  if(!p.medals)return '';
  const paths=['city','river','spire'];
  const rows=Object.entries(vows).map(([id,v])=>{
    const ranks=paths.map(k=>p.medals[id]?.[k]);
    return '<div><b>'+tr(v.name)+'</b>'+ranks.map(n=>n==null?'<span>—</span>':'<strong>'+(n?'+'+n:'◆')+'</strong>').join('')+'</div>';
  });
  return '<details class="medals"><summary>'+tr('Победы классов · Высший Излом')+'</summary>'+
    '<div><b>'+tr('С 2.0')+'</b><span>'+tr('Город')+'</span><span>'+tr('Посад')+'</span><span>'+tr('Башня')+'</span></div>'+rows.join('')+'</details>';
}
function chronicle(a){
  const p=a.profile;
  const all=Object.values(uniques),filter=a.shelf||'all';
  const district=id=>Object.values(skyGifts).includes(id)?'spire':Object.values(riverGifts).includes(id)?'river':'city';
  const shown=all.filter(({id})=>filter==='all'||(filter==='found'?p.found.includes(id):district(id)===filter));
  const labels={all:tr('Все'),found:tr('Найденные'),city:tr('Город'),river:tr('Посад'),spire:tr('Башня')};
  const tabs=Object.entries(labels).map(([id,name])=>'<button data-act="shelf:'+id+'" aria-pressed="'+(filter===id)+'" '+(id==='found'&&!p.found.length?'disabled':'')+'>'+name+'</button>').join('');
  return framed(title(tr('Летопись'),tr('Память города'))+`
    <div class="summary"><div><strong>${p.wins}</strong>${tr('Побед')}</div><div><strong>${p.voices} / 3</strong>${tr('Голосов')}</div><div><strong>${p.maxKills}</strong>${tr('Рекорд убийств')}</div><div><strong>${p.best?countTime(p.best):'—'}</strong>${tr('Лучшее время')}</div></div>
    ${p.returns?'<p class="river-record">'+tr('Спасений посада · ')+p.returns+tr(' &nbsp; Лучший поход · ')+countTime(p.bestReturn)+tr(' &nbsp; Лодок · ')+p.boats+' / 2</p>':''}
    ${maskKeys.some(k=>p.masks?.[k])?'<div class="mask-record">'+tr('Высшие ранги ')+maskKeys.map(id=>'<span style="color:'+masks[id].hex+'">'+icon(masks[id].icon,16)+tr(masks[id].name)+' '+(roman[p.masks[id]-1]||'—')+'</span>').join('')+'</div>':''}
    ${p.summits?'<p class="sky-record">'+tr('Восхождений · ')+p.summits+tr(' &nbsp; Лучший поход · ')+countTime(p.bestSummit)+tr(' &nbsp; Минут возвращено · ')+p.saved+' / 2</p>':''}
    ${medalList(p)}
    <h4>${tr('Именные вещи · ')}${p.found.length}${tr(' из ')}${all.length}<span class="shelf" role="group" aria-label="${tr('Отбор именных вещей')}">${tabs}</span></h4>
    <div class="legend">${shown.map(u=>{
      const seen=p.found.includes(u.id);
      const active=p.memory===u.id;
      return '<button data-act="memory:'+u.id+'" '+(!seen||!p.wins?'disabled':'')+' aria-pressed="'+active+'" class="'+(seen?active?'chosen':'':'unknown')+'">'+icon(seen?active?'check':u.icon:'seal',22)+'<span><b>'+(seen?tr(u.name):tr('Неизвестно'))+'</b><small>'+(seen?tr(u.text):tr(slots[u.slot].name))+'</small></span></button>';
    }).join('')}</div>
    <p class="muted">${p.wins?(p.memory?'<b>'+tr('Память · ')+tr(uniques[p.memory].name)+'</b>':tr('Выберите дар для нового похода.'))+tr(' Повторное нажатие снимает выбор. Такая же вещь не удваивает дар.'):tr('Собирайте именные вещи. После первой победы один из их даров можно взять в новый поход.')}</p>
    `+actionRow(btn('export',tr('Сохранить в файл'),'manual','minor'),btn('import',tr('Загрузить файл'),'bag','minor'),back()),'book');
}
function end(g,winner) {
  const h=g.hero,river=g.stage>crossingStage,sky=g.sky;
  const stories=[tr('Туман поднялся. На пристани горят фонари, но обе лодки унесло в море.'),
    tr('Из тумана выходит лодка. На берег сходят последние звонари. На воде качается ещё один пустой фонарь.'),
    tr(districts[3].ending)];
  const boats=g.tide?.convoy.length||0;
  const minute=[tr('Полуночница роняет ключ. Часы снова идут. Только на крыше башни до самого рассвета бродят две потерянные тени.'),
    tr('Над башней взмыл золотой стриж. На лестнице звонарь разминулся с собственной тенью. Внизу кто-то подхватил его песню.'),tr(districts[4].ending)];
  const line=sky?(winner?minute[sky.saved]+tr(' Возвращено минут • ')+sky.saved+tr(' из 2.'):tr('Башня по-прежнему спит. Внизу зажигаются окна. Победа на мосту сохранена.')):winner?(river?stories[boats]+tr(' Спасено лодок • ')+boats+tr(' из 2.'):tr(districts[2].ending)):river?tr('Город поднят, но лодки остались внизу. Победа на мосту сохранена.'):tr('Последняя площадка — ')+tr(g.room.title)+tr('. Город запомнит возвращённые голоса.');
  return framed((winner?'<div class="dawn-mark">'+sigil+'</div>':'')+title(winner?river?tr('Четвёртая глава • Эпилог'):tr('Три голоса • Эпилог'):river?tr('Три голоса • Победа'):tr('Летопись прервана'),winner?sky?[tr('После полуночи'),tr('Минута в подарок'),tr('Город встречает утро')][sky.saved]:river?tr('Вода отступает'):tr('Над Меднояром рассвет'):sky?tr('Часы замерли'):river?tr('Утрачен последний причал'):tr('Звон угас'),line)+`
    <div class="summary"><div><strong>${countTime(g.time)}</strong>${tr('В бою')}</div><div><strong>${h.kills}</strong>${tr('Побеждено')}</div><div><strong>${h.level}</strong>${tr('Уровень')}</div><div><strong>${h.bosses} / ${river?4:3}</strong>${river?tr('Смотрителей'):tr('Голосов')}</div></div>
    ${h.vow==='mage'||h.linked||h.evades?'<p class="muted">'+[h.vow==='mage'?tr('Звёзды ')+h.starCount+tr(' · Сверхновые ')+h.novaCount:'',h.linked?tr('Связки ')+h.linked:'',h.evades?tr('Ответы ')+h.answers+tr(' из ')+h.evades:''].filter(Boolean).join(' &nbsp; · &nbsp; ')+'</p>':''}
    ${h.reprises?'<p class="sky-record">'+tr('Эхо · ')+h.reprises+tr(' &nbsp; Повторено ударов и чар · ')+h.replayed+'</p>':''}
    ${h.companion?'<p class="muted">'+tr('Спутник • ')+tr(familiars[h.companion].name)+tr(' · ранг ')+h.friends[h.companion]+tr(' · Спасено ')+h.rescues+'</p>':''}
    ${h.duels.length?'<p class="muted">'+tr('Поединки · ')+h.duels.filter(d=>d.won).length+' / '+h.duels.length+tr(' &nbsp; Срабатывания масок · ')+h.rites+'</p>':''}
    ${h.inscriptions||h.ordeals?'<p class="muted">'+tr('Клейма · ')+h.inscriptions+tr(' &nbsp; Срабатывания пар · ')+h.chords+tr(' &nbsp; Пробы огнём · ')+h.ordeals+'</p>':''}
    <div class="finish-loadout">${Object.values(h.equip).filter(Boolean).map(it=>'<span style="color:'+rarity[it.tier].color+'">'+icon(equipIcon(it),20)+tr(it.name)+(it.boost?' +'+it.boost:'')+'</span>').join('')}</div>
    <p class="muted">${tr(vows[h.vow].name)} · ${tr(elements[h.element]?.name)||tr('Без стихии')} · ${g.assist?tr('Щадящий режим'):g.danger?tr('Излом ')+g.danger:tr('Обычный поход')}${tr(' · Зерно ')}${g.seed>>>0}</p>
     ${winner?'<p class="lead">'+(g.freshDanger?tr('Открыта следующая ступень Излома. '):'')+tr('В Летописи можно выбрать дар именной вещи для нового похода.')+'</p>'+(touchMode?btn('photo',tr('H · посмотреть на пробуждение города'),'expand','quiet'):'<p class="muted">'+tr('H · посмотреть на пробуждение города')+'</p>'):''}
    ${actionRow(btn('home',tr('К звоннице'),'restart','primary'),btn('repeat',tr('Тот же мир'),'route'))}`,'end-panel',false);
}
export function modalFor(a) {
  const g=a.run,h=g.hero,mode=a.overlay||g.modal;
  switch(mode){
    case 'settings':return settings(a);
    case 'help':return guide(a);
    case 'character':return character(a);
    case 'portrait':return portrait(g);
    case 'chronicle':return chronicle(a);
    case 'loot':return loot(g);
    case 'bag':return bag(a);
    case 'engrave':return smith(a);
    case 'rescue':return rescue(g);
    case 'crossing':return crossing();
    case 'court':return court(g);
    case 'verdict':return verdict(g);
    case 'map':return routeMap(g);
    case 'element':case 'talent':return powers(g);
    case 'win':case 'lost':return end(g,mode==='win');
    case 'shrine':{
      const blessing=blessings[g.room.shrine.blessing];
      return framed(art('shrine','#ff8b76')+title(tr('Кровная клятва'),tr(blessing.name),tr(blessing.text)+tr(' до конца площадки. Алтарь заберёт ')+g.shrineCost+tr(' здоровья.'))+actionRow(btn('bless',tr('Принять'),'check','primary',h.hp<=g.shrineCost),back()),'narrow');
    }
    case 'badfile':return framed(title(tr('Летопись'),tr('Файл не подходит'),tr('Нужен файл Меднояра этой или более ранней версии. Ваш поход остался без изменений.'))+actionRow(back()),'narrow');
    case 'transfer':{
      const {profile,game}=a.pending;
      const message=game?tr('Ур. ')+game.hero.level+' · '+tr(game.room.title)+' · '+tr(vows[game.hero.vow].name):tr('Только летопись. Ваш поход сохранится.');
      return framed(title(tr('Перенос летописи'),tr('Загрузить файл?'),message)+
        '<p class="muted">'+tr('Открытых даров в файле • ')+profile.found.length+tr('. Оба списка открытий объединятся.')+'</p>'+
        (a.resume&&game?'<p class="lead">'+tr('Этот поход заменит текущий. Сначала можно сохранить его копию.')+'</p>':'')+
        actionRow(a.resume&&game?btn('export',tr('Сохранить копию'),'manual'):'',btn('adopt',tr('Загрузить'),'check','primary'),back()),'narrow');
    }
    case 'revive':
      return framed(art('bell')+title(tr('Осталась одна нить'),tr('Вернуться в бой?'),tr('Восстановится 68% здоровья, а шкала звона наполнится. Это последнее возвращение за поход.'))+actionRow(btn('revive',tr('Возродиться'),'heart','primary'),btn('yield',tr('Завершить поход'),'','quiet')),'narrow',false);
    case 'restart':
      return framed(title(tr('Новый поход'),tr('Начать сначала?'),tr('Текущий поход завершится. Ваши открытия и летопись останутся.'))+actionRow(btn('abandon',tr('Завершить поход'),'restart'),back()),'narrow');
    case 'pause':
      return framed(title(tr('Поход остановлен'),tr('Пауза'))+
        `<div class="menu-list">${btn('back',tr('Продолжить ')+keycap('Esc'),'play','primary')}${btn('bag',tr('Снаряжение'),'bag')}${btn('help',tr('Управление'),'manual')}${btn('settings',tr('Настройки'),'gear')}${touchMode?btn('photo',tr('Скрыть интерфейс'),'expand'):''}${btn('savequit',tr('Сохранить и выйти'),'bell','',!a.storage)+btn('export',tr('Сохранить в файл'),'manual')}${btn('restart',tr('Новый поход'),'restart','quiet')}</div><p class="muted">${a.storage?tr('Сохраняется в этом браузере'):tr('Хранилище браузера недоступно')}</p>`,'narrow');
    default:return '';
  }
}
