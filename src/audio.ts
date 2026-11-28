class CatAudio {
 private ctx: AudioContext|null=null;
 private enabled=true;
 public setEnabled(value:boolean){this.enabled=value;}
 public setTypingSoundEnabled(_value:boolean){}
 public playKeyDown(_vk:number,_pan=0){}
 public playKeyUp(_vk:number,_pan=0){}
 public playMouseDown(_button:string){}
 public playMouseUp(_button:string){}
 private getReadyContext():AudioContext|null {
   if(!this.enabled)return null;
   try{this.ctx??=new AudioContext();void this.ctx.resume().catch(()=>{});return this.ctx;}catch{return null;}
 }
  public playBoopSneeze(): void {
    const ctx = this.getReadyContext();
    if (!ctx) return;

    try {
      const t0 = ctx.currentTime + 0.008;

      // 1) Tiny soft rubbery "boop" tone
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(520, t0);
      osc.frequency.exponentialRampToValueAtTime(780, t0 + 0.045);
      osc.frequency.exponentialRampToValueAtTime(420, t0 + 0.11);
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.linearRampToValueAtTime(0.075, t0 + 0.014);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.12);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(t0);
      osc.stop(t0 + 0.14);
      osc.onended = () => {
        try {
          osc.disconnect();
          g.disconnect();
        } catch {
          // ignore
        }
      };

      // 2) Delayed tiny kitten "pff-chu!" filtered air puff (~0.30s later)
      const sneezeT = t0 + 0.30;
      const bufLen = Math.max(1, Math.floor(ctx.sampleRate * 0.14));
      const buf = ctx.createBuffer(1, bufLen, ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < bufLen; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufLen * 0.45));
      }
      const src = ctx.createBufferSource();
      src.buffer = buf;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(2400, sneezeT);
      bp.frequency.exponentialRampToValueAtTime(1100, sneezeT + 0.11);
      bp.Q.value = 1.4;
      const ng = ctx.createGain();
      ng.gain.setValueAtTime(0.0001, sneezeT);
      ng.gain.linearRampToValueAtTime(0.085, sneezeT + 0.015);
      ng.gain.exponentialRampToValueAtTime(0.0001, sneezeT + 0.12);
      src.connect(bp);
      bp.connect(ng);
      ng.connect(ctx.destination);
      src.start(sneezeT);
      src.stop(sneezeT + 0.14);
      src.onended = () => {
        try {
          src.disconnect();
          bp.disconnect();
          ng.disconnect();
        } catch {
          // ignore
        }
      };
    } catch {
      // Never throw on blocked autoplay or missing audio hardware
    }
  }

  /**
   * Quick playful "bzzp / flick" chirp when tail is poked!
   */
  public playTailFlick(escalated = false): void {
    const ctx = this.getReadyContext();
    if (!ctx) return;

    try {
      const t0 = ctx.currentTime + 0.006;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = escalated ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(escalated ? 340 : 460, t0);
      osc.frequency.exponentialRampToValueAtTime(escalated ? 210 : 690, t0 + 0.085);
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.linearRampToValueAtTime(escalated ? 0.09 : 0.06, t0 + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.105);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(t0);
      osc.stop(t0 + 0.12);
      osc.onended = () => {
        try {
          osc.disconnect();
          g.disconnect();
        } catch {
          // ignore
        }
      };
    } catch {
      // Never throw on blocked autoplay or missing audio hardware
    }
  }

  /**
   * Soft mochi "boing" thump on scruff landing!
   */
  public playSoftLand(): void {
    const ctx = this.getReadyContext();
    if (!ctx) return;

    try {
      const t0 = ctx.currentTime + 0.005;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(165, t0);
      osc.frequency.exponentialRampToValueAtTime(88, t0 + 0.095);
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.linearRampToValueAtTime(0.08, t0 + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.11);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(t0);
      osc.stop(t0 + 0.125);
      osc.onended = () => {
        try {
          osc.disconnect();
          g.disconnect();
        } catch {
          // ignore
        }
      };
    } catch {
      // Never throw on blocked autoplay or missing audio hardware
    }
  }

  /**
   * Soft, cozy synthesized notification chime for AI Companion events (done / waiting / error).
   * Respects the global sound toggle and leaves zero persistent audio nodes behind.
   */
  public playAgentNotice(kind: 'done' | 'waiting' | 'error'): void {
    const ctx = this.getReadyContext();
    if (!ctx) return;

    const notes: Array<{ freq: number; delay: number; dur: number; gain: number }> =
      kind === 'done'
        ? [
            { freq: 587.33, delay: 0.0, dur: 0.16, gain: 0.085 },
            { freq: 880.0, delay: 0.095, dur: 0.24, gain: 0.095 },
          ]
        : kind === 'waiting'
          ? [{ freq: 659.25, delay: 0.0, dur: 0.22, gain: 0.075 }]
          : [
              { freq: 311.13, delay: 0.0, dur: 0.14, gain: 0.075 },
              { freq: 246.94, delay: 0.11, dur: 0.20, gain: 0.075 },
            ];

    try {
      const t0 = ctx.currentTime + 0.01;
      for (const n of notes) {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = kind === 'error' ? 'triangle' : 'sine';
        osc.frequency.setValueAtTime(n.freq, t0 + n.delay);
        g.gain.setValueAtTime(0.0001, t0 + n.delay);
        g.gain.linearRampToValueAtTime(n.gain, t0 + n.delay + 0.018);
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + n.delay + n.dur);
        osc.connect(g);
        g.connect(ctx.destination);
        osc.start(t0 + n.delay);
        osc.stop(t0 + n.delay + n.dur + 0.02);
        osc.onended = () => {
          try {
            osc.disconnect();
            g.disconnect();
          } catch {
            // ignore
          }
        };
      }
    } catch {
      // Never throw on blocked autoplay or missing audio hardware
    }
  }
}

export const catAudio = new CatAudio();
