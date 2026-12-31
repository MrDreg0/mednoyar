import {tr,quote,decimal,touchMode} from '../locale/index.js';
import {hasEcho,secondsStored,echoCooldown} from '../game/echo.js';
import {plateRadius} from '../game/spire.js';
import {masks,maskKeys,rank} from '../game/masks.js';
import {familiars} from '../game/flock.js';
import {answerNames} from '../game/answer.js';
import {icon,sigil} from './icons.js';
import {elements,districts,rarity,weapons,equipIcon,linkAction} from '../game/catalog.js';
import {maxMana,STAR_COST,STAR_COOLDOWN} from '../game/stars.js';
import {needed,maxPotions} from '../game/run.js';
import {harmonies,stamps} from '../game/enamel.js';
import {enemies,eliteNames} from '../game/encounters.js';
import {ferryReach,lampReach} from '../game/river.js';
import {goals,stageCount} from '../game/rooms.js';
import {TAU,clamp,dist} from '../math.js';
import {drawChart} from './chart.js';

export const el=id=>document.getElementById(id);
export const label=(id,s)=>{const e=el(id); if(e&&e.textContent!==String(s))e.textContent=s;};
export const bar=(id,ratio)=>{const e=el(id);if(e)e.style.transform='scaleX('+clamp(ratio)+')';};
export const keycap=s=>touchMode?'':'<kbd>'+s+'</kbd>';
export const tool=(action,glyph,name,short='')=>`<button class="tool" data-act="${action}" title="${name}${short&&!touchMode?' · '+short:''}" aria-label="${name}">${icon(glyph,21)}</button>`;
export const countTime=seconds=>String(Math.floor(seconds/60)).padStart(2,'0')+':'+String(Math.floor(seconds%60)).padStart(2,'0');
function skill(key,mark,glyph,name,help,color='#f8d494'){
  return `<button class="skill" id="key-${key}" style="--skill:${color}" data-act="skill:${key}" aria-label="${name}" title="${name} · ${help}">
    <span class="seal">${icon(glyph,32)}<span class="cover"></span><strong></strong></span>
    ${keycap(mark)}</button>`;
}
function task(g) {
  if(g.duel?.guard)return tr('Точный рывок сломает защиту • Пробел');
  if(g.duel)return tr(masks[g.duel.id].tactic);
  if(g.trial?.status==='active')return g.trial.found>=2?tr('Вернитесь к клетке'):g.trial.keys.length?tr('Подберите золотые ключи'):tr('Одолейте ловчих с ключами');
  if(g.trial?.status==='ready')return tr('У клетки F • на карту G');
  if(g.clear){
    if(g.stage===0)return tr('К колоколу • F рядом или G сразу');
    return g.stage===12?tr('Выберите финал • F у ворот или G'):g.stage===16?tr('Встретьте рассвет • F или G'):tr('У ворот нажмите F • в путь сразу G');
  }
  if(g.sky){
    const {lock,star,twin,next}=g.sky;
    if(lock){
      if(lock.lunar||lock.imprinted)return lock.solar?tr('Ждите Эха на луне'):tr('Войдите в золотое солнце');
      return dist(g.hero,lock.moon)<plateRadius?tr('Нажмите U и бегите к солнцу'):tr('Встаньте в голубую луну');
    }
    if(g.room.goal==='twins')return next===2?tr('Добейте стражу'):twin?tr('Одолейте второго близнеца'):tr('Следите за нитью близнецов');
    if(g.room.goal==='hands')return tr('Уйдите с красной полосы стрелки');
    if(g.room.goal==='comets')return star?tr('Ловите звезду в голубом круге'):tr('Добейте стражу');
    return g.boss?tr('Остерегайтесь обратного полёта клинков'):tr('Добейте стражу');
  }
  if(g.boss?.cast?.skiff)return tr('Встаньте в круг у лодки!');
  if(g.boss?.cast?.surge)return tr('Девятый вал • в свет маяка!');
  if(g.room.goal==='lights'&&g.tide.next===3||g.tide?.boat?.progress>=1)return tr('Добейте стражу');
  if(g.stage===0&&(g.wave===1||!g.foes.length))return tr('Добейте подкрепление');
  if(g.room.goal==='chime'&&g.chime>=1)return tr('Добейте стражу');
  return tr(goals[g.room.goal].text);
}
export class Hud {
  constructor(app){
    this.app=app;
    this.canvas=el('labels');
    this.ctx=this.canvas.getContext('2d');
    this.mapHeld=false;this.detail=false;
    this.resize();this.tips=true;
  }
  resize(){
    const dpr=this.dpr=Math.min(devicePixelRatio,1.55);
    this.canvas.width=innerWidth*dpr;this.canvas.height=innerHeight*dpr;
    this.ctx.setTransform(dpr,0,0,dpr,0,0);
    this.w=innerWidth;this.h=innerHeight;this.insets=null;
  }
  create(g) {
    const h=g.hero,w=g.stats.weapon,b=elements[h.element];
    this.cache=[g.stage,hasEcho(g),h.duels.length,!!g.duel,g.stats.harmony,h.equip.weapon.stamp,h.companion,h.vow,h.element,g.weapon,h.reserve?.id,this.app.settings.audio].join('|');
    el('hud').innerHTML=`
      <div id="status">
        <div class="flows">
          <div id="life" class="meter"><div id="shieldBar"></div><div id="hpBar"></div><strong id="hp"></strong></div>
          ${h.vow==='mage'?'<div class="meter" id="mana"><div id="mpBar"></div><strong id="mp"></strong></div>':''}
          <div id="chord" class="meter"><div id="resBar"></div></div>
          <div id="xpTrack"><div id="xpBar"></div></div>
        </div>
        <button id="level" data-act="bag" title="${tr('Уровень • снаряжение [I]')}"><span id="levelNumber">${h.level}</span></button>
        <div class="resources"><span>${icon('coin',15)} <b id="coins"></b></span>
          <span id="resValue"></span><span id="bubble"></span></div>
        ${h.vow==='mage'?'<div id="constellation" title="'+tr('Поставьте звёзды клавишей T или L')+'"><i></i><i></i><i></i><span id="starTip"></span></div>':''}
        ${g.stats.harmony?`<div id="duet" title="${tr(harmonies[g.stats.harmony].text)}">${icon(stamps[h.equip.weapon.stamp].icon,17)} ${tr(harmonies[g.stats.harmony].name)}<span id="duetCount"></span></div>`:''}
        ${h.duels.some(d=>d.won)?'<div id="schools">'+maskKeys.filter(id=>rank(h,id)).map(id=>'<span style="color:'+masks[id].hex+'" title="'+masks[id].skills.slice(0,rank(h,id)).map(tr).join(' ')+'">'+icon(masks[id].icon,17)+tr(masks[id].name)+' '+['','I','II','III'][rank(h,id)]+'<b id="ready-'+id+'"></b></span>').join('')+'</div>':''}
        ${h.companion?'<div id="bond" title="'+tr(familiars[h.companion].text)+'" style="color:'+familiars[h.companion].hex+'">'+icon(familiars[h.companion].icon,21)+' <span id="bondLabel"></span></div>':''}
      </div>
      <div id="journal">
        <div class="chapter">${tr(districts[g.room.act].name)} <span>◆</span> ${g.stage+1} / ${stageCount(g.stage)}</div>
        <h2>${g.duel?tr('Палата масок'):tr(g.room.title)}</h2>
        <span id="objective"></span>
        <div id="mission"></div>
      </div>
      <div id="boss" hidden><div id="bossTitle"></div><div id="bossTrack"><div id="bossHp"></div><i></i><i></i></div></div>
      <div id="shortcuts">
        ${skill('attack',tr('ЛКМ'),g.weapon,tr(w.swing),tr('Удерживайте ЛКМ или J для серии атак'))}
        ${skill('tech',tr('ПКМ'),{sword:'spin',pike:'ram',crossbow:'volley',staff:'spin'}[g.weapon],tr(w.skill),tr(w.note),'#ffd68a')}
        ${h.reserve?skill('switch','V',h.reserve.gear,tr('Сменить оружие • ')+tr(h.reserve.name),tr(linkAction[h.reserve.gear])+tr(' после смены в связке'),'#92e3c5'):''}
        ${skill('roll',tr('Пробел'),'dash',tr('Рывок'),tr('Два заряда. Рывок перед самым попаданием оставит печать. Ударьте за 2,8 с для ответа.'),'#ade3ed')}
        ${h.vow==='mage'?skill('star','T','weave',tr('Созвездие • 32 маны'),tr('T или L ставит звезду у ног на 10 с. Нити между звёздами ранят врагов. Q сжигает три звезды ради сверхновой.'),'#98f8ff'):''}
        ${b?skill('spell','Q',b.icon,tr(b.skill),tr(b.action),b.hex):''}
        ${skill('ring','E','bell',tr('Большой звон'),tr('При полном заряде оглушает, отбрасывает и возвращает снаряды'),'#ffb24c')}
        ${hasEcho(g)?skill('echo','U','hourglass',tr('Эхо пути'),tr('Повторяет ваши движения, удары, Q и E за последние четыре секунды. Урон меньше.'),'#7afaf2'):''}
        ${skill('potion','R','potion',tr('Живая кровь'),tr('Восстанавливает здоровье'),'#ff7568')}
      </div>
      ${touchMode?`<button id="stick" data-pad="stick" aria-label="${tr('Движение по экрану')}"><i></i></button>
      <button id="next" data-act="next" hidden>${icon(g.stage?'route':'bell',21)}<span>${tr(!g.stage?'Ударить в колокол':g.stage===12?'Выбрать последний путь':g.stage===16?'Встретить рассвет':'Перейти дальше')}</span></button>
      <div id="touch-hint" hidden>${tr('Стик слева · удерживайте оружие справа')}</div>`:''}
      <div id="hudTools">
        ${touchMode?`<button class="tool" data-pad="map" aria-label="${tr('Удерживайте для карты')}">${icon('route',22)}</button>`:''}
        ${tool('bag','bag',tr('Снаряжение'),'I')}${touchMode?'':tool('help','manual',tr('Управление'),'C')}${tool('pause','pause',tr('Пауза'),'Esc')}
      </div>
      <div id="guide"><span>${keycap('WASD')}${tr(' Движение')}</span><span>${keycap(tr('ЛКМ'))}${tr(' Удар')}</span><span>${keycap(tr('ПКМ'))}${tr(' Приём')}</span><span>${keycap(tr('Пробел'))}${tr(' Рывок')}</span><span>${keycap('J')}${tr(' Автоприцел')}</span>${h.vow==='mage'?'<span>'+keycap('T')+tr(' Звезда')+'</span>':'<span>'+keycap('F')+tr(' Колокол')+'</span>'}</div>
      <div id="context"></div><div id="link-tip" hidden></div>
      <div id="interact" hidden><button data-act="skill:interact">${touchMode?icon('seal',21):keycap('F')}<span></span></button></div>
    `;
    this.insets=null;this.app.input.touch.repaint();
  }
  cooldown(k,left,total,qty=undefined) {
    const box=el('key-'+k);
    if(!box)return;
    const use=left>.02;
    box.classList.toggle('cooling',use);
    box.querySelector('.cover').style.transform='scaleY('+clamp(left/total)+')';
    const txt=box.querySelector('strong');
    const s=use&&k!=='attack'&&k!=='ring'?(left>=1?Math.ceil(left):decimal(left)):qty??'';
    if(txt.textContent!==String(s))txt.textContent=s;
    txt.classList.toggle('qty',qty!==undefined&&!use);
  }
  draw(g,T) {
    const ctx=this.ctx,h=g.hero,s=g.stats,a=this.app;
    ctx.clearRect(0,0,this.w,this.h);
    const visible=g.started&&!a.photo;
    el('hud').hidden=!visible;
    if(!visible)return;
    if(this.cache!==[g.stage,hasEcho(g),h.duels.length,!!g.duel,g.stats.harmony,h.equip.weapon.stamp,h.companion,h.vow,h.element,g.weapon,h.reserve?.id,a.settings.audio].join('|'))this.create(g);
    bar('hpBar',h.hp/s.maxHp);bar('shieldBar',(h.hp+h.shield)/s.maxHp);bar('xpBar',h.xp/needed(h.level));
    bar('resBar',h.resonance/100);label('levelNumber',h.level);
    label('hp',Math.ceil(h.hp)+' / '+s.maxHp);
    label('coins',h.gold);label('resValue',tr('Звон ')+Math.floor(h.resonance)+'%');label('bubble',h.shield>0?tr('Щит ')+Math.round(h.shield):'');
    el('life').classList.toggle('critical',h.hp<s.maxHp*.29);
    el('level').title=tr('Уровень ')+h.level+' • '+h.xp+' / '+needed(h.level)+tr(' опыта • Снаряжение [I]');
    label('objective',task(g));
    const goal=g.room.goal;
    let mission=g.clear?'':goal==='seal'?tr('Якоря  ')+g.counts.anchors+' / 3':goal==='chime'?tr('Сила круга  ')+Math.floor(100*g.chime)+'%':goal==='hunt'?tr('Отряд  ')+(g.wave+1)+' / 3':goal==='chase'?tr('Вожаки  ')+g.counts.elites+' / 2':'';
    if(g.room.ordeal&&!g.clear&&g.trial?.status!=='active'){
      const n=g.foes.filter(e=>e.crucible&&!e.dead).length;
      mission+=(mission?' · ':'')+(n?tr('Мастеров ')+n:tr('Проба огнём'));
    }
    if(g.tide&&!g.clear){
      if(goal==='lights')mission=tr('Огни ')+g.tide.next+' / 3';
      if(goal==='brine')mission=tr('Волна ')+(g.wave+1)+' / 3';
      if(goal==='ferry')mission=tr('Переправа ')+Math.floor(100*g.tide.boat.progress)+'%';
      if(goal==='boss')mission=tr('Лодки ')+g.tide.convoy.length+' / 2'+(g.tide.convoy.length?tr(' • E для залпа'):'');
      if(g.boss?.cast?.surge)mission=tr('До волны ')+decimal(g.boss.cast.left)+tr(' с');
    }
    if(g.sky&&!g.clear){
      const {lock,next,twin,saved}=g.sky;
      if(goal==='hands')mission=tr('Волна ')+(g.wave+1)+tr(' / 3 · U призовёт эхо');
      if(goal==='twins')mission=twin?tr('До возрождения ')+decimal(twin.left)+tr(' с'):tr('Близнецы ')+next+' / 2';
      if(goal==='comets')mission=tr('Звёзды ')+next+tr(' / 3 · Ловит и эхо');
      if(goal==='boss')mission=lock?tr('До удара ')+decimal(lock.left)+tr(' с'):tr('Минут возвращено ')+saved+' / 2';
    }
    if(g.duel)mission=tr('До конца поединка · ')+Math.ceil(g.duel.remaining)+tr(' с');
    if(h.duels.length){
      label('ready-boar',h.brand?' ✦':'');
      label('ready-owl',h.glass?' '+Math.ceil(h.glass.left)+tr(' с'):'');
      label('ready-kite',h.plumes?' ×'+h.plumes:'');
    }
    label('mission',mission);
    if(s.harmony==='bellbell')label('duetCount',h.smallPeal+' / 3');
    if(g.trial?.status==='active')label('mission',tr('Ключи ')+g.trial.found+' / 2  ·  '+Math.ceil(g.trial.left)+tr(' с'));
    if(h.companion)label('bondLabel',tr(familiars[h.companion].name)+' · '+h.friends[h.companion]+(g.clear&&Object.keys(h.friends).length>1?tr('   Y • Сменить'):''));
    const boss=g.boss||(g.duel&&g.foes[0]);
    el('boss').classList.toggle('guarding',!!g.duel?.guard||!!g.sky?.lock);
    el('boss').classList.toggle('duelist',!!g.duel);
    el('boss').hidden=!boss;
    if(boss){
      label('bossTitle',g.sky?.lock?tr('Часы замерли · ')+decimal(g.sky.lock.left)+tr(' с'):g.duel?.guard?tr('Защита · ')+decimal(g.duel.guard)+tr(' с'):tr(enemies[boss.type].name));
      bar('bossHp',boss.hp/boss.maxHp);
    }
    if(hasEcho(g)){
      const seconds=secondsStored(g),left=g.tape?.cool||0;
      this.cooldown('echo',left,echoCooldown,g.clear?'':Math.floor(seconds+.05)+tr('с'));
      el('key-echo').classList.toggle('primed',!left&&seconds>=.6&&!!g.sky?.lock);
      el('key-echo').classList.toggle('empty',g.clear||seconds<.6);
    }
    this.cooldown('attack',h.attackCd,s.interval);
    this.cooldown('tech',h.techCd,s.techTime);
    if(h.vow==='mage'){
      const n=h.stars.length,ready=n===3&&h.element&&h.spellCd<=0;
      bar('mpBar',h.mana/maxMana(h));label('mp',tr('Мана ')+Math.floor(h.mana)+' / '+maxMana(h));
      this.cooldown('star',h.starCd,STAR_COOLDOWN,n);
      el('key-star').classList.toggle('empty',h.mana<STAR_COST||g.clear);
      el('key-spell')?.classList.toggle('primed',!!ready);
      const constellation=el('constellation');
      constellation.hidden=g.clear;
      for(let j=0;j<3;j++)constellation.children[j].classList.toggle('lit',j<n);
      label('starTip',n===3&&h.element?tr('Q • Сверхновая'):h.mana<STAR_COST?tr('Удары восполняют ману'):n===0?tr('T • Звезда за 32 маны'):n===1?tr('Шаг в сторону и T • Нить'):n===2?tr('T • Замкнуть созвездие'):tr('Созвездие замкнуто'));
    }
    if(h.answer){
      const left=decimal(h.answer.left);
      el('link-tip').hidden=false;el('key-attack').classList.add('primed');
      label('link-tip',tr('ЛКМ / J • ')+tr(answerNames[g.weapon])+(h.comboReady>0?tr(' и связка'):'')+' • '+left+tr(' с'));
      if(h.reserve)this.cooldown('switch',h.switchCd,1.17);
    }else if(h.reserve){
      this.cooldown('switch',h.switchCd,1.17);
      const armed=h.comboReady>0,open=h.linkWindow>0&&g.weapon!==h.reserve.gear&&!g.clear;
      el('key-switch').classList.toggle('primed',open);
      el('key-attack').classList.toggle('primed',armed);
      el('link-tip').hidden=!armed&&!open;
      if(armed||open)label('link-tip',armed?tr('Удар • ')+tr(linkAction[g.weapon]):tr('V • Связка с оружием ')+quote(tr(weapons[h.reserve.gear].name)));
    }else{
      const lesson=this.tips&&!g.stage&&!g.clear&&!h.evades&&h.charges>0&&h.invul<=0&&g.time<20&&
        g.foes.some(e=>e.type==='brute'&&e.cast?.kind==='cone');
      el('link-tip').hidden=!lesson;el('key-attack').classList.remove('primed');
      if(lesson)label('link-tip',tr('Пробел перед ударом • затем ЛКМ или J в ответ'));
    }
    this.cooldown('roll',h.charges===0?h.dashCd:0,s.dashTime,h.charges);
    this.cooldown('spell',h.spellCd,s.spellTime);
    this.cooldown('ring',100-h.resonance,100);
    this.cooldown('potion',h.potionCd,1.38,h.potions);
    el('key-potion').classList.toggle('empty',h.potions===0);
    el('key-ring').classList.toggle('charged',h.resonance>=100);
    el('guide').hidden=!(g.stage===0&&!g.clear&&g.time<20&&this.tips);
    const next=g.nearby(),action=el('interact');
    action.hidden=!next;
    if(touchMode){
      if(!this.insets){
        const css=getComputedStyle(document.body);
        this.insets=Object.fromEntries(['l','r','t','b'].map(k=>[k,parseFloat(css.getPropertyValue('--safe-'+k))||0]));
      }
      // Don't put travel under a finger finishing the last combo.
      el('next').hidden=!g.clear||g.time-g.clearAt<.35;
      // The travel button already rings the bell / opens the gate from anywhere.
      if(next?.kind==='exit')action.hidden=true;
      el('touch-hint').hidden=el('guide').hidden||g.time>9||!!next;
    }
    if(next){
      const text=action.querySelector('span');
      if(text.textContent!==tr(next.label))text.textContent=tr(next.label);
      text.style.color=next.kind==='loot'?rarity[next.target.item.tier].color:'';
    }
    if(g.modal||a.overlay)return;
    this.drawLabels(g,T,next);
    if(this.mapHeld)drawChart(ctx,g,this.w,this.h);
  }
  tag(x,y,text,color='#ffe6ac',size=15,box=true,bold=false){
    const ctx=this.ctx;
    ctx.font=(bold?'700 ':'500 ')+size+'px Alegreya, sans-serif';
    ctx.textAlign='center';ctx.textBaseline='middle';
    if(box){
      const w=ctx.measureText(text).width;
      ctx.fillStyle='#090710c7';ctx.fillRect(x-w/2-7,y-size*.724,w+14,size*1.421);
      ctx.fillStyle=color+'63';ctx.fillRect(x-w/2-7,y+size*.688,w+14,1);
    }else{
      ctx.lineWidth=3.2;ctx.strokeStyle='#100d16b9';ctx.strokeText(text,x,y);
    }
    ctx.fillStyle=color;ctx.fillText(text,x,y);
  }
  drawLabels(g,T,near) {
    const v=this.app.stage,ctx=this.ctx;
    const project=(p,y)=>v.project(p.x,p.z,y);
    const nearPlate=(p,sz=86)=>{
      // Edge arrows take over when the target has left the viewport.
      const q=project(p,1.67);
      if(q.x<-1||q.x>this.w+1||q.y<0||q.y>this.h)return null;
      q.x=clamp(q.x,sz,this.w-sz);
      return q;
    };
    if(g.tide&&!g.clear){
      const h=g.hero,b=g.tide.boat,safe=g.boss?.cast;
      for(const p of g.tide.lanterns)if(p.charge<1){
        const {x,y}=project(p,2.207);
        this.edge(p,0x78eaff,true);
        this.tag(x,y,dist(h,p)<lampReach?tr('Маяк ')+Math.floor(p.charge*100)+'%':tr('Маяк'),'#8feeff',14);
      }
      if(b&&b.progress<1){
        this.edge(b,0x78eaff,true);
        const {x,y}=project(b,2.009);
        if(dist(h,b)>ferryReach)this.tag(x,y,tr('К лодке'),'#8feeff',15);
      }
      if(safe?.surge){
        this.edge(safe,0x65ffbd,true);
        const {x,y}=project(safe,2.208),inLight=dist(h,safe)<safe.inner-h.r*.51;
        this.tag(x,y,safe.skiff?(inLight?tr('Защищайте лодку'):tr('К лодке!')):inLight?tr('Под защитой'):tr('Укрытие'),'#74ffc3',17,true,true);
      }
    }
    if(g.sky&&!g.clear){
      const {lock:p,star,twin}=g.sky;
      if(p){
        const moon=nearPlate(p.moon),sun=nearPlate(p.sun);
        const here=dist(g.hero,p.moon)<plateRadius;
        if(!p.lunar&&!p.imprinted)this.edge(p.moon,0x79ffe8,true);
        else if(!p.solar)this.edge(p.sun,0xffc665,true);
        if(moon)this.tag(moon.x,moon.y,p.lunar?tr('Луна горит'):p.imprinted?tr('Эхо идёт'):here?tr('U • затем к солнцу'):tr('Луна • войти и U'),'#87fff3',16,true,true);
        if(sun)this.tag(sun.x,sun.y,p.solar?tr('Под защитой'):tr('Солнце • войти'),'#ffdf89',16,true,true);
      }
      if(star){
        this.edge(star,0x70fff1,true);
        const a=nearPlate(star);
        if(a)this.tag(a.x,a.y,star.left>0?tr('Звезда · ')+decimal(star.left)+tr(' с'):tr('Поймайте звезду'),'#9cfff7',15);
      }
      if(twin){
        const other=g.foes.find(e=>e.twin&&!e.dead);
        if(other)this.edge(other,0xffc464,true);
      }
    }
    const t=!g.duel&&g.trial;
    if(t&&['active','ready'].includes(t.status)){
      const cage=project(t,2.67);
      if(t.status==='ready'||t.found===2){
        this.edge(t,0x77ffd6,true);
        if(!near||near.kind!=='rescue')this.tag(cage.x,cage.y,t.status==='ready'?tr('Клетка · Вылазка'):tr('Сюда с ключами'),'#8affdf',15);
      }
      for(const k of t.keys){
        const key=project(k,1.692);
        this.tag(key.x,key.y,tr('Ключ'),'#ffe477',15);this.edge(k,0xffdf74,true);
      }
    }
    const projected=this.dropBoxes=[];
    for(const enemy of g.foes){
      if(enemy.dead||enemy.boss||enemy.champion||enemy.born>.365)continue;
      const {x,y}=project(enemy,enemy.scale*(enemy.type==='hound'||enemy.type==='spore'?1.547:enemy.type==='brute'?2.496:2.085)+.096);
      if(x<-30||x>this.w+30||y<4||y>this.h)continue;
      const selected=enemy.id===this.app.input.hover;
      if(selected||enemy.hp<enemy.maxHp||enemy.elite||enemy.stationary||enemy.cast){
        const w=enemy.elite?62:enemy.stationary?54:38;
        const c=enemy.elite?'#ffbd5c':enemy.stationary?'#d995ff':'#ec5d4c';
        ctx.fillStyle='#0c0a0ee3';ctx.fillRect(x-w*.5-1,y-1,w+2,5);
        ctx.fillStyle=c;ctx.fillRect(x-w*.5,y,clamp(enemy.hp/enemy.maxHp)*w,3);
        if(selected)this.tag(x,y-13,tr(enemies[enemy.type].name),'#ffe5a4',14,true,true);
        else if(enemy.elite)this.tag(x,y-11,enemy.twin?tr(enemies[enemy.type].name):tr(eliteNames[enemy.elite]),c,13,false,true);
      }
    }
    const headroom=project(g.hero,2.147),boots=project(g.hero,0);
    if(!g.duel)for(const d of g.drops){
      const gap=dist(g.hero,d);
      if(!g.clear&&gap>3.58&&d.item.tier<2)continue;
      const p=project(d,.918),bold=near?.target===d;
      if(p.x<-20||p.x>this.w+20||p.y<-15||p.y>this.h+28)continue;
      ctx.font=(bold?'700 ':'500 ')+'14px Alegreya, sans-serif';
      const w=ctx.measureText(tr(d.item.name)).width+14;
      const x=clamp(p.x,12+w/2+(this.insets?.l||0),this.w-12-w/2-(this.insets?.r||0));
      const y=clamp(p.y,20,this.h-26);
      const coversHero=yy=>Math.abs(x-boots.x)<w*.5+v.ppm*.6&&yy>headroom.y-13&&yy<boots.y+11;
      const overlaps=yy=>coversHero(yy)||projected.some(q=>Math.abs(q.y-yy)<22&&Math.abs(q.x-x)<(w+q.w)*.5+5);
      let yy=y;
      while(overlaps(yy)&&yy>41)yy-=22;
      if(overlaps(yy)){
        yy=y+22;
        while(overlaps(yy))yy+=22;
      }
      this.tag(x,yy,tr(d.item.name),rarity[d.item.tier].color,14,true,bold);
      projected.push({x,y:yy,w,id:d.id});
    }
    for(const f of g.effects){
      if(f.kind!=='text')continue;
      const {x,y}=project(f,f.up);
      const k=1-f.life/f.duration;
      ctx.globalAlpha=clamp(f.life*4.162);
      this.tag(x+Math.sin(f.id*2.437)*k*35,y-k*53,tr(f.text),'#'+f.color.toString(16).padStart(6,'0'),f.crit?23:17,false,true);
    }
    ctx.globalAlpha=1;
    const target=g.stage?g.room.exit:g.room.bell;
    if(g.clear){
      const walk=this.app.input.walk;
      if(walk){
        const p=project(walk,.089);
        ctx.beginPath();ctx.strokeStyle='#ffd180';ctx.lineWidth=2;
        ctx.ellipse(p.x,p.y,12,6,0,0,TAU);ctx.stroke();
      }
      const {x,y}=project(target,g.stage?1.721:2.53);
      let labelY=y+Math.sin(T*2)*3;
      if(touchMode){
        while(projected.some(q=>Math.abs(q.x-x)<q.w/2+38&&Math.abs(q.y-labelY)<24))labelY-=24;
      }
      this.tag(x,labelY,g.stage?tr('Врата'):tr('Колокол'),'#ffdb89',16,true,true);
      this.edge(target,0xffcf6a,true);
      if(this.mapHeld||g.time-g.clearAt>2)for(const d of g.drops)this.edge(d,parseInt(rarity[d.item.tier].color.slice(1),16),false);
    }else{
      if(g.room.shrine&&!g.blessing){
        const {x,y}=project(g.room.shrine,2.48);
        if(dist(g.room.shrine,g.hero)<5.5)this.tag(x,y,tr('Кровная клятва'),'#ff9b8b',14);
      }
      for(const e of g.foes){
        if(!e.dead&&(e.boss||e.stationary||e.elite||g.foes.length<=5||e.cast))this.edge(e,e.stationary?0xcba2fb:0xff735a,!!e.boss);
      }
    }
  }
  edge(p,color,large){
    const v=this.app.stage,{x,y}=v.project(p.x,p.z,.86);
    const w=this.w,h=this.h,dx=x-w/2,dy=y-h/2;
    const inset=this.insets;
    const side=inset?(dx<0?inset.l:inset.r):0,end=inset?(dy<0?inset.t:inset.b):0;
    if(y>19+end&&x>20+side&&x<w-20-side&&y<h-23-end)return;
    const pad=inset?Math.min(h*.235,dy<0?117:115):49;
    const t=Math.min((w/2-34-side)/Math.abs(dx),(h/2-pad-end)/Math.abs(dy)),ctx=this.ctx;
    ctx.save();
    ctx.translate(w/2+dx*t,h/2+dy*t);
    ctx.rotate(Math.atan2(dy,dx));ctx.scale(large?1.23:.84,large?1.23:.84);
    ctx.beginPath();ctx.moveTo(8,0);ctx.lineTo(-7,-6);ctx.lineTo(-4,0);ctx.lineTo(-7,6);ctx.closePath();
    ctx.fillStyle='#'+color.toString(16).padStart(6,'0');ctx.strokeStyle='#160e12';ctx.lineWidth=2;ctx.stroke();ctx.fill();
    ctx.restore();
  }
}
