import {renderPage,languageKey} from './page.js';
import {itemBases,itemSuffixes} from '../game/catalog.js';
import world from './world.js';
import ui from './ui.js';
import touch from './touch.js';

// Names in snapshots stay in their original form. Resolve complete names and
// all legal base + suffix pairs here, without rerolling or mutating an item.
const english=new Map(Object.entries({...world,...ui}));
for(const base of Object.values(itemBases).flat()){
  for(const suffix of itemSuffixes){
    english.set(base+' '+suffix,world[base]+' '+world[suffix]);
  }
}

export let language='en';
export let touchMode=false;
export function useTouch(on){touchMode=on;}
export function tr(value){
  const pad=touchMode&&touch.get(value);
  if(pad)return pad[language==='ru'?0:1];
  return language==='ru'?value:english.get(value)??value;
}
export const quote=value=>language==='ru'?'«'+value+'»':'“'+value+'”';
export const decimal=(n,digits=1)=>language==='ru'?n.toFixed(digits).replace('.',','):n.toFixed(digits);

export {languageKey,initialLanguage} from './page.js';
export function selectLanguage(next){
  if(next==='ru'||next==='en')language=next;
}

// Remember the first choice before the first save can turn a new player into
// a returning one. Storage may be unavailable or full, so the live UI must
// also work with just an in-memory preference.
export function useLanguage(next=document.documentElement.lang){
  selectLanguage(next);
  if(document.documentElement.lang!==language)renderPage(language);
  try{
    if(localStorage.getItem(languageKey)!==language)localStorage.setItem(languageKey,language);
  }catch{}
}
