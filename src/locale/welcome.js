import {initialLanguage,renderPage} from './page.js';

let first='en';
try{first=initialLanguage(localStorage);}catch{}
renderPage(first);
