// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
// Copyright (c) 2026 zaron339-cell
import type { DitaHandMode } from './ditaPose';

/** A damped spring shared by the tuft's color and outline. Angles are radians. */
export class DitaTuftSpring {
  private angle = 0;
  private velocity = 0;
  private time: number | null = null;
  private lean = 0;
  private gazeX = .5;
  private mode: DitaHandMode = 'idle';

  step(time: number, lean: number, gazeX: number, mode: DitaHandMode): number {
    const elapsed = this.time === null ? Infinity : time-this.time;
    if (elapsed > .5 || elapsed < 0) {
      this.angle = this.velocity = 0;
    } else if (elapsed > 0) {
      this.velocity += -(lean-this.lean)*13 + (gazeX-this.gazeX)*.8;
      if (mode !== this.mode && (mode === 'keyboard'||mode === 'mouse')) this.velocity += mode === 'keyboard' ? 1.7 : -1.4;
      const dt = Math.min(elapsed, .05);
      const steps = Math.ceil(dt*120);
      for (let i=0;i<steps;i++) {
        const h = dt/steps;
        this.velocity += (-110*this.angle-9*this.velocity)*h;
        this.angle += this.velocity*h;
        if (Math.abs(this.angle) > .2) {
          this.angle = Math.sign(this.angle)*.2;
          this.velocity *= -.25;
        }
      }
    }
    this.time=time; this.lean=lean; this.gazeX=gazeX; this.mode=mode;
    return this.angle;
  }
}
