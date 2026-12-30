// The pictures in tx/ were rendered once on a PC (see tx/CREDITS.txt). The phone only has to show them.
import * as THREE from 'three';
import { S } from './save.js';
// 1 on weak devices or the Light setting, otherwise 2: half size or full size pictures.
export const HI = S.gfx === 0 || (navigator.deviceMemory || 4) <= 2 ? 1 : 2;
export const LIGHT = S.gfx === 0;
const wait = []; let done = 0;
// Resolves when every picture asked for so far has arrived. A missing file never blocks the game.
export async function ready(step = () => {}) { let n = 0; while (n < wait.length) { n = wait.length; await Promise.all(wait.map(p => p.then(() => step(done / wait.length)))); } }
async function get(src, half) {
  const i = new Image(); i.src = src; await i.decode(); if (!half) return i;
  const w = Math.round(i.width / 2), h = Math.round(i.height / 2); try { return await createImageBitmap(i, { resizeWidth: w, resizeHeight: h, resizeQuality: 'medium', premultiplyAlpha: 'none', imageOrientation: 'flipY' }); } catch { const c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').drawImage(i, 0, 0, w, h); return c; }
}
const kept = {}, grey = document.createElement('canvas'); grey.width = grey.height = 4; { const x = grey.getContext('2d'); x.fillStyle = '#8d8d88'; x.fillRect(0, 0, 4, 4); } // stands in until a picture arrives
export function picture(name, { repeat, soft, aniso = 4 } = {}) {
  if (kept[name]) return kept[name]; const t = kept[name] = new THREE.Texture(grey); t.needsUpdate = true; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = LIGHT ? 1 : aniso; if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping; if (soft) { t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; }
  wait.push(get('tx/' + name, HI === 1).then(i => { if (self.ImageBitmap && i instanceof ImageBitmap) t.flipY = false; t.dispose(); t.image = i; t.needsUpdate = true; }).catch(e => console.warn('Missing picture', name, e)).finally(() => done++)); return t;
}
const grainI = new Image(); wait.push(new Promise(ok => { grainI.onload = grainI.onerror = ok; grainI.src = 'tx/grain.webp'; }));
// Lays real concrete grain over a painted sign. size = how many pixels one picture covers.
export function grain(x, X, Y, W, H, size = 256, a = .5, mode = 'overlay') {
  if (!grainI.width) return; x.save(); x.beginPath(); x.rect(X, Y, W, H); x.clip(); x.globalAlpha = a; x.globalCompositeOperation = mode; const k = size / grainI.width; x.translate(X, Y); x.scale(k, k); x.fillStyle = x.createPattern(grainI, 'repeat'); x.fillRect(0, 0, W / k, H / k); x.restore();
}
