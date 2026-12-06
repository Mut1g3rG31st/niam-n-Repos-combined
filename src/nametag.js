// Minecraft-style nametag: a billboard sprite floating above the avatar's head.
// Lives in the avatar's root group, so it scales with the model but does not tilt with the head.
import * as THREE from 'three';

const FONT_PX = 16;    // size the text is drawn at on the canvas
const HEAD_TOP = 32;   // y of the top of the head in avatar units (feet at 0)

// The font file sits next to this module (src/Minecraftia-Regular.ttf), so the server
// that serves the .js files serves it too, for the control page and the OBS overlay.
let fontPromise = null;
function loadFont() {
  fontPromise ||= new FontFace('Minecraftia', `url("${new URL('./Minecraftia-Regular.ttf', import.meta.url)}")`)
    .load()
    .then((f) => { document.fonts.add(f); return true; })
    .catch((e) => { console.warn('Nametag font not found, using fallback', e); return false; });
  return fontPromise;
}

export class Nametag {
  constructor() {
    this.material = new THREE.SpriteMaterial({ transparent: true, depthTest: false, depthWrite: false, toneMapped: false });
    this.sprite = new THREE.Sprite(this.material);
    this.sprite.center.set(0.5, 0);   // anchor at the bottom middle
    this.sprite.renderOrder = 999;
    this.sprite.frustumCulled = false;
    this.sprite.visible = false;

    this.width = this.height = 1;
    this.key = '';
    this.fontReady = false;
    loadFont().then((ok) => { this.fontReady = ok; this.key = ''; });   // redraw once the font is there
  }

  /** cfg: settings.nametag = { enabled, text, color, bgOpacity, height, size } */
  update(cfg) {
    const text = (cfg?.text || '').trim();
    const on = !!cfg?.enabled && text.length > 0;
    this.sprite.visible = on;
    if (!on) return;

    const key = `${text}|${cfg.color}|${cfg.bgOpacity}|${this.fontReady}`;
    if (key !== this.key) { this.key = key; this.rebuild(text, cfg); }

    this.sprite.position.y = HEAD_TOP + cfg.height;
    this.sprite.scale.set(this.width * cfg.size, this.height * cfg.size, 1);
  }

  /** Draws the tag onto a brand-new canvas + texture and swaps it in (no texture reuse). */
  rebuild(text, cfg) {
    const padX = 6, padY = 3;
    const font = `${FONT_PX}px Minecraftia, monospace`;
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    ctx.font = font;
    const w = Math.ceil(ctx.measureText(text).width) + padX * 2;
    const h = FONT_PX + padY * 2;

    canvas.width = w;    // resizing resets the context state, so set the font again
    canvas.height = h;
    ctx.font = font;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = `rgba(0,0,0,${cfg.bgOpacity})`;
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = cfg.color;
    ctx.fillText(text, w / 2, h / 2 + 1);

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.magFilter = tex.minFilter = THREE.NearestFilter;   // crisp pixels
    tex.generateMipmaps = false;

    const old = this.material.map;
    this.material.map = tex;
    this.material.needsUpdate = true;
    old?.dispose();

    this.width = w;
    this.height = h;
  }
}
