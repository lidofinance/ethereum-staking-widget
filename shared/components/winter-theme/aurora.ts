// Northern lights: curtains of vertical rays drawn with a pre-rendered
// gradient sprite, additive blending. The canvas box is a fraction of the
// visible size (a third on desktop, two thirds on phones), blurred and
// scaled up in CSS, so per frame this is ~1k cheap drawImage calls.

type Curtain = {
  sprite: number;
  base: number;
  amp: number;
  freq: number;
  speed: number;
  height: number;
  alpha: number;
  phase: number;
};

const CURTAINS: Curtain[] = [
  {
    sprite: 0,
    base: 0.7,
    amp: 0.1,
    freq: 0.0065,
    speed: 0.00021,
    height: 0.66,
    alpha: 0.95,
    phase: 0,
  },
  {
    sprite: 1,
    base: 0.58,
    amp: 0.12,
    freq: 0.0048,
    speed: -0.00015,
    height: 0.56,
    alpha: 0.75,
    phase: 2.1,
  },
  {
    sprite: 2,
    base: 0.8,
    amp: 0.07,
    freq: 0.009,
    speed: 0.00027,
    height: 0.42,
    alpha: 0.55,
    phase: 4.2,
  },
];

// [core, top] rgb pairs: green core, then the Lido gradient blue, lilac, peach
const SPRITE_COLORS: [string, string][] = [
  ['60,255,190', '90,150,255'],
  ['90,150,255', '190,140,255'],
  ['200,150,255', '255,180,170'],
];

// the canvas box is already small (scaled up in CSS): draw 1:1
const SCALE = 1;
// The curtains are tuned for a box scaled up 3x. A box scaled up less has
// more columns per screen pixel: positions are converted, so the pattern
// keeps its on-screen size (and the overlap of the 2px rays, so brightness)
const REFERENCE_SCALE = 3;

const makeSprite = (core: string, top: string): HTMLCanvasElement => {
  const c = document.createElement('canvas');
  c.width = 2;
  c.height = 256;
  const g = c.getContext('2d');
  if (!g) return c;
  const gr = g.createLinearGradient(0, 256, 0, 0);
  gr.addColorStop(0, `rgba(${core},0)`);
  gr.addColorStop(0.06, `rgba(${core},1)`);
  gr.addColorStop(0.3, `rgba(${core},0.55)`);
  gr.addColorStop(0.65, `rgba(${top},0.3)`);
  gr.addColorStop(1, `rgba(${top},0)`);
  g.fillStyle = gr;
  g.fillRect(0, 0, 2, 256);
  return c;
};

export class AuroraPainter {
  private sprites: HTMLCanvasElement[] | null = null;
  // how much CSS scales the canvas up
  private scale = REFERENCE_SCALE;

  // a finer canvas than the reference one (phones)
  get fine(): boolean {
    return this.scale < REFERENCE_SCALE - 0.01;
  }

  // Returns false while the canvas is hidden (light theme), so the caller
  // can back off instead of polling layout every frame
  draw(canvas: HTMLCanvasElement, time: number): boolean {
    const W = canvas.offsetWidth;
    const H = canvas.offsetHeight;
    if (!W || !H) return false;

    const AW = Math.round(W * SCALE);
    const AH = Math.round(H * SCALE);
    if (canvas.width !== AW || canvas.height !== AH) {
      canvas.width = AW;
      canvas.height = AH;
    }
    const ctx = canvas.getContext('2d');
    if (!ctx) return false;
    this.scale = canvas.getBoundingClientRect().width / W || REFERENCE_SCALE;
    // canvas column -> column of the reference (3x) canvas
    const unit = this.scale / REFERENCE_SCALE;

    if (!this.sprites) {
      this.sprites = SPRITE_COLORS.map(([core, top]) => makeSprite(core, top));
    }

    ctx.clearRect(0, 0, AW, AH);
    ctx.globalCompositeOperation = 'lighter';

    for (const cu of CURTAINS) {
      const sprite = this.sprites[cu.sprite];
      const pulse = 0.75 + 0.25 * Math.sin(time * 0.00035 + cu.phase);
      for (let x = 0; x < AW; x += 1) {
        const u = x * unit;
        const y =
          AH *
          (cu.base +
            cu.amp * Math.sin(u * cu.freq + time * cu.speed + cu.phase) +
            cu.amp *
              0.45 *
              Math.sin(u * cu.freq * 2.7 - time * cu.speed * 1.8));
        const ray =
          0.5 +
          0.5 *
            Math.sin(u * 0.11 + time * 0.0016 + cu.phase) *
            Math.sin(u * 0.017 - time * 0.0006);
        // fade out towards the screen edges
        const envelope = Math.sin(Math.PI * (x / AW));
        const len = AH * cu.height * (0.55 + 0.45 * ray);
        ctx.globalAlpha = Math.max(
          0,
          cu.alpha * pulse * (0.35 + 0.65 * ray) * (0.4 + 0.6 * envelope),
        );
        ctx.drawImage(sprite, x, y - len, 2, len);
      }
    }

    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
    return true;
  }
}
