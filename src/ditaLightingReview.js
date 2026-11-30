import manifest from './assets/dita-gamepad/layers.json';
import { DitaHeadsetLighting } from './ditaHeadsetLighting';

const urls = import.meta.glob('./assets/dita-gamepad/*.png', {
  eager: true, query: '?url', import: 'default',
});
const visibleLayers = manifest.layers.filter(({ role }) => !['low', 'feather', 'closed'].includes(role));
const ideas = [
  { id: 'lime-chase', mode: 'yellow', label: 'B · 黄绿追光', description: '金色亮带绕耳罩流动，耳尖在黄绿之间渐变。' },
  { id: 'pastel-prism', mode: 'rainbow', label: 'C · 柔和虹彩', description: '耳罩与耳尖在相邻的虹彩色之间缓慢过渡。' },
];
const grid = document.getElementById('grid');
const cards = ideas.map(idea => {
  const article = document.createElement('article');
  article.id = idea.id;
  article.innerHTML = `<div class="figure"><canvas width="624" height="620"></canvas></div>
    <div class="caption"><h2>${idea.label}</h2><p>${idea.description}</p></div>`;
  grid.append(article);
  const ctx = article.querySelector('canvas').getContext('2d');
  return { idea, ctx, canvas: ctx.canvas };
});
const layers = visibleLayers.map(layer => {
  const image = new Image();
  image.src = urls[`./assets/dita-gamepad/${layer.file}`];
  return {...layer, image};
});
const mask = layers.find(layer => layer.role === 'light');
const lighting = new DitaHeadsetLighting();
let paused = false, clock = .48, previous = 0, lastDraw = 0;

function draw(time) {
  const close = document.body.dataset.zoom === 'close';
  for (const {idea,ctx,canvas} of cards) {
    ctx.clearRect(0,0,canvas.width,canvas.height);
    ctx.save();
    if (close) {
      const scale = 1.16;
      ctx.translate(canvas.width/2-755*scale, 32-240*scale);
      ctx.scale(scale,scale);
    } else {
      const scale = .62;
      ctx.translate(canvas.width/2-857*scale, 13-238*scale);
      ctx.scale(scale,scale);
    }
    const lit = lighting.frame(mask.image, time, idea.mode);
    for (const layer of layers) {
      ctx.globalAlpha=layer.opacity/255;
      ctx.drawImage(layer.role === 'light' ? lit : layer.image,layer.x,layer.y);
    }
    ctx.restore();
  }
}
function tick(now) {
  if (!paused && previous) clock += Math.min(.05,(now-previous)/1000);
  previous=now;
  if (!paused && now-lastDraw>=29) {draw(clock);lastDraw=now;}
  requestAnimationFrame(tick);
}
document.getElementById('pause').onclick=event=>{
  paused=!paused; event.currentTarget.textContent=paused?'播放':'暂停';
};
document.getElementById('zoom').onclick=event=>{
  const close=document.body.dataset.zoom!=='close';
  document.body.dataset.zoom=close?'close':'normal';
  event.currentTarget.textContent=close?'实际大小':'近看耳机';draw(clock);
};
document.getElementById('background').onclick=event=>{
  const light=document.body.dataset.background!=='light';
  document.body.dataset.background=light?'light':'dark';
  event.currentTarget.textContent=light?'深色背景':'浅色背景';
};
Promise.all(layers.map(layer=>layer.image.decode())).then(()=>{
  draw(clock);
  window.lightingReview={ renderAt(t) {paused=true;clock=t;draw(t);} };
  requestAnimationFrame(tick);
}).catch(error=>{document.body.dataset.error=String(error);console.error(error);});
