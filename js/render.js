/* ============================================================
   DEEPWOKEN — canvas renderer
   Low-resolution pixel scene, integer-scaled to the viewport.
   ============================================================ */

import { spriteRows, paletteFor, ENEMY_SPRITE } from './sprites.js'
import { LAYER_BY_N } from './data.js'

const VIRTUAL_H = 320

const clamp = (v, a, b) => Math.max(a, Math.min(b, v))
const rnd = (s) => {
  let x = s | 0
  return () => {
    x ^= x << 13; x ^= x >>> 17; x ^= x << 5
    return ((x >>> 0) % 100000) / 100000
  }
}

function hex(h) {
  const n = parseInt(h.slice(1), 16)
  return [n >> 16 & 255, n >> 8 & 255, n & 255]
}
function mix(a, b, t) {
  const A = hex(a), B = hex(b)
  const c = A.map((v, i) => Math.round(v + (B[i] - v) * t))
  return `rgb(${c[0]},${c[1]},${c[2]})`
}

const State = {
  canvas: null,
  ctx: null,
  W: 512,
  H: VIRTUAL_H,
  mode: 'title',
  opts: {},
  time: 0,
  last: 0,
  battle: null,
  fx: [],
  shake: 0,
  particles: null,
  flash: 0,
  glowTarget: null
}

function resize() {
  const c = State.canvas
  if (!c) return
  const vw = Math.max(320, window.innerWidth)
  const vh = Math.max(320, window.innerHeight)
  const h = VIRTUAL_H
  const w = clamp(Math.round(h * (vw / vh)), 150, 720)
  if (c.width !== w || c.height !== h) {
    c.width = w
    c.height = h
  }
  State.W = w
  State.H = h
  State.particles = makeParticles()
}

function makeParticles() {
  const rand = rnd(9137 + State.mode.length * 71)
  return Array.from({ length: 54 }, (_, i) => ({
    x: rand() * State.W,
    y: rand() * State.H,
    s: .4 + rand() * .9,
    v: .2 + rand() * .8,
    p: rand() * Math.PI * 2,
    k: i % 4
  }))
}

/* ---------------------------------------------------------- primitives */
function px(x, y, w, h, color) {
  const c = State.ctx
  c.fillStyle = color
  c.fillRect(Math.round(x), Math.round(y), Math.max(1, Math.round(w)), Math.max(1, Math.round(h)))
}
function bands(x, y, w, h, top, bottom, count = 14) {
  for (let i = 0; i < count; i++) {
    px(x, y + (h / count) * i, w, h / count + 1, mix(top, bottom, i / (count - 1)))
  }
}
function dither(x, y, w, h, color, density, seed = 1) {
  const rand = rnd(seed)
  const c = State.ctx
  c.fillStyle = color
  for (let yy = 0; yy < h; yy += 2) {
    for (let xx = 0; xx < w; xx += 2) {
      if (rand() < density) c.fillRect(Math.round(x + xx), Math.round(y + yy), 1, 1)
    }
  }
}
function starfield(w, h, count, seed, color = '#d8d2c4') {
  const rand = rnd(seed)
  for (let i = 0; i < count; i++) {
    const x = rand() * w, y = rand() * h * .72
    const tw = .5 + .5 * Math.sin(State.time * (.5 + rand()) + i)
    State.ctx.globalAlpha = .25 + tw * .55
    px(x, y, rand() > .9 ? 2 : 1, 1, color)
  }
  State.ctx.globalAlpha = 1
}
function disc(cx, cy, r, color) {
  const c = State.ctx
  const rr = Math.max(1, r)
  c.fillStyle = color
  const y0 = Math.round(cy - rr)
  const y1 = Math.round(cy + rr)
  for (let y = y0; y <= y1; y++) {
    const dy = y + .5 - cy
    const half = Math.sqrt(Math.max(0, rr * rr - dy * dy))
    if (half < .5) continue
    c.fillRect(Math.round(cx - half), y, Math.max(1, Math.round(half * 2)), 1)
  }
}
function discE(cx, cy, rx, ry, color) {
  const c = State.ctx
  c.fillStyle = color
  const y0 = Math.round(cy - ry)
  const y1 = Math.round(cy + ry)
  for (let y = y0; y <= y1; y++) {
    const dy = (y + .5 - cy) / ry
    const half = rx * Math.sqrt(Math.max(0, 1 - dy * dy))
    if (half < .5) continue
    c.fillRect(Math.round(cx - half), y, Math.max(1, Math.round(half * 2)), 1)
  }
}
function pixelCircle(cx, cy, r, color, steps = 16) {
  State.ctx.fillStyle = color
  for (let i = 0; i < steps; i++) {
    const a0 = (i / steps) * Math.PI * 2
    const a1 = ((i + 1) / steps) * Math.PI * 2
    const x0 = cx + Math.cos(a0) * r, y0 = cy + Math.sin(a0) * r
    const x1 = cx + Math.cos(a1) * r, y1 = cy + Math.sin(a1) * r
    const steps2 = Math.max(2, Math.round(r * 2))
    for (let s = 0; s <= steps2; s++) {
      const t = s / steps2
      px(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, 1, 1, color)
    }
  }
}
function mountainRange(y, w, color, seed, height = 60, step = 7) {
  const rand = rnd(seed)
  State.ctx.fillStyle = color
  let h = height * (.45 + rand() * .55)
  for (let x = -step; x < w + step; x += step) {
    h = clamp(h + (rand() - .5) * height * .55, height * .16, height)
    const top = y - h
    State.ctx.fillRect(x, Math.round(top), step + 1, Math.round(y - top))
    // flat pixel shoulders
    State.ctx.fillRect(x + Math.floor(step / 3), Math.round(top + 3), Math.floor(step / 2), 2)
  }
}
function stalactites(w, maxH, color, seed) {
  const rand = rnd(seed)
  State.ctx.fillStyle = color
  let x = -4
  while (x < w) {
    const ww = 3 + Math.floor(rand() * 8)
    const hh = 8 + rand() * maxH
    State.ctx.fillRect(x, 0, ww, Math.round(hh))
    State.ctx.fillRect(x + 1, Math.round(hh), Math.max(1, ww - 2), Math.round(hh * .12))
    x += ww + 4 + rand() * 12
  }
}
function ground(y, w, palette, seed = 3) {
  bands(0, y, w, State.H - y, palette.ground, palette.ground2, 9)
  const rand = rnd(seed)
  for (let i = 0; i < 28; i++) {
    const x = rand() * w, len = 2 + rand() * 12, yy = y + rand() * (State.H - y)
    px(x, yy, len, 1, mix(palette.ground2, '#000000', .25))
  }
  // rim light
  px(0, y, w, 1, mix(palette.ground, palette.accent, .45))
  px(0, y + 1, w, 1, mix(palette.ground, '#000000', .25))
}

/* ---------------------------------------------------------- sprites */
function drawSprite(key, paletteName, x, y, scale, opts = {}) {
  const rows = spriteRows(key)
  const pal = paletteFor(paletteName)
  const c = State.ctx
  const h = rows.length
  let w = 0
  for (const r of rows) w = Math.max(w, r.length)
  const sx = opts.flip ? -scale : scale
  c.save()
  c.translate(Math.round(x), Math.round(y))
  c.scale(sx, scale)
  if (opts.alpha != null) c.globalAlpha = opts.alpha
  const flash = opts.flash > 0
  for (let ry = 0; ry < h; ry++) {
    const row = rows[ry]
    for (let rx = 0; rx < row.length; rx++) {
      const ch = row[rx]
      if (ch === '.' || ch === ' ') continue
      let color = pal[ch]
      if (!color) continue
      if (flash) color = opts.flash > .55 ? '#fff8e8' : mix(color, '#fff8e8', opts.flash * 1.6)
      c.fillStyle = color
      c.fillRect(rx - w / 2, ry - h, 1, 1)
    }
  }
  c.restore()
  c.globalAlpha = 1
}

function aura(x, y, r, color, alpha = .24, pulse = 1) {
  const c = State.ctx
  for (let i = 0; i < 4; i++) {
    const rr = r * (1 - i * .19) * (1 + Math.sin(State.time * 2 + i) * .02 * pulse)
    c.globalAlpha = alpha * (i + 1) / 5
    pixelCircle(x, y, rr, color, 14)
  }
  c.globalAlpha = 1
}

function drawSword(x, y, scale, swing, color = '#cdd5dd', trail = null) {
  const c = State.ctx
  c.save()
  c.translate(Math.round(x), Math.round(y))
  c.scale(scale, scale)
  c.rotate(-0.42 + swing)
  // hilt
  c.fillStyle = '#4a3524'; c.fillRect(-1, -1, 2, 5)
  c.fillStyle = '#9b7047'; c.fillRect(-3, -1, 6, 1)
  // blade
  c.fillStyle = color
  c.fillRect(0, -13, 1, 12)
  c.fillRect(1, -15, 1, 12)
  c.fillStyle = '#f4f7fa'
  c.fillRect(0, -13, 1, 8)
  if (trail) {
    c.globalAlpha = .28
    c.fillStyle = trail
    c.fillRect(-2, -11, 1, 9)
    c.fillRect(-4, -8, 1, 7)
    c.globalAlpha = 1
  }
  c.restore()
}

function drawStaff(x, y, scale, color = '#b9a5e8') {
  const c = State.ctx
  c.save()
  c.translate(Math.round(x), Math.round(y))
  c.scale(scale, scale)
  c.fillStyle = '#3a2a24'
  c.fillRect(0, -18, 1, 17)
  c.fillStyle = color
  c.fillRect(-1, -21, 3, 3)
  c.fillStyle = '#fff4d2'
  c.fillRect(0, -20, 1, 1)
  c.restore()
}

function drawHammer(x, y, scale, color = '#9aa1aa') {
  const c = State.ctx
  c.save()
  c.translate(Math.round(x), Math.round(y))
  c.scale(scale, scale)
  c.fillStyle = '#4a3524'
  c.fillRect(0, -16, 1, 15)
  c.fillStyle = color
  c.fillRect(-4, -22, 9, 5)
  c.fillStyle = '#d77d3a'
  c.fillRect(-3, -21, 7, 1)
  c.restore()
}

function crown(x, y, scale, color = '#e0b45a') {
  const c = State.ctx
  c.save()
  c.translate(Math.round(x), Math.round(y))
  c.scale(scale, scale)
  c.fillStyle = color
  c.fillRect(-5, -2, 11, 2)
  c.fillRect(-5, -5, 2, 4)
  c.fillRect(0, -6, 1, 5)
  c.fillRect(3, -5, 2, 4)
  c.fillStyle = '#fff1b8'
  c.fillRect(-2, -4, 1, 1); c.fillRect(1, -5, 1, 1)
  c.restore()
}

function halo(x, y, scale, color = '#f4dca1') {
  const c = State.ctx
  c.save()
  c.translate(Math.round(x), Math.round(y))
  c.scale(scale, scale)
  c.globalAlpha = .9
  c.strokeStyle = color
  c.lineWidth = 1
  c.beginPath()
  c.ellipse(0, 0, 7, 2.2, 0, 0, Math.PI * 2)
  c.stroke()
  c.globalAlpha = .35
  c.fillStyle = color
  c.fillRect(-8, -1, 1, 1); c.fillRect(7, -1, 1, 1)
  c.restore()
  c.globalAlpha = 1
}

function statusAura(actor, x, y, scale, flip) {
  if (!actor || !actor.statuses) return
  const c = State.ctx
  const r = 15 * scale
  for (const st of actor.statuses) {
    if (st.type === 'burn') {
      for (let i = 0; i < 5; i++) {
        const t = State.time * 4 + i * 1.7
        const fx = x + Math.sin(t) * r * .55 + (flip ? -1 : 1) * i * 1.5
        const fy = y - 5 - ((t * 3) % (20 * scale))
        c.globalAlpha = .65
        px(fx, fy, 1 + (i % 2), 2, i % 2 ? '#ffb35c' : '#e26a3c')
      }
    } else if (st.type === 'chill') {
      for (let i = 0; i < 4; i++) {
        const t = State.time + i * 1.4
        px(x + Math.sin(t) * r * .7, y - 8 - ((t * 5 + i * 4) % (18 * scale)), 1, 1, '#c9eef4')
      }
    } else if (st.type === 'poison') {
      for (let i = 0; i < 4; i++) {
        const t = State.time * .7 + i * 1.9
        px(x + Math.cos(t) * r * .6, y - 4 - ((t * 4) % (16 * scale)), 1, 1, '#a7c66d')
      }
    }
  }
  c.globalAlpha = 1
}

/* ---------------------------------------------------------- scenes */
const PAL_SURFACE = { sky: '#10111c', sky2: '#262238', fog: '#3b3548', ground: '#211d29', ground2: '#0b0911', accent: '#9b8cc4', glow: '#6b5aa0', ember: '#e08a52', moon: '#f3e8cf' }

function titleScene() {
  const { W, H } = State
  bands(0, 0, W, H * .8, '#06060d', '#171221', 18)
  starfield(W, H, 70, 51)
  // moon
  const mx = W * .76, my = H * .23, mr = Math.min(34, W * .07)
  State.ctx.globalAlpha = .13
  disc(mx, my, mr * 1.9, '#d8c9a0')
  State.ctx.globalAlpha = 1
  disc(mx, my, mr, '#e9dfc7')
  State.ctx.globalAlpha = .18
  disc(mx - mr * .24, my - mr * .2, mr * .25, '#8b806d')
  disc(mx + mr * .3, my + mr * .2, mr * .16, '#8b806d')
  pixelCircle(mx, my, mr * 1.06, '#f3e8cf', 24)
  State.ctx.globalAlpha = 1
  // clouds
  for (let i = 0; i < 4; i++) {
    const x = ((State.time * (2 + i) + i * 90) % (W + 120)) - 60
    px(x, H * .12 + i * 9, 58 + i * 10, 2, 'rgba(160,150,170,.09)')
    px(x + 12, H * .12 + i * 9 + 2, 38, 1, 'rgba(160,150,170,.06)')
  }
  mountainRange(H * .64, W, '#0d0b14', 14, H * .33, 8)
  mountainRange(H * .69, W, '#08070d', 27, H * .24, 6)

  // ruined chapel silhouette
  const bx = W * .14, by = H * .705
  State.ctx.fillStyle = '#07060b'
  State.ctx.fillRect(bx, by - H * .11, W * .11, H * .11)
  State.ctx.fillRect(bx - 4, by - H * .17, W * .035, H * .07)
  State.ctx.fillRect(bx + W * .055, by - H * .2, W * .018, H * .09)
  State.ctx.fillRect(bx + W * .02, by - H * .045, W * .02, H * .045)
  // broken window glow
  px(bx + W * .025, by - H * .135, 3, 5, '#c98a4e')
  px(bx + W * .025, by - H * .12, 1, 2, '#f4dca1')

  // rift glow on the ground
  const rx = W * .62, ry = H * .78
  State.ctx.globalAlpha = .16
  disc(rx, ry, W * .11, '#7b4fc4')
  State.ctx.globalAlpha = .3
  disc(rx, ry, W * .06, '#a76ef0')
  pixelCircle(rx, ry, W * .075, '#c9a8ff', 18)
  State.ctx.globalAlpha = 1
  for (let i = 0; i < 8; i++) {
    const t = State.time * (1 + i * .1) + i
    px(rx + Math.sin(t) * W * .04, ry - ((State.time * 12 + i * 13) % (H * .18)), 1, 2 + i % 2, i % 2 ? '#c9a8ff' : '#7b4fc4')
  }

  // ground and cliff
  ground(H * .78, W, PAL_SURFACE, 9)
  State.ctx.fillStyle = '#07060b'
  State.ctx.beginPath()
  State.ctx.moveTo(0, H)
  State.ctx.lineTo(0, H * .86)
  State.ctx.lineTo(W * .12, H * .86)
  State.ctx.lineTo(W * .16, H * .9)
  State.ctx.lineTo(W * .22, H * .9)
  State.ctx.lineTo(W * .27, H)
  State.ctx.fill()

  // wanderer at the cliff
  const gx = W * .24, gy = H * .875
  const bob = Math.sin(State.time * 1.4) * .5
  drawSprite('wanderer', 'wanderer', gx, gy + bob, clamp(H / 175, 1.5, 2.3))
  drawSword(gx + 7 * clamp(H / 175, 1.5, 2.3), gy - 10 + bob, clamp(H / 175, 1.5, 2.3), 0, '#cdd5dd', '#7b4fc4')

  // ash particles
  const p = State.particles
  for (const q of p) {
    const y = (q.y + State.time * 4 * q.v) % H
    const x = q.x + Math.sin(State.time * .4 + q.p) * 6
    State.ctx.globalAlpha = .12 + q.s * .22
    px(x, y, 1, 1, q.k === 0 ? '#e08a52' : '#b9afa0')
  }
  State.ctx.globalAlpha = 1
}

function surfaceScene() {
  const { W, H } = State
  bands(0, 0, W, H * .76, '#12121d', '#2a263c', 16)
  starfield(W, H, 38, 11, '#c9c0ad')
  mountainRange(H * .58, W, '#14121d', 7, H * .26, 9)
  mountainRange(H * .66, W, '#0d0b13', 19, H * .2, 7)
  // ash clouds
  for (let i = 0; i < 5; i++) {
    const x = ((State.time * (3 + i * .7) + i * 110) % (W + 160)) - 80
    px(x, H * .17 + i * 10, 70 + i * 13, 2, 'rgba(180,170,180,.07)')
  }
  // chapel
  const bx = W * .6, by = H * .74
  State.ctx.fillStyle = '#08070d'
  State.ctx.fillRect(bx, by - H * .17, W * .16, H * .17)
  State.ctx.fillRect(bx - 5, by - H * .25, W * .05, H * .09)
  State.ctx.fillRect(bx + W * .09, by - H * .29, W * .025, H * .13)
  px(bx + W * .02, by - H * .13, 3, 6, '#c98a4e')
  px(bx + W * .12, by - H * .12, 2, 4, '#e0a35e')
  // rift
  const rx = W * .82, ry = H * .72
  State.ctx.globalAlpha = .24
  disc(rx, ry, W * .07, '#8a5bd8')
  State.ctx.globalAlpha = .45
  disc(rx, ry, W * .035, '#d3a8ff')
  State.ctx.globalAlpha = .55
  pixelCircle(rx, ry, W * .045, '#e6ccff', 16)
  State.ctx.globalAlpha = 1
  for (let i = 0; i < 10; i++) {
    const t = State.time + i * 1.37
    px(rx + Math.sin(t * 1.2) * W * .028, ry - ((State.time * 10 + i * 9) % (H * .2)), 1, 2, i % 2 ? '#d3a8ff' : '#8a5bd8')
  }
  ground(H * .76, W, PAL_SURFACE, 4)
  // graveyard ridge: leaning crosses and dead trees
  const rr = rnd(88)
  State.ctx.fillStyle = '#0b0810'
  for (let i = 0; i < 10; i++) {
    const x = W * .03 + rr() * W * .62
    const gy = H * .765 + rr() * 5
    const h = 6 + rr() * 10
    State.ctx.fillRect(x, gy - h, 2, h)
    State.ctx.fillRect(x - 3, gy - h + 2, 8, 2)
    State.ctx.fillRect(x - 1, gy - h - 2, 4, 2)
  }
  for (let i = 0; i < 5; i++) {
    const x = W * .03 + i * W * .2 + rr() * 14
    const baseY = H * .77 + 2
    const th = 20 + rr() * 28
    State.ctx.fillRect(x, baseY - th, 2, th)
    for (let b = 0; b < 4; b++) {
      const by = baseY - th * (.3 + b * .16)
      const dir = b % 2 ? 1 : -1
      const len = 5 + rr() * 11
      for (let k = 1; k < len; k++) State.ctx.fillRect(x + 1 + dir * k, by - k * .45, 1, 1)
    }
  }
  // distant ash
  const p = State.particles
  for (const q of p) {
    const y = (q.y + State.time * (3 + q.v * 4)) % H
    State.ctx.globalAlpha = .1 + q.s * .2
    px(q.x + Math.sin(State.time * .5 + q.p) * 8, y, 1, 1, q.k === 0 ? '#d08a52' : '#a89d90')
  }
  State.ctx.globalAlpha = 1
}

function abyssScene() {
  const { W, H } = State
  bands(0, 0, W, H, '#030308', '#0a0712', 14)
  // shaft walls
  State.ctx.fillStyle = '#07060c'
  State.ctx.beginPath()
  State.ctx.moveTo(0, 0); State.ctx.lineTo(W * .22, 0); State.ctx.lineTo(W * .12, H * .3); State.ctx.lineTo(W * .18, H * .55); State.ctx.lineTo(W * .08, H); State.ctx.lineTo(0, H); State.ctx.fill()
  State.ctx.beginPath()
  State.ctx.moveTo(W, 0); State.ctx.lineTo(W * .78, 0); State.ctx.lineTo(W * .88, H * .3); State.ctx.lineTo(W * .82, H * .55); State.ctx.lineTo(W * .92, H); State.ctx.lineTo(W, H); State.ctx.fill()
  // the shaft breathes with a faint violet light
  for (let y = 0; y < H; y += 3) {
    const t = y / H
    State.ctx.globalAlpha = .03 + .035 * Math.sin(t * Math.PI)
    px(W * .43, y, W * .14, 3, '#6b4fa0')
  }
  State.ctx.globalAlpha = 1
  // central rope/chains
  for (let y = 0; y < H; y += 5) {
    px(W * .5 + Math.sin(y * .1) * 2, y, 1, 2, '#20182b')
  }
  // embers
  for (let i = 0; i < 36; i++) {
    const t = State.time * (.4 + (i % 5) * .1) + i
    const x = W * .3 + ((i * 37) % (W * .4)) + Math.sin(t) * 4
    const y = H - ((t * 8) % H)
    State.ctx.globalAlpha = .15 + (i % 3) * .1
    px(x, y, 1, 1, i % 2 ? '#c9a8ff' : '#e08a52')
  }
  State.ctx.globalAlpha = 1
}

function layerScene(layer) {
  const p = layer.palette
  const { W, H } = State
  bands(0, 0, W, H, p.sky, p.sky2, 18)
  starfield(W, H, 24, layer.n * 13 + 4, p.moon)
  // cave walls
  State.ctx.fillStyle = p.ground2
  State.ctx.beginPath()
  State.ctx.moveTo(0, 0); State.ctx.lineTo(W * .2, 0); State.ctx.lineTo(W * .14, H * .22); State.ctx.lineTo(W * .24, H * .5); State.ctx.lineTo(W * .12, H * .78); State.ctx.lineTo(W * .16, H); State.ctx.lineTo(0, H); State.ctx.fill()
  State.ctx.beginPath()
  State.ctx.moveTo(W, 0); State.ctx.lineTo(W * .8, 0); State.ctx.lineTo(W * .86, H * .18); State.ctx.lineTo(W * .78, H * .46); State.ctx.lineTo(W * .9, H * .7); State.ctx.lineTo(W * .84, H); State.ctx.lineTo(W, H); State.ctx.fill()
  // giant arch
  State.ctx.fillStyle = mix(p.ground, '#000000', .25)
  for (let i = 0; i < 3; i++) {
    px(W * (.32 + i * .01), H * (.22 + i * .02), W * .36, 2, p.ground)
  }
  stalactites(W, H * .18, p.ground2, layer.n * 7)
  // glow pool
  State.ctx.globalAlpha = .18
  discE(W * .5, H * .735, W * .17, H * .05, p.glow)
  State.ctx.globalAlpha = .34
  discE(W * .5, H * .745, W * .09, H * .026, p.accent)
  State.ctx.globalAlpha = 1
  // hanging chains
  for (let i = 0; i < 7; i++) {
    const x = W * (.22 + i * .095)
    const len = H * (.1 + ((i * 7) % 4) * .04)
    for (let y = 0; y < len; y += 4) px(x + Math.sin(y * .2 + i) * .6, y, 1, 2, '#0b0910')
  }
  ground(H * .72, W, p, layer.n + 2)
  // scattered slabs and bones on the floor
  const rr2 = rnd(layer.n * 41 + 7)
  State.ctx.fillStyle = mix(p.ground2, '#000000', .35)
  for (let i = 0; i < 22; i++) {
    const x = rr2() * W
    const y = H * (.76 + rr2() * .2)
    State.ctx.fillRect(x, y, 2 + rr2() * 9, 1)
  }
  State.ctx.globalAlpha = .5
  for (let i = 0; i < 8; i++) {
    const x = rr2() * W
    const y = H * (.78 + rr2() * .17)
    px(x, y, 1, 2, mix(p.accent, '#000000', .2))
    px(x - 1, y - 1, 3, 1, mix(p.accent, '#000000', .2))
  }
  State.ctx.globalAlpha = 1
  // ambient particles
  const p2 = State.particles
  for (const q of p2) {
    const y = (q.y + State.time * (3 + q.v * 4)) % H
    State.ctx.globalAlpha = .1 + q.s * .24
    px(q.x + Math.sin(State.time * .5 + q.p) * 5, y, 1, 1, q.k === 0 ? p.ember : p.accent)
  }
  State.ctx.globalAlpha = 1
}

function battleScene() {
  const battle = State.battle
  const layer = battle?.layerN ? LAYER_BY_N[battle.layerN] : null
  const p = layer?.palette || battle?.palette || PAL_SURFACE
  const { W, H } = State
  bands(0, 0, W, H, p.sky, p.sky2, 20)
  starfield(W, H, 30, (battle?.layerN || 0) * 17 + 9, p.moon)
  // distant arches / pillars
  State.ctx.globalAlpha = .55
  for (let i = 0; i < 4; i++) {
    const x = W * (.08 + i * .28)
    State.ctx.fillStyle = mix(p.ground2, '#000000', .25)
    State.ctx.fillRect(x, H * .34, W * .055, H * .4)
    State.ctx.fillRect(x - 3, H * .32, W * .08, 3)
  }
  State.ctx.globalAlpha = 1
  if (battle?.layerN === 9 || battle?.final) {
    // the eye in the sky
    const cx = W * .5, cy = H * .25
    State.ctx.globalAlpha = .1
    disc(cx, cy, W * .17, '#9b5cff')
    State.ctx.globalAlpha = .26
    disc(cx, cy, W * .09, '#c39cff')
    State.ctx.globalAlpha = .6
    disc(cx, cy, W * .025, '#f1e4ff')
    State.ctx.globalAlpha = .9
    disc(cx, cy, W * .012, '#05040c')
    State.ctx.globalAlpha = 1
  }
  stalactites(W, H * .1, p.ground2, (battle?.layerN || 1) * 11)
  // glow behind actors
  State.ctx.globalAlpha = .1
  discE(W * .5, H * .69, W * .26, H * .075, p.glow)
  State.ctx.globalAlpha = 1
  // floor
  const gy = H * .68
  bands(0, gy, W, H - gy, p.ground, p.ground2, 10)
  px(0, gy, W, 1, mix(p.ground, p.accent, .5))
  px(0, gy + 1, W, 1, mix(p.ground, '#000000', .3))
  // cracks
  const rand = rnd((battle?.layerN || 2) * 23)
  for (let i = 0; i < 16; i++) {
    let x = rand() * W, y = gy + rand() * (H - gy)
    px(x, y, 1 + rand() * 6, 1, mix(p.ground2, '#000000', .35))
  }
  // fog
  for (let i = 0; i < 5; i++) {
    const x = ((State.time * (2 + i * .3) + i * 70) % (W + 120)) - 60
    px(x, gy - 2 + i, 50 + i * 8, 1, 'rgba(190,180,200,.05)')
  }
  // ambient particles
  const p2 = State.particles
  for (const q of p2) {
    const y = (q.y + State.time * (2 + q.v * 4)) % H
    State.ctx.globalAlpha = .08 + q.s * .2
    px(q.x + Math.sin(State.time * .5 + q.p) * 5, y, 1, 1, q.k === 0 ? p.ember : p.accent)
  }
  State.ctx.globalAlpha = 1
}

function underworldScene() {
  const { W, H } = State
  bands(0, 0, W, H, '#040308', '#0b0714', 18)
  starfield(W, H, 28, 777, '#8a76b8')
  // mirror frame
  const cx = W * .5, cy = H * .44, mw = W * .32, mh = H * .46
  State.ctx.globalAlpha = .1
  disc(cx, cy, mw * .9, '#8a63b8')
  State.ctx.globalAlpha = 1
  // dark mirror
  State.ctx.fillStyle = '#0b0912'
  State.ctx.fillRect(cx - mw / 2, cy - mh / 2, mw, mh)
  State.ctx.strokeStyle = '#4e3a6a'
  State.ctx.lineWidth = 2
  State.ctx.strokeRect(cx - mw / 2, cy - mh / 2, mw, mh)
  State.ctx.strokeStyle = '#261c38'
  State.ctx.lineWidth = 1
  State.ctx.strokeRect(cx - mw / 2 - 4, cy - mh / 2 - 4, mw + 8, mh + 8)
  // reflection shimmer
  for (let i = 0; i < 7; i++) {
    const t = State.time * .8 + i * 1.3
    px(cx - mw / 2 + 4 + ((Math.sin(t) * .5 + .5) * (mw - 8)), cy - mh / 2 + 6 + ((t * 17) % (mh - 12)), 1, 2, 'rgba(155,123,214,.3)')
  }
  // reflected wanderer
  const sc = clamp(H / 190, 1.4, 2)
  State.ctx.globalAlpha = .65
  drawSprite('wanderer', 'mirror', cx + Math.sin(State.time * .8) * 1, cy + mh * .34, sc, { flip: true })
  State.ctx.globalAlpha = 1
  // candles
  for (const side of [-1, 1]) {
    for (let i = 0; i < 3; i++) {
      const x = cx + side * (mw * .62 + i * 16), y = H * .78 - i * 10
      px(x, y - 12, 2, 12, '#3a2c3f')
      const fl = Math.sin(State.time * 4 + i * 2) * .8
      px(x - .5 + fl, y - 14, 3, 2, '#d8b46a')
      State.ctx.globalAlpha = .18
      disc(x, y - 15, 8 + i * 2, '#9b7bd6')
      State.ctx.globalAlpha = 1
    }
  }
  ground(H * .8, W, { ground: '#17121f', ground2: '#08060d', accent: '#9b7bd6' }, 12)
  // floating shards
  for (let i = 0; i < 12; i++) {
    const t = State.time * .3 + i * 1.7
    const x = W * .1 + ((i * 67) % (W * .8)) + Math.sin(t) * 6
    const y = H * .2 + ((i * 53) % (H * .55)) - (State.time * 2 + i * 3) % 20
    State.ctx.globalAlpha = .25 + (i % 3) * .15
    px(x, y, 2, 1, '#9b7bd6')
  }
  State.ctx.globalAlpha = 1
}

function endingScene() {
  const { W, H } = State
  bands(0, 0, W, H, '#1a2340', '#e7b56a', 24)
  // sun
  const sx = W * .5, sy = H * .67
  State.ctx.globalAlpha = .3
  disc(sx, sy, W * .18, '#ffe1a0')
  State.ctx.globalAlpha = .8
  disc(sx, sy, W * .08, '#fff0c4')
  State.ctx.globalAlpha = 1
  // clouds
  for (let i = 0; i < 5; i++) {
    const x = ((State.time * (1.5 + i * .3) + i * 100) % (W + 160)) - 80
    px(x, H * .42 + i * 7, 70 + i * 10, 2, 'rgba(255,230,190,.1)')
  }
  // hills
  mountainRange(H * .72, W, '#2a2330', 31, H * .16, 10)
  mountainRange(H * .77, W, '#14101a', 44, H * .12, 7)
  ground(H * .8, W, { ground: '#1c1722', ground2: '#0b0810', accent: '#d8b46a' }, 21)
  // lone figure
  const sc = clamp(H / 190, 1.4, 2)
  drawSprite('wanderer', 'wanderer', W * .5, H * .84, sc)
  // birds
  for (let i = 0; i < 7; i++) {
    const t = State.time * 3 + i * 13
    const x = (t % (W + 40)) - 20
    const y = H * .25 + Math.sin(i * 2.2) * 12 + (i % 3) * 6
    State.ctx.globalAlpha = .35
    px(x, y, 2, 1, '#2a2330')
    px(x + 2, y - 1, 1, 1, '#2a2330')
  }
  State.ctx.globalAlpha = 1
}

/* ---------------------------------------------------------- battle actors */
function actorScale(config, isMobile) {
  const base = clamp(State.H / 160, 1.45, 2.05)
  let s = base * (config?.scale || 1)
  const rows = spriteRows(config?.key || 'wanderer')
  let w = 0
  for (const r of rows) w = Math.max(w, r.length)
  const maxW = State.W * (isMobile ? .4 : .32)
  if (w * s > maxW) s = maxW / w
  return s
}

function drawActor(actor, x, y, size, opts = {}) {
  const battle = State.battle
  const isEnemy = opts.enemy
  const flash = actor?.flashUntil > performance.now() ? .9 : 0
  const dead = actor?.dead
  const alpha = dead ? .28 : 1
  const scale = size
  const flip = isEnemy
  const bob = Math.sin(State.time * 2 + (isEnemy ? 1.4 : 0)) * .6
  const yy = y + bob
  // shadow
  State.ctx.globalAlpha = .34 * alpha
  State.ctx.fillStyle = '#000'
  State.ctx.beginPath()
  State.ctx.ellipse(x, y + 1, 12 * scale, 2.6 * scale, 0, 0, Math.PI * 2)
  State.ctx.fill()
  State.ctx.globalAlpha = 1

  const cfg = isEnemy ? ENEMY_SPRITE[battle?.enemy?.id] : { key: 'wanderer', palette: 'wanderer' }
  const key = cfg?.key || 'wanderer'
  const pal = cfg?.palette || 'wanderer'

  if (cfg?.aura || actor?.statuses?.some(s => s.type === 'shield' || s.type === 'atkUp')) {
    aura(x, yy - 20 * scale, 16 * scale, '#9b7bd6', .18)
  }
  if (cfg?.halo) halo(x, yy - 24 * scale, scale * 1.1, '#f4dca1')
  if (cfg?.crown) crown(x, yy - (key === 'spore' ? 21 : 25) * scale, scale * .95, '#e0b45a')

  // sprite
  drawSprite(key, pal, x, yy, scale, { flip, alpha, flash })

  // weapons
  const handX = x + (isEnemy ? -7 : 7) * scale
  const handY = yy - 11 * scale
  if (isEnemy) {
    if (key === 'knight') drawSword(handX - 2, handY, scale * 1.1, actor?.lunge || 0, '#c9c2bd', '#d0443e')
    else if (key === 'skeleton') drawStaff(handX - 2, handY, scale, '#d8cdb4')
    else if (key === 'wraith' || key === 'hooded') drawStaff(handX - 1, handY, scale * .95, cfg.palette === 'choir' ? '#9dc4ff' : '#c9a8ff')
    else if (key === 'giant') drawHammer(handX - 2, handY, scale * 1.2, '#c9a34f')
    else if (key === 'clock') drawHammer(handX - 2, handY, scale * 1.1, '#c9a34f')
  } else {
    drawSword(handX, handY, scale * 1.05, actor?.lunge || 0, '#dfe6ec', '#e08a52')
  }

  // trio boss
  if (cfg?.trio) {
    for (const dx of [-1, 1]) {
      State.ctx.globalAlpha = .55
      drawSprite(key, pal, x + dx * 15 * scale, yy + dx * 1.5 * scale, scale * .86, { flip, alpha: .55, flash })
      State.ctx.globalAlpha = 1
    }
  }
  statusAura(actor, x, yy, scale, flip)
}

function battleActors() {
  const battle = State.battle
  if (!battle) return
  const { W, H } = State
  const mobile = W < 270
  const gy = H * .68
  const pX = W * (mobile ? .29 : .31)
  const eX = W * (mobile ? .71 : .69)
  const pSize = actorScale({ key: 'wanderer', scale: 1 }, mobile)
  const eCfg = ENEMY_SPRITE[battle.enemy.id] || { key: 'wanderer', palette: 'wanderer', scale: 1 }
  let eSize = actorScale(eCfg, mobile)

  const p = battle.player
  const e = battle.enemy
  // attack lunge animation from fx
  const now = performance.now()
  for (const f of State.fx) {
    const t = (now - f.start) / f.duration
    if (t < 0 || t > 1) continue
    const amp = Math.sin(t * Math.PI)
    if (f.kind === 'playerAttack') { p.lunge = amp * .35; p._px = pX + amp * W * .07 }
    if (f.kind === 'enemyAttack') { e.lunge = amp * .35; e._ex = eX - amp * W * .07 }
    if (f.kind === 'playerSkill') { p.lunge = amp * .2; p._px = pX + amp * W * .03 }
  }
  p.lunge = p.lunge || 0
  e.lunge = e.lunge || 0
  const ppx = p._px ?? pX
  const eex = e._ex ?? eX
  const pGround = gy + (mobile ? 0 : 1)
  drawActor(p, ppx, pGround, pSize, { enemy: false })
  drawActor(e, eex, gy, eSize, { enemy: true })
  p._px = null; e._ex = null
}

/* ---------------------------------------------------------- main draw */
function draw() {
  const c = State.ctx
  if (!c) return
  c.save()
  if (State.shake > 0) {
    const s = State.shake
    c.translate((Math.random() - .5) * s, (Math.random() - .5) * s)
    State.shake *= .86
    if (State.shake < .3) State.shake = 0
  }
  c.clearRect(-20, -20, State.W + 40, State.H + 40)
  switch (State.mode) {
    case 'title': titleScene(); break
    case 'surface': surfaceScene(); break
    case 'abyss': abyssScene(); break
    case 'layer': layerScene(LAYER_BY_N[State.opts.layerN || 1]); break
    case 'battle': battleScene(); battleActors(); break
    case 'underworld': underworldScene(); break
    case 'ending': endingScene(); break
    case 'story': titleScene(); break
    default: titleScene()
  }
  // subtle global warmth around edges
  c.restore()
}

function frame(t) {
  if (!State.last) State.last = t
  const dt = Math.min(.05, (t - State.last) / 1000)
  State.last = t
  State.time += dt
  for (let i = State.fx.length - 1; i >= 0; i--) {
    if (performance.now() - State.fx[i].start > State.fx[i].duration + 80) State.fx.splice(i, 1)
  }
  draw()
  requestAnimationFrame(frame)
}

export const Renderer = {
  init(canvas) {
    State.canvas = canvas
    State.ctx = canvas.getContext('2d')
    State.ctx.imageSmoothingEnabled = false
    resize()
    window.addEventListener('resize', resize)
    requestAnimationFrame(frame)
  },
  setMode(mode, opts = {}) {
    if (State.mode !== mode) {
      State.mode = mode
      State.particles = makeParticles()
    }
    State.opts = opts
  },
  setBattle(battle) {
    State.battle = battle
    State.mode = 'battle'
  },
  fx(kind, opts = {}) {
    State.fx.push({ kind, start: performance.now(), duration: opts.duration || 380 })
    if (opts.shake) State.shake = opts.shake
  },
  flash(amount = .6) { State.flash = amount },
  shake(amount) { State.shake = amount },
  screenPoint(x, y) {
    const c = State.canvas
    if (!c) return { x: 0, y: 0 }
    const r = c.getBoundingClientRect()
    return {
      x: (x / State.W) * r.width + r.left,
      y: (y / State.H) * r.height + r.top
    }
  },
  actorPoints() {
    const { W, H } = State
    const mobile = W < 270
    return {
      player: { x: W * (mobile ? .29 : .31), y: H * .52 },
      enemy: { x: W * (mobile ? .71 : .69), y: H * .46 }
    }
  },
  get state() { return State }
}
