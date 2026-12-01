/* ============================================================
   DEEPWOKEN — tiny procedural audio engine
   ============================================================ */

const NOTE = (n) => 440 * Math.pow(2, (n - 69) / 12)

export class AudioEngine {
  constructor() {
    this.ctx = null
    this.master = null
    this.musicGain = null
    this.muted = false
    this.scene = 'title'
    this.voices = []
    this.timer = null
    this.step = 0
  }

  ensure() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {})
      return true
    }
    const AC = window.AudioContext || window.webkitAudioContext
    if (!AC) return false
    try {
      this.ctx = new AC()
      this.master = this.ctx.createGain()
      this.master.gain.value = this.muted ? 0 : .6
      this.master.connect(this.ctx.destination)
      this.musicGain = this.ctx.createGain()
      this.musicGain.gain.value = .16
      this.musicGain.connect(this.master)
      this.startMusic()
      this.setScene(this.scene, this.layerN || 1)
      return true
    } catch {
      return false
    }
  }

  setMuted(m) {
    this.muted = m
    if (!this.ctx) return
    this.master.gain.setTargetAtTime(m ? 0 : .6, this.ctx.currentTime, .08)
  }

  setScene(scene, layerN = 1) {
    this.scene = scene
    this.layerN = layerN
    // retune the drone by scene
    const roots = { title: 50, surface: 48, abyss: 43, layer: 40 + (layerN % 5), battle: 38 + (layerN % 6), underworld: 34, ending: 57, story: 50 }
    this.rootNote = roots[scene] ?? 45
    if (!this.ctx) return
    if (this.oscA) this.oscA.frequency.setTargetAtTime(NOTE(this.rootNote - 12), this.ctx.currentTime, 1.2)
    if (this.oscB) this.oscB.frequency.setTargetAtTime(NOTE(this.rootNote - 5), this.ctx.currentTime, 1.2)
    if (this.oscC) this.oscC.frequency.setTargetAtTime(NOTE(this.rootNote + 7), this.ctx.currentTime, 1.6)
  }

  startMusic() {
    if (!this.ctx || this.oscA) return
    const filter = this.ctx.createBiquadFilter()
    filter.type = 'lowpass'
    filter.frequency.value = 520
    filter.Q.value = .7
    filter.connect(this.musicGain)

    const mk = (freq, type, gain) => {
      const o = this.ctx.createOscillator()
      const g = this.ctx.createGain()
      o.type = type
      o.frequency.value = NOTE(freq)
      g.gain.value = gain
      o.connect(g); g.connect(filter)
      o.start()
      return o
    }
    this.oscA = mk(this.rootNote - 12 || 38, 'sine', .18)
    this.oscB = mk(this.rootNote - 5 || 45, 'triangle', .08)
    this.oscC = mk(this.rootNote + 7 || 57, 'sine', .04)

    // slow breathing LFO on filter
    const lfo = this.ctx.createOscillator()
    const lfoGain = this.ctx.createGain()
    lfo.frequency.value = .045
    lfoGain.gain.value = 170
    lfo.connect(lfoGain); lfoGain.connect(filter.frequency)
    lfo.start()
    this.lfo = lfo

    // sparse bell pattern
    this.timer = setInterval(() => {
      if (!this.ctx || this.muted) return
      this.step++
      if (this.step % 7 === 0) this.bell()
    }, 3400)
  }

  bell() {
    if (!this.ctx) return
    const t = this.ctx.currentTime
    const notes = [72, 74, 67, 69, 64, 71]
    const n = notes[(this.step / 7 | 0) % notes.length]
    const o = this.ctx.createOscillator()
    const g = this.ctx.createGain()
    o.type = 'sine'
    o.frequency.value = NOTE(n)
    g.gain.setValueAtTime(0, t)
    g.gain.linearRampToValueAtTime(.035, t + .02)
    g.gain.exponentialRampToValueAtTime(.0001, t + 2.8)
    o.connect(g); g.connect(this.master)
    o.start(t); o.stop(t + 3)
  }

  tone({ freq = 220, type = 'square', dur = .12, vol = .08, slide = 0, delay = 0 }) {
    if (!this.ctx || this.muted) return
    const t = this.ctx.currentTime + delay
    const o = this.ctx.createOscillator()
    const g = this.ctx.createGain()
    o.type = type
    o.frequency.setValueAtTime(freq, t)
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(20, freq + slide), t + dur)
    g.gain.setValueAtTime(0, t)
    g.gain.linearRampToValueAtTime(vol, t + .01)
    g.gain.exponentialRampToValueAtTime(.0001, t + dur)
    o.connect(g); g.connect(this.master)
    o.start(t); o.stop(t + dur + .02)
  }

  noise(dur = .12, vol = .08, filterFreq = 1200) {
    if (!this.ctx || this.muted) return
    const t = this.ctx.currentTime
    const len = Math.max(1, Math.floor(this.ctx.sampleRate * dur))
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate)
    const data = buf.getChannelData(0)
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len)
    const src = this.ctx.createBufferSource()
    src.buffer = buf
    const f = this.ctx.createBiquadFilter()
    f.type = 'bandpass'; f.frequency.value = filterFreq; f.Q.value = .8
    const g = this.ctx.createGain()
    g.gain.value = vol
    src.connect(f); f.connect(g); g.connect(this.master)
    src.start(t)
  }

  sfx(kind) {
    if (!this.ensure()) return
    switch (kind) {
      case 'select':
        this.tone({ freq: 340, type: 'square', dur: .06, vol: .045 })
        break
      case 'back':
        this.tone({ freq: 220, type: 'square', dur: .06, vol: .035 })
        break
      case 'attack':
        this.noise(.1, .09, 1500)
        this.tone({ freq: 160, type: 'sawtooth', dur: .1, vol: .05, slide: -80 })
        break
      case 'hit':
        this.noise(.15, .12, 700)
        this.tone({ freq: 90, type: 'square', dur: .16, vol: .08, slide: -40 })
        break
      case 'magic':
        this.tone({ freq: 520, type: 'sine', dur: .28, vol: .05, slide: 320 })
        this.tone({ freq: 780, type: 'triangle', dur: .22, vol: .03, slide: 120, delay: .05 })
        break
      case 'heal':
        this.tone({ freq: 392, type: 'sine', dur: .3, vol: .05, slide: 180 })
        this.tone({ freq: 587, type: 'sine', dur: .35, vol: .035, slide: 90, delay: .08 })
        break
      case 'guard':
        this.tone({ freq: 180, type: 'triangle', dur: .18, vol: .06, slide: 40 })
        break
      case 'charge':
        this.tone({ freq: 120, type: 'sawtooth', dur: .6, vol: .035, slide: 260 })
        break
      case 'victory':
        [392, 494, 587, 784].forEach((f, i) => this.tone({ freq: f, type: 'triangle', dur: .45, vol: .05, delay: i * .11 }))
        break
      case 'death':
        [220, 185, 146, 110].forEach((f, i) => this.tone({ freq: f, type: 'sine', dur: .6, vol: .055, delay: i * .16 }))
        break
      case 'level':
        [523, 659, 784, 1046].forEach((f, i) => this.tone({ freq: f, type: 'square', dur: .2, vol: .035, delay: i * .08 }))
        break
      case 'descend':
        this.tone({ freq: 300, type: 'sine', dur: 1.2, vol: .05, slide: -240 })
        this.noise(1.1, .03, 300)
        break
      case 'error':
        this.tone({ freq: 130, type: 'square', dur: .12, vol: .04 })
        break
      default:
        this.tone({ freq: 300, type: 'square', dur: .06, vol: .03 })
    }
  }
}

export const Sound = new AudioEngine()
