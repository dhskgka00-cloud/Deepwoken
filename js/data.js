/* ============================================================
   DEEPWOKEN: THE NINEFOLD ABYSS — game data
   ============================================================ */

export const ELEMENTS = {
  physical: { name: 'Physical', short: 'PHY', color: '#e9dfcb', glyph: 'A' },
  fire:     { name: 'Fire',     short: 'FIRE', color: '#f08a55', glyph: 'F' },
  ice:      { name: 'Frost',    short: 'FRST', color: '#8fd8e8', glyph: 'I' },
  nature:   { name: 'Rot',      short: 'ROT',  color: '#9ac46c', glyph: 'N' },
  void:     { name: 'Void',     short: 'VOID', color: '#b08be8', glyph: 'V' },
  lightning:{ name: 'Storm',    short: 'STORM',color: '#f0d36b', glyph: 'S' },
  holy:     { name: 'Radiant',  short: 'RAD',  color: '#f3e4ac', glyph: 'H' },
  blood:    { name: 'Blood',    short: 'BLD',  color: '#d95d58', glyph: 'B' }
}

export const STATUS = {
  burn:   { name: 'Burn',   short: 'BRN', kind: 'debuff', glyph: '^', desc: 'Takes fire damage each turn.' },
  poison: { name: 'Poison', short: 'PSN', kind: 'debuff', glyph: '*', desc: 'Takes rot damage each turn.' },
  bleed:  { name: 'Bleed',  short: 'BLD', kind: 'debuff', glyph: '+', desc: 'Takes physical damage each turn.' },
  chill:  { name: 'Chill',  short: 'CHL', kind: 'debuff', glyph: '*', desc: 'Speed reduced by 30%.' },
  weaken: { name: 'Weaken', short: 'WKN', kind: 'debuff', glyph: '-', desc: 'Attack reduced by 25%.' },
  mark:   { name: 'Marked', short: 'MRK', kind: 'debuff', glyph: 'o', desc: 'Takes 25% more damage.' },
  stun:   { name: 'Stun',   short: 'STN', kind: 'debuff', glyph: '!', desc: 'Loses the next turn. Cancels charges.' },
  shield: { name: 'Shield', short: 'SHD', kind: 'buff', glyph: '#', desc: 'Absorbs incoming damage.' },
  regen:  { name: 'Regen',  short: 'RGN', kind: 'buff', glyph: '+', desc: 'Restores health each turn.' },
  atkUp:  { name: 'Rage',   short: 'ATK', kind: 'buff', glyph: '^', desc: 'Attack increased by 30%.' },
  guard:  { name: 'Guarded',short: 'GRD', kind: 'buff', glyph: '=', desc: 'Incoming damage halved this round.' },
  focus:  { name: 'Focus',  short: 'FCS', kind: 'buff', glyph: 'o', desc: 'Critical chance increased.' },
  echo:   { name: 'Echo',   short: 'ECH', kind: 'special', glyph: '~', desc: 'The loop remembers you.' }
}

const effect = (type, opts = {}) => ({ type, chance: 1, turns: 3, scale: 0.22, ...opts })

/* ---------------------------------------------------------- skills */
export const SKILLS = [
  {
    id: 'strike', name: 'Strike', verb: 'strikes', element: 'physical', power: 1.0,
    cost: { sp: 0 }, unlock: 1, cooldown: 0,
    desc: 'A measured blow. No cost, no mercy.',
    effects: []
  },
  {
    id: 'cleave', name: 'Grave Cleave', verb: 'cleaves', element: 'physical', power: 1.34,
    cost: { sp: 3 }, unlock: 1, cooldown: 0,
    desc: 'Heavy steel. 40% chance to inflict Bleed.',
    effects: [effect('bleed', { chance: 0.4, turns: 3, scale: 0.2 })]
  },
  {
    id: 'ember_lance', name: 'Ember Lance', verb: 'pierces', element: 'fire', power: 1.24,
    cost: { mp: 4 }, unlock: 1, cooldown: 0,
    desc: 'A spear of cinders. 60% chance to Burn.',
    effects: [effect('burn', { chance: 0.6, turns: 3, scale: 0.22 })]
  },
  {
    id: 'guard', name: 'Guard', verb: 'braces', element: 'holy', power: 0,
    cost: {}, unlock: 1, cooldown: 0, self: true,
    desc: 'Halve damage this round and recover 8 SP.',
    effects: [effect('guard', { turns: 1, shieldPct: 0.3 })]
  },
  {
    id: 'mend', name: 'Mend', verb: 'mends', element: 'holy', power: 0,
    cost: { mp: 4 }, unlock: 1, cooldown: 1, self: true,
    desc: 'Restore 26% of maximum HP.',
    healPct: 0.26, effects: [effect('regen', { turns: 2, scale: 0.05 })]
  },
  {
    id: 'frost_sigil', name: 'Frost Sigil', verb: 'freezes', element: 'ice', power: 1.12,
    cost: { mp: 4 }, unlock: 2, cooldown: 0,
    desc: 'A rune of hoarfrost. 70% chance to Chill.',
    effects: [effect('chill', { chance: 0.7, turns: 3 })]
  },
  {
    id: 'venom_fang', name: 'Venom Fang', verb: 'envenoms', element: 'nature', power: 1.02,
    cost: { sp: 3 }, unlock: 3, cooldown: 0,
    desc: 'A rotting cut. 75% chance to Poison.',
    effects: [effect('poison', { chance: 0.75, turns: 4, scale: 0.18 })]
  },
  {
    id: 'void_slash', name: 'Void Slash', verb: 'rends', element: 'void', power: 1.35,
    cost: { sp: 5 }, unlock: 4, cooldown: 1,
    desc: 'Cuts through 35% of the target\'s defence.',
    ignoreDef: 0.35,
    effects: [effect('weaken', { chance: 0.3, turns: 2 })]
  },
  {
    id: 'radiant_brand', name: 'Radiant Brand', verb: 'sears', element: 'holy', power: 1.32,
    cost: { mp: 6 }, unlock: 5, cooldown: 1,
    desc: 'Light punishes the Void. Heals you for a little of the damage dealt.',
    drain: 0.18,
    effects: [effect('mark', { chance: 0.25, turns: 2 })]
  },
  {
    id: 'blood_pact', name: 'Blood Pact', verb: 'bargains', element: 'blood', power: 0,
    cost: {}, unlock: 6, cooldown: 2, self: true,
    desc: 'Pay 10% max HP. Gain Rage for 3 turns and 10 SP.',
    selfDamagePct: 0.1, recover: { sp: 10 },
    effects: [effect('atkUp', { turns: 3 })]
  },
  {
    id: 'storm_chain', name: 'Storm Chain', verb: 'chains', element: 'lightning', power: 0.82,
    cost: { mp: 5 }, unlock: 7, cooldown: 1, hits: 2,
    desc: 'Two arcing strikes. Each has a 20% chance to Stun.',
    effects: [effect('stun', { chance: 0.2, turns: 1 })]
  },
  {
    id: 'soul_siphon', name: 'Soul Siphon', verb: 'drinks', element: 'void', power: 1.08,
    cost: { mp: 4 }, unlock: 8, cooldown: 1,
    desc: 'Drain vitality. Heal for 55% of damage dealt.',
    drain: 0.55,
    effects: [effect('weaken', { chance: 0.3, turns: 2 })]
  },
  {
    id: 'aegis', name: 'Aegis', verb: 'wards', element: 'holy', power: 0,
    cost: { mp: 5 }, unlock: 9, cooldown: 2, self: true,
    desc: 'Gain a shield worth 32% max HP and Regeneration.',
    effects: [effect('shield', { turns: 3, shieldPct: 0.32 }), effect('regen', { turns: 3, scale: 0.06 })]
  },
  {
    id: 'meteor', name: 'Funeral Meteor', verb: 'calls down', element: 'fire', power: 1.62,
    cost: { mp: 8 }, unlock: 10, cooldown: 2,
    desc: 'A falling star. 80% chance to Burn.',
    effects: [effect('burn', { chance: 0.8, turns: 3, scale: 0.25 })]
  },
  {
    id: 'abyssal_rend', name: 'Abyssal Rend', verb: 'unmakes', element: 'void', power: 1.82,
    cost: { sp: 8 }, unlock: 12, cooldown: 2,
    desc: 'A wound that will not close. Ignores 50% defence and Marks.',
    ignoreDef: 0.5,
    effects: [effect('mark', { turns: 3 })]
  },
  {
    id: 'requiem', name: 'Requiem', verb: 'sings', element: 'holy', power: 0,
    cost: { mp: 9 }, unlock: 14, cooldown: 3, self: true,
    desc: 'Restore 42% max HP and cleanse all ailments.',
    healPct: 0.42, cleanse: true,
    effects: []
  },
  {
    id: 'eclipse', name: 'Eclipse', verb: 'devours', element: 'void', power: 2.3,
    cost: { mp: 10, sp: 4 }, unlock: 16, cooldown: 3,
    desc: 'The Abyss answers. Massive Void damage and 40% chance to Stun.',
    effects: [effect('stun', { chance: 0.4, turns: 1 }), effect('mark', { chance: 0.5, turns: 2 })]
  }
]

export const SKILL_BY_ID = Object.fromEntries(SKILLS.map(s => [s.id, s]))
export const STARTING_SKILLS = ['strike', 'cleave', 'ember_lance', 'mend']

/* ---------------------------------------------------------- enemy moves */
const mv = (id, name, verb, element, power, opts = {}) => ({
  id, name, verb, element, power, weight: 3, ...opts
})

export const MOVES = {
  /* surface */
  rake: mv('rake', 'Thorn Rake', 'rakes', 'physical', 0.95, { effects: [effect('bleed', { chance: 0.25, turns: 3, scale: 0.16 })], weight: 4 }),
  seed_burst: mv('seed_burst', 'Seed Burst', 'bursts', 'nature', 0.7, { effects: [effect('poison', { chance: 0.45, turns: 3, scale: 0.14 })] }),
  bandit_slash: mv('bandit_slash', 'Rusted Slash', 'slashes', 'physical', 1.05, { weight: 4 }),
  dirty_trick: mv('dirty_trick', 'Dirty Trick', 'flings grit', 'physical', 0.55, { effects: [effect('weaken', { turns: 2 })], weight: 2 }),
  bandit_guard: mv('bandit_guard', 'Brace', 'braces', 'physical', 0, { self: true, shieldPct: 0.18, weight: 1 }),

  /* layer 1 — ossuary */
  grave_slash: mv('grave_slash', 'Grave Slash', 'slashes', 'physical', 1.12, { weight: 4 }),
  bone_curse: mv('bone_curse', 'Bone Curse', 'curses', 'void', 0.9, { effects: [effect('weaken', { chance: 0.55, turns: 2 })] }),
  knell: mv('knell', 'Knell', 'tolls', 'void', 1.9, { charge: true, weight: 1, telegraph: 'A funeral bell gathers in the dark...' }),
  saint_wail: mv('saint_wail', 'Hollow Wail', 'wails', 'void', 1.25, { effects: [effect('mark', { chance: 0.6, turns: 2 })], phase: 2 }),
  ossuary_grasp: mv('ossuary_grasp', 'Ossuary Grasp', 'grasps', 'physical', 0.85, { hits: 2, phase: 2, weight: 3 }),

  /* layer 2 — cinder foundry */
  cinder_bite: mv('cinder_bite', 'Cinder Bite', 'bites', 'fire', 1.0, { effects: [effect('burn', { chance: 0.4, turns: 3 })], weight: 4 }),
  ember_howl: mv('ember_howl', 'Ember Howl', 'howls', 'fire', 0.62, { effects: [effect('atkUp', { turns: 3 })], self: true, weight: 1 }),
  anvil_drop: mv('anvil_drop', 'Anvil Drop', 'drops an anvil', 'physical', 1.45, { effects: [effect('stun', { chance: 0.25, turns: 1 })], weight: 2 }),
  forge_hammer: mv('forge_hammer', 'Forge Hammer', 'hammers', 'fire', 1.2, { effects: [effect('burn', { chance: 0.55, turns: 3 })], weight: 4 }),
  crucible: mv('crucible', 'Crucible', 'opens the crucible', 'fire', 2.15, { charge: true, weight: 1, telegraph: 'The forge-mother stokes a white-hot crucible...' }),
  molten_chain: mv('molten_chain', 'Molten Chain', 'lashes', 'fire', 0.95, { hits: 2, phase: 2, weight: 3 }),

  /* layer 3 — drowned choir */
  drown_claw: mv('drown_claw', 'Drowned Claw', 'claws', 'ice', 1.05, { effects: [effect('chill', { chance: 0.4, turns: 2 })], weight: 4 }),
  undertow: mv('undertow', 'Undertow', 'drags', 'ice', 0.8, { effects: [effect('chill', { turns: 3 })], weight: 2 }),
  tidal_crush: mv('tidal_crush', 'Tidal Crush', 'crushes', 'ice', 1.55, { weight: 2 }),
  weeping_tide: mv('weeping_tide', 'Weeping Tide', 'weeps', 'ice', 1.0, { hits: 2, effects: [effect('chill', { chance: 0.35, turns: 2 })], weight: 3 }),
  dirge_of_salt: mv('dirge_of_salt', 'Dirge of Salt', 'sings a dirge', 'ice', 2.05, { charge: true, weight: 1, telegraph: 'The tide inhales. Salt fills your lungs...' }),
  abyssal_surge: mv('abyssal_surge', 'Abyssal Surge', 'surges', 'ice', 1.15, { hits: 2, phase: 2, weight: 3 }),

  /* layer 4 — rotgarden */
  spore_lash: mv('spore_lash', 'Spore Lash', 'lashes', 'nature', 1.0, { effects: [effect('poison', { chance: 0.55, turns: 3 })], weight: 4 }),
  rot_bloom: mv('rot_bloom', 'Rot Bloom', 'blooms', 'nature', 0.7, { effects: [effect('poison', { turns: 4, scale: 0.2 })], weight: 2 }),
  crown_spores: mv('crown_spores', 'Crown Spores', 'releases spores', 'nature', 0.62, { self: true, effects: [effect('regen', { turns: 4, scale: 0.06 })], weight: 1 }),
  mycelial_grasp: mv('mycelial_grasp', 'Mycelial Grasp', 'grasps', 'nature', 1.28, { effects: [effect('weaken', { chance: 0.5, turns: 2 })], weight: 3 }),
  rot_communion: mv('rot_communion', 'Rot Communion', 'calls the garden', 'nature', 2.0, { charge: true, weight: 1, telegraph: 'Every mushroom in the garden turns toward you...' }),
  fungal_hymn: mv('fungal_hymn', 'Fungal Hymn', 'hymns', 'nature', 0.9, { hits: 2, effects: [effect('poison', { chance: 0.35, turns: 3 })], phase: 2, weight: 3 }),

  /* layer 5 — prism wastes */
  glass_cut: mv('glass_cut', 'Glass Cut', 'cuts', 'physical', 1.18, { effects: [effect('bleed', { chance: 0.4, turns: 3 })], weight: 4 }),
  refract: mv('refract', 'Refract', 'refracts', 'holy', 0.9, { self: true, effects: [effect('shield', { turns: 2, shieldPct: 0.2 })], weight: 2 }),
  prism_beam: mv('prism_beam', 'Prism Beam', 'focuses light', 'holy', 1.42, { effects: [effect('mark', { chance: 0.35, turns: 2 })], weight: 3 }),
  shard_storm: mv('shard_storm', 'Shard Storm', 'shatters', 'physical', 0.78, { hits: 3, weight: 2 }),
  blinding_truth: mv('blinding_truth', 'Blinding Truth', 'reveals the truth', 'holy', 2.1, { charge: true, weight: 1, telegraph: 'The prism turns. A thousand reflections narrow to one point...' }),
  glass_requiem: mv('glass_requiem', 'Glass Requiem', 'sings', 'holy', 1.1, { hits: 2, phase: 2, weight: 3 }),

  /* layer 6 — silent choir */
  dirge: mv('dirge', 'Cold Dirge', 'sings', 'ice', 1.0, { effects: [effect('chill', { chance: 0.6, turns: 3 })], weight: 4 }),
  hush: mv('hush', 'Hush', 'hushes', 'void', 0.72, { effects: [effect('weaken', { chance: 0.7, turns: 2 })], weight: 2 }),
  soul_chill: mv('soul_chill', 'Soul Chill', 'chills the soul', 'ice', 1.32, { effects: [effect('mark', { chance: 0.4, turns: 2 })], weight: 3 }),
  silent_note: mv('silent_note', 'The Silent Note', 'sounds the silent note', 'void', 2.2, { charge: true, weight: 1, telegraph: 'The choir draws one perfect, soundless breath...' }),
  hollow_harmony: mv('hollow_harmony', 'Hollow Harmony', 'harmonizes', 'void', 0.82, { hits: 3, phase: 2, weight: 3 }),
  requiem_mark: mv('requiem_mark', 'Requiem Mark', 'marks you', 'void', 0.0, { effects: [effect('mark', { turns: 3 }), effect('weaken', { turns: 3 })], weight: 1, phase: 2 }),

  /* layer 7 — blood garden */
  blood_cleave: mv('blood_cleave', 'Blood Cleave', 'cleaves', 'blood', 1.2, { effects: [effect('bleed', { chance: 0.6, turns: 3 })], weight: 4 }),
  crimson_feast: mv('crimson_feast', 'Crimson Feast', 'feasts', 'blood', 1.0, { drain: 0.4, weight: 3 }),
  thorn_embrace: mv('thorn_embrace', 'Thorn Embrace', 'embraces', 'physical', 0.9, { effects: [effect('bleed', { turns: 3 }), effect('weaken', { chance: 0.4, turns: 2 })], weight: 2 }),
  red_court: mv('red_court', 'Red Court', 'calls the court', 'blood', 0.65, { self: true, effects: [effect('atkUp', { turns: 3 }), effect('shield', { turns: 3, shieldPct: 0.22 })], weight: 1 }),
  exsanguination: mv('exsanguination', 'Exsanguination', 'bleeds the world', 'blood', 2.15, { charge: true, weight: 1, telegraph: 'The regent opens a vein in the air itself...' }),
  bloody_valse: mv('bloody_valse', 'Bloody Valse', 'dances', 'blood', 1.0, { hits: 2, phase: 2, weight: 3 }),

  /* layer 8 — hourless spire */
  gear_strike: mv('gear_strike', 'Gear Strike', 'strikes', 'lightning', 1.12, { effects: [effect('stun', { chance: 0.2, turns: 1 })], weight: 4 }),
  time_lash: mv('time_lash', 'Time Lash', 'lashes', 'lightning', 0.85, { hits: 2, weight: 3 }),
  rewind: mv('rewind', 'Rewind', 'rewinds', 'holy', 0, { self: true, healPct: 0.12, effects: [effect('shield', { turns: 2, shieldPct: 0.18 })], weight: 1 }),
  hour_hand: mv('hour_hand', 'Hour Hand', 'strikes the hour', 'lightning', 1.6, { effects: [effect('chill', { chance: 0.4, turns: 2 })], weight: 2 }),
  final_tick: mv('final_tick', 'Final Tick', 'counts the final tick', 'lightning', 2.25, { charge: true, weight: 1, telegraph: 'The clock face cracks. One hand points at you...' }),
  clockwork_barrage: mv('clockwork_barrage', 'Clockwork Barrage', 'unleashes the gears', 'lightning', 0.72, { hits: 4, phase: 2, weight: 3 }),

  /* layer 9 — ninth eye */
  void_gaze: mv('void_gaze', 'Void Gaze', 'gazes', 'void', 1.15, { effects: [effect('weaken', { chance: 0.45, turns: 2 })], weight: 4 }),
  eye_beam: mv('eye_beam', 'Eye Beam', 'gazes through you', 'void', 1.45, { effects: [effect('mark', { chance: 0.5, turns: 2 })], weight: 3 }),
  pupil_dark: mv('pupil_dark', 'Pupil of the Dark', 'opens the pupil', 'void', 0.8, { self: true, effects: [effect('atkUp', { turns: 3 })], weight: 1 }),
  coiling_void: mv('coiling_void', 'Coiling Void', 'coils', 'void', 0.95, { hits: 2, weight: 3 }),
  ninefold_gaze: mv('ninefold_gaze', 'Ninefold Gaze', 'opens all nine eyes', 'void', 2.35, { charge: true, weight: 1, telegraph: 'Eight eyes open behind the ninth. The Abyss looks back...' }),
  serpent_sorrow: mv('serpent_sorrow', 'Serpent Sorrow', 'devours', 'void', 1.1, { hits: 2, drain: 0.3, phase: 2, weight: 3 }),

  /* final — the other self */
  mirror_strike: mv('mirror_strike', 'Mirror Strike', 'strikes', 'holy', 1.15, { weight: 4 }),
  borrowed_fire: mv('borrowed_fire', 'Borrowed Fire', 'borrows your fire', 'fire', 1.25, { effects: [effect('burn', { chance: 0.6, turns: 3 })], weight: 3 }),
  hollow_mend: mv('hollow_mend', 'Hollow Mend', 'mends itself', 'holy', 0, { self: true, healPct: 0.08, effects: [effect('regen', { turns: 2, scale: 0.05 })], weight: 1 }),
  stolen_void: mv('stolen_void', 'Stolen Void', 'steals the void', 'void', 1.45, { effects: [effect('weaken', { chance: 0.5, turns: 2 })], weight: 3 }),
  the_loop: mv('the_loop', 'The Loop', 'closes the loop', 'void', 2.4, { charge: true, weight: 1, telegraph: 'Your own hand rises. It has done this before. It will do it again...' }),
  mirror_requiem: mv('mirror_requiem', 'Mirror Requiem', 'sings your requiem', 'void', 1.0, { hits: 3, phase: 2, weight: 3 })
}

const pick = ids => ids.map(id => {
  const base = MOVES[id]
  if (!base) throw new Error('Unknown move: ' + id)
  return { ...base }
})

/* ---------------------------------------------------------- enemies */
const enemy = (o) => ({ ...o })

export const ENEMIES = {
  thornling: enemy({
    id: 'thornling', name: 'Thornling', tier: 'SURFACE BEAST', sprite: 'beast', scale: 1.15,
    palette: 'thorn', level: 1, maxHp: 76, atk: 11, def: 2, spd: 7, xp: 42, gold: 14,
    weak: ['fire'], resist: ['nature'],
    intro: 'A knot of briars unfolds, wet with sap and hunger.',
    moves: pick(['rake', 'seed_burst'])
  }),
  bandit: enemy({
    id: 'bandit', name: 'Road-Bandit', tier: 'SURFACE RAIDER', sprite: 'bandit', scale: 1.18,
    palette: 'rust', level: 2, maxHp: 108, atk: 13, def: 4, spd: 11, xp: 66, gold: 28,
    weak: ['ice'], resist: ['physical'],
    intro: 'A starving blade in a stolen coat. He has made worse choices.',
    moves: pick(['bandit_slash', 'dirty_trick', 'bandit_guard'])
  }),

  bone_acolyte: enemy({
    id: 'bone_acolyte', name: 'Bone Acolyte', tier: 'LAYER 1 · GUARDIAN', sprite: 'skeleton', scale: 1.2,
    palette: 'bone', level: 3, maxHp: 132, atk: 15, def: 5, spd: 9, xp: 72, gold: 26,
    weak: ['fire', 'holy'], resist: ['void'],
    intro: 'It wears a saint\'s jaw like a mask and prays in a language of knuckles.',
    moves: pick(['grave_slash', 'bone_curse', 'knell'])
  }),
  hollow_saint: enemy({
    id: 'hollow_saint', name: 'The Hollow Saint', tier: 'LAYER 1 · GOD', sprite: 'saint', scale: 1.65,
    palette: 'violet', level: 4, maxHp: 245, atk: 18, def: 7, spd: 10, xp: 155, gold: 55,
    weak: ['fire'], resist: ['void', 'ice'], phaseAt: 0.5,
    phaseLine: 'The saint sheds its face. Beneath is only a bell, and the bell is ringing.',
    phaseMoves: pick(['saint_wail', 'ossuary_grasp']),
    intro: 'A hollow cowl drifts above a throne of femurs. It has been waiting for someone with a pulse.',
    moves: pick(['grave_slash', 'bone_curse', 'knell'])
  }),

  cinder_hound: enemy({
    id: 'cinder_hound', name: 'Cinder Hound', tier: 'LAYER 2 · GUARDIAN', sprite: 'hound', scale: 1.25,
    palette: 'ember', level: 5, maxHp: 176, atk: 19, def: 6, spd: 13, xp: 94, gold: 34,
    weak: ['ice'], resist: ['fire'],
    intro: 'Its ribs glow through charred fur. Every breath spits sparks.',
    moves: pick(['cinder_bite', 'ember_howl', 'anvil_drop'])
  }),
  forge_mother: enemy({
    id: 'forge_mother', name: 'Forge-Mother Vulkra', tier: 'LAYER 2 · GOD', sprite: 'forge', scale: 1.8,
    palette: 'forge', level: 6, maxHp: 330, atk: 23, def: 9, spd: 9, xp: 195, gold: 70,
    weak: ['ice'], resist: ['fire', 'physical'], phaseAt: 0.5,
    phaseLine: 'Vulkra cracks her bellows open. The foundry itself begins to breathe.',
    phaseMoves: pick(['molten_chain']),
    intro: 'A giant of slag and iron kneels at an anvil the size of a house. She does not stop hammering.',
    moves: pick(['forge_hammer', 'anvil_drop', 'crucible'])
  }),

  drowned_thrall: enemy({
    id: 'drowned_thrall', name: 'Drowned Thrall', tier: 'LAYER 3 · GUARDIAN', sprite: 'thrall', scale: 1.22,
    palette: 'tide', level: 7, maxHp: 224, atk: 22, def: 7, spd: 11, xp: 116, gold: 42,
    weak: ['lightning'], resist: ['ice'],
    intro: 'A swollen shape walks out of the black water, still singing through its gills.',
    moves: pick(['drown_claw', 'undertow', 'tidal_crush'])
  }),
  tide_weeps: enemy({
    id: 'tide_weeps', name: 'The Tide That Weeps', tier: 'LAYER 3 · GOD', sprite: 'serpent', scale: 1.5,
    palette: 'abyss', level: 8, maxHp: 420, atk: 27, def: 10, spd: 13, xp: 240, gold: 86,
    weak: ['lightning'], resist: ['ice', 'void'], phaseAt: 0.5,
    phaseLine: 'The tide stops weeping. The silence is worse.',
    phaseMoves: pick(['abyssal_surge']),
    intro: 'A serpent of saltwater and drowned candles coils around the cathedral. Its tears are the sea.',
    moves: pick(['weeping_tide', 'undertow', 'tidal_crush', 'dirge_of_salt'])
  }),

  spore_warden: enemy({
    id: 'spore_warden', name: 'Spore Warden', tier: 'LAYER 4 · GUARDIAN', sprite: 'spore', scale: 1.25,
    palette: 'rot', level: 9, maxHp: 274, atk: 25, def: 8, spd: 10, xp: 138, gold: 50,
    weak: ['fire'], resist: ['nature'],
    intro: 'A gardener with no face tends flowers that are already eating it.',
    moves: pick(['spore_lash', 'rot_bloom', 'mycelial_grasp'])
  }),
  mycelia: enemy({
    id: 'mycelia', name: 'Mycelia, the Rot-Crown', tier: 'LAYER 4 · GOD', sprite: 'mycelia', scale: 1.75,
    palette: 'rot', level: 10, maxHp: 510, atk: 30, def: 12, spd: 9, xp: 290, gold: 104,
    weak: ['fire'], resist: ['nature', 'physical'], phaseAt: 0.5,
    phaseLine: 'The crown splits. A hundred smaller crowns rise from the gills.',
    phaseMoves: pick(['fungal_hymn']),
    intro: 'The garden is one organism. The god is its crown, and the crown is very old.',
    moves: pick(['mycelial_grasp', 'rot_bloom', 'crown_spores', 'rot_communion'])
  }),

  glass_revenant: enemy({
    id: 'glass_revenant', name: 'Glass Revenant', tier: 'LAYER 5 · GUARDIAN', sprite: 'wraith', scale: 1.28,
    palette: 'prism', level: 11, maxHp: 326, atk: 29, def: 9, spd: 14, xp: 162, gold: 58,
    weak: ['void'], resist: ['holy'],
    intro: 'A dead reflection, sharpened at every edge. It moves a half-second before you do.',
    moves: pick(['glass_cut', 'shard_storm', 'refract'])
  }),
  prism_tyrant: enemy({
    id: 'prism_tyrant', name: 'The Prism Tyrant', tier: 'LAYER 5 · GOD', sprite: 'prism', scale: 1.7,
    palette: 'prism', level: 12, maxHp: 600, atk: 34, def: 14, spd: 13, xp: 340, gold: 124,
    weak: ['void'], resist: ['holy', 'ice'], phaseAt: 0.5,
    phaseLine: 'The tyrant turns its facets inward. Every reflection draws a different weapon.',
    phaseMoves: pick(['glass_requiem']),
    intro: 'A cathedral of crystal, crowned by a single unblinking facet. It calls itself king of the light.',
    moves: pick(['prism_beam', 'shard_storm', 'refract', 'blinding_truth'])
  }),

  choir_wraith: enemy({
    id: 'choir_wraith', name: 'Choir Wraith', tier: 'LAYER 6 · GUARDIAN', sprite: 'wraith', scale: 1.3,
    palette: 'choir', level: 13, maxHp: 380, atk: 33, def: 10, spd: 16, xp: 188, gold: 66,
    weak: ['fire'], resist: ['ice', 'void'],
    intro: 'A hymn with no singer. It pulls the warmth out of your teeth.',
    moves: pick(['dirge', 'hush', 'soul_chill'])
  }),
  silent_choir: enemy({
    id: 'silent_choir', name: 'The Silent Choir', tier: 'LAYER 6 · GOD', sprite: 'choir', scale: 1.55,
    palette: 'choir', level: 14, maxHp: 700, atk: 38, def: 15, spd: 15, xp: 395, gold: 146,
    weak: ['fire'], resist: ['ice', 'void'], phaseAt: 0.5,
    phaseLine: 'Three mouths open. The silence becomes a chord, and the chord becomes a blade.',
    phaseMoves: pick(['hollow_harmony', 'requiem_mark']),
    intro: 'Three hooded figures share one shadow. They have been singing since before the Abyss had a floor.',
    moves: pick(['dirge', 'hush', 'soul_chill', 'silent_note'])
  }),

  blood_knight: enemy({
    id: 'blood_knight', name: 'Blood Knight', tier: 'LAYER 7 · GUARDIAN', sprite: 'knight', scale: 1.32,
    palette: 'blood', level: 15, maxHp: 438, atk: 37, def: 13, spd: 13, xp: 214, gold: 74,
    weak: ['ice'], resist: ['blood', 'physical'],
    intro: 'His armour is a wound that learned to stand. He bows before he tries to kill you.',
    moves: pick(['blood_cleave', 'thorn_embrace', 'crimson_feast'])
  }),
  crimson_regent: enemy({
    id: 'crimson_regent', name: 'The Crimson Regent', tier: 'LAYER 7 · GOD', sprite: 'regent', scale: 1.8,
    palette: 'blood', level: 16, maxHp: 810, atk: 43, def: 17, spd: 14, xp: 455, gold: 170,
    weak: ['ice'], resist: ['blood', 'physical'], phaseAt: 0.5,
    phaseLine: 'The regent removes his crown and sets it on the floor. The floor begins to bleed.',
    phaseMoves: pick(['bloody_valse']),
    intro: 'A king in lacquered red, seated on a throne of his own ribs. The garden around him is in bloom.',
    moves: pick(['blood_cleave', 'thorn_embrace', 'red_court', 'exsanguination'])
  }),

  clockwork_sentinel: enemy({
    id: 'clockwork_sentinel', name: 'Clockwork Sentinel', tier: 'LAYER 8 · GUARDIAN', sprite: 'golem', scale: 1.35,
    palette: 'clock', level: 17, maxHp: 502, atk: 41, def: 16, spd: 12, xp: 240, gold: 82,
    weak: ['void'], resist: ['lightning', 'physical'],
    intro: 'Brass teeth click out a countdown. It has never been late for anything.',
    moves: pick(['gear_strike', 'time_lash', 'rewind', 'hour_hand'])
  }),
  hourless_king: enemy({
    id: 'hourless_king', name: 'The Hourless King', tier: 'LAYER 8 · GOD', sprite: 'clock', scale: 1.9,
    palette: 'clock', level: 18, maxHp: 920, atk: 48, def: 19, spd: 15, xp: 520, gold: 195,
    weak: ['void'], resist: ['lightning', 'physical'], phaseAt: 0.5,
    phaseLine: 'The clock strikes thirteen. The king steps out from between the numbers.',
    phaseMoves: pick(['clockwork_barrage']),
    intro: 'A throne made of stopped clocks. The king inside is the only thing in the spire still moving.',
    moves: pick(['gear_strike', 'hour_hand', 'rewind', 'final_tick'])
  }),

  eye_of_abyss: enemy({
    id: 'eye_of_abyss', name: 'Eye of the Abyss', tier: 'LAYER 9 · GUARDIAN', sprite: 'eye', scale: 1.3,
    palette: 'void', level: 19, maxHp: 570, atk: 45, def: 18, spd: 17, xp: 268, gold: 92,
    weak: ['holy'], resist: ['void', 'ice'],
    intro: 'It blinks. Somewhere far above, a star goes out.',
    moves: pick(['void_gaze', 'coiling_void', 'pupil_dark'])
  }),
  ouroboros: enemy({
    id: 'ouroboros', name: 'Ouroboros, the Ninth God', tier: 'LAYER 9 · GOD', sprite: 'eye', scale: 2.1,
    palette: 'void', level: 20, maxHp: 1060, atk: 54, def: 22, spd: 16, xp: 640, gold: 240,
    weak: ['holy'], resist: ['void', 'ice', 'fire'], phaseAt: 0.5, enrageAt: 0.22,
    phaseLine: 'The serpent eats its own tail. The Abyss folds inward, and you are on the inside.',
    enrageLine: 'All nine eyes open at once. The loop tightens.',
    phaseMoves: pick(['serpent_sorrow', 'ninefold_gaze']),
    intro: 'A coiled serpent of dead light, each scale a closed eye. The ninth god does not speak. It remembers.',
    moves: pick(['eye_beam', 'coiling_void', 'pupil_dark', 'ninefold_gaze'])
  }),

  other_self: enemy({
    id: 'other_self', name: 'Another Version of Myself', tier: 'THE LAST LOOP', sprite: 'mirror', scale: 1.65,
    palette: 'mirror', level: 22, maxHp: 1250, atk: 58, def: 24, spd: 19, xp: 0, gold: 0,
    weak: ['holy'], resist: ['void', 'fire', 'ice'], phaseAt: 0.5, enrageAt: 0.2,
    phaseLine: 'Your reflection smiles with your mouth. "You always were the stubborn one."',
    enrageLine: '"Then let us begin again."',
    phaseMoves: pick(['mirror_requiem', 'stolen_void']),
    intro: 'It steps out of the mirror wearing your face. It has your scars. It has more of them.',
    moves: pick(['mirror_strike', 'borrowed_fire', 'stolen_void', 'the_loop'])
  })
}

/* ---------------------------------------------------------- layers */
export const LAYERS = [
  {
    n: 1, name: 'Ossuary of the Hollow Saint', god: 'The Hollow Saint', guardianId: 'bone_acolyte', bossId: 'hollow_saint',
    accent: '#b9a5e8', palette: { sky: '#100b18', sky2: '#25163a', fog: '#3b2652', ground: '#2c2038', ground2: '#17111f', accent: '#b9a5e8', glow: '#7c5cff', ember: '#9b7bd6', moon: '#ddd0ff' },
    lore: 'A cathedral built from the ribs of something that was never quite a whale. The air tastes of old incense and older bone. <em>Pilgrims come here to be remembered.</em> None leave with a name.',
    whisper: 'Layer 1 remembers every promise you made on the Surface.'
  },
  {
    n: 2, name: 'The Cinder Foundry', god: 'Forge-Mother Vulkra', guardianId: 'cinder_hound', bossId: 'forge_mother',
    accent: '#f08a55', palette: { sky: '#170b08', sky2: '#3a150c', fog: '#51200f', ground: '#331812', ground2: '#190b09', accent: '#f08a55', glow: '#ff5c2a', ember: '#ff8a3d', moon: '#ffd09a' },
    lore: 'The Abyss forges its own chains here. Slag rivers crawl upward against gravity, and the anvils never cool. <em>Everything that falls this far is remade into a weapon.</em>',
    whisper: 'Layer 2 remembers the weight of your first blade.'
  },
  {
    n: 3, name: 'The Drowned Choir', god: 'The Tide That Weeps', guardianId: 'drowned_thrall', bossId: 'tide_weeps',
    accent: '#79d9c8', palette: { sky: '#061417', sky2: '#0b3038', fog: '#124652', ground: '#102b32', ground2: '#071418', accent: '#79d9c8', glow: '#2cc7b0', ember: '#86f0dd', moon: '#bff7ef' },
    lore: 'A flooded cathedral where the congregation still sings beneath the water. The candles burn blue and do not go out. <em>Every note is a name the sea refused to keep.</em>',
    whisper: 'Layer 3 remembers what you tried to wash away.'
  },
  {
    n: 4, name: 'The Rotgarden', god: 'Mycelia, the Rot-Crown', guardianId: 'spore_warden', bossId: 'mycelia',
    accent: '#9ac46c', palette: { sky: '#0b1209', sky2: '#1e3014', fog: '#314a1e', ground: '#27361b', ground2: '#111b0d', accent: '#9ac46c', glow: '#6fbf3a', ember: '#b9e67a', moon: '#e2f7bd' },
    lore: 'A garden the size of a kingdom, grown from everything the layers above discarded. It is beautiful in the way a wound is beautiful. <em>The flowers know your name. They learned it from your blood.</em>',
    whisper: 'Layer 4 remembers every body the Abyss recycled.'
  },
  {
    n: 5, name: 'The Prism Wastes', god: 'The Prism Tyrant', guardianId: 'glass_revenant', bossId: 'prism_tyrant',
    accent: '#f0d36b', palette: { sky: '#0e0f16', sky2: '#2a2d3e', fog: '#3d435b', ground: '#2b2e3c', ground2: '#151720', accent: '#f0d36b', glow: '#f5e08a', ember: '#fff1b8', moon: '#fff8dc' },
    lore: 'A desert of shattered mirrors where every reflection insists it is the original. Walk carefully: the glass remembers the shape of your face. <em>The tyrant is the only reflection that never blinks.</em>',
    whisper: 'Layer 5 remembers the face you wore before the descent.'
  },
  {
    n: 6, name: 'The Silent Choir', god: 'The Silent Choir', guardianId: 'choir_wraith', bossId: 'silent_choir',
    accent: '#8fb6f0', palette: { sky: '#080b17', sky2: '#141f3d', fog: '#1f2f58', ground: '#15203a', ground2: '#090d17', accent: '#8fb6f0', glow: '#5b8cf5', ember: '#b7d0ff', moon: '#e8f0ff' },
    lore: 'A nave of frozen sound. The choir has been holding one impossible note for a thousand years; to hear it is to forget your own voice. <em>They sing because stopping would mean listening.</em>',
    whisper: 'Layer 6 remembers the things you never said aloud.'
  },
  {
    n: 7, name: 'The Blood Garden', god: 'The Crimson Regent', guardianId: 'blood_knight', bossId: 'crimson_regent',
    accent: '#d95d58', palette: { sky: '#160708', sky2: '#3a0d10', fog: '#54141a', ground: '#351014', ground2: '#190709', accent: '#d95d58', glow: '#ff4d4d', ember: '#ff8b7a', moon: '#ffc7bd' },
    lore: 'Roses the colour of an opened artery climb a palace of black iron. The regent holds court over every wound the Abyss has ever opened. <em>He is a generous host. He only asks for a little.</em>',
    whisper: 'Layer 7 remembers everyone you left bleeding.'
  },
  {
    n: 8, name: 'The Hourless Spire', god: 'The Hourless King', guardianId: 'clockwork_sentinel', bossId: 'hourless_king',
    accent: '#d8b46a', palette: { sky: '#0d0e12', sky2: '#29281d', fog: '#45432a', ground: '#313022', ground2: '#17160f', accent: '#d8b46a', glow: '#f0c95c', ember: '#ffe08a', moon: '#fff2bf' },
    lore: 'A tower of stopped clocks rising out of a sea of gears. Every hour that ever passed is stored here in brass jars. <em>The king has been waiting for an hour that never came.</em>',
    whisper: 'Layer 8 remembers how long you have been falling.'
  },
  {
    n: 9, name: 'The Ninth Eye', god: 'Ouroboros, the Ninth God', guardianId: 'eye_of_abyss', bossId: 'ouroboros',
    accent: '#c39cff', palette: { sky: '#05040c', sky2: '#160d2d', fog: '#251545', ground: '#1d1231', ground2: '#0b0714', accent: '#c39cff', glow: '#9b5cff', ember: '#d7b6ff', moon: '#f1e4ff' },
    lore: 'There is no floor here. Only an eye the size of a moon, and beneath it the coiled body of the thing that ate the other eight gods. <em>It is not looking at you. It is looking through you, at every version of you that came before.</em>',
    whisper: 'Layer 9 remembers all of it. That is the problem.'
  }
]

export const LAYER_BY_N = Object.fromEntries(LAYERS.map(l => [l.n, l]))

/* ---------------------------------------------------------- boons */
export const BOONS = [
  { id: 'vitality', name: 'Iron Heart', icon: 'HP', max: 8, desc: '+28 max HP, and heal that much immediately.', apply: p => { p.maxHp += 28; p.hp = Math.min(p.maxHp, p.hp + 28) } },
  { id: 'might', name: 'Whetstone Rite', icon: 'AT', max: 8, desc: '+4 ATK. The blade remembers the hand.', apply: p => { p.atk += 4 } },
  { id: 'carapace', name: 'Bone Carapace', icon: 'DF', max: 8, desc: '+3 DEF. Wear the Abyss like armour.', apply: p => { p.def += 3 } },
  { id: 'haste', name: 'Quickened Blood', icon: 'SP', max: 6, desc: '+2 SPD. Act sooner. Regret later.', apply: p => { p.spd += 2 } },
  { id: 'wellspring', name: 'Wellspring', icon: 'MP', max: 6, desc: '+12 max MP and restore 12 MP.', apply: p => { p.maxMp += 12; p.mp = Math.min(p.maxMp, p.mp + 12) } },
  { id: 'endurance', name: 'Second Wind', icon: 'EN', max: 6, desc: '+10 max SP and restore 10 SP.', apply: p => { p.maxSp += 10; p.sp = Math.min(p.maxSp, p.sp + 10) } },
  { id: 'precision', name: 'Hunter\'s Eye', icon: 'CR', max: 4, desc: '+8% critical chance.', apply: p => { p.crit = Math.min(0.65, p.crit + 0.08) } },
  { id: 'draughts', name: 'Red Draughts', icon: '+2', max: 4, desc: '+2 healing draughts.', apply: p => { p.potions += 2 } },
  { id: 'leech', name: 'Sanguine Thread', icon: 'LC', max: 3, desc: 'Heal for 6% of all damage you deal.', apply: p => { p.leech = (p.leech || 0) + 0.06 } },
  { id: 'warding', name: 'Warding Sigil', icon: 'WD', max: 3, desc: 'Start every battle with a small shield.', apply: p => { p.startShield = (p.startShield || 0) + 0.12 } },
  { id: 'focus', name: 'Cold Focus', icon: 'FC', max: 3, desc: 'Your first skill each battle costs 2 less MP and SP.', apply: p => { p.firstSkillDiscount = true } },
  { id: 'thorns', name: 'Grave Thorns', icon: 'TH', max: 3, desc: 'Reflect 8% of physical damage taken.', apply: p => { p.thorns = (p.thorns || 0) + 0.08 } }
]

/* ---------------------------------------------------------- story */
export const STORY = {
  intro: [
    'The Surface is dying by inches. Ash falls from a sky the colour of wet iron, and the bell beneath the world has begun to ring again.',
    'You are a <em>Wanderer</em> — no name worth remembering, a blade with a notch in it, and a debt the living cannot pay. The old road ends at a chapel that was old when the first stories were young.',
    'The Abyss has nine layers. Nine gods. At the bottom, something coils around the drain of the world and calls itself <em>Ouroboros</em>.',
    'The villagers say two deaths on the Surface will drag you down. They do not say what happens after the third. <span class="whisper">They do not know.</span>'
  ],
  introNote: 'Death on the Surface is survivable — twice. Death in the Abyss returns you to the mirror, and the mirror starts everything again.',
  surface: 'Two deaths on the Surface and the Abyss takes you. The Rift is always open — but not every descent is a choice.',
  underworld: [
    'You open your eyes in a place with no floor. A mirror hangs in the dark, and in the mirror is a figure wearing your face.',
    '"You died," says <span class="self">Another Version of Myself</span>. "Again. I remember all of it. The bell, the nine doors, the way you always look back at the last one."',
    'The mirror reaches through. Its hand is cold and very gentle. "I will give it all back to you. Not the scars. Not the names. Just the chance."',
    '"The loop is a kindness," it says. "You are not ready for what waits at the bottom. You have never been ready. But you have always been <em>willing</em>."'
  ],
  victory: 'The god comes apart into embers and old names. The floor beneath you remembers how to be a stair.',
  final: [
    'The serpent breaks. The ninth eye closes. For the first time in a thousand years, the Abyss is quiet.',
    'A door of pale light opens beneath your feet — <em>Salvation</em>, the way back to Layer 1. You climb. The dead layers pass by like rooms in a house you are leaving.',
    'At the top of Layer 1, the mirror is waiting. Your reflection is already standing on the Surface side.',
    '"The door is open," it says. "But one of us has to stay."'
  ],
  ending: [
    'You strike. The mirror breaks — and the Surface breaks with it, gently, like a held breath finally let go.',
    'Ash stops falling. The bell beneath the world is silent. Somewhere above, a sky the colour of wet iron begins to turn blue.',
    'You wake in the chapel with no memory of your name and no wound in your chest. Outside, a road leads in both directions. You choose one.',
    'The Abyss is still down there. It will always be down there. But it no longer knows your face.'
  ]
}

export const CODEX = {
  intro: 'Nine layers. Nine gods. One road back. The Abyss is not a place — it is a habit the world has of repeating itself.',
  surface: 'The Surface is the starting zone and the only place death is forgiving. Fall twice here and the Abyss claims you. The Rift can be entered at any time.',
  abyss: 'Each layer has a Guardian and a God. Defeat both to descend. The deeper you go, the more the enemies punish predictable play: charged attacks, phase shifts, and elements that turn your favourite skill against you.',
  underworld: 'Death in the Abyss sends you to the Underworld, where Another Version of Myself resets your level, gear, and progress. The Loop Count rises. Memory does not.',
  combat: [
    '<em>Initiative.</em> Turn order is decided by SPD at the start of every round. Chill and Haste shift the order.',
    '<em>Resources.</em> Physical skills spend SP. Spells spend MP. Guard restores SP; Draughts restore HP. Running dry is a death sentence.',
    '<em>Elements.</em> Every enemy has weaknesses and resistances. Weakness deals 50% more damage and shows <em>WEAK</em>. Resistance cuts damage by roughly half.',
    '<em>Status.</em> Burn, Poison, and Bleed tick at the start of the victim\'s turn. Chill slows. Weaken cuts attack. Mark increases damage taken. Stun cancels a charged attack.',
    '<em>Intent.</em> The enemy panel always shows the next action. A glowing intent is a charged attack — Guard, Stun, or heal through it.'
  ],
  tips: [
    'Guard is not a wasted turn: it halves damage and returns 8 SP.',
    'The Hollow Saint charges a bell. A Stun cancels it outright.',
    'Sell your comfort. The deeper layers resist physical damage — keep an elemental answer.',
    'A death is not a failure state. It is a loop. The mirror is patient.'
  ]
}
