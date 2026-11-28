// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
// Copyright (c) 2026 zaron339-cell
import catalog from './assets/input-audio/catalog.json';
import { volume, type DitaSettings } from './ditaSettings';
import { choosePack, inputCode, resolveSound, type InputKind, type InputSoundPack } from './inputSoundPack';

const packs: InputSoundPack[] = catalog;
const sources = import.meta.glob<string>('./assets/input-audio/*/*.{mp3,wav,ogg}', {eager:true,query:'?url',import:'default'});

export function populateAudioOptions(select: HTMLSelectElement, kind: InputKind, saved?: string): void {
  const id=choosePack(packs,kind,saved).id;
  select.replaceChildren(...packs.filter(p=>p.kind===kind).map(p=>new Option(p.name,p.id)));
  select.value=id;
}

export class InputAudio {
  private ctx: AudioContext | null = null;
  private buffers = new Map<string,Promise<AudioBuffer>>();
  settings: DitaSettings & { typingSoundEnabled?: boolean } = {};
  muted=false;

  play(kind: InputKind, preview=false, key?: string | number): void {
    if(this.muted||(!preview&&!(kind==='keyboard'?this.settings.typingSoundEnabled:this.settings.mouseSoundEnabled)))return;
    const level=volume(kind==='keyboard'?this.settings.keyboardVolume:this.settings.mouseVolume);
    if(level===0)return;
    this.ctx ??= new AudioContext();
    void this.ctx.resume().catch(()=>{});
    const pack=choosePack(packs,kind,kind==='keyboard'?this.settings.keyboardTone:this.settings.mouseTone);
    const sample=resolveSound(pack,inputCode(kind,key));
    if(!sample)return;
    const url=sources[`./assets/input-audio/${pack.id}/${sample.file}`];
    if(!url)return;
    const ctx=this.ctx;
    let pending=this.buffers.get(url);
    if(!pending){
      pending=fetch(url).then(response=>{
        if(!response.ok)throw new Error(`Audio unavailable: ${pack.id}`);
        return response.arrayBuffer();
      }).then(data=>ctx.decodeAudioData(data));
      this.buffers.set(url,pending);
      void pending.catch(()=>this.buffers.delete(url));
    }
    void pending.then(buffer=>{
      if(this.muted||(!preview&&!(kind==='keyboard'?this.settings.typingSoundEnabled:this.settings.mouseSoundEnabled)))return;
      const current=choosePack(packs,kind,kind==='keyboard'?this.settings.keyboardTone:this.settings.mouseTone);
      if(current.id!==pack.id)return;
      const duration=Math.min(sample.end,buffer.duration)-sample.start;
      if(duration<=0)return;
      const source=ctx.createBufferSource(), gain=ctx.createGain();
      source.buffer=buffer;
      gain.gain.value=volume(kind==='keyboard'?this.settings.keyboardVolume:this.settings.mouseVolume);
      source.connect(gain).connect(ctx.destination);
      source.onended=()=>{source.disconnect();gain.disconnect();};
      source.start(ctx.currentTime,sample.start,duration);
    }).catch(()=>{});
  }
}

export const inputAudio=new InputAudio();
