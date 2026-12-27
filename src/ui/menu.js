import {districtAt,invitation} from '../game/court.js';
import {masks,maskKeys,rank} from '../game/masks.js';
import {forgeSlots,harmonies,markedItem,previewPair,stamps,stampList} from '../game/enamel.js';
import {familiars,birdNames} from '../game/flock.js';
import {icon,sigil} from './icons.js';
import {el,tool,keycap,countTime} from './hud.js';
import {vows,slots,statText,derive,itemStats,rarity,weapons,linkAction,uniques,smithCost,salvageValue,elements,perks,districts,equipIcon,stats} from '../game/catalog.js';
import {needed,blessings,maxPotions,capacity} from '../game/run.js';
import {enemies} from '../game/encounters.js';
import {skyGifts,riverGifts} from '../game/catalog.js';
import {goals,curses,rewards,makeRoom,stageCount,crossingStage} from '../game/rooms.js';
import {floorPlan} from './chart.js';
export const btn=(action,label,mark='',style='',disabled=false)=>`<button class="button ${style}" data-act="${action}" ${disabled?'disabled':''}>${mark?icon(mark,20):''}<span>${label}</span></button>`;
const gold=n=>`<span class="gold">${icon('coin',16)}${n}</span>`;
const back=()=>btn('back','Назад','','quiet');
const close=()=>tool('back','close','Закрыть','Esc');
const numbered=(i)=>`<kbd>${i+1}</kbd>`;
const roman=['I','II','III','IV','V','VI','VII','VIII','IX','X'];
const actionRow=(...actions)=>`<footer>${actions.join('')}</footer>`;
const title=(small,big,desc='')=>`<div class="kicker">${small}</div><h1>${big}</h1>${desc?'<p class="lead">'+desc+'</p>':''}`;
const art=(name,c='#eac68b')=>`<div class="emblem" style="--accent:${c}">${icon(name,45)}</div>`;
const framed=(content,kind='',canClose=true)=>`<section class="panel ${kind}">${canClose?close():''}${content}</section>`;
const trait=(p,h)=>`<div class="trait" title="${p.text}">${icon(p.icon,18)} <span>${p.name}</span><b>${roman[(h.perks[p.key]||1)-1]}</b></div>`;
const cue=(key,description)=>`<div class="hint"><strong>${key.split('|').map(keycap).join(' ')}</strong><span>${description}</span></div>`;

export function landing(a){
  const save=a.resume,profile=a.profile,selected=vows[a.vow],danger=a.danger;
  return `<header class="wordmark">
    <div class="fillet"><i></i>${sigil}<i></i></div>
    <h1>Меднояр</h1><p>Последний звонарь</p>
  </header>
  <aside class="landing-tools">${tool('audio',a.settings.audio?'sound':'mute','Звук','M')}${tool('settings','gear','Настройки')}${tool('fullscreen','expand','На весь экран')}</aside>
  <div class="landing-bottom">
    <div class="landing-left">
    ${save?btn('restart','Новый поход','restart','simple'):btn('character',(a.vow==='pilgrim'?'Выбор героя':selected.name)+(danger?' · Излом '+danger:''),selected.icon,'simple')}
    ${btn('chronicle','Летопись','manual','simple')}
    </div>
    <div class="start-area">
      <button id="play" data-act="play"><i></i><span>${save?'Продолжить':'Вступить в бой'}</span><i></i></button>
      <small>${save?save.room.title+' · Ур. '+save.hero.level:'Enter'}</small>
    </div>
    <div class="landing-right">${btn('help','Управление','manual','simple')}</div>
  </div>`;
}

const stampIcon=(key,size=17)=>key?'<span class="stamp" style="color:'+stamps[key].hex+'">'+icon(stamps[key].icon,size)+'</span>':'';
const stampTag=item=>item?.stamp?'<div class="stamp-text" style="color:'+stamps[item.stamp].hex+'">'+stampIcon(item.stamp)+' '+stamps[item.stamp].name+' · '+statText(...stamps[item.stamp][item.slot])+'</div>':'';
const smithLink=h=>btn('smith','Клейма '+keycap('N')+' · '+h.enamel,'enamel','minor');
function smith(a){
  const g=a.run,h=g.hero,slot=a.forgeSlot,chosen=markedItem(h,slot);
  const current=chosen?.stamp,preview=a.stamp||current;
  const canApply=preview&&preview!==current&&h.enamel>0;
  const tabs=Object.entries(forgeSlots).map(([k,label])=>{
    const item=markedItem(h,k);
    return `<button class="forge-slot ${k===slot?'picked':''}" data-act="slot:${k}" ${item?'':'disabled'}>
      ${item?stampIcon(item.stamp,22)||icon(equipIcon(item),22):icon(k==='chest'?'chest':'cross',22)}
      <span><small>${label}${item?.stamp?' · '+stamps[item.stamp].name:''}</small>${item?item.name+(item.boost?' +'+item.boost:''):'Нет вещи'}</span></button>`;
  }).join('');
  const cards=stampList.map((key,i)=>{
    const p=stamps[key],duet=harmonies[previewPair(h,slot,key)];
    return `<button class="choice ${key===preview?'picked':''}" style="--accent:${p.hex}" data-act="stamp:${key}">
      ${numbered(i)}${art(p.icon,p.hex)}<h3>${p.name}</h3>
      <p>${statText(...p[chosen.slot])}</p>
      <div class="pair-name">${key===current?'Нанесено':duet?.name||'Первое клеймо'}</div>
    </button>`;
  }).join('');
  const pair=harmonies[previewPair(h,slot,preview)];
  let suffix=slot==='reserve'?'После смены оружия · ':preview===current?'Действует · ':'Откроется · ';
  const note=pair?'<b>'+suffix+pair.name+'</b> · '+pair.text:
    !h.equip.chest?'Наденьте доспех. Клейма на нём и на оружии вместе откроют особый эффект.':
    !preview?'Выберите клеймо, чтобы увидеть эффект сочетания.':
    slot==='chest'?'Теперь выберите клеймо для оружия.':'Для сочетания нужно клеймо на доспехе.';
  return framed(title('Кузница · Эмаль в запасе '+h.enamel,'Клейма мастеров')+`
    <div class="forge-slots">${tabs}</div>
    <div class="choices stamps">${cards}</div>
    <p class="pair-note">${note}</p>
    <p class="muted">Клеймо заменит прежнее. Переплавьте вещь в сумке, чтобы вернуть 1 эмаль.<br>Эмаль дают за победы над смотрителями и за Пробу огнём.</p>
    ${actionRow(btn('inscribe',(current?'Заменить':'Нанести')+' · 1 эмаль','enamel','primary',!canApply),
      btn('gild',chosen.boost===3?'Уже закалено до +3':'Закалить до +3 · 2 эмали','forge','',h.enamel<2||chosen.boost>=3),
      btn('back','Вернуться '+keycap('N'),'arrow','quiet'))}`,'engraving');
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
  if(!item)return `<article class="item empty-item">${caption?'<small>'+caption+'</small>':''}${art('seal','#856d56')}<h3>Пустой слот</h3></article>`;
  const h=g.hero,rank=rarity[item.tier],u=uniques[item.unique];
  return `<article class="item" style="--accent:${rank.color}">
    ${caption?'<small>'+caption+'</small>':''}
    ${art(equipIcon(item),rank.color)}
    <h3>${item.name}${item.boost?' +'+item.boost:''}</h3>
    <div class="item-sub">${rank.label} · ${item.gear?weapons[item.gear].name:slots[item.slot].name} · Ур. ${item.level}</div>
    <div class="stats">${itemStats(item).map(([k,v])=>'<div>'+statText(k,v)+'</div>').join('')}</div>
    ${stampTag(item)}
    ${u?'<div class="unique">'+icon(u.icon,18)+u.text+'</div>':''}
    ${item.gear?'<p class="note">'+weapons[item.gear].note+'</p>':''}
    ${compare?'<div class="delta">'+comparison(h,item,h.equip[item.slot])+'</div>':''}
  </article>`;
}
function loot(g) {
  const h=g.hero,item=g.item;
  if(!item)return framed(title('Меднояр','Вещь уже подобрана')+back());
  const old=h.equip[item.slot],full=h.bag.length>=capacity;
  return framed(title('Находка','Выбор снаряжения')+`
    <div class="compare">${itemCard(g,old,'Надето')}${itemCard(g,item,'Найдено',true)}</div>
    <div class="muted">${full?'В сумке нет места':old?'Снятая вещь отправится в сумку':'Свободное место для новой вещи'} · ${h.bag.length} / ${capacity}</div>
    ${actionRow(btn('take:equip','Надеть '+keycap('1'),'check','primary',!!old&&full),btn('take:bag','В сумку '+keycap('2'),'bag','',full),btn('take:smelt','Переплавить '+gold(salvageValue(item))+' '+keycap('3'),'forge'),item.gear?btn('take:reserve','В запас '+keycap('4'),'cross','',!!h.reserve&&full):'')}`, 'loot');
}
function displayStats(g) {
  const h=g.hero,s=g.stats;
  const pairs=[
    ['Здоровье',Math.ceil(h.hp)+' / '+s.maxHp],['Сила удара',s.damage],['Атак в секунду',(1/s.interval).toFixed(2)],
    ['Броня',s.armor+' · −'+Math.round(s.block*100)+'%'],['Крит',s.crit+'% × '+(s.critPower/100).toFixed(2)],
    ['Урон стихий','+'+s.magic+'%'],['Перезарядка','+'+s.cool+'%'],['Скорость бега','+'+s.speed+'%'],['Прирост звона','+'+s.gain+'%'],
    ['До уровня',needed(h.level)-h.xp+' опыта']
  ];
  return pairs.map(([k,v])=>'<div class="stat-row"><span>'+k+'</span><b>'+v+'</b></div>').join('');
}
function shop(g,full=false){
  const s=g.shop,h=g.hero;
  if(!s||!g.clear)return '';
  return `<div class="store">${btn('buy:potion','Глоток '+gold(10),'potion','minor',h.potions>=maxPotions||h.gold<10)}
  ${btn('buy:rest','Отдых '+gold(12),'heart','minor',s.rest||h.hp>=g.stats.maxHp||h.gold<12)}
  ${full&&s.offer?btn('offer',s.offer.name+' '+gold(32),equipIcon(s.offer),'minor'):''}
  ${full?btn('buy:refresh','Новый товар '+gold(g.refreshCost),'restart','minor',h.gold<g.refreshCost):''}</div>`;
}
function bag(a){
  const g=a.run,h=g.hero;
  const equip=Object.values(h.equip).filter(Boolean),offer=g.shop?.offer;
  const viewOffer=a.focusItem==='offer'&&offer;
  const selected=viewOffer?offer:[...equip,...h.bag,h.reserve].filter(Boolean).find(it=>String(it.id)===String(a.focusItem))||h.equip.weapon;
  a.focusItem=viewOffer?'offer':selected.id;
  const equipped=equip.includes(selected),reserved=selected===h.reserve,tier=rarity[selected.tier];
  const slotButton=(item,slot)=>`<button data-act="select:${item?.id}" class="item-slot ${item===selected?'selected':''}" ${item?'':'disabled'} style="--accent:${item?rarity[item.tier].color:'#8d785a'}" title="${item?.name||slot.name}" aria-label="${item?.name||slot.name}">
   ${icon(item?equipIcon(item):slot?.icon||'seal',26)}
   ${stampIcon(item?.stamp,15)}${item?.boost?'<small>+'+item.boost+'</small>':''}${slot?'<span>'+slot.name+'</span>':''}</button>`;
  return framed(`<div class="panel-head"><h1>Снаряжение</h1><span>${vows[h.vow].name} · Ур. ${h.level} &nbsp; ${gold(h.gold)}</span>${btn('portrait','Осмотреть героя','seal','minor')}</div>
    <div class="inventory">
      <div class="things"><h4>Надето</h4><div class="wear">${Object.entries(slots).map(([k,slot])=>slotButton(h.equip[k],slot)).join('')}${slotButton(h.reserve,{name:'Запас',icon:'cross'})}</div>
      <h4>Сумка <span>${h.bag.length} / ${capacity}</span></h4><div class="pack">${Array.from({length:capacity},(_,j)=>h.bag[j]?slotButton(h.bag[j]):'<i></i>').join('')}</div>
      <h4>Кузня</h4>${g.forge?shop(g,true):'<p class="note">После боя здесь можно закалить вещь, купить глоток или отдохнуть.</p>'}</div>
      <div class="inspect">${itemCard(g,selected,viewOffer?'У кузнеца':equipped?'Надето':reserved?'Запас • V':'В сумке',!equipped)}
        ${selected.gear?'<p class="link-note"><b>Связка • </b>'+linkAction[selected.gear]+'</p>':''}
        <div class="item-actions">
          ${viewOffer?btn('buy:gear','Купить за '+gold(32),'coin','primary',h.bag.length>=capacity||h.gold<32):reserved?btn('item:equip','Сменить','cross','primary',!g.clear&&h.switchCd>0)+btn('item:store','В сумку','bag','',h.bag.length>=capacity):!equipped?btn('item:equip','Надеть','check','primary')+btn('item:smelt','Переплавить '+gold(salvageValue(selected))+(selected.stamp?' +1 эмаль':''),'forge')+(selected.gear?btn('item:reserve','В запас','cross'):''):''}
          ${!viewOffer&&g.forge?btn('item:upgrade',selected.boost>=3?'Максимальная закалка':'Закалить '+gold(smithCost(selected)),'forge','',selected.boost>=3||h.gold<smithCost(selected)):''}
        </div>
      </div>
      <div class="hero-stats"><h4>Показатели</h4>${displayStats(g)}
      ${h.memory&&uniques[h.memory]?'<h4>Память</h4><div class="trait" title="'+uniques[h.memory].text+'">'+icon(uniques[h.memory].icon,18)+' <span>'+uniques[h.memory].name+'</span></div>':''}
      ${learned(h)}<h4>${h.element?elements[h.element].name:'Таланты'}</h4><div class="traits">${Object.keys(h.perks).map(k=>trait(perks[k],h)).join('')||'<p class="note">Первый талант откроется на втором уровне.</p>'}</div></div>
    </div>
    ${actionRow(g.clear?smithLink(h):'',h.companion?btn('pet',familiars[h.companion].name+' · '+h.friends[h.companion]+(g.clear&&h.rescues>1?' • Сменить':''),familiars[h.companion].icon,'minor',!g.clear||Object.keys(h.friends).length<2):'',btn('back','Вернуться '+keycap('I'),'arrow','quiet'))}`,'equipment');
}
function rescue(g){
  const h=g.hero,t=g.trial;
  const hazard=['За ловчими идут гончие.','Клетка гонит волны воды.','Вокруг клетки вспыхивают угли.'][g.room.act];
  const intro='За '+t.duration+' с одолейте двух ловчих, подберите оба ключа и вернитесь к клетке. '+hazard;
  const cards=birdNames.map((k,i)=>{
    const p=familiars[k],rank=(h.friends[k]||0)+1;
    return `<button class="choice" style="--accent:${p.hex}" data-act="free:${k}">
      ${numbered(i)}${art(p.icon,p.hex)}<h3>${p.name}</h3>
      <small>${p.gift} · Ранг ${rank}</small><p>${p.text}</p>
    </button>`;
  }).join('');
  return framed(title('Вылазка • По желанию','Кого освободить?',intro)+
    '<div class="choices">'+cards+'</div><p class="muted">Выберите спутника, чтобы начать бой. Если время выйдет, путь останется открыт. Между боями спутников можно менять клавишей Y.</p>'+
    actionRow(btn('back','Вернуться','arrow','quiet')),'rescue-panel');
}
function crossing(){
  return framed(title('Три голоса · Развилка','Огни под мостом','Под мостом качается фонарь. Над горном замерли часы. Меднояр спасён. Куда понесёте последний звон?')+`
    <div class="choices crossing">
      <button class="choice" data-act="ending" style="--accent:#ffd38a">
        ${numbered(0)}${art('bell','#ffd38a')}<h3>Поднять город</h3>
        <p>Созвать горожан к колоколам и встретить рассвет на мосту.</p><small>Завершить поход</small>
      </button>
      <button class="choice" data-act="descend" style="--accent:#a5ecff">
        ${numbered(1)}${art('boat','#a5ecff')}<h3>Спуститься к воде</h3>
        <p>Провести лодки через затонувший посад и одолеть Лоцмана.</p><small>Ещё четыре площадки · Новые дары</small>
      </button>
      <button class="choice" data-act="ascend" style="--accent:#cdb8ff">
        ${numbered(2)}${art('hourglass','#cdb8ff')}<h3>Подняться в башню</h3>
        <p>Призвать своё эхо и запустить часы Полуночницы.</p><small>Ещё четыре площадки · Эхо на U</small>
      </button>
    </div>
    <p class="muted">Город спасён. Даже если вы падёте в посаде или башне, победа на мосту останется в Летописи.</p>
    ${actionRow(btn('back','Вернуться за добычей','arrow','quiet'))}`,'crossing-panel');
}
function learned(h){
  return maskKeys.filter(id=>rank(h,id)).map(id=>{
    const m=masks[id],n=rank(h,id);
    return '<div class="lesson" style="--accent:'+m.hex+'"><b>'+icon(m.icon,17)+m.name+' '+roman[n-1]+'</b>'+m.skills.slice(0,n).join(' ')+'</div>';
  }).join('');
}
function court(g){
  const h=g.hero;
  const cards=maskKeys.map((id,i)=>{
    const m=masks[id],n=rank(h,id);
    const path=m.skills.map((skill,j)=>'<span class="rank '+(j<n?'known':j===n?'offered':'')+'"><b>'+roman[j]+'</b>'+skill+'</span>').join('');
    return `<button class="choice" data-act="duel:${id}" style="--accent:${m.hex}">
      ${numbered(i)}<span class="vow-seat" data-portrait="${id}" aria-hidden="true"></span>
      <h3>${m.name}</h3><span class="master">${m.master}</span>
      <span class="rites">${path}</span><small>Вызвать на бой · ${roman[n]}</small>
    </button>`;
  }).join('');
  return framed(title(districts[districtAt(g.stage)].name+' · Поединок на 42 секунды','Палата масок',
    'Один вызов в каждом районе. За победу выучите приём до конца похода. В следующем районе можно усилить его или освоить другой.')+
    '<div class="choices mask-cards">'+cards+'</div>'+
    '<p class="muted">В начале боя у вас полное здоровье и один глоток. После вернутся прежние запасы. Поражение не отнимет жизнь.</p>'+
    actionRow(btn('back','К карте пути','route','quiet')),'court-panel');
}
function verdict(g){
  const h=g.hero,d=h.duels.at(-1),m=masks[d.id],n=rank(h,d.id);
  const future=d.stage<8?'Новый вызов откроется в следующем районе.':'Это был последний поединок похода.';
  return framed(art(m.icon,m.hex)+title(m.master,d.won?'Маска «'+m.name+'» · '+roman[n-1]:'Мастер устоял',
    d.won?m.skills[n-1]:m.tactic)+
    (d.countered?'<p class="master">Стойка мастера разбита точным рывком</p>':'')+
    '<p class="muted">Запасы восстановлены. '+future+'</p>'+
    actionRow(btn('back','К карте пути '+keycap('Enter'),'route','primary')),'narrow verdict');
}
function routeMap(g) {
  const h=g.hero,boss=g.room.goal==='boss',act=g.routes[0].act;
  const map=g.routes.map((r,i)=>{
    const gift=r.act===4?uniques[skyGifts[r.goal]]:r.act===3?uniques[riverGifts[r.goal]]:null;
    const curse=curses[r.curse],risk=r.curse!=='none';
    return `<button data-act="route:${i}" class="choice path ${risk?'risk':''}">
      ${numbered(i)}${floorPlan(makeRoom(r),i)}
      <span class="route-glyph">${icon(gift?gift.icon:r.goal==='boss'?'crown':r.goal==='chime'?'bell':r.goal==='seal'?'seal':r.goal==='hunt'?'cross':'sword',22)}</span>
      <small>${goals[r.goal].label} · ${r.stage+1}/${stageCount(r.stage)}</small>
      <h3>${r.title}</h3><p>${goals[r.goal].text}</p>
      ${risk?'<div class="oath">'+curse.label+' · '+curse.text+'</div>':''}
      <div class="prizes">${r.rewards.map(k=>k==='river'||k==='spire'?'<span class="river-prize">'+icon(gift.icon,19)+gift.name+'</span><small>'+gift.text+'</small>':'<span>'+icon(rewards[k].icon,17)+rewards[k].text+'</span>').join('')}</div></button>`;
  }).join('');
  const district=districts[act];
  const subtitle=act===4?(boss?'В башне нажмите U, чтобы призвать эхо. Оно повторит ваш путь, удары и заклинания за последние четыре секунды.':
    g.routes.length===1?'Когда остановятся часы, встаньте в голубую луну и нажмите U. Бегите к золотому солнцу, пока эхо идёт по вашим следам. Солнце защитит от удара.':
    'Вещи башни можно запомнить в Летописи. Призванное клавишей U эхо тоже ловит звёзды.'):act===3?(boss?district.opening:g.routes.length===1?'Во время девятого вала встаньте в круг у лодки. Спасённые лодки дают залп по Лоцману с вашим большим звоном.':'Две пристани, два дара. Каждый можно унести в новый поход через Летопись.'):boss?districts[g.room.act].ending+' '+district.opening:g.stage===0?district.opening:
    g.routes.length===1?'За этими воротами вас ждёт '+enemies[district.boss].name+'.':'Оба пути ведут к смотрителю. Светлая метка показывает, где вы появитесь.';
  return framed(title(district.name+' · Глава '+roman[Math.min(act,3)],act===4?(boss?'К замершим часам':g.routes.length===1?'Бьёт полночь':'Выше крыш'):act===3?(boss?'В затонувший посад':g.routes.length===1?'Последний причал':'Куда править?'):boss?'Возвращён '+(g.room.act?'второй':'первый')+' голос':g.routes.length===1?'Врата смотрителя':'Куда дальше?',subtitle)+`
    <div class="progress-map">${Array.from({length:stageCount(g.routes[0].stage)},(_,i)=>'<i class="'+(i<=g.stage?'done ':'')+(i&&i%4===0?'watcher ':'')+'" title="'+(i+1)+'"></i>').join('')}</div>
    ${g.trial?.status==='ready'?'<div class="rescue-offer">'+btn('rescue','Вылазка • Освободить спутника','rook','minor')+'<span>Необязательно · '+g.trial.duration+' с</span></div>':''}
    ${invitation(g)||act<3&&g.routes.length===2?`<div class="pledge">
      ${invitation(g)?btn('court','Палата масок '+keycap('O'),'helm','minor audition'):''}
      ${act<3&&g.routes.length===2?btn('pledge',g.pledged?'Проба огнём включена':'Проба огнём',g.pledged?'check':'forge',g.pledged?'minor burning':'minor')+'<span>Ещё два мастера · 1 эмаль и реликвия или именная вещь</span>':'<span>Последний вызов в этом районе · по желанию</span>'}
    </div>`:''}
    <div class="choices routes">${map}</div>
    <div class="map-tools">${gold(h.gold)} ${smithLink(h)} ${btn('bag','Снаряжение '+keycap('I'),'bag','minor')}${shop(g)}</div>
    <div class="muted">${g.drops.length?'На земле осталось вещей — '+g.drops.length+'. В пути они дадут '+gold(g.salvageLeft)+'. ':''}Esc — вернуться на площадку</div>`, 'route-panel');
}
function powers(g){
  const h=g.hero,elem=g.modal==='element';
  const head=elem?title('Голос бронзы','Выберите стихию','Её сила изменит удары и откроет новый навык на Q до конца похода.'):title('Уровень '+h.level,'Вплетите талант','Выберите один дар. Одинаковые таланты усиливают друг друга.');
  const nova={ember:'Звёзды оставят 3 очага пламени.',frost:'Вторая волна льда даст 24% щита и 28 маны.',storm:'Три цепи молний. Перезарядка Q на 32% короче.'};
  const choices=(elem?Object.keys(elements):g.choices).map((key,i)=>{
    const p=elem?elements[key]:perks[key];
    const rank=h.perks[key]||0;
    const accent=p.hex||elements[p.element]?.hex||'#eac58b';
    return `<button class="choice" style="--accent:${accent}" data-act="${elem?'element':'talent'}:${key}">
      ${numbered(i)}${art(p.icon,accent)}
      <h3>${p.name}</h3>
      ${elem?'<p>'+p.passive+'</p><div class="prizes"><b>Q · '+p.skill+'</b><p>'+p.action+'</p></div>':'<small>Ранг '+(rank+1)+' из '+p.limit+'</small><p>'+p.text+'</p>'}
      ${elem&&h.vow==='mage'?'<p class="nova-copy"><b>Сверхновая</b> · '+nova[key]+'</p>':''}
      </button>`;
  }).join('');
  return framed(head+'<div class="choices">'+choices+'</div>'+(!elem?actionRow(btn('reroll','Сменить дары · '+g.reroll,'restart','quiet',!g.reroll)):''),
    'attune',elem);
}

function guide(a) {
  const g=a.run,w=weapons[g.weapon],el=elements[g.hero.element];
  return framed(title('Памятка звонаря','Управление')+`
   <div class="guide-body">
     <div>
       ${cue('WASD|↑↓←→','Движение по экрану')}
       ${cue('ЛКМ|J','Удерживать для серии атак')}
       ${cue('ПКМ|K','Особый приём оружия')}
       ${g.hero.vow==='mage'?cue('T|L','Поставить звезду • 32 маны'):''}
       ${cue('V','Сменить основное и запасное оружие')}
       ${cue('Пробел','Рывок с неуязвимостью, 2 заряда')}
       ${cue('Q','Навык выбранной стихии')}
       ${cue('E','Большой звон при полном заряде')}
       ${cue('U','Эхо пути в Башне Полуночи')}
       ${cue('R','Глоток живой крови')}
       ${cue('F','Взять предмет или действовать рядом')}
       ${cue('I|Tab','Снаряжение или план площадки')}
       ${cue('G','После боя сразу открыть карту пути')}
       ${cue('N|Y','Между боями клейма или смена спутника')}
       ${cue('Esc|M|H','Пауза, звук, фоторежим')}
     </div>
     <div class="guide-page">
       <h3>Три голоса</h3><p>Пройдите три района и победите их смотрителей. Выбирайте путь у ворот. Розовые алтари дают силу на одну площадку за часть здоровья.</p>
       <h4>Бой</h4><p>Мышь задаёт направление. Для автоматического прицеливания удерживайте J. Красная разметка предупреждает об ударе. Выйдите из неё или пройдите сквозь удар рывком.</p>
       <p><b>${w.name} • ${w.skill}.</b> ${w.note}</p>
       ${el?'<p><b>'+el.skill+'.</b> '+el.action+' '+el.passive+'</p>':''}
       ${g.hero.vow==='mage'?'<h4>Звездочёт</h4><p>Удары восстанавливают 6 маны. Нажмите T или L, чтобы за 32 маны оставить у ног звезду на 10 с. Она бьёт ближайшего врага. Отойдите на два шага и поставьте вторую. Светящиеся нити режут проходящих сквозь них врагов.</p><p>Когда горят три звезды, Q погасит их и вызовет сверхновую. Искра оставит огонь, Иней вернёт ману и даст щит, Гроза ударит цепными молниями и быстрее перезарядится.</p>':''}
       <p><b>Встречный звон.</b> Нажмите Пробел перед самым попаданием. На месте рывка останется на 2,8 с золотая печать. Следующий обычный удар вызовет оттуда ответ. Меч бьёт вокруг и за попадание даёт щит, копьё оглушает ряд обычных врагов, самострел выпускает три сквозных болта, посох взрывает цель и возвращает Звездочёту 16 маны. Можно успеть сменить оружие.</p>
       <p><b>Связка.</b> Положите второе оружие в запас через 4 при находке или через сумку. После приёма или третьего удара нажмите V в течение 2,8 с. Если сменили тип оружия, следующая атака в течение 3 с усилится.</p>
       <h4>Палата масок</h4><p>После выбора стихии на карте пути нажмите O. В каждом из первых трёх районов можно вызвать одного мастера. Победите за 42 с, чтобы освоить его приём. Повторная победа повышает ранг. На половине здоровья мастер ставит защиту на четыре секунды. Точный рывок ломает её, восстанавливает приём и сокращает ожидание Q на 3 с. Увидеть свои приёмы можно в снаряжении. После поединка здоровье, глотки, мана и звон вернутся к прежним значениям.</p>
       <h4>Спутники</h4><p>В каждом из первых трёх районов на карте пути и на площадке появится клетка. Выберите, кого спасать. Подберите два золотых ключа и успейте назад до конца отсчёта. Рывок рвёт сеть ловчего. Повторный выбор того же спутника повышает его ранг. Между боями Y меняет спутника.</p>
       <h4>Мастерская</h4><p>N открывает клейма после боя. Клеймо на доспехе и на оружии в руках дают особый эффект. Смена оружия меняет и пару. Проба огнём на карте добавит двух мастеров и награду за победу.</p>
       <h4>Башня Полуночи</h4><p>После третьего голоса можно взойти на башню. U раз в 12 с призывает эхо, повторяющее последние 4 с ваших движений, ударов, Q и E. Удары эха слабее ваших. Стрелка бьёт по красной полосе. Близнецы связаны нитью, победите второго за 9 с. Звёзды можно ловить самому или послать за ними эхо.</p>
       <h4>Две печати</h4><p>На вершине часы дважды замрут. Пройдите по голубой луне, нажмите U и бегите в золотое солнце. Когда эхо повторит ваш путь через луну, вы вернёте городу минуту и оглушите Полуночницу. Даже одно солнце убережёт от удара. При каждой остановке U готово снова.</p>
       <h4>Затонувший посад</h4><p>После третьего голоса вас ждёт выбор. Внизу держитесь у маяков, пока они не зажгутся. Лодка плывёт, пока вы в круге её света. От водоворотов уходите рывком. Следите за бирюзовыми стрелками на краю экрана.</p>
       <h4>Девятый вал</h4><p>Две лодки попадают в бурю по очереди. К концу отсчёта войдите в круг у лодки. Рывок и звон спасут вас, но не лодку. Спасённые лодки сами обстреливают врагов и по сигналу E бьют по Лоцману.</p>
       <h4>Звон и добыча</h4><p>Бейте врагов, чтобы наполнить золотую шкалу. Большой звон прерывает атаки и отражает снаряды. Настоящий колокол можно ударить оружием или клавишей F.</p>
       <p>После боя щёлкните по добыче, чтобы подойти и осмотреть её. В снаряжении откроется кузня. При переходе оставленные на земле вещи превратятся в медь.</p>
       <p>Колесо мыши меняет масштаб. Состояние похода сохраняется в этом браузере, если доступно локальное хранилище.</p>
     </div>
   </div>`+actionRow(back()),'guide-panel');
}
function settings(a){
  const s=a.settings;
  const toggle=(k,label)=>`<button class="setting" data-act="toggle:${k}"><span>${label}</span><strong>${s[k]?'Вкл.':'Выкл.'}</strong></button>`;
  const slider=(k,label)=>`<label class="setting"><span>${label}</span><input data-setting="${k}" type="range" min="0" max="100" value="${Math.round(s[k]*100)}"><output>${Math.round(s[k]*100)}%</output></label>`;
  return framed(title('Меднояр','Настройки')+`<div class="settings">
  ${toggle('audio','Весь звук [M]')}${slider('music','Музыка')}${slider('fx','Эффекты')}
  ${toggle('quality','Детальный рендер')}${toggle('weather','Погода и зарницы')}${toggle('bright','Светлые тени')}${toggle('shake','Тряска камеры')}${toggle('numbers','Числа урона')}
  <div class="setting"><span>Масштаб</span><button data-act="zoom:out">−</button><output>${Math.round(s.zoom*100)}%</output><button data-act="zoom:in">+</button></div>
  ${a.run.started?'':toggle('assist','Щадящий режим для нового похода')}
  </div>`+actionRow(btn('fullscreen','Во весь экран','expand','quiet'),back()),'settings-panel');
}
function portrait(g){
  const h=g.hero,oath=vows[h.vow];
  const row=(label,item)=>item?`<div class="wardrobe" style="--accent:${rarity[item.tier].color}">${icon(equipIcon(item),27)}<div><small>${label}</small>${item.name}${item.boost?' +'+item.boost:''}</div></div>`:'';
  return framed(title('Уровень '+h.level+(h.element?'  ·  '+elements[h.element].name:''),oath.name)+
    `<div class="turntable"><div class="vow-seat" data-portrait="${h.vow}" aria-hidden="true"></div>
    <div><h4>В походе</h4>${Object.entries(slots).map(([k,s])=>row(s.name,h.equip[k])).join('')}${row('Запас',h.reserve)}
    <p class="muted">${weapons[g.weapon].note}</p>
    ${h.duels.some(d=>d.won)?'<div class="mask-record">'+maskKeys.filter(k=>rank(h,k)).map(k=>'<span style="color:'+masks[k].hex+'">'+icon(masks[k].icon,16)+masks[k].name+' '+roman[rank(h,k)-1]+'</span>').join('')+'</div>':''}</div></div>`+
    actionRow(btn('turn:left','←','', 'minor'),btn('back','К снаряжению','bag','primary'),btn('turn:right','→','','minor')),'portrait-panel');
}
function character(a){
  const p=a.profile;
  const cards=Object.entries(vows).map(([key,v])=>{
    const locked=p.voices<v.unlock;
    const chosen=a.vow===key;
    return `<button class="choice oath-${key} ${chosen?'picked':''}" data-act="vow:${key}" aria-pressed="${chosen}" ${locked?'disabled':''}>
      <span class="vow-seat" data-portrait="${key}" aria-hidden="true"></span>
      <h3>${v.name}</h3><p>${v.text}</p><small>${locked?'Голосов нужно · '+v.unlock:chosen?'◆ Выбран ◆':'Выбрать'}</small></button>`;
  });
  return framed(title('Новый поход','Выбор героя',a.vow==='mage'?'T ставит звезду. Нити ранят врагов. Три звезды и Q дают сверхновую.':p.voices>=3?'Открыты все пять клятв. В походе можно сменить оружие.':'Каждый возвращённый голос открывает новую клятву.')+
    '<div class="choices characters">'+cards.join('')+'</div>'+
    (p.wins>0?'<div class="danger">'+btn('danger:less','−')+'Излом '+a.danger+btn('danger:more','+')+'</div><p class="muted">За ступень противники получают +23% здоровья и +14% урона.</p>':'')+
    '<div class="run-options"><label>Зерно мира <input id="worldNumber" value="'+a.worldNumber+'" type="text" inputmode="numeric" placeholder="Случайное" maxlength="10" autocomplete="off"></label>'+
    (p.wins>0?btn('chronicle',p.memory?'Память · '+uniques[p.memory]?.name:'Выбрать память','manual','minor'):'')+'</div>'+
    actionRow(btn('play','Вступить в бой','play','primary')),'select-panel');
}
function medalList(p){
  if(!p.medals)return '';
  const paths=['city','river','spire'];
  const rows=Object.entries(vows).map(([id,v])=>{
    const ranks=paths.map(k=>p.medals[id]?.[k]);
    return '<div><b>'+v.name+'</b>'+ranks.map(n=>n==null?'<span>—</span>':'<strong>'+(n?'+'+n:'◆')+'</strong>').join('')+'</div>';
  });
  return '<details class="medals"><summary>Победы классов · Высший Излом</summary>'+
    '<div><b>С 2.0</b><span>Город</span><span>Посад</span><span>Башня</span></div>'+rows.join('')+'</details>';
}
function chronicle(a){
  const p=a.profile;
  const all=Object.values(uniques),filter=a.shelf||'all';
  const district=id=>Object.values(skyGifts).includes(id)?'spire':Object.values(riverGifts).includes(id)?'river':'city';
  const shown=all.filter(({id})=>filter==='all'||(filter==='found'?p.found.includes(id):district(id)===filter));
  const labels={all:'Все',found:'Найденные',city:'Город',river:'Посад',spire:'Башня'};
  const tabs=Object.entries(labels).map(([id,name])=>'<button data-act="shelf:'+id+'" aria-pressed="'+(filter===id)+'" '+(id==='found'&&!p.found.length?'disabled':'')+'>'+name+'</button>').join('');
  return framed(title('Летопись','Память города')+`
    <div class="summary"><div><strong>${p.wins}</strong>Побед</div><div><strong>${p.voices} / 3</strong>Голосов</div><div><strong>${p.maxKills}</strong>Рекорд убийств</div><div><strong>${p.best?countTime(p.best):'—'}</strong>Лучшее время</div></div>
    ${p.returns?'<p class="river-record">Спасений посада · '+p.returns+' &nbsp; Лучший поход · '+countTime(p.bestReturn)+' &nbsp; Лодок · '+p.boats+' / 2</p>':''}
    ${maskKeys.some(k=>p.masks?.[k])?'<div class="mask-record">Высшие ранги '+maskKeys.map(id=>'<span style="color:'+masks[id].hex+'">'+icon(masks[id].icon,16)+masks[id].name+' '+(roman[p.masks[id]-1]||'—')+'</span>').join('')+'</div>':''}
    ${p.summits?'<p class="sky-record">Восхождений · '+p.summits+' &nbsp; Лучший поход · '+countTime(p.bestSummit)+' &nbsp; Минут возвращено · '+p.saved+' / 2</p>':''}
    ${medalList(p)}
    <h4>Именные вещи · ${p.found.length} из ${all.length}<span class="shelf" role="group" aria-label="Отбор именных вещей">${tabs}</span></h4>
    <div class="legend">${shown.map(u=>{
      const seen=p.found.includes(u.id);
      const active=p.memory===u.id;
      return '<button data-act="memory:'+u.id+'" '+(!seen||!p.wins?'disabled':'')+' aria-pressed="'+active+'" class="'+(seen?active?'chosen':'':'unknown')+'">'+icon(seen?active?'check':u.icon:'seal',22)+'<span><b>'+(seen?u.name:'Неизвестно')+'</b><small>'+(seen?u.text:slots[u.slot].name)+'</small></span></button>';
    }).join('')}</div>
    <p class="muted">${p.wins?(p.memory?'<b>Память · '+uniques[p.memory].name+'</b>':'Выберите дар для нового похода.')+' Повторное нажатие снимает выбор. Такая же вещь не удваивает дар.':'Собирайте именные вещи. После первой победы один из их даров можно взять в новый поход.'}</p>
    `+actionRow(btn('export','Сохранить в файл','manual','minor'),btn('import','Загрузить файл','bag','minor'),back()),'book');
}
function end(g,winner) {
  const h=g.hero,river=g.stage>crossingStage,sky=g.sky;
  const stories=['Туман поднялся. На пристани горят фонари, но обе лодки унесло в море.',
    'Из тумана выходит лодка. На берег сходят последние звонари. На воде качается ещё один пустой фонарь.',
    districts[3].ending];
  const boats=g.tide?.convoy.length||0;
  const minute=['Полуночница роняет ключ. Часы снова идут. Только на крыше башни до самого рассвета бродят две потерянные тени.',
    'Над башней взмыл золотой стриж. На лестнице звонарь разминулся с собственной тенью. Внизу кто-то подхватил его песню.',districts[4].ending];
  const line=sky?(winner?minute[sky.saved]+' Возвращено минут • '+sky.saved+' из 2.':'Башня по-прежнему спит. Внизу зажигаются окна. Победа на мосту сохранена.'):winner?(river?stories[boats]+' Спасено лодок • '+boats+' из 2.':districts[2].ending):river?'Город поднят, но лодки остались внизу. Победа на мосту сохранена.':'Последняя площадка — '+g.room.title+'. Город запомнит возвращённые голоса.';
  return framed((winner?'<div class="dawn-mark">'+sigil+'</div>':'')+title(winner?river?'Четвёртая глава • Эпилог':'Три голоса • Эпилог':river?'Три голоса • Победа':'Летопись прервана',winner?sky?['После полуночи','Минута в подарок','Город встречает утро'][sky.saved]:river?'Вода отступает':'Над Меднояром рассвет':sky?'Часы замерли':river?'Утрачен последний причал':'Звон угас',line)+`
    <div class="summary"><div><strong>${countTime(g.time)}</strong>В бою</div><div><strong>${h.kills}</strong>Побеждено</div><div><strong>${h.level}</strong>Уровень</div><div><strong>${h.bosses} / ${river?4:3}</strong>${river?'Смотрителей':'Голосов'}</div></div>
    ${h.vow==='mage'||h.linked||h.evades?'<p class="muted">'+[h.vow==='mage'?'Звёзды '+h.starCount+' · Сверхновые '+h.novaCount:'',h.linked?'Связки '+h.linked:'',h.evades?'Ответы '+h.answers+' из '+h.evades:''].filter(Boolean).join(' &nbsp; · &nbsp; ')+'</p>':''}
    ${h.reprises?'<p class="sky-record">Эхо · '+h.reprises+' &nbsp; Повторено ударов и чар · '+h.replayed+'</p>':''}
    ${h.companion?'<p class="muted">Спутник • '+familiars[h.companion].name+' · ранг '+h.friends[h.companion]+' · Спасено '+h.rescues+'</p>':''}
    ${h.duels.length?'<p class="muted">Поединки · '+h.duels.filter(d=>d.won).length+' / '+h.duels.length+' &nbsp; Срабатывания масок · '+h.rites+'</p>':''}
    ${h.inscriptions||h.ordeals?'<p class="muted">Клейма · '+h.inscriptions+' &nbsp; Срабатывания пар · '+h.chords+' &nbsp; Пробы огнём · '+h.ordeals+'</p>':''}
    <div class="finish-loadout">${Object.values(h.equip).filter(Boolean).map(it=>'<span style="color:'+rarity[it.tier].color+'">'+icon(equipIcon(it),20)+it.name+(it.boost?' +'+it.boost:'')+'</span>').join('')}</div>
    <p class="muted">${vows[h.vow].name} · ${elements[h.element]?.name||'Без стихии'} · ${g.assist?'Щадящий режим':g.danger?'Излом '+g.danger:'Обычный поход'} · Зерно ${g.seed>>>0}</p>
     ${winner?'<p class="lead">'+(g.freshDanger?'Открыта следующая ступень Излома. ':'')+'В Летописи можно выбрать дар именной вещи для нового похода.</p><p class="muted">H · посмотреть на пробуждение города</p>':''}
    ${actionRow(btn('home','К звоннице','restart','primary'),btn('repeat','Тот же мир','route'))}`,'end-panel',false);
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
      return framed(art('shrine','#ff8b76')+title('Кровная клятва',blessing.name,blessing.text+' до конца площадки. Алтарь заберёт '+g.shrineCost+' здоровья.')+actionRow(btn('bless','Принять','check','primary',h.hp<=g.shrineCost),back()),'narrow');
    }
    case 'badfile':return framed(title('Летопись','Файл не подходит','Нужен файл Меднояра этой или более ранней версии. Ваш поход остался без изменений.')+actionRow(back()),'narrow');
    case 'transfer':{
      const {profile,game}=a.pending;
      const message=game?'Ур. '+game.hero.level+' · '+game.room.title+' · '+vows[game.hero.vow].name:'Только летопись. Ваш поход сохранится.';
      return framed(title('Перенос летописи','Загрузить файл?',message)+
        '<p class="muted">Открытых даров в файле • '+profile.found.length+'. Оба списка открытий объединятся.</p>'+
        (a.resume&&game?'<p class="lead">Этот поход заменит текущий. Сначала можно сохранить его копию.</p>':'')+
        actionRow(a.resume&&game?btn('export','Сохранить копию','manual'):'',btn('adopt','Загрузить','check','primary'),back()),'narrow');
    }
    case 'revive':
      return framed(art('bell')+title('Осталась одна нить','Вернуться в бой?','Восстановится 68% здоровья, а шкала звона наполнится. Это последнее возвращение за поход.')+actionRow(btn('revive','Вернуться','heart','primary'),btn('yield','Завершить поход','','quiet')),'narrow',false);
    case 'restart':
      return framed(title('Новый поход','Начать сначала?','Текущий поход завершится. Ваши открытия и летопись останутся.')+actionRow(btn('abandon','Завершить поход','restart'),back()),'narrow');
    case 'pause':
      return framed(title('Поход остановлен','Пауза')+
        `<div class="menu-list">${btn('back','Продолжить '+keycap('Esc'),'play','primary')}${btn('bag','Снаряжение','bag')}${btn('help','Управление','manual')}${btn('settings','Настройки','gear')}${btn('savequit','Сохранить и выйти','bell','',!a.storage)+btn('export','Сохранить в файл','manual')}${btn('restart','Новый поход','restart','quiet')}</div><p class="muted">${a.storage?'Сохраняется в этом браузере':'Хранилище браузера недоступно'}</p>`,'narrow');
    default:return '';
  }
}
