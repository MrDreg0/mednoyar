import {tr} from '../locale/index.js';
import {echoPose} from '../game/echo.js';
import {DX,DZ,RX,RZ,TAU,TILT} from '../math.js';
import {rarity,districts} from '../game/catalog.js';

const colors={echo:'#75f8ef',moon:'#81ecfe',sun:'#ffcc6d',star:'#9affe9',light:'#65efff',ebb:'#9995e5',cage:'#85ebce',key:'#fff17a',you:'#aff6ff',enemy:'#ff7a66',chief:'#ffad5c',anchor:'#d59dfa',shrine:'#fb87ae',gate:'#ffd779',item:'#c8def2'};
const legend={echo:'Эхо',moon:'Луна',sun:'Солнце',star:'Звезда',light:'Свет',ebb:'Водоворот',cage:'Клетка',key:'Ключ',you:'Вы',enemy:'Враг',chief:'Вожак',anchor:'Якорь',shrine:'Алтарь',gate:'Врата',item:'Вещь'};

// Fit the full projected floor, including the far corners of a narrow hall.
export function chartBounds(room,width,height){
  const span=room.right-room.left,depth=room.front-room.back;
  const projectedWidth=Math.abs(RX)*span+Math.abs(RZ)*depth;
  const projectedHeight=(Math.abs(DX)*span+Math.abs(DZ)*depth)*TILT;
  const scale=Math.min(width/projectedWidth,height/projectedHeight);
  return {scale,midX:(room.left+room.right)/2,midZ:(room.front+room.back)/2};
}

export function drawChart(ctx,g,w,h){
  const r=g.room;
  const active=!g.clear&&w>900;
  const size=Math.min(w*(active?.416:.75),h*.86,735);
  const height=size*.75+26;
  ctx.save();
  ctx.translate(active?size*.54:w*.5,h*.5);
  // All lettering and marker stroke widths remain in screen pixels.
  const k=Math.min(1,size/490);
  const {scale,midX,midZ}=chartBounds(r,size-52*k,height-102*k);
  const top=-height*.5,base=height*.5;
  const pos=p=>{
    const x=p.x-midX,z=p.z-midZ;
    return [(RX*x+RZ*z)*scale,(DX*x+DZ*z)*scale*TILT];
  };
  const line=(x,y,x2,y2,c,width=1)=>{
    ctx.strokeStyle=c;ctx.lineWidth=width;
    ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x2,y2);ctx.stroke();
  };
  const diamond=(x,y,s,c,edge='#17101a')=>{
    ctx.beginPath();ctx.moveTo(x,y-s);ctx.lineTo(x+s*.82,y);ctx.lineTo(x,y+s);ctx.lineTo(x-s*.82,y);ctx.closePath();
    ctx.lineWidth=1.4;ctx.strokeStyle=edge;ctx.fillStyle=c;ctx.fill();ctx.stroke();
  };
  const circle=(x,y,s,c,edge='#1a0e16')=>{
    ctx.beginPath();ctx.arc(x,y,s,0,TAU);ctx.fillStyle=c;ctx.fill();
    ctx.lineWidth=1.3;ctx.strokeStyle=edge;ctx.stroke();
  };
  ctx.fillStyle=active?'#100c16d6':'#110e16ed';
  ctx.fillRect(-size/2,top,size,height);
  for(const [i,c] of [[0,'#bd9559'],[4,'#77553680']]){
    ctx.strokeStyle=c;ctx.lineWidth=1;
    ctx.strokeRect(-size/2+i,top+i,size-2*i,height-2*i);
  }
  for(const y of [top,base]){
    diamond(0,y,7,'#2b2224','#ac8046');
    diamond(0,y,2.8,'#ebbd77');
  }
  ctx.fillStyle='#ecd5ad';ctx.font='700 '+(22*k)+'px Cormorant, serif';
  ctx.textBaseline='middle';ctx.textAlign='center';ctx.fillText(tr(r.title),0,top+27*k);
  for(const direction of [-1,1]){
    const start=(ctx.measureText(tr(r.title)).width/2+12*k)*direction;
    line(start,top+27*k,direction*(size/2-34*k),top+27*k,'#b78d5070');
    diamond(direction*(size/2-34*k),top+27*k,4*k,'#cfac6b');
  }
  ctx.save();
  ctx.transform(RX*scale,DX*scale*TILT,RZ*scale,DZ*scale*TILT,0,0);
  ctx.translate(-midX,-midZ);
  const rw=r.right-r.left,rh=r.front-r.back;
  ctx.fillStyle='#493a3ceb';ctx.fillRect(r.left,r.back,rw,rh);
  for(let x=r.left+2;x<r.right;x+=2)line(x,r.back,x,r.front,'#a6908038',.042);
  for(let z=r.back+2;z<r.front;z+=2)line(r.left,z,r.right,z,'#a6908038',.042);
  for(const [padding,stroke] of [[0,'#d7b37c'],[.238,'#a9947f98']]){
    ctx.lineWidth=1.49/scale;ctx.strokeStyle=stroke;
    ctx.strokeRect(r.left+padding,r.back+padding,rw-2*padding,rh-2*padding);
  }
  if(r.bell||r.goal==='hands'||r.goal==='boss'){
    ctx.lineWidth=.077;
    for(const rad of [r.radius-.32,r.radius]){
      ctx.beginPath();ctx.arc(r.centre.x,r.centre.z,rad,0,TAU);
      ctx.strokeStyle='#c18e44ba';ctx.stroke();
    }
    if(r.goal==='chime'){
      ctx.lineWidth=.246;
      ctx.beginPath();ctx.arc(0,0,r.radius-.166,-TAU*.25,TAU*(g.chime-.25));
      ctx.strokeStyle='#ffe284';ctx.stroke();
    }
  }
  for(const b of r.blocks){
    ctx.fillStyle='#19141d';ctx.strokeStyle='#907457';ctx.lineWidth=.06;
    ctx.beginPath();ctx.arc(b.x,b.z,b.r,0,TAU);ctx.fill();ctx.stroke();
  }
  ctx.restore();
  const entries=new Set(['you']);
  const gate=g.stage?r.exit:r.bell;
  const [gateX,gateY]=pos(gate);
  diamond(gateX,gateY,10*k,g.clear?colors.gate:'#4f3c33',colors.gate);
  if(g.clear)circle(gateX,gateY,2.7*k,'#fff2b3','#9e502b');
  if(r.shrine&&!g.blessing&&!g.clear){
    entries.add('shrine');diamond(...pos(r.shrine),8.4*k,colors.shrine);
  }
  if(g.drops.length)entries.add('item');
  for(const d of g.drops)diamond(...pos(d),5.1*k,rarity[d.item.tier].color);
  if(g.trial&&['active','ready'].includes(g.trial.status)){
    entries.add('cage');diamond(...pos(g.trial),9*k,colors.cage);
    if(g.trial.keys.length)entries.add('key');
    for(const key of g.trial.keys)circle(...pos(key),6.32*k,colors.key);
  }
  if(g.tape?.actor){entries.add('echo');circle(...pos(echoPose(g.tape.actor)),6*k,colors.echo);}
  if(g.sky&&!g.clear){
    const {star,lock}=g.sky;
    if(star){entries.add('star');diamond(...pos(star),10*k,colors.star);}
    if(lock)for(const id of ['moon','sun']){entries.add(id);circle(...pos(lock[id]),9*k,colors[id]);}
  }
  if(g.tide&&!g.clear){
    const points=g.tide.lanterns.filter(p=>p.charge<1);
    if(g.tide.boat)points.push(g.tide.boat);
    if(g.boss?.cast?.surge)points.push(g.boss.cast);
    for(const p of points){entries.add('light');diamond(...pos(p),10*k,colors.light);}
    for(const p of g.tide.eddies){entries.add('ebb');circle(...pos(p),8*k,'#3e3c79',colors.ebb);}
  }
  for(const e of g.foes){
    if(e.dead)continue;
    const kind=e.stationary?'anchor':e.elite||e.boss?'chief':'enemy';
    entries.add(kind);
    const [x,y]=pos(e);
    if(e.stationary)diamond(x,y,8.5*k,colors.anchor);
    else circle(x,y,(e.boss?8.75:e.elite?6.3:4.2)*k,colors[kind]);
  }
  entries.add('gate');
  const hero=g.hero,[x,y]=pos(hero);
  ctx.save();ctx.translate(x,y);
  const dx=Math.sin(hero.facing),dz=Math.cos(hero.facing);
  ctx.rotate(Math.atan2((dx*DX+dz*DZ)*TILT,dx*RX+dz*RZ));
  ctx.scale(k,k);
  circle(0,0,9,'#1b3542cc','#8fd5e5');
  ctx.beginPath();ctx.moveTo(13,0);ctx.lineTo(-5,-5.4);ctx.lineTo(-2.8,0);ctx.lineTo(-5,5.4);ctx.closePath();
  ctx.strokeStyle='#13212a';ctx.lineWidth=2.3;ctx.stroke();ctx.fillStyle=colors.you;ctx.fill();
  ctx.restore();
  const labels=Object.keys(legend).filter(t=>entries.has(t));
  const desc=t=>t==='gate'&&!g.stage?tr('Колокол'):t==='chief'&&g.boss?tr('Смотритель'):tr(legend[t]);
  ctx.font='500 '+(15*k)+'px Alegreya, sans-serif';
  const widths=labels.map(key=>ctx.measureText(desc(key)).width+(labels.length>5?25:32)*k);
  const span=widths.reduce((a,b)=>a+b,0);
  const factor=Math.min(1,(size-40*k)/span);
  ctx.translate(0,base-26*k);ctx.scale(factor,factor);
  let left=-span*.5;
  ctx.textAlign='left';
  for(const [i,t] of labels.entries()){
    (['gate','shrine','anchor','item'].includes(t)?diamond:circle)(left+8*k,0,5.45*k,colors[t]);
    ctx.fillStyle='#ebdcc6';ctx.fillText(desc(t),left+19*k,0);
    left+=widths[i];
  }
  ctx.restore();
}

// A plan of the actual offered room, computed from its independent layout seed.
// Its proportions and solid obstacles give a useful preview for a ranged build.
export function floorPlan(r,index) {
  const {scale,midX,midZ}=chartBounds(r,221,95);
  const fixed=n=>Number(n.toFixed(2));
  const project=(x,z)=>[fixed(133+(RX*(x-midX)+RZ*(z-midZ))*scale),fixed(53+(DX*(x-midX)+DZ*(z-midZ))*scale*TILT)];
  const corner=(x,z)=>project(x,z).join(',');
  const {left:a,right:b,back:c,front:d}=r;
  const outline=[corner(a,c),corner(b,c),corner(b,d),corner(a,d)].join(' ');
  const straight=(x,z,u,v)=>'M'+corner(x,z)+'L'+corner(u,v);
  let grid='';
  for(let x=a+2.6;x<b;x+=2.6)grid+=straight(x,c,x,d);
  for(let z=c+2.6;z<d;z+=2.6)grid+=straight(a,z,b,z);
  const [x,z]=project(r.start.x,r.start.z),[gx,gz]=project(r.exit.x,r.exit.z);
  const ring=(x,z,rad,pattern='')=>'<ellipse cx="'+x+'" cy="'+z+'" rx="'+fixed(rad)+'" ry="'+fixed(rad*TILT)+'" '+pattern+'/>';
  const [ox,oz]=project(0,0);
  const pillar=m=>{
    const [x,y]=project(m.x,m.z),k=m.r*scale,up=Math.min(7,m.r*scale);
    if(r.shrine&&m.x===r.shrine.x&&m.z===r.shrine.z)
      return '<path transform="translate('+x+' '+y+')" fill="#d37b78" d="M0-6 3-2 0 2 -3-2Z"/>';
    return '<path d="M'+fixed(x-k)+' '+y+'v-'+fixed(up)+'h'+fixed(2*k)+'v'+fixed(up)+'q-'+fixed(k)+' '+fixed(.98*k)+' -'+fixed(k*2)+' 0" fill="#231c21" stroke-width=".64"/>'+ring(x,fixed(y-up),k,'fill="#674931" stroke-width=".75"');
  };
  const medallion=r.bell||r.goal==='hands'||r.goal==='boss'?ring(ox,oz,r.radius*scale,'stroke-width="1.2"')+ring(ox,oz,(r.radius-.47)*scale,'stroke-dasharray="2 3"'):'';
  const desc=tr(districts[r.act].name)+' · '+tr(r.title);
  return '<svg class="sketch" viewBox="0 0 266 110" role="img" aria-label="'+tr('План площадки ')+desc+'" xmlns="http://www.w3.org/2000/svg">'+
    '<defs><linearGradient id="floor'+index+'" x2="0" y2="1"><stop stop-color="currentColor" stop-opacity=".17"/><stop offset="1" stop-color="currentColor" stop-opacity=".03"/></linearGradient></defs>'+
    '<g fill="none" stroke="currentColor" stroke-linejoin="round"><polygon transform="translate(0 4)" points="'+outline+'" opacity=".47" stroke-width=".8"/>'+
    '<polygon points="'+outline+'" fill="url(#floor'+index+')" stroke-width="1.3"/>'+
    '<path d="'+grid+'" opacity=".24" stroke-width=".66"/>'+medallion+r.blocks.map(pillar).join('')+
    '<path transform="translate('+gx+' '+gz+')" d="M-6 3V-3L0-9 6-3V3L0 6Z" fill="#332018"/>'+
    '<path transform="translate('+gx+' '+gz+')" d="M-3 4V-2L0-5 3-2V4" fill="currentColor"/>'+
    '<g transform="translate('+x+' '+z+')"><ellipse rx="8" ry="4" opacity=".7"/><path fill="#d9f6ff" stroke="#322331" d="M0 0 -3-5 0-11 3-5Z"/></g>'+
    '</g></svg>';
}
