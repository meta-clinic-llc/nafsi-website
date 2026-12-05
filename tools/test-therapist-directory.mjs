import assert from 'node:assert/strict';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import TherapistDirectory, { imageUrl } from '../components/therapists/TherapistDirectory.mjs';
import { directoryQuery, directoryPage, loadTherapistDirectory } from '../lib/therapist-directory.mjs';

const items = Array.from({ length: 25 }, (_, i) => ({ id: `id${i+1}`, profileAvailable:true, name: i === 23 ? 'Zahir Ali' : `Person ${i+1}`, name_ar: i === 23 ? 'زاهر علي' : `شخص ${i+1}`, title: 'Therapist', title_ar: 'معالج', photoUrl: 'https://example.test/a.png', averageRating: 4.8, reviewCount: i === 23 ? 0 : 3, yearsOfExperience: 6, languages: i===23 ? ['EN', 'AR'] : ['FR'], type: i===23 ? ['individual'] : ['couple'], specialistType:'psychologist', focusAreas: ['ADHD', 'Female Mental Health'], specializations: [{name_en:'Anxiety',name_ar:'القلق'}] }));
let active = 0, maxActive = 0, calls = [];
const get = async url => {
  active++; maxActive = Math.max(active, maxActive);
  const u = new URL(url); calls.push(u);
  await new Promise(resolve => setTimeout(resolve, 2));
  const page = Number(u.searchParams.get('page'));
  active--;
  return JSON.stringify({ data: items.slice((page-1)*20,page*20), meta: { page, pageSize: 20, total: 25, totalPages: 2 } });
};
const render = (r, locale = 'en', query = {}) => renderToStaticMarkup(React.createElement(TherapistDirectory, { result: r, locale, query }));
const first = await loadTherapistDirectory({ get });
assert.equal(first.data.length, 20);
assert.match(render(first), /Person 1/);
assert.doesNotMatch(render(first), /Zahir Ali/);
assert.match(render(first), /therapists_page=2/);
const second = await loadTherapistDirectory({ page: 2, get });
assert.equal(second.data.length, 5);
assert.match(render(second), /Zahir Ali/);
assert.match(render(second), /therapists_page=1/);
const search = await loadTherapistDirectory({ q: 'zahir', get, filters: { language: 'english' } });
assert.deepEqual(search.data.map(x => x.name), ['Zahir Ali']);
assert.equal(maxActive, 1);
assert.equal(calls.at(-1).searchParams.has('language'), false);
assert.doesNotMatch(render(search), /rating-badge/);
assert.match(render(search, 'ar'), /زاهر علي/);
const arabic = await loadTherapistDirectory({ q: 'زاهر', get });
assert.equal(arabic.data[0].name, 'Zahir Ali');
const empty = await loadTherapistDirectory({ q: 'no result', get });
assert.match(render(empty), /There are no therapists/);
for (const get of [async () => {throw Error('offline')}, async () => '{', async () => JSON.stringify({data: [],meta: {page: 1,totalPages: 999,total: 0,pageSize: 20}})]) {
 const r = await loadTherapistDirectory({page:3,get});
 assert.equal(r.ok, false); assert.match(render(r), /Unable to load therapists/);
}
assert.equal(directoryPage('0'), 1);
const parsed = directoryQuery(new URLSearchParams('q=Zahir&language=english&therapist_page=2'));
assert.deepEqual(parsed, {q:'Zahir',filters:{language:['english']},size:20,page:2});
assert.match(render(first, 'en', parsed), /q=Zahir&amp;language=english&amp;view_size=20&amp;therapists_page=2/);
await assert.rejects(loadTherapistDirectory({}), /serialised/);
console.log('Directory fixtures passed: pages, complete bilingual search, filters, ratings, serial fetch and failures.');
let failRefresh = false, localClock = 1_000_000, beforeClock = Date.now;
const timedGet = async address => { if (failRefresh) throw Error('offline'); return get(address); };
Date.now = () => localClock;
try {
 const result = await loadTherapistDirectory({get:timedGet}); assert.equal(result.ok,true);
 localClock += 61_000; failRefresh = true;
 const cached = await loadTherapistDirectory({page:1,get:timedGet});
 assert.equal(cached.stale,true);
 assert.match(render(cached), /showing the last available results temporarily/);
 const filteredFailure = await loadTherapistDirectory({filters:{language:['english']},get:timedGet});
 assert.equal(filteredFailure.ok,false);
 localClock += 11*60_000;
 const expired = await loadTherapistDirectory({get:timedGet}); assert.equal(expired.ok,false);
} finally { Date.now = beforeClock; }
console.log('Cached public data is labelled during outage and expires.');

const multi = await loadTherapistDirectory({filters:{language:['english','french'],type:['individual'],focus:['Anxiety','Stress'],specialistType:['psychologist']},get});
assert.deepEqual(multi.data.map(x => x.name),['Zahir Ali']);
const wrong = await loadTherapistDirectory({filters:{language:['english'],type:['couple']},get});
assert.equal(wrong.data.length,0);
const secondSet = directoryQuery(new URLSearchParams('language=english&language=french&focus=ADHD&focus=Anxiety'));
assert.deepEqual(secondSet.filters,{language:['english','french'],focus:['ADHD','Anxiety']});
console.log('Multiple choices use OR within a filter and AND across filters.');
// A public upstream sample was checked for field shapes and non-personal
// category codes. These synthetic people exercise the exact shapes observed;
// real names and identifiers are deliberately not recorded in fixtures.
const shapeRows = [
 {id:'shape1',name:'Person A',name_ar:'شخص أ',title:'Therapist',title_ar:'معالج',type:['individual','couple'],specialistType:'psychologist',languages:['EN','AR','IT'],focusAreas:['Female Mental Health','ADHD'],specializations:[{name_en:'Anxiety',name_ar:'القلق'}]},
 {id:'shape2',name:'Person B',name_ar:'شخص ب',title:'Therapist',title_ar:'معالج',type:['individual'],specialistType:'psychiatrist',languages:['FR','UR','HI'],focusAreas:['Bipolar Disorder','PTSD'],specializations:[{name_en:'Grief',name_ar:'الحزن'}]},
];
const shapeGet = async () => JSON.stringify({data:shapeRows,meta:{page:1,pageSize:20,total:2,totalPages:1}});
for (const [filters,want] of [
 [{language:['italian']},'shape1'],
 [{language:['urdu','hindi']},'shape2'],
 [{focus:['FemaleMentalHealth']},'shape1'],
 [{focus:['BipolarDisorder']},'shape2'],
 [{focus:['القلق']},'shape1'],
 [{type:['couple'],specialistType:['psychologist'],language:['arabic']},'shape1'],
 [{type:['individual'],specialistType:['psychiatrist'],language:['french']},'shape2'],
]) {
 const result=await loadTherapistDirectory({filters,get:shapeGet});
 assert.deepEqual(result.data.map(item=>item.id),[want]);
}
console.log('Observed public API field shapes and category aliases pass with synthetic records.');
for (const [q, want] of [
 ['القلق', 'shape1'], ['female mental health', 'shape1'], ['couple', 'shape1'],
 ['الفرنسية', 'shape2'], ['psychiatrist', 'shape2'], ['grief', 'shape2'],
]) {
 const result = await loadTherapistDirectory({ q, get: shapeGet });
 assert.deepEqual(result.data.map(item => item.id), [want], q);
}
console.log('Search includes bilingual specialisations, service types and displayed language names.');

for (const bad of ['//example.test/a','/\\example.test/a','/\\\\example.test/a','https://example.test/\\evil','javascript:alert(1)','https://user:pass@example.test/a','/path\n/a']) assert.equal(imageUrl(bad),null,JSON.stringify(bad));
assert.equal(imageUrl('/images/person.png'),'/images/person.png');
assert.equal(imageUrl('https://example.test/person.png'),'https://example.test/person.png');
const missingProfile=render({ok:true,data:[{...items[0],profileAvailable:false}],meta:{page:1,totalPages:1,total:1}});
assert.match(missingProfile,/Profile coming soon/); assert.doesNotMatch(missingProfile,/therapist-profile\//);
assert.match(render({ok:true,data:[items[23]],meta:{page:1,totalPages:1,total:1}},'ar'),/الإنكليزية/);
const small = await loadTherapistDirectory({get,size:10});
const small2 = await loadTherapistDirectory({get,size:10,page:2});
assert.equal(small.data.length,10); assert.equal(small2.data.length,10); assert.equal(small.meta.totalPages,3);
assert.equal(directoryQuery(new URLSearchParams(),true).size,20);
assert.equal(directoryQuery(new URLSearchParams('view_size=10'),true).size,10);
assert.equal(directoryQuery(new URLSearchParams('view_size=20'),true).size,20);
const fullname=render({ok:true,data:[{...items[0],name:'One Two Three'}],meta:{page:1,totalPages:1,total:1}});
assert.match(fullname,/>One Two<\/h3>/);
console.log('Safe image URLs, unavailable profiles, Arabic text, mobile sizing and abbreviated English names pass.');
let concurrentCalls=0;
const slowGet=async address=>{ concurrentCalls++; await new Promise(resolve=>setTimeout(resolve,10)); return get(address); };
const [c1,c2,c3]=await Promise.all(['A','B','C'].map(q=>loadTherapistDirectory({q,get:slowGet})));
assert.equal(concurrentCalls,2); assert.ok(c1.ok&&c2.ok&&c3.ok);
await loadTherapistDirectory({q:'D',get:slowGet}); assert.equal(concurrentCalls,2);
console.log('Concurrent searches share one serialised upstream read, with a short fresh cache.');

const langs = render({ok:true,data:[{...items[0],languages:['EN','AR','UR','HI','TR','TL','RU']}],meta:{page:1,totalPages:1,total:1}},'ar');
for(const text of ['الإنكليزية','العربية','الأردية','الهندية','التركية','التاغالوغية','الروسية']) assert.ok(langs.includes(text),text);
const invalid = await loadTherapistDirectory({page:99,get});
const invalidHTML = render(invalid,'en',{q:'',filters:{},size:20});
assert.match(invalidHTML,/Back to page 1/);
assert.match(invalidHTML,/therapists_page=1/);
assert.doesNotMatch(invalidHTML,/therapists_page=98/);
const emptyPage = await loadTherapistDirectory({page:2,q:'no match',get});
assert.match(render(emptyPage),/Back to page 1/);
console.log('Initial mobile size, Arabic language translations and out-of-range recovery pass.');

const perfect={...items[0],averageRating:5,reviewCount:1};
const perfectResult={ok:true,data:[perfect],meta:{page:1,totalPages:1,total:1}};
assert.match(render(perfectResult,'ar'),/>5\/5<\/span>/);
assert.match(render(perfectResult,'en'),/>5\.0\/5<\/span>/);
console.log('Perfect rating matches original English and Arabic formatting.');
