// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
// Copyright (c) 2026 zaron339-cell
export type InputKind = 'keyboard' | 'mouse';
export interface RecordedSample { file: string; start: number; end: number }
export interface InputSoundPack {
  id: string; name: string; kind: string;
  definitions: Partial<Record<string, RecordedSample>>;
}

export function choosePack(packs: InputSoundPack[], kind: InputKind, id?: string): InputSoundPack {
  return packs.find(p=>p.kind===kind&&p.id===id) ?? packs.find(p=>p.kind===kind)!;
}

export function inputCode(kind: InputKind, key?: string | number): string {
  if(kind==='mouse')return typeof key==='string' ? ({left:'MouseLeft',right:'MouseRight',middle:'MouseMiddle'}[key] ?? key) : 'MouseLeft';
  if(typeof key==='string')return key;
  if(key===undefined)return 'KeyA';
  if(key>=65&&key<=90)return `Key${String.fromCharCode(key)}`;
  if(key>=48&&key<=57)return `Digit${key-48}`;
  if(key>=96&&key<=105)return `Numpad${key-96}`;
  if(key>=112&&key<=135)return `F${key-111}`;
  return ({8:'Backspace',9:'Tab',13:'Enter',16:'ShiftLeft',17:'ControlLeft',18:'AltLeft',
    19:'Pause',20:'CapsLock',27:'Escape',32:'Space',33:'PageUp',34:'PageDown',35:'End',36:'Home',
    37:'ArrowLeft',38:'ArrowUp',39:'ArrowRight',40:'ArrowDown',44:'PrintScreen',45:'Insert',46:'Delete',
    91:'MetaLeft',92:'MetaRight',93:'ContextMenu',106:'NumpadMultiply',107:'NumpadAdd',109:'NumpadSubtract',
    110:'NumpadDecimal',111:'NumpadDivide',144:'NumLock',145:'ScrollLock',160:'ShiftLeft',161:'ShiftRight',
    162:'ControlLeft',163:'ControlRight',164:'AltLeft',165:'AltRight',186:'Semicolon',187:'Equal',188:'Comma',
    189:'Minus',190:'Period',191:'Slash',192:'Backquote',219:'BracketLeft',220:'Backslash',221:'BracketRight',222:'Quote'} as Record<number,string>)[key] ?? 'KeyA';
}

export function resolveSound(pack: InputSoundPack, code: string): RecordedSample | null {
  if(pack.definitions[code])return pack.definitions[code];
  if(code.startsWith('MouseWheel')||/^Mouse[4-9]$/.test(code))return null;
  return pack.definitions[pack.kind==='keyboard'?'KeyA':'MouseLeft'] ?? Object.values(pack.definitions).find(sample=>sample!==undefined) ?? null;
}
