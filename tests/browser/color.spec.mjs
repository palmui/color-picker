import {test,expect} from './coverage-fixture.mjs';
test.beforeEach(async({page})=>{await page.goto('/tests/browser/fixture.html');await expect(page.locator('body')).toHaveAttribute('data-ready','true');});
test('opens accessible engine, escape restores focus, readonly blocks interaction',async({page})=>{
 const trigger=page.locator('.palm-ui-color-picker__trigger'),popup=page.locator('.palm-ui-color-picker__popup');
 await expect(trigger).toHaveAccessibleName('Color #ff0000');await trigger.focus();await page.keyboard.press('Enter');await expect(popup).toBeVisible();
 await expect(popup.locator('.oe-color-sv')).toBeFocused();
 await expect(trigger).toHaveAttribute('aria-expanded','true');await expect(trigger).toHaveAttribute('aria-controls',await popup.getAttribute('id'));
 expect(await popup.evaluate(el=>el.matches(':popover-open'))).toBe(true);
 await page.keyboard.press('Escape');await expect(popup).toHaveCount(0);await expect(trigger).toBeFocused();
 await expect(trigger).toHaveAttribute('aria-expanded','false');await expect(trigger).not.toHaveAttribute('aria-controls');
 await page.evaluate(()=>window.api.picker.update({readonly:true}));await expect(trigger).toHaveAttribute('aria-disabled','true');
 expect(await trigger.evaluate(el=>el.disabled)).toBe(false);
 await trigger.focus();await page.keyboard.press('Enter');await expect(popup).toHaveCount(0);
 await trigger.evaluate(el=>el.dispatchEvent(new MouseEvent('click',{bubbles:true,cancelable:true})));
 expect(await page.evaluate(()=>({open:window.api.picker.open,value:window.api.picker.value,events:window.api.events}))).toEqual({open:false,value:'#ff0000',events:[]});
 await page.evaluate(()=>{window.api.picker.update({readonly:false,disabled:true});window.api.picker.show()});
 await expect(trigger).toBeDisabled();await expect(popup).toHaveCount(0);
 await trigger.evaluate(el=>el.dispatchEvent(new MouseEvent('click',{bubbles:true,cancelable:true})));
 expect(await page.evaluate(()=>window.api.picker.open)).toBe(false);
 await page.evaluate(()=>window.api.picker.update({disabled:false}));
 await trigger.focus();await page.keyboard.press('Enter');await expect(popup).toBeVisible();
 expect(await page.evaluate(()=>window.api.picker.open)).toBe(true);
 await page.evaluate(()=>window.api.picker.update({readonly:true}));
 await expect(popup).toHaveCount(0);await expect(trigger).toHaveAttribute('aria-expanded','false');
 expect(await page.evaluate(()=>({open:window.api.picker.open,value:window.api.picker.value,events:window.api.events}))).toEqual({open:false,value:'#ff0000',events:[]});
});
test('clear applies null, external update is silent, destroy closes the engine',async({page})=>{
 const trigger=page.locator('.palm-ui-color-picker__trigger'),popup=page.locator('.palm-ui-color-picker__popup');
 await trigger.click();await expect(popup).toBeVisible();await popup.locator('.oe-color-btn--remove').click();await expect(popup).toHaveCount(0);await expect(trigger).toHaveAccessibleName('Color No color');
 expect(await page.evaluate(()=>window.api.events)).toEqual([null]);
 await page.evaluate(()=>window.api.picker.update({value:'rgb(0, 0, 255)'}));await expect(trigger).toHaveAccessibleName('Color #0000ff');expect(await page.evaluate(()=>window.api.events)).toEqual([null]);
 await trigger.click();await expect(popup).toBeVisible();
 const original=await popup.locator('.oe-color-btn--apply').elementHandle();
 try{
  await page.evaluate(()=>{window.api.picker.destroy();window.api.picker.destroy();});
  await expect(trigger).toHaveCount(0);await expect(popup).toHaveCount(0);await expect(page.locator('#keep')).toHaveText('Keep');
  expect(await original.evaluate(el=>el.isConnected)).toBe(false);
  await original.evaluate(el=>el.click());
  expect(await page.evaluate(()=>({open:window.api.picker.open,value:window.api.picker.value,events:window.api.events}))).toEqual({open:false,value:'#0000ff',events:[null]});
 }finally{await original.dispose();}
});

test('consumer-cancelled click does not open the color picker',async({page})=>{
 const trigger=page.locator('.palm-ui-color-picker__trigger');
 await trigger.evaluate(el=>el.addEventListener('click',event=>event.preventDefault(),{capture:true,once:true}));
 await trigger.click();
 await expect(trigger).toHaveAttribute('aria-expanded','false');
 await expect(page.locator('.palm-ui-color-picker__popup')).toHaveCount(0);
});
for(const action of ['replace','destroy']){
 test('focus restoration cannot emit an obsolete color after '+action,async({page})=>{
  const trigger=page.locator('.palm-ui-color-picker__trigger'),popup=page.locator('.palm-ui-color-picker__popup');
  await trigger.click();await expect(popup).toBeVisible();
  await trigger.evaluate((el,action)=>{
   window.api.focusReactions=0;
   el.addEventListener('focus',()=>{
    window.api.focusReactions++;
    if(action==='replace')window.api.picker.update({value:'#0000ff'});
    else window.api.picker.destroy();
   },{once:true});
  },action);
  await popup.locator('.oe-color-btn--remove').click();
  await expect(popup).toHaveCount(0);
  expect(await page.evaluate(()=>({events:window.api.events,entered:window.api.focusReactions,open:window.api.picker.open}))).toEqual({events:[],entered:1,open:false});
  if(action==='replace')await expect(trigger).toHaveAccessibleName('Color #0000ff');
  else await expect(trigger).toHaveCount(0);
 });
}

test('closed shadow color picker stays open for internal focus and dismisses outside its own root',async({page})=>{
 const result=await page.evaluate(async()=>{
   const {mountColorPicker}=await import('/dist/index.js');
   const outer=document.createElement('div');outer.style.cssText='position:fixed;top:24px;left:24px;z-index:10';
   document.body.append(outer);
   const tree=outer.attachShadow({mode:'closed'}),host=document.createElement('div'),sibling=document.createElement('button');
   const style=document.createElement('style');style.textContent='.palm-ui-color-picker__popup{position:fixed;margin:0}.palm-ui-color-picker__content{width:280px;min-height:120px}';
   tree.append(style,host,sibling);
   const picker=mountColorPicker(host,{label:'Shadow color',value:'#ff0000'});
   const down=element=>element.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,composed:true}));
   try{
     picker.show();
     const open=picker.open,trigger=host.querySelector('button'),panel=host.querySelector('[role=dialog]'),internal=panel?.querySelector('.oe-color-sv');
     const focused=tree.activeElement===internal,localId=tree.getElementById(panel?.id)===panel;
     if(internal)down(internal);
     const retained=picker.open;
     down(sibling);const siblingClosed=!picker.open;
     picker.show();down(document.getElementById('outside'));const documentClosed=!picker.open;
     picker.show();tree.activeElement?.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true,composed:true}));
     return {open,focused,localId,retained,siblingClosed,documentClosed,restored:!picker.open&&tree.activeElement===trigger};
   }finally{picker.destroy();outer.remove();}
 });
 expect(result).toEqual({open:true,focused:true,localId:true,retained:true,siblingClosed:true,documentClosed:true,restored:true});
});

test('locale updates label the live picker and apply the committed normalized color exactly once',async({page})=>{
 const trigger=page.locator('.palm-ui-color-picker__trigger'),popup=page.locator('.palm-ui-color-picker__popup');
 await trigger.click();await expect(popup).toBeVisible();
 const original=await popup.locator('.oe-color-sv').elementHandle();
 try{
  await page.evaluate(()=>window.api.picker.update({locale:'ru',label:'Акцент',value:'#336699'}));
  await expect(trigger).toHaveAccessibleName('Акцент #336699');
  await expect(popup).toHaveAttribute('aria-label','Выбор цвета');
  const labels=[['.oe-color-sv','Насыщенность и яркость'],['.oe-color-hue','Оттенок'],['.oe-color-alpha','Непрозрачность'],['.oe-color-format','Изменить формат цвета'],['.oe-color-hex','Значение цвета'],['.oe-color-btn--apply','Применить цвет'],['.oe-color-btn--remove','Убрать цвет']];
  for(const [selector,label] of labels)await expect(popup.locator(selector)).toHaveAttribute('aria-label',label);
  expect(await popup.locator('.oe-color-sv').evaluate((node,initial)=>node===initial,original)).toBe(true);
  expect(await page.evaluate(()=>window.api.events)).toEqual([]);
  await popup.locator('.oe-color-btn--apply').click();
  await expect(popup).toHaveCount(0);await expect(trigger).toBeFocused();
  expect(await page.evaluate(()=>({value:window.api.picker.value,events:window.api.events}))).toEqual({value:'#336699',events:['#336699']});
 }finally{await original.dispose();}
});
