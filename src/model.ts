import { formatColor, parseColorInput } from '@shelamkoff/color-picker/color-math';
export interface ColorPickerProps {
  label?:string|undefined;
  appearance?:'subtle'|'filled'|'transparent'|'transparent-strong'|'borderless'|'borderless-raised'|undefined;
  size?:'sm'|'md'|'lg'|undefined;
  radius?:'soft'|'sharp'|'smooth'|'rounded'|undefined;
  clearable?:boolean|undefined;
  disabled?:boolean|undefined;
  readonly?:boolean|undefined;
  locale?:'en'|'ru'|undefined;
}
export const colorPickerControls = [
  ['.oe-color-sv', 'Saturation and brightness', 'Насыщенность и яркость'],
  ['.oe-color-hue', 'Hue', 'Оттенок'],
  ['.oe-color-alpha', 'Opacity', 'Непрозрачность'],
  ['.oe-color-format', 'Change color format', 'Изменить формат цвета'],
  ['.oe-color-hex', 'Color value', 'Значение цвета'],
  ['.oe-color-btn--eyedropper', 'Pick color from screen', 'Взять цвет с экрана'],
  ['.oe-color-btn--apply', 'Apply color', 'Применить цвет'],
  ['.oe-color-btn--remove', 'Remove color', 'Убрать цвет'],
] as const
export function normalizeColor(value:string|null|undefined):string|null {
  const parsed=value?parseColorInput(value):null;
  return parsed?formatColor(parsed.h,parsed.s,parsed.v,parsed.a,'HEX').toLowerCase():null;
}
export function colorPickerLabels(locale:'en'|'ru'='en',label?:string){
  return locale==='ru'?{picker:'Выбор цвета',trigger:label||'Цвет',empty:'Без цвета'}:{picker:'Color picker',trigger:label||'Color',empty:'No color'};
}
export function applyColorPickerLabels(element:HTMLElement,locale:'en'|'ru'='en'){
  element.setAttribute('aria-label',colorPickerLabels(locale).picker);
  for(const [selector,en,ru] of colorPickerControls)element.querySelector(selector)?.setAttribute('aria-label',locale==='ru'?ru:en);
}
