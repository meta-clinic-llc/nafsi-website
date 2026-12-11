import { test } from 'node:test';
import assert from 'node:assert/strict';
import { profileLanguageHref } from '../../lib/profile-language.mjs';
const known=(id,locale)=>id==='123' && ['en','ar'].includes(locale);
test('profile language switch keeps the therapist ID for both translations',()=>{
  assert.equal(profileLanguageHref('/ar/المعالج/','/therapist-profile/','123',known),'/ar/%D8%A7%D9%84%D9%85%D8%B9%D8%A7%D9%84%D8%AC/?id=123');
  assert.equal(profileLanguageHref('/therapist-profile/','/ar/%D8%A7%D9%84%D9%85%D8%B9%D8%A7%D9%84%D8%AC/','123',known),'/therapist-profile/?id=123');
});
test('other pages, unknown translations, missing IDs and external links stay unchanged',()=>{
  for(const [h,p,i] of [['/ar/','/','123'], ['/ar/المعالج/','/therapist-profile/','456'], ['/ar/المعالج/','/therapist-profile/',null], ['https://other.example/','/therapist-profile/','123']]) assert.equal(profileLanguageHref(h,p,i,known),h);
});
