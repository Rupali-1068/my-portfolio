import './style.css';
import '@fontsource-variable/bricolage-grotesque';
import '@fontsource-variable/familjen-grotesk';
import '@fontsource/dancing-script/700.css';
import Lenis from 'lenis';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const heroCanvas = document.querySelector('.hero-canvas');
const ctx = heroCanvas.getContext('2d', { alpha: false });
const contactCanvas = document.querySelector('.contact-portrait canvas');
const contactCtx = contactCanvas.getContext('2d', { alpha: false });
const manifest = await fetch(`${import.meta.env.BASE_URL}frames.json`).then(r => r.json());
const images = await Promise.all(manifest.frames.map(async frame => {
  const image = new Image(); image.src = `${import.meta.env.BASE_URL}${frame.file.replace(/^\//, '')}`; await image.decode();
  return { ...frame, image };
}));
const center = new Image(); center.src = `${import.meta.env.BASE_URL}center.webp`; await center.decode();
document.body.classList.add('ready');
const anchors = images.map((frame, index) => ({ ...frame, index })).filter(frame => !frame.neutral);
const lookup = Array.from({ length: 720 }, (_, step) => {
  const angle = step * 0.5;
  let best = anchors[0], distance = Infinity;
  for (const frame of anchors) {
    const delta = Math.abs(((frame.angle - angle + 540) % 360) - 180);
    if (delta < distance) { best = frame; distance = delta; }
  }
  return best;
});
const pointer = { x: innerWidth * .68, y: innerHeight * .46, active: false };
let currentAngle = 270, lastTime = 0, lastFrame = null, tick = 0;
const centerPoint = () => ({ x: innerWidth * .5, y: innerHeight * .49 });
function fitCanvas(canvas) {
  const rect = canvas.getBoundingClientRect(), dpr = Math.min(devicePixelRatio || 1, 2);
  const w = Math.max(1, Math.round(rect.width * dpr)), h = Math.max(1, Math.round(rect.height * dpr));
  if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
}
function drawImageCover(context, canvas, image, zoom = 1) {
  const w = canvas.width, h = canvas.height;
  context.fillStyle = '#E7AD44'; context.fillRect(0, 0, w, h);
  const scale = Math.max(w / image.width, h / image.height) * zoom;
  const dw = image.width * scale, dh = image.height * scale;
  context.drawImage(image, (w - dw) / 2, (h - dh) / 2, dw, dh);
}
function renderTick(time, log = false) {
  fitCanvas(heroCanvas); fitCanvas(contactCanvas);
  const dt = lastTime ? Math.min((time - lastTime) / 1000, 1 / 30) : 1 / 60; lastTime = time;
  let target;
  if (reduced) target = 270;
  else if (!pointer.active && scrollY < 2) target = (270 + time * .008) % 360;
  else if (scrollY > 2 && scrollY < innerHeight * .92) target = 90;
  else {
    const p = centerPoint();
    const dx = pointer.x - p.x, dy = pointer.y - p.y;
    if (Math.hypot(dx, dy) < Math.min(innerWidth, innerHeight) * .12) target = null;
    else target = (Math.atan2(dy, dx) * 180 / Math.PI + 360) % 360;
  }
  if (target !== null) {
    const delta = ((target - currentAngle + 540) % 360) - 180;
    const alpha = 1 - Math.pow(1 - .16, dt * 60);
    let step = delta * alpha;
    const maxStep = 420 * dt;
    step = Math.max(-maxStep, Math.min(maxStep, step));
    currentAngle = (currentAngle + step + 360) % 360;
  }
  let frame = null;
  if (!reduced && target !== null) frame = lookup[Math.round(currentAngle * 2) % 720];
  const next = target === null || reduced ? center : frame?.image || center;
  drawImageCover(ctx, heroCanvas, next); lastFrame = next;
  // Contact portrait uses the same single still, framed tightly around the face.
  const contactStill = target === null || reduced ? center : frame?.image || center;
  contactCtx.fillStyle = '#E7AD44'; contactCtx.fillRect(0, 0, contactCanvas.width, contactCanvas.height);
  const s = contactCanvas.width / 430;
  contactCtx.drawImage(contactStill, 420, 42, 440, 440, 0, 0, 430 * s, 430 * s);
  if (log) return target === null ? 'center' : frame?.file?.split('/').pop() || 'center';
  if (tick < 8 || tick % 8 === 0) window.__trackingLog?.push({ tick, angle: Number(currentAngle.toFixed(1)), frame: target === null ? 'center' : frame?.file?.split('/').pop() });
  tick++;
  if (!reduced && !log) requestAnimationFrame(renderTick);
}
window.__renderTick = renderTick;
window.__trackingLog = [];
window.__simulateTracking = (ticks = 60, from = 180, to = 0) => {
  currentAngle = from; lastTime = 0; pointer.active = true;
  const p = centerPoint(), radius = Math.min(innerWidth, innerHeight) * .35;
  const result = [];
  for (let i = 0; i < ticks; i++) {
    const angle = (from + (to - from) * i / Math.max(1, ticks - 1)) * Math.PI / 180;
    pointer.x = p.x + Math.cos(angle) * radius; pointer.y = p.y + Math.sin(angle) * radius;
    result.push(renderTick(i * 1000 / 60, true));
  }
  return result;
};
addEventListener('pointermove', event => { pointer.x = event.clientX; pointer.y = event.clientY; pointer.active = true; }, { passive: true });
addEventListener('resize', () => { fitCanvas(heroCanvas); fitCanvas(contactCanvas); });
renderTick(0);

const dot = document.querySelector('.cursor-dot'), ring = document.querySelector('.cursor-ring');
let mx = innerWidth / 2, my = innerHeight / 2, rx = mx, ry = my;
addEventListener('pointermove', e => { mx = e.clientX; my = e.clientY; }, { passive: true });
function cursorLoop() { if (!reduced) { rx += (mx-rx)*.14; ry += (my-ry)*.14; dot.style.transform = `translate(${mx}px,${my}px) translate(-50%,-50%)`; ring.style.transform = `translate(${rx}px,${ry}px) translate(-50%,-50%)`; requestAnimationFrame(cursorLoop); } }
if (!reduced) cursorLoop();
document.querySelectorAll('a').forEach(link => { link.addEventListener('mouseenter', () => document.body.classList.add('hovering')); link.addEventListener('mouseleave', () => document.body.classList.remove('hovering')); });

if (!reduced) {
  const lenis = new Lenis({ duration: 1.15, smoothWheel: true, wheelMultiplier: .9 });
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add(time => lenis.raf(time * 1000)); gsap.ticker.lagSmoothing(0);
  gsap.fromTo('.statement span', { color: '#d8c8a6' }, { color: '#a97318', stagger: .08, ease: 'none', scrollTrigger: { trigger: '.about', start: 'top top', end: '+=90%', scrub: true, pin: true } });
  gsap.utils.toArray('.skill-track').forEach((row, i) => gsap.fromTo(row, { xPercent: i % 2 ? 12 : -12 }, { xPercent: i % 2 ? -12 : 12, ease: 'none', scrollTrigger: { trigger: '.skills', start: 'top bottom', end: 'bottom top', scrub: true } }));
  const rail = document.querySelector('.project-rail');
  gsap.to(rail, { x: () => -(rail.scrollWidth - innerWidth + 100), ease: 'none', scrollTrigger: { trigger: '.work', start: 'top top', end: () => `+=${rail.scrollWidth - innerWidth}`, scrub: true, pin: true, invalidateOnRefresh: true } });
  gsap.to('.rail-progress span', { scaleX: 1, ease: 'none', scrollTrigger: { trigger: '.work', start: 'top top', end: () => `+=${rail.scrollWidth - innerWidth}`, scrub: true } });
  gsap.fromTo('.timeline-fill', { scaleY: 0 }, { scaleY: 1, ease: 'none', transformOrigin: 'top', scrollTrigger: { trigger: '.timeline', start: 'top 70%', end: 'bottom 70%', scrub: true } });
  gsap.utils.toArray('.timeline-row').forEach((row, i) => gsap.from(row, { x: i % 2 ? 40 : -40, opacity: 0, duration: .8, scrollTrigger: { trigger: row, start: 'top 84%' } }));
  gsap.from('.contact-portrait', { scale: .7, opacity: 0, duration: .9, ease: 'back.out(1.7)', scrollTrigger: { trigger: '.contact', start: 'top 80%' } });
  addEventListener('load', () => ScrollTrigger.refresh());
}
