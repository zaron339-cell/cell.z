// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
// Copyright (c) 2026 zaron339-cell
export function ditaResting(now:number,lastKey:number,keyHeld:boolean):boolean {
  return !keyHeld && now-lastKey>=6000;
}
export class DitaPetMotion {
  private time:number|null=null;
  private x=0;
  private angle=0;
  step(time:number,x:number,active:boolean):number {
    const dt=this.time===null?0:Math.max(0,Math.min(.1,time-this.time));
    const dx=this.time===null?0:x-this.x;
    const target=active?Math.max(-.035,Math.min(.035,dx*.003)):0;
    this.angle+=(target-this.angle)*(1-Math.exp(-14*dt));
    this.time=time;this.x=x;return this.angle;
  }
}
