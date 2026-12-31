export const languageKey='mednoyar.language';

// Only inspect key names on this origin. A pre-2.1 player has no language
// preference yet, but may have a journey, a Chronicle or just settings.
export function initialLanguage(storage){
  const saved=storage.getItem(languageKey);
  if(saved==='ru'||saved==='en')return saved;
  for(let i=0;i<storage.length;i++){
    if(/^mednoyar\.(journey|chronicle|preferences)\.\d+$/.test(storage.key(i)))return 'ru';
  }
  return 'en';
}

const labels={
  "Меднояр 2.2 · Последний звонарь": "Mednoyar 2.2 · The Last Bell Ringer",
  "Рубите дозорных, верните голоса трёх колоколов и поднимите город из воды. Изометрическая ролевая игра о последнем звонаре.": "Fight through the watch, restore three bells and raise the city from the flood in this isometric action RPG.",
  "Загрузить летопись": "Import Chronicle",
  "МЕДНОЯР": "MEDNOYAR",
  "Разжигаем огни…": "Lighting the torches…",
  "Меднояр": "Mednoyar"
};

// This module also runs before the embedded offline score is parsed.
// A returning player should see the right loading screen on the first paint.
export function renderPage(language){
  const tr=value=>language==='ru'?value:labels[value];
  document.documentElement.lang=language;
  document.title=tr('Меднояр 2.2 · Последний звонарь');
  document.querySelector('meta[name="description"]').content=tr('Рубите дозорных, верните голоса трёх колоколов и поднимите город из воды. Изометрическая ролевая игра о последнем звонаре.');
  document.getElementById('field').setAttribute('aria-label',tr('Меднояр'));
  document.getElementById('journey-file').setAttribute('aria-label',tr('Загрузить летопись'));
  document.getElementById('loading').innerHTML=tr('МЕДНОЯР')+'<span>'+tr('Разжигаем огни…')+'</span>';
}
