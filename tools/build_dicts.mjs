import {dictionary} from '../node_modules/cmu-pronouncing-dictionary/index.js';
import fs from 'fs';
const o={};
for(const [k,v] of Object.entries(dictionary)){ if(/^[a-z']+$/.test(k)) o[k]=v; }
fs.writeFileSync('../public/dict/cmu.json',JSON.stringify(o));
console.log('cmu',Object.keys(o).length);
