import test from 'node:test';import assert from 'node:assert/strict';import {normalizeColor,colorPickerLabels} from '../dist/index.js';
test('normalizes existing engine colors and preserves alpha',()=>{assert.equal(normalizeColor('#F00'),'#ff0000');assert.equal(normalizeColor('rgb(0, 0, 255)'),'#0000ff');assert.equal(normalizeColor('not a color'),null);assert.equal(normalizeColor(null),null);assert.equal(normalizeColor('#ff000080'),'#ff000080');});
test('labels are localized without browser APIs',()=>{assert.equal(colorPickerLabels('ru').empty,'Без цвета');assert.equal(colorPickerLabels('en','Paint').trigger,'Paint');});

test('equivalent supported color representations normalize to the same canonical lowercase value',()=>{
 for(const [expected,inputs] of [
  ['#ff0000',['#F00','#FF0000','rgb(255, 0, 0)','hsl(0, 100%, 50%)']],
  ['#00ff00',['#0F0','#00FF00','rgb(0, 255, 0)','hsl(120, 100%, 50%)']],
  ['#0000ff',['#00F','#0000FF','rgb(0, 0, 255)','hsl(240, 100%, 50%)']],
  ['#12345678',['#12345678','#12345678'.toUpperCase()]],
  ['#aabbccdd',['#ABCD','#AABBCCDD']],
  ['#00000000',['#00000000','#0000','rgba(0, 0, 0, 0)']],
 ]){
  for(const input of inputs)assert.equal(normalizeColor(input),expected,input);
  assert.equal(normalizeColor(expected),expected);
 }
 for(const invalid of [undefined,null,'','not a color','#12','#12345','#1234567','#123456789','#GGGGGG'])assert.equal(normalizeColor(invalid),null,String(invalid));
});
test('label localization preserves caller text and has independent defaults for empty labels',()=>{
 assert.deepEqual(colorPickerLabels(),{picker:'Color picker',trigger:'Color',empty:'No color'});
 assert.deepEqual(colorPickerLabels('en','Paint'),{picker:'Color picker',trigger:'Paint',empty:'No color'});
 assert.deepEqual(colorPickerLabels('en',''),{picker:'Color picker',trigger:'Color',empty:'No color'});
 assert.deepEqual(colorPickerLabels('ru'),{picker:'Выбор цвета',trigger:'Цвет',empty:'Без цвета'});
 assert.deepEqual(colorPickerLabels('ru','Акцент'),{picker:'Выбор цвета',trigger:'Акцент',empty:'Без цвета'});
 assert.deepEqual(colorPickerLabels('ru',''),{picker:'Выбор цвета',trigger:'Цвет',empty:'Без цвета'});
});
