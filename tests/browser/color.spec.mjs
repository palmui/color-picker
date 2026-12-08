import {test,expect} from '@playwright/test';
test.beforeEach(async({page})=>{await page.goto('/tests/browser/fixture.html');await expect(page.locator('body')).toHaveAttribute('data-ready','true');});
test('opens accessible engine, escape restores focus, readonly blocks interaction',async({page})=>{
 const trigger=page.locator('.palm-ui-color-picker__trigger'),popup=page.locator('.palm-ui-color-picker__popup');
 await expect(trigger).toHaveAccessibleName('Color #ff0000');await trigger.focus();await page.keyboard.press('Enter');await expect(popup).toBeVisible();
 await expect(popup.locator('.oe-color-sv')).toBeFocused();await page.keyboard.press('Escape');await expect(popup).toHaveCount(0);await expect(trigger).toBeFocused();
 await page.evaluate(()=>window.api.picker.update({readonly:true}));await expect(trigger).toHaveAttribute('aria-disabled','true');await trigger.focus();await page.keyboard.press('Enter');await expect(popup).toHaveCount(0);
});
test('clear applies null, external update is silent, destroy closes the engine',async({page})=>{
 const trigger=page.locator('.palm-ui-color-picker__trigger'),popup=page.locator('.palm-ui-color-picker__popup');
 await trigger.click();await expect(popup).toBeVisible();await popup.locator('.oe-color-btn--remove').click();await expect(popup).toHaveCount(0);await expect(trigger).toHaveAccessibleName('Color No color');
 expect(await page.evaluate(()=>window.api.events)).toEqual([null]);
 await page.evaluate(()=>window.api.picker.update({value:'rgb(0, 0, 255)'}));await expect(trigger).toHaveAccessibleName('Color #0000ff');expect(await page.evaluate(()=>window.api.events)).toEqual([null]);
 await trigger.click();await expect(popup).toBeVisible();await page.evaluate(()=>{window.api.picker.destroy();window.api.picker.destroy();});await expect(trigger).toHaveCount(0);await expect(page.locator('#keep')).toHaveText('Keep');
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
  await trigger.evaluate((el,action)=>el.addEventListener('focus',()=>{
    if(action==='replace')window.api.picker.update({value:'#0000ff'});
    else window.api.picker.destroy();
  },{once:true}),action);
  await popup.locator('.oe-color-btn--remove').click();
  await expect(popup).toHaveCount(0);
  expect(await page.evaluate(()=>window.api.events)).toEqual([]);
  if(action==='replace')await expect(trigger).toHaveAccessibleName('Color #0000ff');
  else await expect(trigger).toHaveCount(0);
 });
}
