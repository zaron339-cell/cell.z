// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
// Copyright (c) 2026 zaron339-cell
import manifest from './assets/dita/ordered.json';
import rest from './assets/dita/rest.json';
import { limitReach } from './ditaFeedback';
import type { DitaHandMode } from './ditaPose';
import { DitaTuftSpring } from './ditaTuft';
import { DitaPetMotion } from './ditaRest';
import { ditaBlinking } from './ditaBlink';
const sources = import.meta.glob<string>('./assets/dita/{current,rest}-layer-*.png', { eager:true, query:'?url', import:'default' });
// Transparent gap between the eyes in the resting PSD's canvas coordinates.
const REST_EYE_SPLIT_X = 672;
const REST_LEFT_EYE_GAZE_X_SCALE = 0.8;
type Point = { x:number; y:number };
type Layer = {index:number;file:string;kind:string;opacity:number;x:number;y:number;width:number;height:number};
export class DitaRenderer {
  private images = new Map<string,HTMLImageElement>();
  private mode:DitaHandMode='idle';
  private previousMode:DitaHandMode='idle';
  private changedAt=-Infinity;
  private tuft = new DitaTuftSpring();
  private petMotion = new DitaPetMotion();
  constructor(onLoad:()=>void) {
    for(const layer of [...manifest.layers,...rest.layers]) {
      if(layer.kind==='keyboard'||layer.kind==='mouse') continue;
      const image=new Image();image.onload=onLoad;image.src=sources[`./assets/dita/${layer.file}`];this.images.set(layer.file,image);
    }
  }
  get ready(){return [...this.images.values()].every(image=>image.complete&&image.naturalWidth);}
  drawRestCat(ctx:CanvasRenderingContext2D,point:Point,bodyScale:number){
    ctx.save();ctx.translate(point.x,point.y);ctx.scale(bodyScale,bodyScale);ctx.translate(-298,-965);
    for(const layer of rest.layers.filter(l=>l.kind==='cat-mouse')){
      const image=this.images.get(layer.file);if(!image?.complete||!image.naturalWidth)continue;
      ctx.save();ctx.globalAlpha*=layer.opacity/255;
      ctx.drawImage(image,layer.x,layer.y,layer.width,layer.height);ctx.restore();
    }
    ctx.restore();
  }
  render(ctx:CanvasRenderingContext2D,pose:{
    center:number;top:number;base:number;deskTop:number;time:number;lean:number;gazeX:number;gazeY:number;
    resting:boolean;petX:number;happy:boolean;mode:DitaHandMode;privacy:boolean;left:Point|null;right:Point|null;leftVariant:'near'|'far';
    restEyeFollowScale:number;
    peek:number;peekTransform:{tx:number;ty:number;rot:number;pivotX:number;pivotY:number};
  },drawDesk:(kind:'keyboard'|'mouse')=>void){
    const scale=(pose.base-pose.top)/833,ox=pose.center-635.5*scale,oy=pose.base-944*scale+Math.sin(pose.time*2)*.6;
    const pivot={x:ox+675*scale,y:oy+850*scale};
    const lean=pose.lean+this.petMotion.step(pose.time,pose.petX,pose.happy&&!pose.privacy);
    const blinking=ditaBlinking(pose.time);
    const tuftAngle=this.tuft.step(pose.time,pose.lean,pose.privacy ? .5 : pose.gazeX,pose.privacy?'idle':pose.mode);
    if(pose.privacy){this.mode=this.previousMode='idle';this.changedAt=-Infinity;}
    else if(this.mode!==pose.mode){this.previousMode=this.mode;this.mode=pose.mode;this.changedAt=pose.time;}
    const mix=Math.max(0,Math.min(1,(pose.time-this.changedAt)/.12));
    const kindFor=(mode:DitaHandMode,kind:string)=> mode==='idle'?kind==='idle':mode==='ready'?kind==='keyboard-left'||kind==='keyboard-right':mode==='mouse'?kind==='mouse-left'||kind==='mouse-right':kind==='keyboard-right'||kind===(pose.leftVariant==='far'?'keyboard-left-far':'keyboard-left');
    const start=(layer:Layer)=>{
      ctx.save();
      // The PSD desk layers are placement guides. Keep the body behind the
      // functional keyboard, while retaining every character layer's order.
      if(layer.kind==='base'&&pose.peek<.004){ctx.beginPath();ctx.rect(-2000,-2000,4000,pose.deskTop+2000);ctx.clip();}
      if(pose.peek>.004){const p=pose.peekTransform;ctx.translate(p.pivotX+p.tx,p.pivotY+p.ty);ctx.rotate(p.rot);ctx.translate(-p.pivotX,-p.pivotY);}
      ctx.translate(pivot.x,pivot.y);ctx.rotate(lean);ctx.translate(-pivot.x,-pivot.y);
    };
    const draw=(layer:Layer,alpha:number)=>{
      const image=this.images.get(layer.file);if(!image?.complete||!image.naturalWidth||alpha<=0)return;
      start(layer);ctx.globalAlpha*=alpha*layer.opacity/255;
      const kind=layer.kind;
      const anchors:Record<string,[Point,Point,Point|null]>={
        'keyboard-left':[{x:560,y:700},{x:540,y:980},pose.left],
        'keyboard-left-far':[{x:560,y:700},{x:590,y:990},pose.left],
        'keyboard-right':[{x:775,y:690},{x:887,y:966},pose.right],
        'mouse-left':[{x:560,y:710},{x:350,y:925},pose.left],
        'mouse-right':[{x:775,y:700},{x:800,y:966},pose.right],
      };
      const arm=anchors[kind];
      if(arm&&!pose.privacy&&this.mode!=='idle'&&this.mode!=='ready'&&kindFor(this.mode,kind)){
        const [shoulder,tip,target]=arm;
        const joint={x:ox+shoulder.x*scale,y:oy+shoulder.y*scale},rest={x:ox+tip.x*scale,y:oy+tip.y*scale};
        const dx=(target??rest).x-pivot.x,dy=(target??rest).y-pivot.y;
        const goal=target?{x:pivot.x+dx*Math.cos(pose.lean)+dy*Math.sin(pose.lean),y:pivot.y-dx*Math.sin(pose.lean)+dy*Math.cos(pose.lean)}:rest;
        const length=Math.hypot(tip.x-shoulder.x,tip.y-shoulder.y),to=limitReach(joint,goal,length*scale*1.35);
        ctx.translate(joint.x,joint.y);ctx.rotate(Math.atan2(to.y-joint.y,to.x-joint.x));
        ctx.scale(Math.hypot(to.x-joint.x,to.y-joint.y)/length,scale);
        ctx.rotate(-Math.atan2(tip.y-shoulder.y,tip.x-shoulder.x));ctx.translate(-shoulder.x,-shoulder.y);
      }else{
        ctx.translate(ox,oy);ctx.scale(scale,scale);
        if(kind==='eyes'||kind==='pupils'){
          const gazeX = Math.max(0, Math.min(1, pose.gazeX)) - .5;
          const gazeY = Math.max(0, Math.min(1, pose.gazeY)) - .5;
          if (pose.resting && pose.restEyeFollowScale > 0) {
            const { x, y, width, height } = layer;
            const [rangeX, rangeY] = kind === 'pupils' ? [32, 21] : [25, 16];
            const dx = gazeX * rangeX * pose.restEyeFollowScale;
            const dy = gazeY * rangeY * pose.restEyeFollowScale;
            const leftWidth = REST_EYE_SPLIT_X - x;
            const rightWidth = width - leftWidth;
            ctx.drawImage(image, 0, 0, leftWidth, height, x + dx * REST_LEFT_EYE_GAZE_X_SCALE, y + dy, leftWidth, height);
            ctx.drawImage(image, leftWidth, 0, rightWidth, height, REST_EYE_SPLIT_X + dx, y + dy, rightWidth, height);
            ctx.restore();
            return;
          }
          if (!pose.resting) ctx.translate(gazeX * 12, gazeY * 8);
        }
        if(kind==='tuft'){const root=pose.resting?624:580;ctx.translate(root,280);ctx.rotate(tuftAngle);ctx.translate(-root,-280);}
        if(pose.resting&&kind==='happy'&&[102,103].includes(layer.index))ctx.translate(41,-13);
      }
      if(blinking&&!pose.resting&&layer.index===101){
        // Keep normal brows and mouth, masking only the open eyelash band.
        ctx.beginPath();ctx.rect(-1000,-1000,3000,1530);ctx.rect(-1000,590,3000,2000);ctx.clip();
      }
      ctx.drawImage(image,layer.x,layer.y,layer.width,layer.height);ctx.restore();
    };
    // PSD descendants are stored bottom to top; never regroup body, hair and arms.
    drawDesk('mouse');drawDesk('keyboard');
    const layers:Layer[]=pose.resting?[...rest.layers,...manifest.layers.filter(l=>l.kind==='happy'&&[102,103].includes(l.index))]:manifest.layers;
    for(const layer of layers){
      if(layer.kind==='keyboard'||layer.kind==='mouse'||layer.kind==='cat-mouse')continue;
      if(layer.kind==='happy'){if(pose.happy&&!pose.privacy)draw(layer,1);continue;}
      if(layer.kind==='closed-eyes'){if(blinking&&!pose.happy)draw(layer,1);continue;}
      if(layer.kind==='normal-face'){if(!pose.happy)draw(layer,1);continue;}
      if(layer.kind==='open-eyes'||layer.kind==='eye-white'){if(!pose.happy&&!blinking)draw(layer,1);continue;}
      if(layer.kind==='base'||layer.kind==='tuft'){draw(layer,1);continue;}
      if(layer.kind==='eyes'||layer.kind==='pupils'){
        if(!pose.privacy&&!pose.happy&&!blinking)draw(layer,1);
        continue;
      }
      const alpha=(kindFor(this.previousMode,layer.kind)?1-mix:0)+(kindFor(this.mode,layer.kind)?mix:0);
      draw(layer,alpha);
    }
  }
}
