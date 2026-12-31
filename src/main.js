import {tr,language,useLanguage} from './locale/index.js';
import {challenge,enterCourt} from './game/court.js';
import {maskKeys} from './game/masks.js';
import {Stage} from './art/stage.js';
import {Run,VERSION} from './game/run.js';
import {keys,readState,writeProgress,readPreferences,emptyBook,mergeBooks,recordProgress,pack,unpack} from './game/storage.js';
import {elements,vows,uniques} from './game/catalog.js';
import {askRescue,beginRescue,birdNames,cyclePet} from './game/flock.js';
import {Input} from './ui/input.js';
import {Hud,el} from './ui/hud.js';
import {engrave,gild,pledge,stampList,markedItem} from './game/enamel.js';
import {landing,modalFor} from './ui/menu.js';
import {Sound} from './audio.js';
import {clamp} from './math.js';

const {prefs,journey:saveKey,book}=keys();
const seed=()=>Math.floor(Math.random()*0xffffffff);
class App {
  constructor(){
    this.settings={audio:true,music:.47,fx:.53,quality:true,weather:true,bright:false,shake:true,numbers:true,assist:false,zoom:1};
    this.profile=emptyBook();
    try{readPreferences(localStorage,this.settings);}catch{}
    this.vow='pilgrim';this.danger=0;this.worldNumber='';
    this.storage=true;this.resume=null;
    try{
      const previous=readState(localStorage);
      this.resume=previous.game;
      this.profile=previous.profile;
      if(previous.version<VERSION){
        // Preserve the earlier version's original keys for rollback.
        writeProgress(localStorage,this.profile,this.resume);
        this.migrated=previous.version;
      }
    }catch{this.storage=false;}
    this.stage=new Stage(el('field'));
    this.stage.settings=this.settings;
    this.stage.quality=Number(this.settings.quality);this.stage.resize();
    this.sound=new Sound(this.settings);
    this.ui=new Hud(this);
    this.input=new Input(el('field'),this);
    this.photo=false;this.overlay='';this.stack=[];
    this.tick=0;this.acc=0;this.prev=performance.now();
    this.holdTime=0;this.savedAt=0;
    this.home();
    if(!this.storage)this.toast(tr('Хранилище недоступно • сохраняйте поход в файл через Esc'),6000);
    else if(this.migrated)this.toast(tr('Перенесена летопись из 1.')+(this.migrated-1)+tr(' • старые данные сохранены'),4400);
    window.addEventListener('resize',()=>{this.input.touch.cancel();this.queueResize();});
    window.addEventListener('blur',()=>this.unfocus());
    document.addEventListener('visibilitychange',()=>{
      if(document.hidden)this.unfocus();
      this.sound.suspend(document.hidden);
    });
    window.addEventListener('pagehide',()=>{this.input.touch.cancel();this.save();});
    el('field').addEventListener('webglcontextlost',e=>{
      e.preventDefault();this.contextLost=true;this.unfocus();
      this.stage.releaseGpu();
      this.toast(tr('Графический контекст потерян. Ждём восстановления…'),12000);
    });
    el('field').addEventListener('webglcontextrestored',()=>{
      this.contextLost=false;this.queueResize();
      this.toast(tr('Графика восстановлена'));
    });
    el('ui').addEventListener('click',e=>{
      const b=e.target.closest('[data-act]');
      if(!b||b.disabled)return;
      if(this.run.started)this.sound.unlock();
      if(e.detail>0)b.blur();
      this.handle(b.dataset.act);
    });
    el('ui').addEventListener('input',e=>{
      if(e.target.id==='worldNumber'){
        const raw=e.target.value.replace(/[^0-9]/g,'').slice(0,10);
        this.worldNumber=raw?String(Math.min(Number(raw),0xffffffff)):'';
        e.target.value=this.worldNumber;return;
      }
      const key=e.target.dataset.setting;
      if(!key)return;
      this.settings[key]=Number(e.target.value)/100;
      e.target.nextElementSibling.textContent=e.target.value+'%';
      this.sound.sync();this.write(prefs,JSON.stringify(this.settings));
    });
    document.addEventListener('fullscreenchange',()=>this.input.reset());
    // Optional read-only telemetry for entry-point testing and device diagnostics.
    if(new URLSearchParams(location.search).get('inspect')==='1'){
      Object.defineProperty(window,'inspectMednoyar',{value:()=>({
        run:JSON.parse(this.run.snapshot()).data,
        focus:this.stage.focus.toArray(),scale:this.stage.ppm,screen:[innerWidth,innerHeight],
        frames:this.frameCounter||0,draws:this.stage.renderer.info.render.calls,
        triangles:this.stage.renderer.info.render.triangles,
        activeMusic:this.sound.active,player:this.sound.tracks[this.sound.active]?.currentTime||0,
        audio:this.sound.ctx?.state||'idle'
      })});
    }
    this.frame=this.frame.bind(this);
    this.frame(performance.now());
    el('loading').hidden=true;
  }
  commit(game){
    if(!this.storage)return false;
    try{writeProgress(localStorage,this.profile,game);return true;}
    catch{
      this.storage=false;
      this.toast(tr('Не удалось сохранить поход • Esc → Сохранить в файл'),5300);return false;
    }
  }
  write(key,value){
    if(!this.storage&&key!==prefs)return false;
    try{
      if(value===null)localStorage.removeItem(key);
      else localStorage.setItem(key,value);
      return true;
    }catch{
      if(this.storage)this.toast(tr('Не удалось сохранить поход в этом браузере'));
      this.storage=false;return false;
    }
  }
  exportRun(){
    const blob=new Blob([pack(this.profile,this.run.started?this.run:this.resume)],{type:'application/json'});
    const url=URL.createObjectURL(blob);
    const link=document.createElement('a');
    link.href=url;link.download='Mednoyar-'+new Date().toISOString().slice(0,10)+'.json';
    link.hidden=true;document.body.append(link);
    link.click();setTimeout(()=>{link.remove();URL.revokeObjectURL(url);},5000);
  }
  importRun(){
    if(this.run.started)return;
    // Native pickers in embedded browsers need a connected file input.
    // A new selection may be the very same file after cancelling the preview.
    const input=el('journey-file');input.value='';this.pending=null;
    input.onchange=async()=>{
      try{
        const file=input.files?.[0];input.value='';
        if(!file||this.run.started||this.overlay!=='chronicle')return;
        if(file.size>1600000)throw new Error();
        const next=unpack(await file.text());
        if(this.run.started||this.overlay!=='chronicle')return;
        this.pending=next;this.panel('transfer');
      }catch{
        this.pending=null;
        if(!this.run.started&&this.overlay==='chronicle')this.panel('badfile');
      }
    };
    input.click();
  }
  acceptImport(){
    if(this.run.started||!this.pending||this.overlay!=='transfer')return;
    const next=this.pending;
    this.profile=mergeBooks(this.profile,next.profile);
    if(next.game)this.resume=next.game;
    this.commit(this.resume);this.pending=null;
    this.home();this.toast(this.storage?tr('Летопись перенесена'):tr('Перенесено только на эту сессию'),3800);
  }
  save(){
    const g=this.run;
    if(!g?.started)return;
    const p=this.profile;
    recordProgress(p,g);
    this.commit(g);
    this.savedAt=g.time;
  }
  home(){
    this.run=new Run();this.run.events=[];
    this.overlay='';this.stack=[];this.photo=false;this.holdTime=0;
    this.input.reset(true);this.ui.cache=null;this.ui.mapHeld=false;
    el('hud').replaceChildren();
    el('toasts').textContent='';
    this.redraw();
  }
  start(forceSeed){
    this.sound.unlock();
    if(this.input.touch.enabled)el('toasts').textContent='';
    const loaded=forceSeed==null&&this.resume;
    const memory=forceSeed!=null?this.run.hero.memory:
      this.profile.wins>0&&this.profile.found.includes(this.profile.memory)?this.profile.memory:null;
    const number=this.worldNumber?Number(this.worldNumber):seed();
    this.run=loaded||new Run({seed:forceSeed??number,vow:this.vow,memory,assist:forceSeed!=null?this.run.assist:this.settings.assist&&!this.danger,danger:this.danger});
    this.run.numbers=this.settings.numbers;
    this.resume=null;
    this.run.begin();
    this.input.reset(true);this.ui.mapHeld=false;this.overlay='';this.stack=[];
    this.photo=false;this.holdTime=0;this.acc=0;
    this.ui.cache=null;this.redraw();this.save();
    this.events();this.sound.sync();
    if(!this.storage)this.toast(tr('Локальное сохранение недоступно'),5000);
  }
  redraw(){
    const g=this.run,modal=this.overlay||g.modal;
    const same=this.shown===modal;
    this.shown=modal;
    const page=el('landing'),box=el('modal');
    page.hidden=!!g.started||this.photo;
    this.stage.previewVow=this.resume?.hero.vow||this.vow;
    document.body.classList.toggle('gallery',modal==='character'||modal==='portrait'||modal==='court');
    this.lastPaint=0;
    page.innerHTML=g.started?'':landing(this);
    page.inert=!!modal;
    el('hud').inert=!!modal;
    box.hidden=!modal||this.photo;
    const scroll=same?box.scrollTop:0;
    box.innerHTML=modal?modalFor(this):'';
    if(this.input.touch.enabled)box.scrollTop=scroll;
    el('ui').classList.toggle('photo',this.photo);
    el('ui').classList.toggle('summit',modal==='win');
    document.body.classList.toggle('playing',g.started&&!modal&&!this.photo);
    if(modal){this.input.reset();this.ui.mapHeld=false;}
  }
  panel(name){
    this.stack.push(this.overlay);this.overlay=name;this.redraw();
  }
  openForge(){
    const g=this.run;
    if(!g.started||g.over||!g.clear||this.overlay||!['','bag','map'].includes(g.modal))return;
    this.forgeParent=g.modal;
    const slot=g.modal==='bag'?['chest','reserve'].find(k=>markedItem(g.hero,k)?.id===this.focusItem):null;
    this.forgeSlot=slot||'weapon';this.stamp=null;
    g.modal='engrave';this.sound.play('bag');this.redraw();
  }
  openBag(){
    const g=this.run;
    if(!g.started||g.over)return;
    this.focusItem=g.hero.equip.weapon.id;
    this.bagParent=g.modal;
    this.bagOverlay=this.overlay;
    this.overlay='';g.modal='bag';
    this.sound.play('bag');this.redraw();
  }
  back(){
    const g=this.run;
    this.input.reset();
    if(this.photo){this.togglePhoto();return;}
    if(this.overlay){
      this.overlay=this.stack.pop()||'';
    }else if(g.modal==='engrave'){
      g.modal=this.forgeParent||'';
    }else if(g.modal==='bag'){
      g.modal=this.bagParent||'';this.overlay=this.bagOverlay||'';
    }else if(g.modal==='court'||g.modal==='verdict'){
      g.modal='map';
    }else if(g.modal==='rescue'){
      g.modal=g.trial?.back||'';
    }else if(['loot','shrine','element','map','crossing'].includes(g.modal)){
      g.modal='';g.inspect=null;
    }else if(!g.modal){
      this.panel(g.started?'pause':'settings');this.save();return;
    }else return;
    this.redraw();this.save();
  }
  unfocus(){
    this.input.reset(true);this.ui.mapHeld=false;
    if(this.run.started&&!this.overlay&&!this.run.modal&&!this.photo)this.panel('pause');
    this.save();
  }
  togglePhoto(){
    this.photo=!this.photo;this.input.reset();this.redraw();
  }
  toggleSound(){
    this.settings.audio=!this.settings.audio;
    this.sound.unlock();this.sound.sync();
    this.write(prefs,JSON.stringify(this.settings));this.redraw();
    this.toast(this.settings.audio?tr('Звук включён'):tr('Звук выключен'));
  }
  setZoom(v){
    this.settings.zoom=clamp(v,.815,1.42);
    this.write(prefs,JSON.stringify(this.settings));
  }
  goToExit(){
    if(!this.run.clear)return;
    this.run.gateway();this.events();this.redraw();
  }
  shortcut(code){
    const mode=this.overlay||this.run.modal;
    if(mode==='portrait'){
      if(code==='ArrowLeft'||code==='KeyA')this.handle('turn:left');
      if(code==='ArrowRight'||code==='KeyD')this.handle('turn:right');
      if(code==='KeyI'||code==='KeyB')this.back();
      return;
    }
    const digit=/^(Digit|Numpad)[1-4]$/.test(code)?Number(code.at(-1))-1:null;
    if(mode==='map'&&code==='KeyO')this.handle('court');
    else if(mode==='verdict'&&code==='Enter')this.back();
    else if(mode==='engrave'&&digit!==null)this.handle('stamp:'+stampList[digit]);
    else if(code==='KeyN'){
      if(mode==='engrave')this.back();else this.openForge();
    }else if(digit!==null&&(digit<3||mode==='loot')){
      const g=this.run;
      const action={court:'duel:'+maskKeys[digit],crossing:['ending','descend','ascend'][digit],rescue:'free:'+birdNames[digit],element:'element:'+Object.keys(elements)[digit],talent:'talent:'+g.choices[digit],map:'route:'+digit,loot:'take:'+['equip','bag','smelt','reserve'][digit]}[mode];
      if(action)this.handle(action);
    }else if(code==='KeyI'||code==='KeyB'){
      if(mode==='bag')this.back();else if(mode==='map'||mode==='pause')this.openBag();
    }else if(code==='KeyC'&&mode==='help')this.back();
    else if(code==='Enter'&&mode==='revive')this.handle('revive');
  }
  toast(message,duration=2150){
    const box=el('toasts');
    box.textContent=message;
    clearTimeout(this.expire);this.expire=setTimeout(()=>box.textContent='',duration);
  }
  handle(action){
    const [name,arg]=action.split(':');
    const g=this.run,s=this.settings;
    switch(name){
      case 'language':{
        if(arg===language)return;
        const keyboard=document.activeElement?.matches('.languages button');
        useLanguage(arg);
        el('toasts').textContent='';
        this.ui.cache=null;
        this.redraw();
        this.ui.draw(g,this.tick);
        if(keyboard)document.querySelector((this.overlay?'#modal':'#landing')+' [data-act="language:'+language+'"]')?.focus({preventScroll:true});
        return;
      }
      case 'play':this.start();return;
      case 'next':if(!g.modal&&!this.overlay)this.goToExit();return;
      case 'photo':if(this.overlay==='pause'||!this.overlay&&g.modal==='win')this.togglePhoto();return;
      case 'export':this.exportRun();return;
      case 'import':this.importRun();return;
      case 'adopt':this.acceptImport();return;
      case 'back':this.back();return;
      case 'audio':this.toggleSound();return;
      case 'chronicle':this.shelf='all';this.panel(name);return;
      case 'shelf':
        if(this.overlay!=='chronicle'||!['all','found','city','river','spire'].includes(arg))return;
        this.shelf=arg;this.redraw();return;
      case 'pause':case 'settings':case 'help':case 'character':case 'restart':
        this.panel(name);return;
      case 'fullscreen':
        try{
          const result=document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen();
          result?.catch(()=>this.toast(tr('Полный экран недоступен')));
        }catch{this.toast(tr('Полный экран недоступен'));}
        return;
      case 'skill':if(!g.modal&&!this.overlay)this.input.queue[arg]=true;return;
      case 'bag':this.openBag();return;
      case 'portrait':
        if(g.modal==='bag'){this.bearing=.17;this.panel('portrait');}
        return;
      case 'turn':if(this.overlay==='portrait')this.bearing+=(arg==='left'?-1:1)*Math.PI/4;return;
      case 'court':enterCourt(g);break;
      case 'duel':challenge(g,arg);break;
      case 'vow':if(vows[arg]?.unlock<=this.profile.voices)this.vow=arg;break;
      case 'memory':
        if(this.profile.wins>0&&uniques[arg]&&this.profile.found.includes(arg)){
          this.profile.memory=this.profile.memory===arg?null:arg;
          this.write(book,JSON.stringify(this.profile));
          this.sound.play('equip');
        }
        break;
      case 'danger':this.danger=clamp(this.danger+(arg==='less'?-1:1),0,this.profile.maxDanger);break;
      case 'toggle':
        if(arg==='audio'){this.toggleSound();return;}
        s[arg]=!s[arg];
        if(arg==='numbers')g.numbers=s.numbers;
        if(arg==='quality'){this.stage.quality=Number(s.quality);this.queueResize();}
        this.write(prefs,JSON.stringify(s));break;
      case 'zoom':this.setZoom(s.zoom+(arg==='out'?-.0625:.0625));break;
      case 'select':this.focusItem=arg;break;
      case 'offer':this.focusItem='offer';break;
      case 'item':
        if(g.bagAction(this.focusItem,arg)&&arg==='smelt')this.focusItem=g.hero.equip.weapon.id;
        break;
      case 'buy':{
        const slot=g.shop?.offer?.id;
        if(g.buy(arg)){
          if(arg==='gear')this.focusItem=slot;
          if(arg==='refresh')this.focusItem='offer';
        }
        break;
      }
      case 'take':g.take(arg);break;
      case 'element':g.attune(arg);break;
      case 'smith':this.openForge();return;
      case 'slot':this.forgeSlot=arg;this.stamp=null;break;
      case 'stamp':this.stamp=arg;break;
      case 'inscribe':if(engrave(g,this.forgeSlot,this.stamp))this.stamp=null;break;
      case 'gild':gild(g,this.forgeSlot);break;
      case 'pledge':pledge(g);break;
      case 'rescue':askRescue(g);break;
      case 'free':beginRescue(g,arg);break;
      case 'pet':cyclePet(g);break;
      case 'ending':g.cross(false);break;
      case 'descend':g.cross(true);break;
      case 'ascend':g.cross('spire');break;
      case 'route':g.travel(Number(arg));break;
      case 'talent':g.chooseTalent(arg);break;
      case 'reroll':g.rerollChoices();break;
      case 'bless':g.acceptShrine();break;
      case 'revive':g.revive();break;
      case 'yield':g.modal='lost';g.emit('lost');break;
      case 'repeat':this.vow=g.hero.vow;this.danger=g.danger;this.start(g.seed);return;
      case 'home':this.save();this.resume=null;this.home();return;
      case 'abandon':
        this.write(saveKey,null);this.resume=null;this.home();this.panel('character');return;
      case 'savequit':
        this.save();if(!this.storage)return;
        this.resume=Run.restore(g.snapshot());this.home();return;
      default:return;
    }
    this.events();this.redraw();this.save();
    if(this.input.touch.enabled&&(name==='select'||name==='offer')){
      document.querySelector('.inventory .inspect')?.scrollIntoView({block:'nearest'});
    }
    if(name==='memory'&&this.overlay==='chronicle'&&Object.hasOwn(uniques,arg)){
      document.querySelector('[data-act="memory:'+arg+'"]')?.scrollIntoView({block:'nearest'});
    }
  }
  events(){
    const g=this.run;
    let save=false;
    for(const {type,data} of g.takeEvents()){
      if(type==='save'){save=true;continue;}
      if(type==='room'){this.ui.cache=null;this.input.reset();this.acc=0;}
      if(type==='notice')this.toast(data.map(tr).join(''));
      else this.sound.play(type);
    }
    if(save)this.save();
    if(this.shown!==(this.overlay||g.modal))this.redraw();
  }
  queueResize(){
    // Resizing a canvas clears it. Keep the current image until we can draw
    // both layers in one frame, including on the slower title and pause loops.
    this.resizePending=true;
  }
  frame(now){
    if(this.contextLost){this.prev=now;requestAnimationFrame(this.frame);return;}
    if(this.resizePending){
      this.stage.resize();this.ui.resize();
      this.resizePending=false;this.lastPaint=0;
    }
    const dt=clamp((now-this.prev)*.001,0,.092);
    this.prev=now;
    const g=this.run;
    const busy=g.started&&!this.overlay&&!g.modal&&!this.photo;
    this.tick+=dt;
    if(busy){
      if(g.hitstop>0)g.hitstop=Math.max(0,g.hitstop-dt);
      else{
        this.acc=Math.min(this.acc+dt,.104);
        while(this.acc>=1/60&&!g.modal){
          this.acc-=1/60;g.step(1/60,this.input.take());
        }
      }
      this.events();
      if(g.time-this.savedAt>4.54)this.save();
    }
    this.sound.setTrack(g,this.overlay);this.sound.update(dt);
    const idle=!busy;
    if(!idle||!this.lastPaint||now-this.lastPaint>(this.overlay||g.modal&&g.modal!=='win'?76:33)){
      this.lastPaint=now;
      if(this.overlay==='character'||this.overlay==='portrait'||!this.overlay&&g.modal==='court')this.stage.portraits(g,this.tick,this.bearing);
      else this.stage.play(g,this.tick,dt);
      this.frameCounter=(this.frameCounter||0)+1;
      this.ui.draw(g,this.tick);
    }
    requestAnimationFrame(this.frame);
  }
}
try{useLanguage();new App();}
catch(e){
  console.error(e);
  el('loading').innerHTML=tr('Не удалось запустить Меднояр')+'<span>'+tr('Проверьте, доступен ли WebGL 2 в браузере.')+'</span>';
}
