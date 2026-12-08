# Palm UI Color Picker

Native color input with hue, saturation, opacity, localized labels and a Palm-themed popover. Supports explicit apply and removal.

## Setup

Source-package documentation for 0.1.0; registry availability is not assumed. Obtain compatible source-built archives of tokens, styles, popover and color-picker; the [gallery bootstrap](https://github.com/palmui/palmui.github.io/blob/main/scripts/bootstrap.mjs) records the pinned dependency set and packaging order. Install the matching archives in the consumer application.

Install `@shelamkoff/color-picker` 1.0.0 (the retained compatible engine is `vendor/color-picker-51ed7d8.tgz`). The picker requires the active document; cross-document mounting is unsupported. Include `@palmui/popover/dropdown-menu.css`.

```ts
import '@palmui/tokens/palm.css';
import '@palmui/styles/index.css';
import '@palmui/color-picker/styles.css';
```

## Usage

Given a connected `<div id="color"></div>`:

```ts
import { mountColorPicker } from '@palmui/color-picker';
import '@palmui/popover/dropdown-menu.css';

const picker = mountColorPicker(document.querySelector<HTMLElement>('#color')!, {
  label: 'Accent', value: '#336699', clearable: true,
  onChange: console.log,
});
// On teardown: picker.destroy();
```

## Public API

`mountColorPicker(host: HTMLElement, options: NativeColorPickerOptions = {}): ColorPickerBinding`

| Option | Type and behavior |
| --- | --- |
| `value` | string or null; normalized color, or no color |
| `label` | string; field label |
| `appearance` | subtle, filled (default), transparent, transparent-strong, borderless, borderless-raised |
| `size` | sm, md, lg; inherits density when omitted |
| `radius` | soft, sharp, smooth, rounded |
| `clearable` | boolean; enables removal |
| `disabled`, `readonly` | boolean; prevent opening and editing |
| `locale` | en (default) or ru |
| `onChange` | `(value: string \| null) => void`; accepted user apply/remove |

The binding has readonly `element: HTMLDivElement`, `value: string | null` and `open: boolean`. `update(partialOptions)` is silent; `show()` opens; `close(restoreFocus?)` closes; `destroy()` releases the owned widget and DOM. Only apply/removal emits onChange.

`normalizeColor(value: string | null | undefined): string | null` returns lowercase normalized HEX or null for empty/invalid input. `colorPickerLabels(locale = 'en', label?)` returns picker/trigger/empty labels; `applyColorPickerLabels(element, locale = 'en')` applies accessible labels to the widget controls. `colorPickerControls` exposes the selector/English/Russian label tuples. `ColorPickerProps`, `NativeColorPickerOptions` and `ColorPickerBinding` are exported types.

## Component guides

[color picker](https://github.com/palmui/palmui.github.io/blob/main/docs/components/color-picker.md). [Vue adapter](https://github.com/palmui/vue/tree/main/packages/color-picker). The gallery uses pinned dependencies; its examples are not a complete reference for every source revision.

MIT — [license](LICENSE) · [Third-party notices](THIRD_PARTY_NOTICES.md).
