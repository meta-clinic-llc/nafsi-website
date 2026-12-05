// Run after the independent HomeHeroIntro post-generation step.
import {readFile,writeFile} from 'node:fs/promises';
import {convertHomeHeadline} from './home-headline.mjs';
const targets=[['components/content/ContentP11.jsx','en'],['components/content/ContentP1910.jsx','ar']];
const results=[];
for(const [file,locale] of targets)results.push([file,convertHomeHeadline(await readFile(file,'utf8'),locale)]);
for(const [file,source] of results)await writeFile(file,source);
console.log('Converted responsive home headlines in',results.length,'pages');
