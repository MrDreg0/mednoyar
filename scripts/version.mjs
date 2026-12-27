import {readFileSync} from 'node:fs';
const {version}=JSON.parse(readFileSync(new URL('../package.json',import.meta.url),'utf8'));
export const edition=version.split('.').slice(0,2).join('.');
export const releaseName='Mednoyar-'+edition;
