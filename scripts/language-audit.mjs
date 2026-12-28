// Optional test-only observer, installed before app startup. Check the text
// that actually reaches the DOM and both canvas text methods, including
// transient notices that disappear between Playwright assertions.
export function observeLanguage(){
  const errors=new Set(),seen=new Set(),counts={dom:0,attribute:0,canvas:0};
  function read(source,value){
    if(!value||document.documentElement?.lang!=='en')return;
    const s=String(value).trim();
    if(!s||!/[a-z\u0400-\u052f]/i.test(s))return;
    counts[source]++;
    seen.add(s);
    if((/[\u0400-\u052f]/u.test(s)||/\b(?:undefined|NaN)\b/.test(s))&&!errors.has(s)){
      errors.add(s.slice(0,280));
      console.error('Unexpected English '+source+' text: '+s.slice(0,180));
    }
  }
  function scan(node){
    if(node.nodeType===Node.TEXT_NODE){
      if(node.parentElement?.closest('#ui,#loading,title'))read('dom',node.nodeValue);
      return;
    }
    if(node.nodeType!==Node.ELEMENT_NODE||node.matches('script,style,noscript'))return;
    if(node.matches('title,meta[name=description]'))read('attribute',node.content||node.textContent);
    if(!node.matches('html,body,head')&&!node.closest('#ui,canvas,#loading,#journey-file'))return;
    for(const attr of ['title','aria-label','placeholder','alt'])read('attribute',node.getAttribute(attr));
    for(const child of node.childNodes)scan(child);
  }
  const observer=new MutationObserver(records=>{
    if(document.documentElement?.lang!=='en')return;
    for(const r of records){
      if(!r.target.isConnected)continue;
      if(r.type==='attributes'){
        if(r.attributeName==='lang')scan(document.documentElement);
        else read('attribute',r.target.getAttribute(r.attributeName));
      }else if(r.type==='characterData')scan(r.target);
      else for(const node of r.addedNodes)if(node.isConnected)scan(node);
    }
  });
  observer.observe(document,{childList:true,subtree:true,attributes:true,characterData:true,
    attributeFilter:['lang','title','aria-label','placeholder','alt','content']});
  const ctx=CanvasRenderingContext2D.prototype;
  for(const method of ['fillText','strokeText']){
    const draw=ctx[method];
    ctx[method]=function(...args){read('canvas',args[0]);return draw.apply(this,args);};
  }
  window.languageAudit=()=>({counts,distinct:seen.size,errors:[...errors]});
}
