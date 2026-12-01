/* ============================================================
   DEEPWOKEN: THE NINEFOLD ABYSS — game controller
   ============================================================ */

import {
  SKILLS, SKILL_BY_ID, STARTING_SKILLS, ENEMIES, LAYERS, LAYER_BY_N,
  BOONS, STORY, CODEX, STATUS, ELEMENTS
} from './data.js'
import { Renderer } from './render.js'
import { Sound } from './audio.js'

const SAVE_KEY = 'deepwoken.ninefold.save.v1'
const $ = (sel, root = document) => root.querySelector(sel)
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)]
const clamp = (v, a, b) => Math.max(a, Math.min(b, v))
const round = Math.round

const G = {
  player: null,
  run: null,
  combat: null,
  screen: 'title',
  viewLayer: 1,
  modal: null,
  pendingBoon: null,
  underworld: null,
  options: { sound: true },
  meta: { totalLoops: 1, totalDeaths: 0, bestLayer: 1, endings: 0 },
  battleSeq: 0
}

/* ---------------------------------------------------------- player / run */
const xpNeeded = level => round(40 + (level - 1) * 22)

function basePlayer() {
  return {
    name: 'Wanderer', level: 1, xp: 0, xpNext: xpNeeded(1),
    maxHp: 120, hp: 120, maxMp: 40, mp: 40, maxSp: 30, sp: 30,
    atk: 14, def: 6, spd: 10, crit: .08,
    potions: 2, gold: 0,
    skills: [...STARTING_SKILLS], boons: {},
    leech: 0, startShield: 0, firstSkillDiscount: false, thorns: 0,
    weak: [], resist: [],
    statuses: [], cooldowns: {}, dead: false, lunge: 0, flashUntil: 0
  }
}

function newRun(loop = 1) {
  return {
    loop,
    phase: 'surface',
    surfaceDeaths: 0,
    layer: 1,
    progress: {},
    surface: { ruins: false, road: false },
    salvation: false,
    completed: false,
    startedAt: Date.now()
  }
}

function ensureProgress(n) {
  const key = String(n)
  if (!G.run.progress[key]) G.run.progress[key] = { guardian: false, boss: false, rest: false }
  return G.run.progress[key]
}

/* ---------------------------------------------------------- save / load */
function save(screen = G.screen) {
  if (!G.player || !G.run) return
  try {
    const p = { ...G.player }
    for (const k of ['statuses', 'cooldowns', 'lunge', 'flashUntil', 'dead']) delete p[k]
    const safeScreen = screen === 'battle' ? (G.run.phase === 'surface' ? 'surface' : 'layer') : screen
    localStorage.setItem(SAVE_KEY, JSON.stringify({
      v: 1, player: p, run: G.run, meta: G.meta, options: G.options,
      underworld: screen === 'underworld' ? G.underworld : null,
      screen: safeScreen, savedAt: Date.now()
    }))
  } catch { /* private mode / quota */ }
}
function readSave() {
  try {
    const raw = localStorage.getItem(SAVE_KEY)
    if (!raw) return null
    const data = JSON.parse(raw)
    if (!data || data.v !== 1 || !data.player || !data.run) return null
    return data
  } catch { return null }
}
function hasSave() { return !!readSave() }

function loadSave() {
  const data = readSave()
  if (!data) return false
  G.player = { ...basePlayer(), ...data.player }
  G.player.statuses = []
  G.player.cooldowns = {}
  G.player.dead = false
  G.player.lunge = 0
  G.player.flashUntil = 0
  G.player.skills = Array.isArray(G.player.skills) ? G.player.skills : [...STARTING_SKILLS]
  G.player.boons = G.player.boons && typeof G.player.boons === 'object' ? G.player.boons : {}
  G.run = { ...newRun(data.run.loop || 1), ...data.run }
  G.meta = { ...G.meta, ...(data.meta || {}) }
  G.options = { ...G.options, ...(data.options || {}) }
  G.underworld = data.underworld || null
  G.viewLayer = clamp(G.run.layer || 1, 1, 9)
  refreshSkills(true)
  return true
}

/* ---------------------------------------------------------- modal */
function openModal({ kicker = '', title = '', body = '', actions = [], closable = true }) {
  G.modal = { kicker, title, body, actions, closable }
  $('#modal-kicker').textContent = kicker
  $('#modal-title').textContent = title
  $('#modal-body').innerHTML = body
  $('#modal-actions').innerHTML = actions.map((a, i) =>
    `<button class="menu-btn ${a.primary ? 'primary' : ''}" data-modal-index="${i}" ${a.disabled ? 'disabled' : ''}>${a.label}${a.sub ? `<small>${a.sub}</small>` : ''}</button>`
  ).join('')
  $('#modal-close').classList.toggle('is-hidden', !closable)
  $('#modal').classList.remove('is-hidden')
}
function closeModal(force = false) {
  if (G.modal && !G.modal.closable && !force) return
  $('#modal').classList.add('is-hidden')
  G.modal = null
  $('#modal-body').innerHTML = ''
  $('#modal-actions').innerHTML = ''
}

/* ---------------------------------------------------------- toasts */
function toast(text, cls = '') {
  const stack = $('#toast-stack')
  const el = document.createElement('div')
  el.className = 'toast ' + cls
  el.textContent = text
  stack.appendChild(el)
  setTimeout(() => {
    el.style.opacity = '0'
    el.style.transform = 'translateY(6px)'
    el.style.transition = 'opacity .3s, transform .3s'
    setTimeout(() => el.remove(), 320)
  }, 3200)
}

/* ---------------------------------------------------------- screen flow */
const SCREEN_MODE = { title: 'title', intro: 'story', surface: 'surface', abyss: 'abyss', layer: 'layer', battle: 'battle', underworld: 'underworld', ending: 'ending' }

function updateBindings() {
  if (!G.run) return
  $$('[data-bind="loop"]').forEach(el => { el.textContent = G.run.loop })
  $$('.sound-toggle').forEach(el => {
    el.classList.toggle('is-on', !!G.options.sound)
    el.textContent = G.options.sound ? 'SFX' : 'OFF'
  })
}

function showScreen(name) {
  G.screen = name
  $$('.screen').forEach(s => s.classList.toggle('is-active', s.id === 'screen-' + name))
  const mode = SCREEN_MODE[name] || 'title'
  const opts = name === 'layer' ? { layerN: G.viewLayer } : {}
  Renderer.setMode(mode, opts)
  Sound.setScene(mode, G.viewLayer)
  updateBindings()
}

function showTitle() {
  G.combat = null
  updateContinueButton()
  showScreen('title')
}
function updateContinueButton() {
  const save = readSave()
  const btn = $('#btn-continue')
  if (!save) {
    btn.disabled = true
    btn.innerHTML = 'Continue Descent<small>No flame has been lit</small>'
  } else {
    btn.disabled = false
    btn.innerHTML = save.run.completed
      ? `View Epilogue<small>Loop ${save.run.loop} · completed</small>`
      : `Continue Descent<small>Loop ${save.run.loop} · Level ${save.player.level}</small>`
  }
}

function goSurface() {
  if (G.run.completed) return showEnding()
  G.run.phase = 'surface'
  renderSurface()
  showScreen('surface')
  save('surface')
}
function goAbyss() {
  G.run.phase = 'abyss'
  renderAbyss()
  showScreen('abyss')
  save('abyss')
}
function goLayer(n) {
  if (n > G.run.layer) return
  G.viewLayer = n
  renderLayer(n)
  showScreen('layer')
  save('layer')
}

/* ---------------------------------------------------------- shared HTML */
function barHTML(kind, cur, max, label) {
  const pct = max > 0 ? clamp(cur / max * 100, 0, 100) : 0
  return `<div class="bar ${kind}"><i style="width:${pct}%"></i><span>${Math.ceil(cur)} / ${max}</span><b>${label}</b></div>`
}
function statsHTML(p) {
  return `<div class="stat-grid">
    <div class="stat"><span>ATK</span><b>${round(p.atk)}</b></div>
    <div class="stat"><span>DEF</span><b>${round(p.def)}</b></div>
    <div class="stat"><span>SPD</span><b>${round(p.spd)}</b></div>
    <div class="stat"><span>CRIT</span><b>${Math.round(p.crit * 100)}%</b></div>
    <div class="stat"><span>GOLD</span><b>${p.gold}</b></div>
    <div class="stat"><span>DRAUGHTS</span><b>${p.potions}</b></div>
  </div>`
}
function heroCardHTML(compact = false) {
  const p = G.player, r = G.run
  const deepest = r.completed ? Math.max(9, G.meta.bestLayer || 1) : r.layer
  return `<h3>${p.name}</h3>
    <div class="hero-title">LEVEL ${p.level} · LOOP ${r.loop} · ${r.completed ? 'EPILOGUE' : 'THE DESCENT'}</div>
    <div class="hero-bars">
      ${barHTML('hp', p.hp, p.maxHp, 'HP')}
      ${barHTML('mp', p.mp, p.maxMp, 'MP')}
      ${barHTML('sp', p.sp, p.maxSp, 'SP')}
    </div>
    <div class="hero-xp">${barHTML('xp', p.xp, p.xpNext, 'XP')}</div>
    ${compact ? '' : statsHTML(p)}
    <div class="hero-notes">
      <b>Deepest layer:</b> ${deepest} / 9<br>
      <b>Boons:</b> ${Object.values(p.boons || {}).reduce((a, b) => a + b, 0)} claimed<br>
      <b>Two deaths</b> on the Surface will drag you down.
    </div>`
}

/* ---------------------------------------------------------- surface */
function renderSurface() {
  const r = G.run, p = G.player
  const nodes = [
    {
      id: 'camp', kind: 'SANCTUARY', name: 'Ashen Camp', icon: 'C',
      desc: 'The last fire above the Rift. Rest until the ash feels warm.',
      state: 'MAKE CAMP · FULL HEAL', action: 'camp'
    },
    {
      id: 'shop', kind: 'TRADER', name: 'The Ash Peddler', icon: 'G',
      desc: 'A hooded merchant with a cart of salvaged steel and stolen mercy.',
      state: 'TRADE GOLD'
    },
    {
      id: 'ruins', kind: 'ENCOUNTER · LV 1', name: 'Thorn-choked Ruins', icon: 'R',
      desc: 'Something in the briars has learned the shape of a man.',
      state: r.surface.ruins ? 'CLEARED' : 'THREAT', done: r.surface.ruins
    },
    {
      id: 'road', kind: 'ENCOUNTER · LV 2', name: 'The Broken Road', icon: 'B',
      desc: 'A bandit with a stolen blade and a very bad plan.',
      state: r.surface.road ? 'CLEARED' : 'THREAT', done: r.surface.road
    },
    {
      id: 'rift', kind: 'DESCENT', name: 'The Rift', icon: 'V',
      desc: 'A wound in the earth. It exhales warm, patient darkness.',
      state: r.salvation ? 'SALVATION WAITS' : 'ENTER THE ABYSS', danger: true
    }
  ]
  $('#surface-nodes').innerHTML = nodes.map(n => {
    const disabled = (n.id === 'rift' || n.id === 'shop' || n.id === 'camp') ? false : !!n.done
    return `<button class="node-card ${n.done ? 'is-done' : ''} ${n.danger ? 'is-danger' : ''}" data-node="${n.id}" ${disabled ? 'disabled' : ''}>
      <span class="node-kind">${n.kind}</span>
      <span class="node-name">${n.name}</span>
      <span class="node-desc">${n.desc}</span>
      <span class="node-state">${n.state}</span>
      <span class="node-icon">${n.icon}</span>
    </button>`
  }).join('')
  $('#surface-hero').innerHTML = heroCardHTML()
  $('#surface-death-track').innerHTML =
    [0, 1].map(i => `<span class="pip ${i < r.surfaceDeaths ? 'filled' : ''}">${i < r.surfaceDeaths ? 'X' : 'O'}</span>`).join('') +
    `<span class="pip-note">SURFACE DEATHS</span>`
  updateBindings()
}

/* ---------------------------------------------------------- abyss map */
function renderAbyss() {
  const r = G.run
  $('#abyss-list').innerHTML = LAYERS.map(L => {
    const prog = r.progress[String(L.n)] || {}
    const locked = L.n > r.layer
    const current = L.n === r.layer && !prog.boss
    const cleared = !!prog.boss
    const state = cleared ? 'CLEARED' : current ? 'DESCEND' : locked ? 'SEALED' : 'OPEN'
    return `<button class="layer-row ${current ? 'is-current' : ''} ${cleared ? 'is-cleared' : ''}"
      style="--layer-accent:${L.accent}" data-layer="${L.n}" ${locked ? 'disabled' : ''}>
      <span class="layer-num"><span>LAYER</span><b>${L.n}</b></span>
      <span>
        <span class="layer-name">${L.name}</span>
        <span class="layer-god">${L.god}</span>
      </span>
      <span class="layer-state">${state}</span>
    </button>`
  }).join('')
  const cur = LAYER_BY_N[clamp(r.layer, 1, 9)]
  $('#abyss-aside').innerHTML = `
    <div class="aside-card">
      <h4>THE DESCENT</h4>
      <p class="big-stat">${r.layer}<small> / 9</small></p>
      <p>${cur.lore.replace(/<[^>]+>/g, '').slice(0, 150)}…</p>
    </div>
    <div class="aside-card">
      <h4>NEXT GOD</h4>
      <p><b style="color:${cur.accent}">${cur.god}</b><br>${r.progress[String(r.layer)]?.guardian ? 'The god waits below its guardian.' : 'Its guardian still stands.'}</p>
    </div>
    <div class="aside-card">
      <h4>THE LOOP</h4>
      <p><span class="big-stat">${r.loop}</span><br>Death in the Abyss returns you to the mirror. The descent begins again.</p>
    </div>
    ${r.salvation ? `<button class="menu-btn primary" data-action="salvation"><span>Ascend through Salvation</span><small>The mirror is waiting</small></button>` : ''}`
  updateBindings()
}

/* ---------------------------------------------------------- layer */
function renderLayer(n) {
  const L = LAYER_BY_N[n]
  const prog = ensureProgress(n)
  G.viewLayer = n
  $('#layer-kicker').textContent = `LAYER ${n} · THE ABYSS · LOOP ${G.run.loop}`
  $('#layer-name').textContent = L.name
  $('#layer-lore').innerHTML = L.lore
  const guardian = ENEMIES[L.guardianId]
  const boss = ENEMIES[L.bossId]
  const trials = [
    {
      id: 'guardian', icon: 'G', cls: '', title: `Guardian · ${guardian.name}`,
      desc: guardian.intro, state: prog.guardian ? 'CLEARED' : 'CHALLENGE', done: prog.guardian
    },
    {
      id: 'boss', icon: 'B', cls: 'is-boss', title: `God · ${boss.name}`,
      desc: prog.guardian ? boss.intro : 'The god is sealed behind its guardian.',
      state: prog.boss ? 'CLEARED' : prog.guardian ? 'DESCEND' : 'SEALED', done: prog.boss, locked: !prog.guardian && !prog.boss
    },
    {
      id: 'rest', icon: 'R', cls: '', title: 'The Cold Shrine',
      desc: 'A small mercy pressed into the stone. Restores 45% HP and half your MP and SP.',
      state: prog.rest ? 'SPENT' : 'REST', done: prog.rest
    }
  ]
  $('#layer-trials').innerHTML = trials.map(t => {
    const disabled = t.done || t.locked
    return `<button class="trial-card ${t.cls} ${t.done ? 'is-cleared' : ''}" data-trial="${t.id}" ${disabled ? 'disabled' : ''}>
      <span class="trial-icon">${t.icon}</span>
      <span><span class="trial-name">${t.title}</span><span class="trial-desc">${t.desc}</span></span>
      <span class="trial-state">${t.state}</span>
    </button>`
  }).join('')
  const weak = (boss.weak || []).map(e => ELEMENTS[e]?.name || e).join(', ')
  const resist = (boss.resist || []).map(e => ELEMENTS[e]?.name || e).join(', ')
  $('#layer-god').innerHTML = `<p class="kicker">LAYER ${n} · GOD</p>
    <h3>${boss.name}</h3>
    <p>${boss.phaseLine || boss.intro}</p>
    <div class="god-weak">WEAK TO <b>${weak || '—'}</b><br>RESISTS <b style="color:#d08071">${resist || '—'}</b></p></div>`
  $('#layer-hero').innerHTML = heroCardHTML(true)
  $('#layer-hint').textContent = prog.boss
    ? (n < 9 ? 'The way down is open.' : 'Salvation is within reach.')
    : prog.guardian ? 'The guardian is dead. The god is listening.' : 'A guardian bars the way.'
  updateBindings()
}

/* ---------------------------------------------------------- battle HTML */
function statusesHTML(actor) {
  if (!actor?.statuses?.length) return ''
  return actor.statuses.map(s => {
    const def = STATUS[s.type] || { short: s.type, kind: '', glyph: '?', desc: '' }
    const val = s.value ? ` ${round(s.value)}` : ''
    return `<span class="status-pill ${def.kind}" title="${def.desc}">${def.short}${val}<b>·${s.turns}</b></span>`
  }).join('')
}
function setBar(fillSel, textSel, cur, max) {
  const fill = $(fillSel), text = $(textSel)
  if (fill) fill.style.width = (max > 0 ? clamp(cur / max * 100, 0, 100) : 0) + '%'
  if (text) text.textContent = `${Math.ceil(Math.max(0, cur))} / ${round(max)}`
}
function renderBattle() {
  const c = G.combat
  if (!c) return
  const e = c.enemy, p = c.player
  setBar('#enemy-hp-fill', '#enemy-hp-text', e.hp, e.maxHp)
  setBar('#player-hp-fill', '#player-hp-text', p.hp, p.maxHp)
  setBar('#player-mp-fill', '#player-mp-text', p.mp, p.maxMp)
  setBar('#player-sp-fill', '#player-sp-text', p.sp, p.maxSp)
  $('#player-level').textContent = p.level
  $('#enemy-name').textContent = e.name
  $('#enemy-tier').textContent = e.tier
  $('#battle-round').textContent = c.round
  $('#battle-location').textContent = c.final ? 'THE LAST LOOP' : c.layerN ? `LAYER ${c.layerN} · ${LAYER_BY_N[c.layerN].name.toUpperCase()}` : 'THE SURFACE'
  $('#enemy-status').innerHTML = statusesHTML(e)
  $('#player-status').innerHTML = statusesHTML(p)
  $('#potion-count').textContent = `${p.potions} left`
  $('#enemy-panel').classList.toggle('is-dead', !!e.dead)

  // intent
  const intentEl = $('#enemy-intent')
  const move = e.charging || e.intent
  if (move) {
    const elDef = ELEMENTS[move.element] || ELEMENTS.physical
    const charge = !!e.charging || !!move.charge
    intentEl.className = 'intent' + (charge ? ' is-charge' : '')
    intentEl.innerHTML = `<span class="intent-icon" style="color:${elDef.color}">${elDef.glyph}</span>
      <span class="intent-text">${e.charging ? 'RELEASE · ' : move.charge ? 'CHARGING · ' : ''}${move.name}<br><small style="color:var(--muted-2)">${elDef.name} · ${move.hits ? move.hits + ' hits · ' : ''}${move.self ? 'self' : 'targets you'}</small></span>`
    intentEl.title = move.telegraph || ''
  } else {
    intentEl.className = 'intent'
    intentEl.innerHTML = `<span class="intent-icon">?</span><span class="intent-text">Watching you</span>`
  }

  // queue
  const queue = $('#turn-queue')
  queue.innerHTML = c.order.map((o, i) => {
    const isPlayer = o.key === 'player'
    const actor = isPlayer ? p : e
    if (actor.dead && i !== c.turnIndex) return ''
    const name = isPlayer ? 'YOU' : e.name.split(' ')[0].toUpperCase()
    return `<span class="queue-chip ${isPlayer ? 'is-player' : 'is-enemy'} ${i === c.turnIndex && c.state !== 'over' ? 'is-now' : ''}">
      <span class="q-mark"></span>${name}</span>`
  }).join('') || '<span class="queue-chip">—</span>'

  // log
  const logEl = $('#combat-log')
  logEl.innerHTML = c.log.slice(-6).map(l => `<div class="log-line ${l.cls || ''}">${l.text}</div>`).join('')
  logEl.scrollTop = logEl.scrollHeight

  // actions
  const turn = c.state === 'player' && !c.ended
  $$('#action-main .act-btn').forEach(b => {
    const act = b.dataset.act
    let disabled = !turn
    if (act === 'item' && p.potions <= 0) disabled = true
    if (act === 'flee' && !c.canFlee) disabled = true
    b.disabled = disabled
  })
  $('#battle-wait').classList.toggle('is-hidden', turn || c.ended)
  if (!turn) { $('#action-main').classList.remove('is-hidden'); $('#skill-panel').classList.add('is-hidden') }
  if (turn && !$('#skill-panel').classList.contains('is-hidden')) renderSkills()
}

function renderSkills() {
  const c = G.combat
  if (!c) return
  const p = c.player
  const turn = c.state === 'player' && !c.ended
  $('#skill-grid').innerHTML = p.skills.map((id, i) => {
    const s = SKILL_BY_ID[id]
    if (!s) return ''
    const cd = p.cooldowns[s.id] || 0
    const costMp = s.cost.mp || 0, costSp = s.cost.sp || 0
    const afford = p.mp >= costMp && p.sp >= costSp
    const disabled = !turn || cd > 0 || !afford
    const cost = [costMp ? `MP ${costMp}` : '', costSp ? `SP ${costSp}` : ''].filter(Boolean).join(' · ') || 'FREE'
    return `<button class="skill-btn ${!disabled ? 'is-ready' : ''}" data-skill="${s.id}" ${disabled ? 'disabled' : ''} title="${s.desc}">
      <span class="sk-top"><span class="sk-name">${i + 1}. ${s.name}</span><span class="sk-cost">${cd > 0 ? 'CD ' + cd : cost}</span></span>
      <span class="sk-meta"><span class="sk-elem" style="color:${ELEMENTS[s.element].color}">${ELEMENTS[s.element].short}</span>${s.power ? `×${s.power}` : s.healPct ? `+${Math.round(s.healPct * 100)}%` : 'UTILITY'}</span>
      <span class="sk-desc">${s.desc}</span>
    </button>`
  }).join('')
}

/* ---------------------------------------------------------- combat helpers */
function hasStatus(actor, type) { return actor.statuses?.some(s => s.type === type) }
function getStatus(actor, type) { return actor.statuses?.find(s => s.type === type) }
function effectiveAtk(a) {
  let v = a.atk
  if (hasStatus(a, 'atkUp')) v *= 1.3
  if (hasStatus(a, 'weaken')) v *= .75
  return v
}
function effectiveSpd(a) {
  let v = a.spd
  if (hasStatus(a, 'chill')) v *= .7
  return v
}
function makeEnemy(def) {
  return {
    id: def.id, name: def.name, tier: def.tier, level: def.level,
    maxHp: def.maxHp, hp: def.maxHp, atk: def.atk, def: def.def, spd: def.spd,
    xp: def.xp, gold: def.gold,
    weak: [...(def.weak || [])], resist: [...(def.resist || [])],
    moves: def.moves.map(m => ({ ...m })),
    phaseAt: def.phaseAt, phaseMoves: def.phaseMoves, phaseLine: def.phaseLine,
    enrageAt: def.enrageAt, enrageLine: def.enrageLine,
    statuses: [], intent: null, charging: null, phase2: false, enraged: false,
    dead: false, lunge: 0, flashUntil: 0, lastMove: null
  }
}

function addStatus(actor, type, { turns = 3, value = 0 } = {}) {
  if (!actor || actor.dead) return
  const existing = getStatus(actor, type)
  if (existing) {
    existing.turns = Math.max(existing.turns, turns)
    if (value) existing.value = Math.max(existing.value || 0, value)
  } else {
    actor.statuses.push({ type, turns, value })
  }
}
function removeStatus(actor, type) {
  const i = actor.statuses.findIndex(s => s.type === type)
  if (i >= 0) actor.statuses.splice(i, 1)
}
function decayStatuses(actor) {
  for (const s of actor.statuses) s.turns--
  actor.statuses = actor.statuses.filter(s => s.turns > 0 && (s.type !== 'shield' || s.value > 0))
}
function tickStart(actor) {
  if (!actor || actor.dead) return false
  for (const s of [...actor.statuses]) {
    if (s.type === 'burn' || s.type === 'poison' || s.type === 'bleed') {
      const dmg = Math.max(1, round(s.value || 0))
      actor.hp = Math.max(0, actor.hp - dmg)
      const names = { burn: 'burn', poison: 'poison', bleed: 'bleed' }
      log(`${actor === G.player ? 'You suffer' : actor.name + ' suffers'} ${dmg} ${names[s.type]} damage.`, 'is-damage')
      floater(actor === G.player ? 'player' : 'enemy', `-${dmg}`, s.type === 'burn' ? 'damage' : 'damage')
    } else if (s.type === 'regen') {
      const heal = Math.min(actor.maxHp - actor.hp, Math.max(1, round(s.value || 0)))
      if (heal > 0) {
        actor.hp += heal
        log(`${actor === G.player ? 'You regenerate' : actor.name + ' regenerates'} ${heal} HP.`, 'is-heal')
        floater(actor === G.player ? 'player' : 'enemy', `+${heal}`, 'heal')
      }
    }
  }
  if (actor.hp <= 0) { actor.dead = true; return false }
  return true
}

function calcDamage(attacker, defender, move) {
  const atk = effectiveAtk(attacker)
  const def = Math.max(0, defender.def * (1 - (move.ignoreDef || 0)))
  const defFactor = def / (def + 60)
  let dmg = atk * (move.power || 1) * (1 - defFactor)
  dmg *= .9 + Math.random() * .2
  const element = move.element || 'physical'
  const weak = defender.weak?.includes(element)
  const resist = defender.resist?.includes(element)
  if (weak) dmg *= 1.5
  if (resist) dmg *= .55
  if (hasStatus(defender, 'mark')) dmg *= 1.22
  if (hasStatus(defender, 'guard')) dmg *= .5
  const critChance = (attacker.crit || .05) + (hasStatus(attacker, 'focus') ? .25 : 0)
  const crit = Math.random() < critChance
  if (crit) dmg *= 1.65
  dmg = Math.max(1, round(dmg))
  return { dmg, weak, resist, crit, element }
}

function applyDamage(target, amount, opts = {}) {
  if (!target || target.dead) return 0
  let remaining = amount
  let absorbed = 0
  const shield = getStatus(target, 'shield')
  if (shield) {
    absorbed = Math.min(shield.value, remaining)
    shield.value -= absorbed
    remaining -= absorbed
    if (shield.value <= 0) removeStatus(target, 'shield')
  }
  target.hp = Math.max(0, target.hp - remaining)
  target.flashUntil = performance.now() + 140
  if (target === G.combat?.enemy) Renderer.shake(2.4)
  if (target.hp <= 0) target.dead = true
  return { dealt: remaining, absorbed }
}

function combatLogClear() { if (G.combat) G.combat.log = [] }
function log(text, cls = '') {
  if (!G.combat) return
  G.combat.log.push({ text, cls })
  if (G.combat.log.length > 40) G.combat.log.shift()
}

function floater(target, text, cls = 'damage', dx = 0) {
  const pts = Renderer.actorPoints()
  const p = pts[target] || pts.enemy
  const sp = Renderer.screenPoint(p.x + dx, p.y)
  const el = document.createElement('div')
  el.className = 'floater ' + cls
  el.textContent = text
  el.style.left = sp.x + 'px'
  el.style.top = sp.y + 'px'
  $('#float-layer').appendChild(el)
  setTimeout(() => el.remove(), 1250)
}

/* ---------------------------------------------------------- combat start */
function startBattle(enemyId, kind) {
  const def = ENEMIES[enemyId]
  if (!def) return
  const p = G.player
  p.statuses = []
  p.cooldowns = {}
  p.dead = false
  p.lunge = 0
  p.flashUntil = 0
  p._px = null
  const enemy = makeEnemy(def)
  const id = ++G.battleSeq
  const layerN = kind === 'surface' ? 0 : kind === 'final' ? 9 : G.viewLayer
  G.combat = {
    id, kind, enemyId, layerN, final: kind === 'final',
    player: p, enemy, round: 0, order: [], turnIndex: 0,
    state: 'start', active: 'player', log: [], ended: false,
    canFlee: kind === 'surface', discountUsed: false
  }
  if (p.startShield) addStatus(p, 'shield', { turns: 4, value: round(p.maxHp * p.startShield) })
  Renderer.setBattle(G.combat)
  showScreen('battle')
  renderBattle()
  if (def.intro) log(def.intro, '')
  log(`You face ${def.name}.`, 'is-system')
  enemy.intent = chooseMove(enemy)
  renderBattle()
  later(() => beginRound(), 340)
}

function later(fn, ms) {
  const c = G.combat
  setTimeout(() => {
    if (G.combat === c) fn()
  }, ms)
}

function chooseMove(enemy) {
  let pool = enemy.moves.filter(m => !m.phase || m.phase <= (enemy.phase2 ? 2 : 1) || enemy.phase2)
  if (!pool.length) pool = enemy.moves
  let weighted = pool.map(m => ({ m, w: m.weight || 3 }))
  if (enemy.lastMove && weighted.length > 1) weighted = weighted.map(x => x.m.id === enemy.lastMove.id ? { ...x, w: x.w * .3 } : x)
  const total = weighted.reduce((s, x) => s + x.w, 0)
  let roll = Math.random() * total
  for (const x of weighted) {
    roll -= x.w
    if (roll <= 0) return x.m
  }
  return weighted[0].m
}

function beginRound() {
  const c = G.combat
  if (!c || c.ended) return
  c.round++
  c.order = [
    { key: 'player', spd: effectiveSpd(c.player) + Math.random() * .2 },
    { key: 'enemy', spd: effectiveSpd(c.enemy) + Math.random() * .2 }
  ].sort((a, b) => b.spd - a.spd || (a.key === 'player' ? -1 : 1))
  c.turnIndex = 0
  log(`— Round ${c.round} —`, 'is-system')
  renderBattle()
  later(() => nextTurn(), 240)
}

function nextTurn() {
  const c = G.combat
  if (!c || c.ended) return
  if (c.turnIndex >= c.order.length) { beginRound(); return }
  const key = c.order[c.turnIndex].key
  const actor = key === 'player' ? c.player : c.enemy
  if (actor.dead) { c.turnIndex++; nextTurn(); return }
  c.active = key
  if (key === 'player') {
    for (const k of Object.keys(c.player.cooldowns)) {
      if (c.player.cooldowns[k] > 0) c.player.cooldowns[k]--
    }
  }
  const alive = tickStart(actor)
  renderBattle()
  if (!alive) {
    if (actor === c.player) loseBattle()
    else winBattle()
    return
  }
  if (key === 'enemy') checkEnemyPhase(actor)
  if (hasStatus(actor, 'stun')) {
    removeStatus(actor, 'stun')
    if (key === 'enemy' && actor.charging) {
      log(`${actor.name}'s charged attack is broken!`, 'is-system')
      actor.charging = null
      actor.intent = chooseMove(actor)
    }
    log(`${key === 'player' ? 'You are' : actor.name + ' is'} stunned and loses the turn.`, 'is-system')
    floater(key === 'player' ? 'player' : 'enemy', 'STUNNED', 'status')
    c.turnIndex++
    c.state = 'wait'
    renderBattle()
    later(() => nextTurn(), 520)
    return
  }
  if (key === 'player') {
    c.state = 'player'
    renderBattle()
  } else {
    c.state = 'enemy'
    renderBattle()
    later(() => enemyAct(), 560)
  }
}

function endActorTurn(key) {
  const c = G.combat
  if (!c || c.ended) return
  const actor = key === 'player' ? c.player : c.enemy
  decayStatuses(actor)
  c.turnIndex++
  c.state = 'wait'
  renderBattle()
  later(() => nextTurn(), 320)
}

/* ---------------------------------------------------------- player action */
function playerAttack() { playerUseSkill(SKILL_BY_ID.strike) }

function playerUseSkill(skill) {
  const c = G.combat
  if (!c || c.ended || c.state !== 'player' || c.player.dead) return
  if (!skill) return
  const p = c.player
  if ((p.cooldowns[skill.id] || 0) > 0) { Sound.sfx('error'); toast('Skill is still cooling down.'); return }
  let costMp = skill.cost.mp || 0
  let costSp = skill.cost.sp || 0
  if (p.firstSkillDiscount && !c.discountUsed && (costMp || costSp)) {
    costMp = Math.max(0, costMp - 2)
    costSp = Math.max(0, costSp - 2)
    c.discountUsed = true
  }
  if (p.mp < costMp || p.sp < costSp) { Sound.sfx('error'); toast('Not enough MP or SP.'); return }
  p.mp -= costMp
  p.sp -= costSp
  if (skill.cooldown > 0) p.cooldowns[skill.id] = skill.cooldown + 1
  c.state = 'acting'
  closeSkillPanel()
  renderBattle()

  if (skill.self) {
    Sound.sfx(skill.element === 'holy' ? 'heal' : 'guard')
    Renderer.fx('playerSkill', { duration: 420 })
    resolveSelfSkill(p, skill)
    log(`You use ${skill.name}.`, 'is-system')
    renderBattle()
    later(() => finishPlayerTurn(), 440)
    return
  }

  const physical = ['physical', 'blood'].includes(skill.element)
  Sound.sfx(physical ? 'attack' : 'magic')
  Renderer.fx(physical ? 'playerAttack' : 'playerSkill', { duration: 420, shake: physical ? 2 : 0 })
  const e = c.enemy
  const hits = skill.hits || 1
  let total = 0
  for (let i = 0; i < hits; i++) {
    if (e.dead) break
    const res = calcDamage(p, e, skill)
    const out = applyDamage(e, res.dmg)
    total += out.dealt
    const label = res.weak ? `WEAK -${out.dealt}` : res.crit ? `CRIT -${out.dealt}` : `-${out.dealt}`
    setTimeout(() => floater('enemy', label, res.weak ? 'weak' : 'damage', (i - (hits - 1) / 2) * 14), i * 110)
    const elDef = ELEMENTS[res.element]
    log(`Your ${skill.name} hits ${e.name} for ${out.dealt}${res.weak ? ' (weak!)' : res.crit ? ' (critical!)' : ''}${out.absorbed ? ` [${out.absorbed} shielded]` : ''}.`, res.crit || res.weak ? 'is-damage' : '')
    for (const eff of (skill.effects || [])) maybeApplyEffect(p, e, eff, skill)
    if (e.hp <= 0) { e.dead = true; break }
  }
  if (skill.drain && total > 0) {
    const heal = Math.min(p.maxHp - p.hp, round(total * skill.drain))
    if (heal > 0) { p.hp += heal; floater('player', `+${heal}`, 'heal'); log(`You drain ${heal} HP.`, 'is-heal') }
  }
  if (p.leech && total > 0) {
    const heal = Math.min(p.maxHp - p.hp, round(total * p.leech))
    if (heal > 0) { p.hp += heal; log(`Sanguine Thread restores ${heal} HP.`, 'is-heal') }
  }
  checkEnemyPhase(e)
  renderBattle()
  if (e.dead) { later(() => winBattle(), 520); return }
  later(() => finishPlayerTurn(), 540)
}

function resolveSelfSkill(p, skill) {
  if (skill.healPct) {
    const heal = Math.min(p.maxHp - p.hp, round(p.maxHp * skill.healPct))
    if (heal > 0) { p.hp += heal; floater('player', `+${heal}`, 'heal'); log(`You recover ${heal} HP.`, 'is-heal') }
  }
  if (skill.selfDamagePct) {
    const cost = Math.min(p.hp - 1, round(p.maxHp * skill.selfDamagePct))
    if (cost > 0) { p.hp -= cost; floater('player', `-${cost}`, 'damage'); log(`The pact takes ${cost} HP.`, 'is-damage') }
  }
  if (skill.recover?.mp) p.mp = Math.min(p.maxMp, p.mp + skill.recover.mp)
  if (skill.recover?.sp) p.sp = Math.min(p.maxSp, p.sp + skill.recover.sp)
  if (skill.cleanse) {
    const bad = ['burn', 'poison', 'bleed', 'chill', 'weaken', 'mark', 'stun']
    p.statuses = p.statuses.filter(s => !bad.includes(s.type))
    log('A clean light washes the ailments away.', 'is-heal')
  }
  for (const eff of (skill.effects || [])) maybeApplyEffect(p, p, eff, skill, true)
  if (skill.id === 'guard') { p.sp = Math.min(p.maxSp, p.sp + 8) }
}

function maybeApplyEffect(source, target, eff, skill, self = false) {
  if (Math.random() > (eff.chance ?? 1)) return
  const sType = eff.type
  if (sType === 'guard') {
    addStatus(target, 'guard', { turns: 2 })
    const shieldVal = round(target.maxHp * (eff.shieldPct || .3))
    addStatus(target, 'shield', { turns: 2, value: shieldVal })
    // weak/strong flavour text
    log(`${target === G.player ? 'You brace' : target.name + ' braces'} behind a ward.`, 'is-system')
    return
  }
  if (sType === 'shield') {
    addStatus(target, 'shield', { turns: eff.turns || 3, value: round(target.maxHp * (eff.shieldPct || .25)) })
    log(`${target === G.player ? 'A shield forms around you' : target.name + ' gains a shield'}.`, 'is-system')
    return
  }
  if (sType === 'regen') {
    addStatus(target, 'regen', { turns: eff.turns || 2, value: round(target.maxHp * (eff.scale || .05)) })
    log(`${target === G.player ? 'You begin to regenerate' : target.name + ' regenerates'}.`, 'is-heal')
    return
  }
  if (sType === 'atkUp') {
    addStatus(target, 'atkUp', { turns: eff.turns || 3 })
    log(`${target === G.player ? 'Your blood burns hotter' : target.name + ' grows stronger'}.`, 'is-system')
    return
  }
  if (sType === 'focus') {
    addStatus(target, 'focus', { turns: eff.turns || 2 })
    return
  }
  if (sType === 'stun') {
    addStatus(target, 'stun', { turns: 1 })
    floater(target === G.player ? 'player' : 'enemy', 'STUNNED', 'status')
    log(`${target === G.player ? 'You are' : target.name + ' is'} stunned.`, 'is-system')
    return
  }
  const turns = eff.turns || 3
  let value = 0
  if (['burn', 'poison', 'bleed'].includes(sType)) value = Math.max(2, round(source.atk * (eff.scale || .22)))
  addStatus(target, sType, { turns, value })
  const def = STATUS[sType]
  if (target === G.player) log(`You are afflicted with ${def?.name || sType}.`, 'is-damage')
  else log(`${target.name} is afflicted with ${def?.name || sType}.`, 'is-system')
  floater(target === G.player ? 'player' : 'enemy', def?.short || sType.toUpperCase(), 'status')
}

function finishPlayerTurn() {
  const c = G.combat
  if (!c || c.ended) return
  endActorTurn('player')
}

function playerGuard() {
  const c = G.combat
  if (!c || c.state !== 'player' || c.ended) return
  c.state = 'acting'
  c.player.sp = Math.min(c.player.maxSp, c.player.sp + 8)
  addStatus(c.player, 'guard', { turns: 2 })
  addStatus(c.player, 'shield', { turns: 2, value: round(c.player.maxHp * .28) })
  Sound.sfx('guard')
  Renderer.fx('playerSkill', { duration: 360 })
  log('You set your feet and guard. +8 SP.', 'is-system')
  floater('player', 'GUARD', 'status')
  renderBattle()
  later(() => finishPlayerTurn(), 480)
}

function playerItem() {
  const c = G.combat
  if (!c || c.state !== 'player' || c.ended) return
  const p = c.player
  if (p.potions <= 0) { Sound.sfx('error'); toast('No draughts left.'); return }
  p.potions--
  c.state = 'acting'
  const heal = Math.min(p.maxHp - p.hp, round(p.maxHp * .38))
  p.hp += heal
  p.mp = Math.min(p.maxMp, p.mp + 6)
  p.sp = Math.min(p.maxSp, p.sp + 6)
  Sound.sfx('heal')
  floater('player', `+${heal}`, 'heal')
  log(`You drink a red draught. +${heal} HP.`, 'is-heal')
  renderBattle()
  later(() => finishPlayerTurn(), 440)
}

function playerFlee() {
  const c = G.combat
  if (!c || c.state !== 'player' || c.ended || !c.canFlee) return
  c.state = 'acting'
  const chance = clamp(.58 + (effectiveSpd(c.player) - effectiveSpd(c.enemy)) * .02, .25, .88)
  renderBattle()
  if (Math.random() < chance) {
    log('You break away and run for the Surface.', 'is-system')
    Sound.sfx('select')
    later(() => {
      c.ended = true
      G.combat = null
      G.player.hp = Math.max(1, G.player.hp)
      save('surface')
      goSurface()
      toast('You escaped the fight.')
    }, 650)
  } else {
    log('You fail to escape!', 'is-damage')
    Sound.sfx('error')
    later(() => finishPlayerTurn(), 460)
  }
}

/* ---------------------------------------------------------- enemy action */
function enemyAct() {
  const c = G.combat
  if (!c || c.ended || c.enemy.dead) return
  const e = c.enemy
  const isRelease = !!e.charging
  const move = e.charging || e.intent || chooseMove(e)
  e.charging = null
  c.state = 'acting'
  renderBattle()

  if (move.charge && !isRelease) {
    e.charging = move
    e.intent = move
    e.lastMove = move
    Sound.sfx('charge')
    Renderer.fx('enemyAttack', { duration: 360 })
    log(move.telegraph || `${e.name} begins to charge a terrible attack.`, 'is-system')
    floater('enemy', 'CHARGING', 'status')
    renderBattle()
    later(() => endActorTurn('enemy'), 520)
    return
  }

  Sound.sfx(move.element === 'physical' || move.element === 'blood' ? 'attack' : 'magic')
  Renderer.fx('enemyAttack', { duration: 420, shake: 2 })
  const p = c.player
  const hits = move.hits || 1
  let total = 0
  if (move.self) {
    resolveEnemySelf(e, move)
    log(`${e.name} uses ${move.name}.`, 'is-system')
  } else {
    for (let i = 0; i < hits; i++) {
      if (p.dead) break
      if ((move.power || 0) > 0) {
        const res = calcDamage(e, p, move)
        const out = applyDamage(p, res.dmg)
        total += out.dealt
        Renderer.shake(res.crit ? 4 : 2.5)
        const label = res.weak ? `WEAK -${out.dealt}` : res.crit ? `CRIT -${out.dealt}` : `-${out.dealt}`
        setTimeout(() => floater('player', label, res.weak ? 'weak' : 'damage', (i - (hits - 1) / 2) * 14), i * 110)
        log(`${e.name}'s ${move.name} hits you for ${out.dealt}${res.crit ? ' (critical!)' : ''}${out.absorbed ? ` [${out.absorbed} shielded]` : ''}.`, 'is-damage')
        if (p.thorns && move.element === 'physical') {
          const reflected = Math.max(1, round(out.dealt * p.thorns))
          applyDamage(e, reflected)
          log(`Grave Thorns reflect ${reflected} damage.`, 'is-heal')
        }
      }
      for (const eff of (move.effects || [])) {
        if (eff.type === 'atkUp' || eff.type === 'shield' || eff.type === 'regen') maybeApplyEffect(e, e, eff, move, true)
        else maybeApplyEffect(e, p, eff, move)
      }
      if (p.hp <= 0) { p.dead = true; break }
    }
    log(`${e.name} uses ${move.name}.`, 'is-system')
  }
  if (move.drain && total > 0) {
    const heal = Math.min(e.maxHp - e.hp, round(total * move.drain))
    if (heal > 0) { e.hp += heal; floater('enemy', `+${heal}`, 'heal'); log(`${e.name} drains ${heal} HP.`, 'is-heal') }
  }
  if (move.healPct && move.self) {
    const heal = Math.min(e.maxHp - e.hp, round(e.maxHp * move.healPct))
    if (heal > 0) { e.hp += heal; floater('enemy', `+${heal}`, 'heal'); log(`${e.name} restores ${heal} HP.`, 'is-heal') }
  }
  e.lastMove = move
  if (e.dead) { later(() => winBattle(), 420); return }
  if (p.dead) { later(() => loseBattle(), 750); return }
  e.intent = chooseMove(e)
  renderBattle()
  later(() => endActorTurn('enemy'), 540)
}

function resolveEnemySelf(e, move) {
  if (move.healPct) {
    const heal = Math.min(e.maxHp - e.hp, round(e.maxHp * move.healPct))
    if (heal > 0) { e.hp += heal; floater('enemy', `+${heal}`, 'heal'); log(`${e.name} restores ${heal} HP.`, 'is-heal') }
  }
  if (move.shieldPct) addStatus(e, 'shield', { turns: 3, value: round(e.maxHp * move.shieldPct) })
  for (const eff of (move.effects || [])) maybeApplyEffect(e, e, eff, move, true)
}

function checkEnemyPhase(e) {
  const c = G.combat
  if (!c || e.dead) return
  const ratio = e.hp / e.maxHp
  if (e.phaseAt && !e.phase2 && ratio <= e.phaseAt) {
    e.phase2 = true
    e.atk = round(e.atk * 1.18)
    e.spd += 1
    if (e.phaseMoves) e.moves.push(...e.phaseMoves.map(m => ({ ...m })))
    e.hp = Math.min(e.maxHp, e.hp + round(e.maxHp * .06))
    Sound.sfx('charge')
    Renderer.shake(6)
    Renderer.fx('enemyAttack', { duration: 700 })
    log(e.phaseLine || `${e.name} enters a second phase!`, 'is-system')
    floater('enemy', 'PHASE II', 'weak')
    if (!e.intent || e.intent.charge) e.intent = chooseMove(e)
  }
  if (e.enrageAt && !e.enraged && ratio <= e.enrageAt) {
    e.enraged = true
    e.atk = round(e.atk * 1.22)
    if (e.enrageLine) log(e.enrageLine, 'is-system')
    floater('enemy', 'ENRAGED', 'weak')
    Renderer.shake(8)
  }
}

/* ---------------------------------------------------------- win / lose */
function winBattle() {
  const c = G.combat
  if (!c || c.ended) return
  c.ended = true
  c.state = 'over'
  renderBattle()
  Sound.sfx('victory')
  const def = ENEMIES[c.enemyId]
  const xpBonus = 1 + (G.run.loop - 1) * .08
  const xpGain = round((def.xp || 0) * xpBonus)
  const goldGain = def.gold || 0
  G.player.gold += goldGain
  G.player.xp += xpGain
  const levels = gainXp()
  const newSkills = refreshSkills()
  let potion = 0
  if (Math.random() < .22) { G.player.potions++; potion = 1 }
  if (potion) log('You find a red draught on the body.', 'is-heal')

  if (c.kind === 'surface') {
    if (c.enemyId === 'thornling') G.run.surface.ruins = true
    if (c.enemyId === 'bandit') G.run.surface.road = true
  } else if (c.kind === 'guardian') {
    ensureProgress(c.layerN).guardian = true
  } else if (c.kind === 'boss') {
    const prog = ensureProgress(c.layerN)
    prog.boss = true
    if (c.layerN < 9) {
      G.run.layer = Math.max(G.run.layer, c.layerN + 1)
      G.meta.bestLayer = Math.max(G.meta.bestLayer || 1, G.run.layer)
    } else {
      G.run.salvation = true
      G.meta.bestLayer = 9
    }
  } else if (c.kind === 'final') {
    G.meta.endings = (G.meta.endings || 0) + 1
    G.run.completed = true
    G.meta.bestLayer = 9
  }
  save('battle')
  const next = c.kind === 'surface' ? () => { G.combat = null; goSurface() }
    : c.kind === 'guardian' ? () => { G.combat = null; goLayer(c.layerN) }
      : c.kind === 'final' ? () => { G.combat = null; showEnding() }
        : () => { G.combat = null; afterGod(c.layerN) }

  const title = c.kind === 'final' ? 'The Loop Breaks' : `${def.name} Falls`
  const levelLine = levels.length ? `<p><em>Level up!</em> You are now level ${G.player.level}.</p>` : ''
  const skillLine = newSkills.length ? `<p><em>New skill${newSkills.length > 1 ? 's' : ''}:</em> ${newSkills.join(', ')}</p>` : ''
  const body = c.kind === 'final'
    ? `<p>${STORY.final[0]}</p><p><em>The loop is broken. The dawn is waiting.</em></p>`
    : `<p>${c.kind === 'boss' ? STORY.victory : 'The way forward is a little less dark.'}</p>
    <div class="mirror-stats">
      <div>EXPERIENCE<b>+${xpGain} XP</b></div>
      <div>GOLD<b>+${goldGain}</b></div>
      <div>LEVEL<b>${G.player.level}</b></div>
      ${potion ? '<div>FOUND<b>Red Draught</b></div>' : ''}
    </div>
    ${levelLine}${skillLine}`
  Sound.sfx('level')
  later(() => openModal({
    kicker: c.kind === 'final' ? 'THE LAST LOOP' : 'VICTORY',
    title,
    body,
    closable: false,
    actions: [{
      label: c.kind === 'boss' ? 'Claim a Boon' : c.kind === 'final' ? 'See the dawn' : 'Continue',
      primary: true,
      onClick: () => {
        closeModal(true)
        if (c.kind === 'boss') {
          openBoonModal(() => { G.combat = null; afterGod(c.layerN) })
        } else {
          next()
        }
      }
    }]
  }), 820)
}

function afterGod(n) {
  G.combat = null
  if (n >= 9 && G.run.salvation) { showSalvation(); return }
  goAbyss()
}

function gainXp() {
  const p = G.player
  const levels = []
  let guard = 0
  while (p.xp >= p.xpNext && guard++ < 20) {
    p.xp -= p.xpNext
    p.level++
    p.xpNext = xpNeeded(p.level)
    p.maxHp += 17; p.hp = Math.min(p.maxHp, p.hp + 17 + round(p.maxHp * .12))
    p.maxMp += 4; p.mp = Math.min(p.maxMp, p.mp + 4)
    p.maxSp += 3; p.sp = Math.min(p.maxSp, p.sp + 3)
    p.atk += 3
    p.def += 1.4
    if (p.level % 2 === 0) p.spd += 1
    p.crit = Math.min(.6, p.crit + .004)
    levels.push(p.level)
  }
  if (levels.length) Sound.sfx('level')
  return levels
}

function refreshSkills(silent = false) {
  const p = G.player
  if (!p) return []
  const known = new Set(p.skills)
  const unlocked = []
  for (const s of SKILLS) {
    if (s.id === 'guard') continue
    if (s.unlock <= p.level && !known.has(s.id)) {
      p.skills.push(s.id)
      known.add(s.id)
      unlocked.push(s.name)
    }
  }
  if (unlocked.length && !silent) unlocked.forEach(n => toast(`Skill unlocked · ${n}`, 'gold'))
  return unlocked
}

function loseBattle() {
  const c = G.combat
  if (!c || c.ended) return
  c.ended = true
  c.state = 'over'
  renderBattle()
  Sound.sfx('death')
  log('Your vision goes dark.', 'is-system')
  G.meta.totalDeaths = (G.meta.totalDeaths || 0) + 1
  later(() => afterDefeat(c), 1000)
}

function afterDefeat(c) {
  G.combat = null
  if (c.kind === 'surface') {
    G.run.surfaceDeaths = (G.run.surfaceDeaths || 0) + 1
    save('surface')
    if (G.run.surfaceDeaths < 2) {
      G.player.hp = Math.max(1, round(G.player.maxHp * .55))
      G.player.mp = Math.max(0, round(G.player.maxMp * .5))
      G.player.sp = Math.max(0, round(G.player.maxSp * .5))
      save('surface')
      openModal({
        kicker: 'THE SURFACE REFUSES YOU',
        title: 'You Wake in the Ash',
        body: `<p>Cold ash fills your mouth. Somewhere below, the bell rings once, as if ticking off a debt.</p>
          <p><em>Surface deaths: ${G.run.surfaceDeaths} / 2.</em> One more and the Abyss will take you whether you are ready or not.</p>`,
        closable: false,
        actions: [{ label: 'Rise', primary: true, onClick: () => { closeModal(true); goSurface() } }]
      })
    } else {
      G.run.surfaceDeaths = 0
      G.run.phase = 'abyss'
      G.run.layer = 1
      G.player.hp = Math.max(1, round(G.player.maxHp * .6))
      G.player.mp = Math.max(0, round(G.player.maxMp * .5))
      G.player.sp = Math.max(0, round(G.player.maxSp * .5))
      save('abyss')
      openModal({
        kicker: 'THE SECOND DEATH',
        title: 'The Floor Opens',
        body: `<p>The ash does not catch you. The ground splits along a seam you never noticed, and the Surface lets go.</p>
          <p>You fall past the chapel, past the roots, past the place where the stories end. <em>The Abyss has taken you.</em></p>
          <p>Layer 1 rises to meet you.</p>`,
        closable: false,
        actions: [{ label: 'Fall into the Abyss', primary: true, onClick: () => { closeModal(true); goAbyss() } }]
      })
    }
    return
  }
  // Abyss / final death -> Underworld
  G.underworld = { cause: c.kind, layerN: c.layerN, enemy: ENEMIES[c.enemyId]?.name || 'the dark' }
  save('underworld')
  renderUnderworld()
  showScreen('underworld')
  Sound.setScene('underworld', G.run.layer)
}

/* ---------------------------------------------------------- boons / salvation / ending */
function boonChoices() {
  const p = G.player
  const available = BOONS.filter(b => (p.boons?.[b.id] || 0) < (b.max || 99))
  const pool = [...available]
  const picks = []
  while (picks.length < 3 && pool.length) {
    const i = Math.floor(Math.random() * pool.length)
    picks.push(pool.splice(i, 1)[0])
  }
  return picks
}

function openBoonModal(done) {
  const choices = boonChoices()
  if (!choices.length) { done(); return }
  G.pendingBoon = { choices, done }
  openModal({
    kicker: 'BOON OF THE DEEP',
    title: 'Choose a Boon',
    closable: false,
    body: `<p>The god's death leaves something behind — a fragment of intention that can be shaped into a weapon, a ward, or a little more life.</p>
      <div class="boon-grid">${choices.map((b, i) => `
        <button class="boon-card" data-boon="${i}">
          <span class="boon-icon">${b.icon}</span>
          <span class="boon-name">${b.name}</span>
          <span class="boon-desc">${b.desc}</span>
        </button>`).join('')}</div>`,
    actions: []
  })
}

function claimBoon(index) {
  const pending = G.pendingBoon
  if (!pending) return
  const boon = pending.choices[index]
  if (!boon) return
  boon.apply(G.player)
  G.player.boons[boon.id] = (G.player.boons[boon.id] || 0) + 1
  Sound.sfx('level')
  toast(`Boon claimed · ${boon.name}`, 'gold')
  G.pendingBoon = null
  closeModal(true)
  save('layer')
  pending.done()
}

function showSalvation() {
  openModal({
    kicker: 'SALVATION · THE WAY BACK',
    title: 'The Mirror is Waiting',
    closable: false,
    body: STORY.final.map(p => `<p>${p}</p>`).join('') +
      `<p><em>You may face Another Version of Myself now, or return to the Abyss and prepare.</em></p>`,
    actions: [
      {
        label: 'Face Another Version of Myself', primary: true,
        sub: 'The final battle. There is no second mirror.',
        onClick: () => { closeModal(true); startBattle('other_self', 'final') }
      },
      {
        label: 'Return to the Abyss',
        sub: 'Rest, prepare, then ascend again.',
        onClick: () => { closeModal(true); goAbyss() }
      }
    ]
  })
}

function renderUnderworld() {
  const u = G.underworld || { layerN: G.run.layer }
  const lines = STORY.underworld.map(p => `<p>${p}</p>`).join('')
  const extra = `<p><span class="self">"You reached Layer ${u.layerN || G.run.layer},"</span> it says. <span class="self">"I remember. I always remember."</span></p>`
  $('#underworld-copy').innerHTML = lines.slice(0, lines.length) + extra
  $('#underworld-stats').innerHTML = `
    <div>LOOP<b>${G.run.loop} → ${G.run.loop + 1}</b></div>
    <div>DEEPEST<b>Layer ${Math.max(G.run.layer, G.meta.bestLayer || 1)}</b></div>
    <div>LEVEL<b>${G.player.level}</b></div>
    <div>DEATHS<b>${G.meta.totalDeaths || 0}</b></div>`
  updateBindings()
}

function regress() {
  const loop = G.run.loop + 1
  G.meta.totalLoops = (G.meta.totalLoops || 0) + 1
  G.meta.bestLayer = Math.max(G.meta.bestLayer || 1, G.run.layer || 1)
  G.player = basePlayer()
  G.run = newRun(loop)
  G.combat = null
  G.underworld = null
  G.viewLayer = 1
  refreshSkills(true)
  save('surface')
  Sound.sfx('descend')
  toast(`Loop ${loop} begins. The mirror remembers.`, 'gold')
  goSurface()
  openModal({
    kicker: 'REGRESSION COMPLETE',
    title: 'The Loop Turns',
    body: `<p>You are standing in the ash again. Your hands are clean. Your blade is notched in the same place.</p>
      <p><em>Loop Count: ${loop}.</em> The surface deaths have been forgiven. The Abyss has not.</p>
      <p>Die in the dark, and the mirror will be waiting.</p>`,
    closable: false,
    actions: [{ label: 'Begin Again', primary: true, onClick: () => closeModal(true) }]
  })
}

function showEnding() {
  G.run.completed = true
  G.meta.endings = Math.max(G.meta.endings || 0, 1)
  G.combat = null
  save('ending')
  const copy = [...STORY.final.slice(2), ...STORY.ending].map(p => `<p>${p}</p>`).join('')
  $('#ending-copy').innerHTML = copy
  $('#ending-stats').innerHTML = `
    <div>LOOPS<b>${G.run.loop}</b></div>
    <div>DEEPEST LAYER<b>9</b></div>
    <div>LEVEL<b>${G.player.level}</b></div>
    <div>DEATHS<b>${G.meta.totalDeaths || 0}</b></div>
    <div>ENDINGS<b>${G.meta.endings}</b></div>`
  showScreen('ending')
  Sound.setScene('ending', 9)
  updateBindings()
}

/* ---------------------------------------------------------- shop */
function openShop() {
  const p = G.player
  const items = [
    { name: 'Red Draught', cost: 25, sub: '+1 draught', apply: () => { p.potions += 1 } },
    { name: 'Whetstone Rite', cost: 45, sub: '+2 ATK', apply: () => { p.atk += 2 } },
    { name: 'Grave Iron', cost: 45, sub: '+14 max HP', apply: () => { p.maxHp += 14; p.hp = Math.min(p.maxHp, p.hp + 14) } },
    { name: 'Ward Plate', cost: 45, sub: '+1 DEF', apply: () => { p.def += 1 } }
  ]
  openModal({
    kicker: 'THE ASH PEDDLER',
    title: `Purse: ${p.gold} gold`,
    body: `<p>"Steel, salt, and a little more life," the peddler says without looking up. "Everything the Abyss takes, I sell back at a fair price."</p>
      <p><em>Draughts: ${p.potions}</em> · The peddler never runs out and never asks questions.</p>`,
    actions: items.map(it => ({
      label: it.name,
      sub: `${it.cost} gold · ${it.sub}${p.gold < it.cost ? ' · not enough' : ''}`,
      disabled: p.gold < it.cost,
      onClick: () => {
        if (p.gold < it.cost) { Sound.sfx('error'); toast('Not enough gold.'); return }
        p.gold -= it.cost
        it.apply()
        Sound.sfx('level')
        toast(`Purchased · ${it.name}`, 'gold')
        save('surface')
        renderSurface()
        openShop()
      }
    })).concat([{ label: 'Leave the Cart', onClick: () => closeModal(true) }])
  })
}

/* ---------------------------------------------------------- codex / options */
function openCodex() {
  const layerRows = LAYERS.map(L => `<div class="layer-entry">
    <b>${L.n}</b><span><strong style="color:${L.accent}">${L.name}</strong>${L.god} — ${L.whisper}</span>
  </div>`).join('')
  const statusRows = Object.entries(STATUS).map(([k, s]) =>
    `<li><em>${s.name}</em> — ${s.desc}</li>`).join('')
  openModal({
    kicker: 'CODEX',
    title: 'The Ninefold Abyss',
    body: `<p>${CODEX.intro}</p>
      <h3>The Surface</h3><p>${CODEX.surface}</p>
      <h3>The Abyss</h3><p>${CODEX.abyss}</p>
      <h3>The Underworld</h3><p>${CODEX.underworld}</p>
      <h3>Combat</h3><ul>${CODEX.combat.map(t => `<li>${t}</li>`).join('')}</ul>
      <h3>Statuses</h3><ul>${statusRows}</ul>
      <h3>The Nine Layers</h3>${layerRows}
      <h3>Field Notes</h3><ul>${CODEX.tips.map(t => `<li>${t}</li>`).join('')}</ul>`,
    actions: [{ label: 'Close', primary: true, onClick: () => closeModal(true) }]
  })
}

function openOptions() {
  const soundOn = G.options.sound
  openModal({
    kicker: 'OPTIONS',
    title: 'Settings',
    body: `<p>Sound is generated live in your browser. No downloads, no theme song stuck in your head unless you want it.</p>
      <p><em>Display:</em> the scene scales to the viewport and renders at a fixed pixel grid.</p>`,
    actions: [
      { label: `Sound: ${soundOn ? 'On' : 'Off'}`, primary: true, onClick: () => { toggleSound(); openOptions() } },
      { label: 'Erase Save', sub: 'This cannot be undone', onClick: () => confirmErase() },
      { label: 'Close', onClick: () => closeModal(true) }
    ]
  })
}

function confirmErase() {
  openModal({
    kicker: 'DANGER',
    title: 'Erase the Flame?',
    body: '<p>This removes the current save and all loop data from this browser. The Abyss will not remember you.</p>',
    actions: [
      { label: 'Yes, erase it', primary: true, onClick: () => {
        try { localStorage.removeItem(SAVE_KEY) } catch {}
        closeModal(true)
        updateContinueButton()
        toast('Save erased.', 'danger')
      } },
      { label: 'Keep it', onClick: () => closeModal(true) }
    ]
  })
}

function toggleSound() {
  G.options.sound = !G.options.sound
  Sound.ensure()
  Sound.setMuted(!G.options.sound)
  updateBindings()
  save()
}

/* ---------------------------------------------------------- new game / title */
function startNewGame(loop = 1) {
  G.player = basePlayer()
  G.run = newRun(loop)
  G.combat = null
  G.underworld = null
  G.viewLayer = 1
  refreshSkills(true)
  fillIntro()
  save('intro')
  showScreen('intro')
  Sound.setScene('story', 1)
}

function fillIntro() {
  $('#intro-copy').innerHTML = STORY.intro.map(p => `<p>${p}</p>`).join('') +
    `<p class="whisper">${STORY.introNote}</p>`
}

/* ---------------------------------------------------------- event wiring */
function actionSound() { Sound.sfx('select') }

document.addEventListener('click', (ev) => {
  const target = ev.target
  Sound.ensure()

  const boonEl = target.closest('[data-boon]')
  if (boonEl) { claimBoon(Number(boonEl.dataset.boon)); return }

  const modalBtn = target.closest('[data-modal-index]')
  if (modalBtn && G.modal) {
    const action = G.modal.actions[Number(modalBtn.dataset.modalIndex)]
    actionSound()
    if (action?.onClick) action.onClick()
    return
  }

  const actEl = target.closest('[data-act]')
  if (actEl) {
    const act = actEl.dataset.act
    actionSound()
    if (act === 'attack') playerAttack()
    else if (act === 'skills') {
      $('#action-main').classList.add('is-hidden')
      $('#skill-panel').classList.remove('is-hidden')
      renderSkills()
    } else if (act === 'back') {
      closeSkillPanel()
    } else if (act === 'guard') playerGuard()
    else if (act === 'item') playerItem()
    else if (act === 'flee') playerFlee()
    return
  }

  const skillEl = target.closest('[data-skill]')
  if (skillEl) {
    const s = SKILL_BY_ID[skillEl.dataset.skill]
    if (s) playerUseSkill(s)
    return
  }

  const nodeEl = target.closest('[data-node]')
  if (nodeEl) {
    actionSound()
    const node = nodeEl.dataset.node
    if (node === 'shop') {
      openShop()
      return
    }
    if (node === 'camp') {
      G.player.hp = G.player.maxHp
      G.player.mp = G.player.maxMp
      G.player.sp = G.player.maxSp
      Sound.sfx('heal')
      toast('You rest at the last fire. Fully restored.', 'gold')
      renderSurface()
      save('surface')
    } else if (node === 'ruins') {
      startBattle('thornling', 'surface')
    } else if (node === 'road') {
      startBattle('bandit', 'surface')
    } else if (node === 'rift') {
      if (G.run.salvation) showSalvation()
      else goAbyss()
    }
    return
  }

  const layerEl = target.closest('[data-layer]')
  if (layerEl) {
    actionSound()
    goLayer(Number(layerEl.dataset.layer))
    return
  }

  const trialEl = target.closest('[data-trial]')
  if (trialEl) {
    actionSound()
    const trial = trialEl.dataset.trial
    const L = LAYER_BY_N[G.viewLayer]
    const prog = ensureProgress(G.viewLayer)
    if (trial === 'guardian' && !prog.guardian) startBattle(L.guardianId, 'guardian')
    else if (trial === 'boss' && prog.guardian && !prog.boss) startBattle(L.bossId, 'boss')
    else if (trial === 'rest' && !prog.rest) {
      prog.rest = true
      G.player.hp = Math.min(G.player.maxHp, G.player.hp + round(G.player.maxHp * .45))
      G.player.mp = Math.min(G.player.maxMp, G.player.mp + round(G.player.maxMp * .5))
      G.player.sp = Math.min(G.player.maxSp, G.player.sp + round(G.player.maxSp * .5))
      Sound.sfx('heal')
      toast('The shrine restores you.', 'gold')
      renderLayer(G.viewLayer)
      save('layer')
    }
    return
  }

  const actionEl = target.closest('[data-action]')
  if (actionEl) {
    const action = actionEl.dataset.action
    actionSound()
    if (action === 'sound') toggleSound()
    else if (action === 'codex') openCodex()
    else if (action === 'abyss-map') goAbyss()
    else if (action === 'surface') goSurface()
    else if (action === 'salvation') showSalvation()
    else if (action === 'title') showTitle()
    return
  }

  if (target.closest('#modal-close')) { closeModal(); return }
  if (target === $('#modal')) closeModal()
})

function closeSkillPanel() {
  $('#skill-panel').classList.add('is-hidden')
  $('#action-main').classList.remove('is-hidden')
}

document.addEventListener('keydown', (ev) => {
  if (ev.target.matches('input, textarea')) return
  if (ev.key === 'Escape') {
    if (G.modal) { closeModal(); return }
    if (G.screen === 'battle') { closeSkillPanel(); return }
    return
  }
  if (G.modal) return
  if (G.screen === 'battle' && G.combat?.state === 'player' && !G.combat.ended) {
    const k = ev.key.toLowerCase()
    if (k === 'a') { ev.preventDefault(); playerAttack(); return }
    if (k === 's') {
      ev.preventDefault()
      $('#action-main').classList.add('is-hidden')
      $('#skill-panel').classList.remove('is-hidden')
      renderSkills()
      return
    }
    if (k === 'g') { ev.preventDefault(); playerGuard(); return }
    if (k === 'q') { ev.preventDefault(); playerItem(); return }
    if (k === 'f') { ev.preventDefault(); playerFlee(); return }
    if (/^[1-9]$/.test(k)) {
      const id = G.player.skills[Number(k) - 1]
      if (id) { ev.preventDefault(); playerUseSkill(SKILL_BY_ID[id]) }
    }
  }
})

$('#btn-continue').addEventListener('click', () => {
  Sound.ensure(); actionSound()
  if (!loadSave()) { toast('No save found.', 'danger'); return }
  if (G.run.completed) { showEnding(); return }
  if (G.underworld) { renderUnderworld(); showScreen('underworld'); Sound.setScene('underworld', G.run.layer); return }
  G.player.hp = Math.max(1, G.player.hp)
  if (G.run.phase === 'surface') goSurface()
  else if (G.run.salvation) goAbyss()
  else goLayer(G.run.layer)
})

$('#btn-new').addEventListener('click', () => {
  Sound.ensure(); actionSound()
  const saveData = readSave()
  if (saveData && !saveData.run.completed) {
    openModal({
      kicker: 'NEW DESCENT',
      title: 'Abandon the Current Loop?',
      body: '<p>A save already exists. Starting a new descent will overwrite it. The Abyss will keep the old memory in the ash.</p>',
      actions: [
        { label: 'Start a New Descent', primary: true, onClick: () => { closeModal(true); startNewGame(1) } },
        { label: 'Keep the Current Loop', onClick: () => closeModal(true) }
      ]
    })
  } else {
    startNewGame(1)
  }
})

$('#btn-codex').addEventListener('click', () => { Sound.ensure(); actionSound(); openCodex() })
$('#btn-options').addEventListener('click', () => { Sound.ensure(); actionSound(); openOptions() })
$('#btn-intro-go').addEventListener('click', () => { Sound.ensure(); actionSound(); goSurface() })
$('#btn-regress').addEventListener('click', () => { Sound.ensure(); actionSound(); regress() })
$('#btn-ending-new').addEventListener('click', () => {
  actionSound()
  const nextLoop = (G.run?.loop || 1) + 1
  startNewGame(nextLoop)
})
$('#btn-ending-title').addEventListener('click', () => { actionSound(); showTitle() })

/* ---------------------------------------------------------- debug hook */
if (new URLSearchParams(location.search).has('debug')) {
  window.__deepwoken = {
    G, LAYERS, ENEMIES, startBattle, showEnding, showSalvation, goAbyss, goLayer,
    goSurface, startNewGame, showTitle, openCodex, openShop, regress, afterGod,
    winBattle, loseBattle, refreshSkills, ensureProgress, renderUnderworld, save
  }
}

/* ---------------------------------------------------------- boot */
function boot() {
  Renderer.init($('#scene'))
  updateContinueButton()
  showTitle()
  updateBindings()
  const save = readSave()
  if (save?.options) G.options = { ...G.options, ...save.options }
  Sound.setScene('title', 1)
  // Unlock audio only after a real user gesture so browsers do not warn.
  const unlock = () => { if (G.options.sound) Sound.ensure() }
  document.addEventListener('pointerdown', unlock, { once: true })
  document.addEventListener('keydown', unlock, { once: true })
  // Pause music when the tab is hidden; resume on return.
  document.addEventListener('visibilitychange', () => {
    if (!Sound.ctx) return
    if (document.hidden) Sound.ctx.suspend().catch(() => {})
    else Sound.ctx.resume().catch(() => {})
  })
}

boot()
