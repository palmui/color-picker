import { ColorPicker as Engine } from '@shelamkoff/color-picker';
import { observeAnchoredPosition, showNativePopover, hideNativePopover, type Positioner } from '@palmui/popover';
import { normalizeColor, colorPickerLabels, applyColorPickerLabels, type ColorPickerProps } from './model.js';
export interface NativeColorPickerOptions extends ColorPickerProps{
  value?:string|null|undefined;
  onChange?:((value:string|null)=>void)|undefined;
}
export interface ColorPickerBinding{
  readonly element:HTMLDivElement;
  readonly value:string|null;
  readonly open:boolean;
  update(options:Partial<NativeColorPickerOptions>):void;
  show():void;
  close(restoreFocus?:boolean):void;
  destroy():void;
}
let sequence=0;
function icon(document:Document,cls:string,path:string,size:number){
  const ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg'),d=document.createElementNS(ns,'path');
  for(const [key,value] of Object.entries({class:cls,width:String(size),height:String(size),viewBox:'0 0 24 24',fill:'none',stroke:'currentColor','stroke-width':'2','stroke-linecap':'round','stroke-linejoin':'round','aria-hidden':'true'}))svg.setAttribute(key,value);
  d.setAttribute('d',path);svg.append(d);return svg;
}
export function mountColorPicker(host:HTMLElement,initial:NativeColorPickerOptions={}):ColorPickerBinding {
  const document=host.ownerDocument,root=document.createElement('div'),label=document.createElement('label'),trigger=document.createElement('button');
  // The retained upstream widget uses the global document; do not silently mount it in a different realm.
  if(document!==globalThis.document)throw new TypeError('Color picker requires the active document');
  let id:string;do{id='palm-color-picker-'+(++sequence);}while(document.getElementById(id+'-trigger')||document.getElementById(id+'-picker'));
  label.className='palm-ui-field__label';label.htmlFor=id+'-trigger';
  trigger.type='button';trigger.id=label.htmlFor;trigger.className='palm-ui-input palm-ui-color-picker__trigger';trigger.setAttribute('aria-haspopup','dialog');
  const swatch=document.createElement('span'),valueLabel=document.createElement('span');swatch.className='palm-ui-color-picker__swatch';swatch.setAttribute('aria-hidden','true');valueLabel.className='palm-ui-color-picker__value';
  trigger.append(swatch,valueLabel,icon(document,'palm-ui-color-picker__chevron','M6 9l6 6l6 -6',16));root.append(trigger);
  const popup=document.createElement('div'),content=document.createElement('div');popup.id=id+'-picker';popup.className='palm-ui-dropdown-menu palm-ui-color-picker__popup';popup.setAttribute('popover','manual');popup.setAttribute('role','dialog');content.className='palm-ui-dropdown-menu__content palm-ui-color-picker__content';popup.append(content);
  let options={...initial},value=normalizeColor(initial.value),visible=false,disposed=false,engine:Engine|undefined,positioner:Positioner|undefined;
  let session=0,revision=0;
  const blocked=()=>Boolean(options.disabled||options.readonly);
  function render(){
    root.className='palm-ui-color-picker palm-ui-field-appearance--'+(options.appearance??'filled')+(options.size?' palm-ui-field-size--'+options.size:'');
    if(options.radius)root.dataset.palmRadius=options.radius;else delete root.dataset.palmRadius;
    if(options.label){label.textContent=options.label;if(label.parentNode!==root)root.prepend(label);}else label.remove();
    const labels=colorPickerLabels(options.locale,options.label);
    valueLabel.textContent=value??labels.empty;trigger.setAttribute('aria-label',labels.trigger+' '+valueLabel.textContent);
    trigger.disabled=Boolean(options.disabled);if(options.readonly)trigger.setAttribute('aria-disabled','true');else trigger.removeAttribute('aria-disabled');
    trigger.setAttribute('aria-expanded',String(visible));if(visible)trigger.setAttribute('aria-controls',popup.id);else trigger.removeAttribute('aria-controls');
    swatch.classList.toggle('palm-ui-color-picker__swatch--empty',value===null);
    if(value){const fill=document.createElement('span');fill.style.backgroundColor=value;swatch.replaceChildren(fill);}else swatch.replaceChildren(icon(document,'','M5 12l14 0',14));
    popup.dataset.clearable=String(Boolean(options.clearable));popup.setAttribute('aria-label',labels.picker);if(engine)applyColorPickerLabels(engine.element,options.locale);
  }
  function outside(event:Event){const path=event.composedPath();if(!path.includes(trigger)&&!path.includes(popup))close();}
  function key(event:KeyboardEvent){if(event.defaultPrevented||event.key!=='Escape'||event.isComposing)return;event.preventDefault();event.stopPropagation();close(true);}
  function release(){document.removeEventListener('pointerdown',outside,true);document.removeEventListener('focusin',outside,true);const position=positioner,previous=engine;positioner=undefined;engine=undefined;try{position?.destroy();}finally{previous?.destroy();}}
  function close(restoreFocus=false){
    if(!visible)return;visible=false;session++;
    try{release();}finally{hideNativePopover(popup);popup.remove();content.replaceChildren();if(!disposed){render();if(restoreFocus&&trigger.isConnected)trigger.focus({preventScroll:true});}}
  }
  function commit(next:string|null){if(disposed||blocked()||!visible)return;const ticket=++revision;value=next;close(true);if(!disposed&&ticket===revision)options.onChange?.(next);}
  function show(){
    if(disposed||visible||blocked()||!trigger.isConnected)return;
    const ticket=++session;
    const current=()=>!disposed&&visible&&ticket===session;
    visible=true;render();popup.style.visibility='hidden';root.append(popup);
    try{
      engine=new Engine({onApply:color=>{if(!current())return;const next=normalizeColor(color);if(next)commit(next);},onRemove:()=>{if(current()&&options.clearable)commit(null);}});
      content.append(engine.element);applyColorPickerLabels(engine.element,options.locale);engine.open(value??'#808080');showNativePopover(popup);
      if(!current())return;
      const binding=observeAnchoredPosition({anchor:trigger,panel:popup,content,align:'center',tokenPrefix:'dropdown-menu',scrollBehavior:'dismiss',onDismiss:()=>{if(current())close();},onPosition(p){if(!current())return;Object.assign(popup.style,{left:p.left+'px',top:p.top+'px',width:p.width+'px',height:p.height+'px',maxHeight:p.maxHeight+'px',visibility:'visible'});popup.style.setProperty('--palm-anchored-content-max-height',p.contentMaxHeight+'px');}});
      if(!current()){binding.destroy();return;}positioner=binding;
      document.addEventListener('pointerdown',outside,true);document.addEventListener('focusin',outside,true);
      engine.element.querySelector<HTMLElement>('.oe-color-sv')?.focus({preventScroll:true});
    }catch(error){if(current())close();throw error;}
  }
  function toggle(event:MouseEvent){if(event.defaultPrevented||blocked()||disposed)return;if(visible)close();else show();}
  trigger.addEventListener('click',toggle);popup.addEventListener('keydown',key,true);render();host.append(root);
  return {element:root,get value(){return value;},get open(){return visible;},show,close,update(next){
    if(disposed)return;const previous=value;options={...options,...next};if('value'in next){const normalized=normalizeColor(next.value);if(normalized!==value)revision++;value=normalized;}
    if(blocked())close();render();if(visible&&previous!==value)engine?.open(value??'#808080');positioner?.update();
  },destroy(){if(disposed)return;disposed=true;try{close();}finally{trigger.removeEventListener('click',toggle);popup.removeEventListener('keydown',key,true);root.remove();}}};
}
