/* OSRIC 3.0 rules data, transcribed from the OSRIC 3.0 Player Guide (printed page numbers in comments). */
var R = (function () {
  var ABIL = ['str', 'dex', 'con', 'int', 'wis', 'cha'];
  var ANAME = { str: 'Strength', dex: 'Dexterity', con: 'Constitution', int: 'Intelligence', wis: 'Wisdom', cha: 'Charisma' };

  /* Table 1.1.2a (p14) */
  function str(s, ex) {
    if (s >= 19) return { hit: 3, dmg: 6, enc: 300, minor: '1–5 (2 in 6 extraordinary)', major: 40 };
    if (s === 18 && ex > 0) {
      if (ex <= 50) return { hit: 1, dmg: 3, enc: 135, minor: '1–3', major: 20 };
      if (ex <= 75) return { hit: 2, dmg: 3, enc: 160, minor: '1–4', major: 25 };
      if (ex <= 90) return { hit: 2, dmg: 4, enc: 185, minor: '1–4', major: 30 };
      return { hit: 2, dmg: 5, enc: 235, minor: '1–4 (1 in 6 extraordinary)', major: 35 };
    }
    var t = { 3: [-3, -1, 0, '1', 0], 4: [-2, -1, 10, '1', 0], 5: [-2, -1, 10, '1', 0], 6: [-1, 0, 20, '1', 0], 7: [-1, 0, 20, '1', 0], 8: [0, 0, 35, '1–2', 1], 9: [0, 0, 35, '1–2', 1], 10: [0, 0, 35, '1–2', 2], 11: [0, 0, 35, '1–2', 2], 12: [0, 0, 45, '1–2', 4], 13: [0, 0, 45, '1–2', 4], 14: [0, 0, 55, '1–2', 7], 15: [0, 0, 55, '1–2', 7], 16: [0, 1, 70, '1–3', 10], 17: [1, 1, 85, '1–3', 13], 18: [1, 2, 110, '1–3', 16] };
    var r = t[Math.max(3, Math.min(18, s))];
    return { hit: r[0], dmg: r[1], enc: r[2], minor: r[3], major: r[4] };
  }
  /* Table 1.1.3a (p15): surprise, missile, init segment, AC adj (descending), agility save */
  function dex(s) {
    var t = { 3: [-3, -3, 3, 4, -4], 4: [-2, -2, 2, 3, -3], 5: [-1, -1, 1, 2, -2], 6: [0, 0, 0, 1, -1], 15: [0, 0, 0, -1, 1], 16: [1, 1, -1, -2, 2], 17: [2, 2, -2, -3, 3], 18: [3, 3, -3, -4, 4], 19: [3, 3, -3, -4, 4] };
    var r = t[Math.max(3, Math.min(19, s))] || [0, 0, 0, 0, 0];
    return { surprise: r[0], missile: r[1], init: r[2], ac: r[3], agility: r[4] };
  }
  /* Table 1.1.4a (p16) */
  function con(s, fighterType) {
    var hp = { 3: -2, 4: -1, 5: -1, 6: -1, 15: 1, 16: 2, 17: 2, 18: 2, 19: 2 }[s] || 0;
    if (fighterType && s >= 17) hp = { 17: 3, 18: 4, 19: 5 }[Math.min(19, s)];
    var res = [40, 45, 50, 55, 60, 65, 70, 75, 80, 85, 90, 92, 94, 96, 98, 100, 100][Math.max(3, Math.min(19, s)) - 3];
    var sys = [35, 40, 45, 50, 55, 60, 65, 70, 75, 80, 85, 88, 91, 95, 97, 99, 99][Math.max(3, Math.min(19, s)) - 3];
    return { hp: hp, res: res, sys: sys };
  }
  /* Table 1.1.5a (p17) */
  function intl(s) { return [0, 0, 0, 0, 0, 1, 1, 2, 2, 3, 3, 4, 4, 5, 6, 7, 8][Math.max(3, Math.min(19, s)) - 3]; }
  /* Table 1.1.6a (p17) */
  function wis(s) { return [-3, -2, -1, -1, -1, 0, 0, 0, 0, 0, 0, 0, 1, 2, 3, 4, 5][Math.max(3, Math.min(19, s)) - 3]; }
  /* Table 1.1.7a (p18) */
  function cha(s) {
    var t = { 3: [1, -30, -25], 4: [1, -25, -20], 5: [2, -20, -15], 6: [2, -15, -10], 7: [3, -10, -5], 8: [3, -5, 0], 9: [4, 0, 0], 10: [4, 0, 0], 11: [4, 0, 0], 12: [5, 0, 0], 13: [5, 0, 5], 14: [6, 5, 10], 15: [7, 15, 15], 16: [8, 20, 25], 17: [10, 30, 30], 18: [15, 40, 35], 19: [20, 50, 40] };
    var r = t[Math.max(3, Math.min(19, s))];
    return { henchmen: r[0], loyalty: r[1], reaction: r[2] };
  }

  var STALWART = function (c) { return c >= 18 ? 5 : c >= 14 ? 4 : c >= 11 ? 3 : c >= 7 ? 2 : c >= 4 ? 1 : 0; };
  var AGECATS = [['Youth', { wis: -1, con: 1 }], ['Adult', { str: 1, wis: 1 }], ['Grizzled', { str: -1, con: -1, int: 1, wis: 1 }], ['Elder', { str: -2, dex: -2, con: -1, wis: 1 }], ['Ancient', { str: -1, dex: -1, con: -1, int: 1, wis: 1 }]];
  var TS = ['climb', 'hide', 'listen', 'locks', 'pockets', 'quiet', 'traps', 'read'];
  var TSNAME = { climb: 'Climb', hide: 'Hide', listen: 'Listen', locks: 'Pick locks', pockets: 'Pick pockets', quiet: 'Move quietly', traps: 'Traps', read: 'Read languages' };

  /* Chapter Two (pp19–28) */
  var RACES = {
    dwarf: {
      name: 'Dwarf', adj: { con: 1, cha: -1 }, range: { str: [8, 18], dex: [3, 17], con: [12, 19], int: [3, 18], wis: [3, 18], cha: [3, 16] },
      size: 'Small', move: 90, infra: 60,
      classes: [['assassin'], ['cleric'], ['fighter'], ['thief'], ['fighter', 'thief']],
      limits: { assassin: 9, cleric: 8, fighter: function (a) { return a.str >= 18 ? 9 : a.str === 17 ? 8 : 7; }, thief: 99 },
      langs: ['Common', 'Dwarfish', 'Gnomish', 'Goblin', 'Kobold', 'Orcish'], extra: function () { return 2; },
      stalwart: true, thief: [-10, 0, 0, 15, 0, -5, 15, -5],
      age: { cleric: [250, 2, 20], fighter: [40, 5, 4], thief: [75, 3, 6], assassin: [75, 3, 6] }, cats: [50, 150, 250, 350],
      height: [48, 3, 4], weight: [150, 5, 10],
      features: ['Infravision 60ft', 'Giant-slayers: giants attack you at -4', 'Grudge-bearers: +1 to hit goblins, half-orcs, hobgoblins and orcs', 'Stalwart: save bonus vs aimed magic items, poison, spells (by CON)', 'Stone-kenning: slopes 75%, new construction 75%, shifting walls 65%, stonework traps 50%, depth 50%']
    },
    elf: {
      name: 'Elf', adj: { dex: 1, con: -1 }, range: { str: [3, 18], dex: [7, 19], con: [6, 18], int: [8, 18], wis: [3, 18], cha: [8, 18] },
      size: 'Medium', move: 120, infra: 60,
      classes: [['assassin'], ['cleric'], ['fighter'], ['magicuser'], ['thief'], ['fighter', 'magicuser'], ['fighter', 'thief'], ['magicuser', 'thief'], ['fighter', 'magicuser', 'thief']],
      limits: { assassin: 10, cleric: 7, fighter: function (a) { return a.str >= 18 ? 7 : a.str === 17 ? 6 : 5; }, magicuser: function (a) { return a.int >= 18 ? 11 : a.int === 17 ? 10 : 9; }, thief: 99 },
      langs: ['Common', 'Elven', 'Gnoll', 'Gnomish', 'Goblin', 'Halfling', 'Hobgoblin', 'Orcish'], extra: function (a) { return Math.max(0, a.int - 15); },
      thief: [-5, 10, 5, -5, 5, 5, 5, 10],
      age: { cleric: [500, 10, 10], fighter: [130, 5, 6], magicuser: [150, 5, 6], thief: [100, 5, 6], assassin: [100, 5, 6] }, cats: [175, 550, 875, 1200],
      height: [54, 3, 4], weight: [70, 5, 10],
      features: ['Infravision 60ft', 'Fey deftness: +1 to hit with pulled bows, short and long swords', 'Keen detection: notice secret/concealed doors passing by on 1 in 6; searching finds secret 1–2, concealed 1–3 on d6', 'Lightfooted: surprise attack 1–4 on d6 when in leather, studded, padded or no armour', 'Strength of will: 90% to ignore sleep and charm', 'Cannot be raised or resurrected (reincarnation only)']
    },
    gnome: {
      name: 'Gnome', adj: {}, range: { str: [6, 18], dex: [3, 18], con: [8, 18], int: [7, 18], wis: [3, 18], cha: [3, 18] },
      size: 'Small', move: 90, infra: 60,
      classes: [['assassin'], ['cleric'], ['fighter'], ['illusionist'], ['thief'], ['fighter', 'illusionist'], ['fighter', 'thief'], ['illusionist', 'thief']],
      limits: { assassin: 8, cleric: 7, fighter: function (a) { return a.str >= 18 ? 6 : 5; }, illusionist: function (a) { return a.int + a.dex >= 35 ? 7 : (a.int >= 17 && a.dex >= 17) ? 6 : 5; }, thief: 99 },
      langs: ['Common', 'Dwarfish', 'Gnomish', 'Goblin', 'Halfling', 'Kobold', 'Burrowing animals'], extra: function () { return 2; },
      stalwart: true, thief: [-15, 0, 5, 10, 0, 0, 0, 0],
      age: { cleric: [300, 3, 12], fighter: [60, 5, 4], illusionist: [100, 2, 12], thief: [80, 5, 4], assassin: [80, 5, 4] }, cats: [90, 300, 450, 600],
      height: [34, 3, 4], weight: [45, 4, 10],
      features: ['Infravision 60ft', 'Ancestral foes: +1 to hit kobolds and goblins', 'Giant-slayers: giants attack you at -4', 'Stalwart: save bonus vs aimed magic items, poison, spells (by CON)', 'Stone-kenning: slopes 80%, unsafe stone 70%, depth 60%, north underground 50%', 'Multi-class: no armour heavier than leather while casting or using thief abilities']
    },
    halfelf: {
      name: 'Half-elf', adj: {}, range: { str: [3, 18], dex: [6, 18], con: [6, 18], int: [4, 18], wis: [3, 18], cha: [3, 18] },
      size: 'Medium', move: 120, infra: 60,
      classes: [['assassin'], ['cleric'], ['druid'], ['fighter'], ['magicuser'], ['ranger'], ['thief'], ['cleric', 'fighter'], ['cleric', 'ranger'], ['cleric', 'magicuser'], ['fighter', 'magicuser'], ['fighter', 'thief'], ['cleric', 'fighter', 'magicuser'], ['fighter', 'magicuser', 'thief']],
      limits: { assassin: 11, cleric: 5, druid: 14, fighter: function (a) { return a.str >= 18 ? 8 : a.str === 17 ? 7 : 6; }, magicuser: function (a) { return a.int >= 18 ? 8 : a.int === 17 ? 7 : 6; }, ranger: function (a) { return a.str >= 18 ? 8 : a.str === 17 ? 7 : 6; }, thief: 99 },
      langs: ['Common', 'Elven', 'Gnoll', 'Gnomish', 'Goblin', 'Halfling', 'Hobgoblin', 'Orcish'], extra: function (a) { return Math.max(0, a.int - 16); },
      thief: [0, 5, 0, 0, 10, 0, 0, 0],
      age: { cleric: [40, 2, 4], druid: [40, 2, 4], fighter: [22, 3, 4], ranger: [22, 3, 4], magicuser: [30, 2, 8], thief: [22, 3, 8], assassin: [22, 3, 8] }, cats: [40, 100, 175, 250],
      height: [60, 4, 4], weight: [90, 5, 10],
      features: ['Infravision 60ft', 'Keen detection: searching finds secret 1–2, concealed 1–3 on d6', 'Strength of mind: 30% to ignore sleep and charm']
    },
    halfling: {
      name: 'Halfling', adj: { dex: 1, str: -1 }, range: { str: [6, 17], dex: [8, 18], con: [10, 19], int: [6, 18], wis: [3, 17], cha: [3, 18] },
      size: 'Small', move: 90, infra: 60,
      classes: [['druid'], ['fighter'], ['thief'], ['fighter', 'thief']],
      limits: { druid: 6, fighter: 4, thief: 99 },
      langs: ['Common', 'Dwarfish', 'Gnomish', 'Goblin', 'Halfling', 'Orcish'], extra: function (a) { return Math.max(0, a.int - 16); },
      stalwart: true, thief: [-15, 15, 5, 0, 5, 15, 0, -5],
      age: { fighter: [20, 3, 4], druid: [40, 3, 4], thief: [40, 2, 4] }, cats: [33, 68, 101, 144],
      height: [34, 3, 4], weight: [45, 4, 10],
      features: ['Infravision 60ft', 'Marksmanship: +3 to hit with pulled bows and slings', 'Lightfooted: surprise attack 1–4 on d6 when in leather, studded, padded or no armour', 'Stalwart: save bonus vs aimed magic items, poison, spells (by CON)', 'Multi-class: no armour heavier than leather while using thief abilities']
    },
    halforc: {
      name: 'Half-orc', adj: { str: 1, con: 1, cha: -2 }, range: { str: [6, 18], dex: [3, 17], con: [13, 19], int: [3, 17], wis: [3, 14], cha: [3, 12] },
      size: 'Medium', move: 120, infra: 60,
      classes: [['assassin'], ['cleric'], ['fighter'], ['thief'], ['cleric', 'fighter'], ['cleric', 'thief'], ['cleric', 'assassin'], ['fighter', 'thief'], ['fighter', 'assassin']],
      limits: { assassin: 15, cleric: 4, fighter: 10, thief: function (a) { return a.dex >= 17 ? 7 : 6; } },
      langs: ['Common', 'Orcish'], extra: function () { return 2; },
      thief: [5, 0, 5, 5, -5, 0, 5, -10],
      age: { cleric: [20, 1, 4], fighter: [13, 1, 4], thief: [20, 2, 4], assassin: [20, 2, 4] }, cats: [16, 30, 45, 60],
      height: [66, 3, 4], weight: [150, 5, 10],
      features: ['Infravision 60ft', 'Cannot be raised or resurrected (reincarnation only)']
    },
    human: {
      name: 'Human', adj: {}, range: { str: [3, 18], dex: [3, 18], con: [3, 18], int: [3, 18], wis: [3, 18], cha: [3, 18] },
      size: 'Medium', move: 120, infra: 0,
      classes: [['assassin'], ['cleric'], ['druid'], ['fighter'], ['illusionist'], ['magicuser'], ['monk'], ['paladin'], ['ranger'], ['thief']],
      limits: { assassin: 15, druid: 14, monk: 17 },
      langs: ['Common'], extra: function (a) { return intl(a.int); },
      thief: [5, 0, 0, 5, 0, 0, 0, 0],
      age: { cleric: [20, 1, 4], druid: [20, 1, 4], monk: [20, 1, 4], fighter: [15, 1, 4], paladin: [15, 1, 4], ranger: [15, 1, 4], magicuser: [24, 2, 8], illusionist: [24, 2, 8], thief: [20, 1, 4], assassin: [20, 1, 4] }, cats: [20, 40, 60, 90],
      height: [64, 3, 4], weight: [140, 6, 10],
      features: ['No level limits except assassin 15, druid 14, monk 17', 'May dual-class (needs 15 in old prime requisites, 17 in new)']
    }
  };
  var RACE_ORDER = ['human', 'dwarf', 'elf', 'gnome', 'halfelf', 'halfling', 'halforc'];

  function band(table, L) { for (var i = 0; i < table.length; i++) if (L <= table[i][0]) return table[i]; return table[table.length - 1]; }
  function lvlTH(table) { return function (L) { return band(table, L)[1]; }; }
  var FTH = function (L) { return Math.max(-9, 11 - L); };
  var SV = {
    rogue: [[4, 14, 16, 13, 12, 15], [8, 12, 15, 12, 11, 13], [12, 10, 14, 11, 10, 11], [16, 8, 13, 10, 9, 9], [99, 6, 12, 9, 8, 7]],
    priest: [[3, 14, 16, 10, 13, 15], [6, 13, 15, 9, 12, 14], [9, 11, 13, 7, 10, 12], [12, 10, 12, 6, 9, 11], [15, 9, 11, 5, 8, 10], [18, 8, 10, 4, 7, 9], [99, 6, 8, 2, 5, 7]],
    fighter: [[2, 16, 17, 14, 15, 17], [4, 15, 16, 13, 14, 16], [6, 13, 13, 11, 12, 14], [8, 12, 12, 10, 11, 13], [10, 10, 9, 8, 9, 11], [12, 9, 8, 7, 8, 10], [14, 7, 5, 5, 6, 8], [16, 6, 4, 4, 5, 7], [18, 5, 4, 3, 4, 6], [99, 4, 3, 2, 3, 5]],
    mage: [[5, 11, 15, 14, 13, 12], [10, 9, 13, 13, 11, 10], [15, 7, 11, 11, 9, 8], [99, 5, 9, 10, 7, 6]],
    paladin: [[2, 14, 15, 12, 13, 15], [4, 13, 14, 11, 12, 14], [6, 11, 11, 9, 10, 12], [8, 10, 10, 8, 9, 11], [10, 8, 7, 6, 7, 9], [12, 7, 6, 5, 6, 8], [14, 5, 3, 3, 4, 6], [16, 4, 2, 2, 3, 5], [18, 3, 2, 2, 2, 4], [99, 2, 2, 2, 2, 3]]
  };
  var SAVENAMES = ['Aimed magic items', 'Breath weapons', 'Death, paralysis, poison', 'Petrifaction, polymorph', 'Spells'];
  var PRIEST_TH = lvlTH([[3, 10], [6, 8], [9, 6], [12, 4], [15, 2], [18, 0], [99, -1]]);
  var MAGE_TH = lvlTH([[5, 11], [10, 9], [15, 6], [99, 4]]);

  var CLEXT = [[], [1], [2], [2, 1], [3, 2], [3, 3, 1], [3, 3, 2], [3, 3, 2, 1], [3, 3, 3, 2], [4, 4, 3, 2, 1], [4, 4, 3, 3, 2], [5, 4, 4, 3, 2, 1], [6, 5, 5, 3, 2, 2], [6, 6, 6, 4, 2, 2], [6, 6, 6, 5, 3, 2], [7, 7, 7, 5, 4, 2], [7, 7, 7, 6, 5, 3, 1], [8, 8, 8, 6, 5, 3, 1], [8, 8, 8, 7, 6, 4, 1], [9, 9, 9, 7, 6, 4, 2], [9, 9, 9, 8, 7, 5, 2]];
  var DRSL = [[], [2], [2, 1], [3, 2, 1], [4, 2, 2], [4, 3, 2], [4, 3, 2, 1], [4, 4, 3, 1], [4, 4, 3, 2], [5, 4, 3, 2, 1], [5, 4, 3, 3, 2], [5, 5, 3, 3, 2, 1], [5, 5, 4, 4, 3, 2, 1], [6, 5, 5, 5, 4, 3, 2], [6, 6, 6, 6, 5, 4, 3]];
  var ILSL = [[], [1], [2], [2, 1], [3, 2], [4, 3, 1], [4, 3, 2], [4, 3, 2, 1], [4, 3, 2, 2], [5, 3, 3, 2], [5, 4, 3, 2, 1], [5, 4, 3, 3, 2], [5, 5, 4, 3, 2, 1], [5, 5, 4, 3, 2, 2], [5, 5, 4, 3, 2, 2, 1], [5, 5, 4, 4, 2, 2, 2], [5, 5, 5, 4, 3, 2, 2], [6, 5, 5, 4, 3, 3, 2], [6, 6, 5, 4, 4, 3, 2], [6, 6, 5, 5, 5, 3, 2], [6, 6, 6, 5, 5, 4, 2]];
  var MUSL = [[], [1], [2], [2, 1], [3, 2], [4, 2, 1], [4, 3, 2], [4, 3, 2, 1], [4, 3, 3, 2], [4, 4, 3, 2, 1], [4, 4, 3, 2, 2], [4, 4, 4, 3, 3], [5, 4, 4, 3, 3, 1], [5, 5, 4, 3, 3, 2], [5, 5, 5, 4, 4, 2, 1], [5, 5, 5, 4, 4, 3, 2], [5, 5, 5, 4, 4, 3, 2, 1], [5, 5, 5, 5, 5, 4, 3, 2], [5, 5, 5, 5, 5, 4, 3, 2, 1], [5, 5, 5, 5, 5, 5, 4, 3, 1], [5, 5, 5, 5, 5, 5, 4, 3, 2]];
  var PALSL = { 9: [1], 10: [2], 11: [2, 1], 12: [2, 2], 13: [2, 2, 1], 14: [3, 2, 1], 15: [3, 2, 1, 1], 16: [3, 3, 1, 1], 17: [3, 3, 2, 1], 18: [3, 3, 3, 1], 19: [3, 3, 3, 2], 20: [3, 3, 3, 3] };
  var RGD = { 8: [1], 9: [1], 10: [2], 11: [2], 12: [2, 1], 13: [2, 1], 14: [2, 2], 15: [2, 2], 16: [2, 2, 1], 17: [2, 2, 2], 18: [3, 2, 2], 19: [3, 2, 2], 20: [3, 3, 2] };
  var RGM = { 9: [1], 10: [1], 11: [2], 12: [2], 13: [2, 1], 14: [2, 1], 15: [2, 2], 16: [2, 2], 17: [2, 2], 18: [2, 2], 19: [3, 2], 20: [3, 2] };

  var ANYW = 'any';
  /* Chapter Three (pp29–70) */
  var CLASSES = {
    assassin: {
      name: 'Assassin', hd: 4 + 2, die: 6, min: { str: 12, dex: 12, con: 6, int: 11, wis: 6 }, pr: [], align: function (al) { return /Evil/.test(al); }, alignText: 'Any evil',
      armour: ['Leather', 'Studded leather'], shield: true, weapons: ANYW, prof: [3, [4, 8, 12]], nonprof: -3, gold: [2, 6, 10],
      xp: [0, 1500, 3000, 6000, 12000, 25000, 50000, 100000, 200000, 300000, 450000, 600000, 750000, 1000000, 1500000], max: 15,
      dice: function (L) { return L; }, fixed: 0, saves: SV.rogue.slice(0, 4).concat([[99, 8, 13, 10, 9, 9]]), th: lvlTH([[4, 11], [8, 9], [12, 6], [99, 4]]),
      features: [[1, 'Assassination: on surprise, 50% + 5%/level − 5% per 2 HD of target; failure still deals weapon damage'], [1, 'Backstab: +4 to hit from behind an unaware foe, damage multiplied (see thief skills)'], [1, 'Disguise: observers see through it on 4% (+2% if posing as another ancestry)'], [1, 'Thief abilities (assassin table)'], [4, 'May hire assassins as henchmen'], [8, 'May hire thieves'], [9, 'Master Assassin; brew poison; with INT 15+ learn special languages (alignment tongues, druids’ or thieves’ cant)'], [12, 'May hire any henchmen; read scrolls (fail on 1 in d4, 5% backfire)'], [14, 'Guildmaster (must kill the current one)'], [15, 'Assassin Lord (must kill an existing one)']]
    },
    cleric: {
      name: 'Cleric', die: 8, min: { str: 6, con: 6, int: 6, wis: 9, cha: 6 }, pr: ['wis'], align: function () { return true; }, alignText: 'Any',
      armour: 'any', shield: true, weapons: ['Club', 'Flail, heavy', 'Flail, light', 'Warhammer, heavy', 'Warhammer, light', 'Mace, heavy', 'Mace, light', 'Staff', 'Torch'], prof: [2, [4, 7, 10, 13]], nonprof: -3, gold: [3, 6, 10],
      xp: [0, 1500, 3000, 6000, 13000, 27000, 55000, 110000, 220000, 450000, 675000, 900000, 1125000, 1350000, 1575000, 1800000, 2050000, 2300000, 2550000, 2700000], max: 20,
      dice: function (L) { return Math.min(L, 9); }, fixed: 2, saves: SV.priest, th: PRIEST_TH,
      slots: function (L) { return { list: 'Cleric', slots: CLEXT[Math.min(L, 20)], wisBonus: true }; }, turn: function (L) { return L; },
      features: [[1, 'Divine spells (no spell book; any cleric spell of a level you can cast)'], [1, 'Turn undead'], [7, 'Divine Craft: holy water, potions of healing and extra healing, clerical scrolls'], [9, 'High Priest/Priestess: may establish a temple; 3d6+2 zealots arrive'], [16, 'Divine Power: may attempt permanent magic items']]
    },
    druid: {
      name: 'Druid', die: 8, min: { str: 6, con: 6, int: 6, wis: 12, cha: 15 }, pr: ['wis', 'cha'], align: function (al) { return al === 'True Neutral'; }, alignText: 'True neutral only',
      armour: ['Leather'], shield: 'wooden', weapons: ['Club', 'Dagger', 'Dart', 'Warhammer, heavy', 'Warhammer, light', 'Sword, scimitar/cutlass', 'Sling', 'Spear', 'Staff', 'Torch'], prof: [2, [4, 7, 10, 13]], nonprof: -4, gold: [3, 6, 10],
      xp: [0, 2000, 4000, 8000, 12000, 20000, 35000, 60000, 90000, 125000, 200000, 300000, 750000, 1500000], max: 14,
      dice: function (L) { return L; }, fixed: 0, saves: SV.priest, th: PRIEST_TH,
      slots: function (L) { return { list: 'Druid', slots: DRSL[Math.min(L, 14)], wisBonus: true }; },
      features: [[1, 'Druidic spells (mistletoe or holly; oak leaves diminish)'], [1, 'Druids’ Cant'], [1, '+2 to saves vs fire and lightning'], [3, 'Druid’s Knowledge: identify plants, animals, pure water'], [3, 'Wilderness Movement: full speed through growth, leave no trail'], [7, 'Immune to fey charm'], [7, 'Shapeshift 3/day into a natural animal or bird (heals on change)'], [7, 'Druidic Craft: potions of healing and extra healing, druidic scrolls'], [12, 'High Druid (max three)'], [13, 'Archdruid (max two); Druidic Power: permanent magic items'], [14, 'Supreme Druid (only one)']]
    },
    fighter: {
      name: 'Fighter', die: 10, min: { str: 9, dex: 6, con: 7, int: 3, wis: 6, cha: 6 }, pr: ['str'], align: function () { return true; }, alignText: 'Any', fighterType: true, exStr: true, spec: true,
      armour: 'any', shield: true, weapons: ANYW, prof: [4, [3, 5, 7, 9, 11, 13, 15, 17, 19]], nonprof: -2, gold: [5, 4, 10],
      xp: [0, 2000, 4000, 8000, 17000, 35000, 70000, 125000, 250000, 500000, 750000, 1000000, 1250000, 1500000, 1750000, 2000000, 2250000, 2500000, 2750000, 3000000], max: 20,
      dice: function (L) { return Math.min(L, 9); }, fixed: 3, saves: SV.fighter, th: FTH,
      features: [[1, 'Any armour, shield or weapon; weapon specialisation (optional rule)'], [2, 'Heroic Assault: act in segment 1, one attack per level against foes that could not have 8+ hp'], [7, 'Melee Attack Combination 3/2'], [8, 'Mighty Blow: a negative number needed to hit becomes bonus damage'], [9, 'Stronghold and title; mercenary captain and 4d20 soldiers arrive'], [13, 'Melee Attack Combination 2/1']]
    },
    illusionist: {
      name: 'Illusionist', die: 4, min: { str: 6, dex: 16, int: 15, wis: 6, cha: 6 }, pr: [], align: function () { return true; }, alignText: 'Any',
      armour: [], shield: false, weapons: ['Dagger', 'Dart', 'Staff'], prof: [1, [6, 11, 16]], nonprof: -5, gold: [2, 4, 10],
      xp: [0, 2500, 4750, 9000, 18000, 35000, 60000, 95000, 145000, 220000, 440000, 660000, 880000, 1100000, 1320000, 1540000, 1760000, 1980000, 2200000, 2420000], max: 20,
      dice: function (L) { return Math.min(L, 10); }, fixed: 1, saves: SV.mage, th: MAGE_TH, book: 'Illusionist',
      slots: function (L) { return { list: 'Illusionist', slots: ILSL[Math.min(L, 20)] }; },
      features: [[1, 'Phantasmal spells from a spell book (starts with 3 first-level spells)'], [1, 'Read phantasmal notation without read magic'], [1, 'Each new level: add one spell you can cast to your book'], [7, 'May hire followers; Phantasmal Craft: potions, scrolls, recharge rods, staves and wands'], [10, 'Master of Phantasms: may build a manse or manor'], [14, 'Phantasmal Power: magic items (needs alter reality)']]
    },
    magicuser: {
      name: 'Magic-user', die: 4, min: { dex: 6, con: 6, int: 9, wis: 6, cha: 6 }, pr: ['int'], align: function () { return true; }, alignText: 'Any',
      armour: [], shield: false, weapons: ['Dagger', 'Dart', 'Staff'], prof: [1, [6, 11, 16]], nonprof: -5, gold: [2, 4, 10],
      xp: [0, 2400, 4800, 10250, 22000, 40000, 60000, 80000, 140000, 250000, 375000, 750000, 1125000, 1500000, 1875000, 2250000, 2625000, 3000000, 3375000, 3750000], max: 20,
      dice: function (L) { return Math.min(L, 11); }, fixed: 1, saves: SV.mage, th: MAGE_TH, book: 'Magic-User',
      slots: function (L) { return { list: 'Magic-User', slots: MUSL[Math.min(L, 20)] }; },
      features: [[1, 'Arcane spells from a spell book (starts with 4 first-level spells, including read magic)'], [1, 'Each new level: add one spell you can cast to your book'], [7, 'Eldritch Craft: potions, scrolls, recharge rods, staves and wands'], [11, 'Wizard: may build a tower'], [12, 'Eldritch Power: magic items (needs enchant an item)'], [18, 'Archmage']]
    },
    monk: {
      name: 'Monk', die: 4, min: { str: 10, wis: 10, dex: 15 }, pr: [], align: function (al) { return /^Lawful/.test(al); }, alignText: 'Any lawful', monk: true,
      armour: [], shield: false, weapons: ['Club', 'Crossbow, heavy', 'Crossbow, light', 'Dagger', 'Axe, hand', 'Javelin', 'Pole arm', 'Spear', 'Staff'], prof: [1, [3, 5, 7, 9, 11, 13]], nonprof: -3, gold: [5, 4, 1],
      xp: [0, 2000, 5000, 10000, 21250, 45000, 100000, 200000, 350000, 500000, 700000, 950000, 1250000, 1750000, 2250000, 2750000, 3250000], max: 17,
      dice: function (L) { return L + 1; }, fixed: 0, saves: SV.rogue, th: lvlTH([[3, 10], [6, 8], [9, 6], [12, 4], [15, 2], [99, 0]]),
      features: [[1, 'No STR bonuses to hit or damage; no DEX bonus to AC; AC improves with level'], [1, 'Weaponless attacks; deadly strike (natural roll 5 over needed stuns 1d6 rounds, 5% kill)'], [1, 'Deflect non-magical missiles (save vs petrifaction)'], [1, 'Thief skills (monk table)'], [1, 'Keeps 5 magic items at most; donates treasure'], [6, 'May have followers'], [8, 'Must defeat a monk of the next level in weaponless combat to advance'], [11, 'May establish a monastery'], [17, 'Grand Master']]
    },
    paladin: {
      name: 'Paladin', die: 10, min: { str: 12, dex: 6, con: 9, int: 9, wis: 13, cha: 17 }, pr: ['str', 'wis'], align: function (al) { return al === 'Lawful Good'; }, alignText: 'Lawful good only', fighterType: true, exStr: true, spec: true,
      armour: 'any', shield: true, weapons: ANYW, prof: [3, [5, 8, 11, 14, 17]], nonprof: -2, gold: [5, 4, 10],
      xp: [0, 2550, 5500, 12500, 25000, 45000, 95000, 175000, 325000, 600000, 1000000, 1350000, 1700000, 2050000, 2400000, 2750000, 3100000, 3450000, 3800000, 4150000], max: 20,
      dice: function (L) { return Math.min(L, 9); }, fixed: 3, saves: SV.paladin, th: FTH,
      slots: function (L) { return L >= 9 ? { list: 'Cleric', slots: [0].concat(PALSL[Math.min(L, 20)]).slice(1), casting: Math.min(8, L - 8) } : null; }, turn: function (L) { return L >= 3 ? L - 2 : 0; },
      features: [[1, 'Shielded by faith (better saving throws); immune to disease'], [1, 'Detect evil at will; permanent protection from evil, 10ft radius'], [1, 'Lay on hands: heal 2 hp per level once a day'], [1, 'Curing touch: cure disease 1/week (2 at 5th, 3 at 10th)'], [1, 'At most ten magic items; tithe; associate only with good'], [2, 'Heroic Assault'], [3, 'Turn undead as a cleric two levels lower'], [4, 'Holy steed (heavy warhorse, double hp, AC bonus 2)'], [7, 'Melee Attack Combination 3/2'], [8, 'Mighty Blow'], [9, 'Cleric spells (casting level = paladin level − 8, max 8); may build a stronghold'], [13, 'Melee Attack Combination 2/1']]
    },
    ranger: {
      name: 'Ranger', die: 8, min: { str: 13, dex: 6, con: 14, int: 13, wis: 14, cha: 6 }, pr: ['str', 'int', 'wis'], align: function (al) { return / Good$/.test(al) || al === 'Lawful Good'; }, alignText: 'Any good', fighterType: true, exStr: true, spec: true,
      armour: 'any', shield: true, weapons: ANYW, prof: [3, [5, 8, 11, 14, 17]], nonprof: -2, gold: [5, 4, 10],
      xp: [0, 2250, 4500, 9500, 20000, 40000, 90000, 150000, 225000, 325000, 650000, 975000, 1300000, 1625000, 1950000, 2275000, 2600000, 2925000, 3250000, 3575000], max: 20,
      dice: function (L) { return Math.min(L + 1, 11); }, fixed: 2, saves: SV.fighter, th: FTH,
      slots: function (L) { if (L < 8) return null; var c = Math.min(6, Math.floor((L - 6) / 2)); return { multi: [{ list: 'Druid', slots: RGD[Math.min(L, 20)] || [] }, { list: 'Magic-User', slots: RGM[Math.min(L, 20)] || [] }], casting: c }; },
      features: [[1, 'Starts with 2 hit dice'], [1, 'Alert and stealthy: −1 to your surprise roll, +1 to foes’'], [1, 'Cunning tracker: 90% outdoors, 65% urban or dungeon'], [1, 'Fell handed: +1 damage per level vs evil humanoids and giants'], [1, 'Travel light; no more than three rangers together; no hirelings before 8th'], [2, 'Heroic Assault'], [8, 'Melee Attack Combination 3/2; Mighty Blow; druid spells; may employ followers'], [9, 'Magic-user spells (receive a spell book); may build a stronghold and attract a band of followers'], [15, 'Melee Attack Combination 2/1']]
    },
    thief: {
      name: 'Thief', die: 6, min: { str: 6, dex: 9, con: 6, int: 6, cha: 6 }, pr: ['dex'], align: function (al) { return /Neutral|Evil/.test(al); }, alignText: 'Neutral or evil',
      armour: ['Leather', 'Padded', 'Studded leather'], shield: false, weapons: ['Club', 'Dagger', 'Dart', 'Sling', 'Sword, broad', 'Sword, long', 'Sword, scimitar/cutlass', 'Sword, short', 'Torch'], prof: [2, [6, 10, 14, 18]], nonprof: -3, gold: [2, 6, 10],
      xp: [0, 1250, 2500, 5000, 10000, 20000, 40000, 70000, 110000, 160000, 220000, 440000, 660000, 880000, 1100000, 1320000, 1540000, 1760000, 1980000, 2200000], max: 20,
      dice: function (L) { return Math.min(L, 10); }, fixed: 2, saves: SV.rogue, th: lvlTH([[4, 11], [8, 9], [12, 6], [16, 4], [99, 2]]),
      features: [[1, 'Thief skills; a roll of 01 always succeeds and 00 always fails'], [1, 'Backstab: +4 to hit from behind an unaware foe, damage multiplied'], [1, 'Thieves’ Cant'], [10, 'Establish a guild; read arcane, phantasmal or druidic scrolls (fail on 1 in d4, 5% backfire)']]
    }
  };
  var CLASS_ORDER = ['assassin', 'cleric', 'druid', 'fighter', 'illusionist', 'magicuser', 'monk', 'paladin', 'ranger', 'thief'];
  var PRNAME = { str: 'STR', dex: 'DEX', con: 'CON', int: 'INT', wis: 'WIS', cha: 'CHA' };

  /* Thief skill tables: [backstab, climb, hide, listen, locks, pockets, read, quiet, traps] */
  var THIEF = [null, ['x2', 85, 10, 10, 25, 30, 1, 15, 20], ['x2', 86, 15, 10, 29, 35, 5, 20, 25], ['x2', 87, 20, 15, 33, 40, 15, 27, 30], ['x2', 88, 25, 15, 37, 45, 20, 33, 35], ['x3', 90, 30, 20, 42, 50, 25, 40, 40], ['x3', 92, 35, 20, 47, 55, 30, 47, 45], ['x3', 94, 42, 25, 52, 60, 35, 55, 50], ['x3', 96, 48, 25, 57, 65, 40, 62, 55], ['x4', 98, 55, 30, 62, 70, 45, 70, 60], ['x4', 99, 65, 30, 67, 80, 50, 78, 65], ['x4', 99, 70, 35, 72, 90, 55, 86, 70], ['x4', 99, 75, 35, 77, 100, 60, 94, 75], ['x5', 99, 85, 40, 82, 105, 65, 99, 80], ['x5', 99, 95, 40, 87, 110, 70, 99, 85], ['x5', 99, 99, 50, 92, 115, 75, 99, 90], ['x5', 99, 99, 50, 97, 125, 80, 99, 95], ['x6', 99, 99, 55, 99, 125, 80, 99, 99], ['x6', 99, 99, 55, 99, 125, 80, 99, 99], ['x6', 99, 99, 55, 99, 125, 80, 99, 99], ['x6', 99, 99, 55, 99, 125, 80, 99, 99]];
  var ASSN = [null, ['x2', 85, 10, 10, 25, 30, 1, 15, 20], ['x2', 85, 10, 10, 25, 30, 1, 15, 20], ['x2', 85, 10, 10, 25, 30, 1, 15, 20], ['x2', 86, 15, 10, 29, 35, 5, 20, 25], ['x3', 87, 20, 15, 33, 40, 15, 27, 30], ['x3', 88, 25, 15, 37, 45, 20, 33, 35], ['x3', 90, 30, 20, 42, 50, 25, 40, 40], ['x3', 92, 35, 20, 47, 55, 30, 47, 45], ['x4', 94, 42, 25, 52, 60, 35, 55, 50], ['x4', 96, 48, 25, 57, 65, 40, 62, 55], ['x4', 98, 55, 30, 62, 70, 45, 70, 60], ['x4', 99, 65, 30, 67, 80, 50, 78, 65], ['x5', 99, 70, 35, 72, 90, 55, 86, 70], ['x5', 99, 75, 35, 77, 100, 60, 94, 75], ['x5', 99, 85, 40, 82, 105, 65, 99, 80]];
  /* monk: [climb, hide, listen, locks, quiet, traps] */
  var MONKTS = [null, [85, 10, 10, 25, 15, 20], [86, 15, 10, 29, 20, 25], [87, 20, 15, 33, 27, 30], [88, 25, 15, 37, 33, 35], [90, 30, 20, 42, 40, 40], [92, 35, 20, 47, 47, 45], [94, 42, 25, 52, 55, 50], [96, 48, 25, 57, 62, 55], [98, 55, 30, 62, 70, 60], [99, 65, 30, 67, 78, 65], [99, 70, 35, 72, 86, 70], [99, 75, 35, 77, 94, 75], [99, 85, 40, 82, 99, 80], [99, 95, 40, 87, 99, 85], [99, 99, 50, 92, 99, 90], [99, 99, 50, 97, 99, 95], [99, 99, 55, 99, 99, 99]];
  /* Table 1.3.10.4c, order: climb, hide, listen, locks, pockets, quiet, traps, read */
  function dexThief(d) {
    var t = { 9: [0, -10, 0, -10, -15, -20, -15, 0], 10: [0, -5, 0, -5, -10, -15, -10, 0], 11: [0, 0, 0, 0, -5, -10, -5, 0], 12: [0, 0, 0, 0, 0, -5, 0, 0], 16: [0, 0, 0, 5, 0, 0, 0, 0], 17: [0, 5, 0, 10, 5, 5, 5, 0], 18: [0, 10, 0, 15, 10, 10, 10, 0], 19: [0, 15, 0, 20, 15, 15, 15, 0] };
    return t[Math.max(9, Math.min(19, d))] || [0, 0, 0, 0, 0, 0, 0, 0];
  }
  var MONK = {
    ac: [10, 9, 8, 7, 7, 6, 5, 4, 3, 3, 2, 1, 0, -1, -1, -2, -3],
    attacks: ['1', '1', '1', '1, second after a roll of 16+', '1, second after a roll of 16+', '1, second after a roll of 11+', '1, second after a roll of 11+', '1, second after a roll of 11+', '2', '2', '2, third if either roll was 13+', '2, third if either roll was 13+', '2, third if either roll was 13+', '3', '3', '4', '4'],
    dmg: ['1d3', '1d4', '1d6', '1d6', '1d6+1', '1d6+1', '1d6+2', '2d6', '2d6+1', '2d6+1', '2d6+2', '3d6', '3d6+1', '3d6+1', '4d6', '5d6', '6d6'],
    abilities: function (L, a) {
      var S = a.str >= 15, W = a.wis >= 15, C = a.con >= 11, D = a.dex >= 15, out = [];
      var wb = Math.floor(L / 2) - (S ? 0 : 1); if (L >= 2 && wb > 0) out.push('Weapon damage bonus +' + wb);
      if ((W && L >= 3) || L >= 5) out.push('Speak with animals');
      if (L >= 4) { var f = L >= 13 ? 'no damage within 10ft of a wall' : L >= 6 ? 'subtract ' + (D ? 30 : 20) + 'ft within 5ft of a wall' : 'subtract ' + (D ? 20 : 10) + 'ft within 1ft of a wall'; out.push('Controlled fall: ' + f); }
      if (L >= 4) { var ms = [70, 72, 74, 76, 78, 80, 82, 84, 86, 88, 90, 92, 94, 96][L - 4]; out.push('Mind-shield ' + (W ? ms : ms - 20) + '%'); }
      if ((C && L >= 5) || L >= 6) out.push('Immune to disease');
      if (L >= 5) out.push('Control bodily time: unaffected by slow and haste');
      if (L >= 6) out.push('Self-induced catalepsy 1/day, ' + (2 * L) + ' turns');
      if (L >= 7) out.push('Heal self 1/day: 1d4+' + (L - 6) + ' hp');
      if ((W && L >= 8) || L >= 9) out.push('Speak with plants 1/day');
      if (L >= 9) { var mc = [50, 55, 60, 65, 70, 75, 80, 85, 90][L - 9]; out.push('Resist mind control ' + (W ? mc : mc - 10) + '%'); }
      if (L >= 11) out.push(C ? 'Immune to poison' : '+2 to saves vs poison');
      if (L >= 12) out.push('Immune to geas and quest');
      if (L >= 13 && W) out.push('Harmonic touch 1/week');
      if (C) out.push('Successful save vs damage means no damage');
      return out;
    }
  };

  /* Table 1.6.5a (p98) */
  var TURN = { cols: ['1', '2', '3', '4', '5', '6', '7', '8', '9–13', '14–18', '19+'], rows: [
    ['Skeleton', '10 7 4 T T D D D* D* D* D*'], ['Zombie', '13 10 7 T T D D D D* D* D*'], ['Ghoul', '16 13 10 4 T T D D D D* D*'], ['Shadow', '19 16 13 7 4 T T D D D D*'], ['Wight', '20 19 16 10 7 4 T T D D D'], ['Ghast', '— 20 19 13 10 7 4 T T D D'], ['Wraith', '— — 20 16 13 10 7 4 T T D'], ['Mummy', '— — — 19 16 13 10 7 4 T D'], ['Spectre', '— — — 20 19 16 13 10 7 T T'], ['Vampire', '— — — — 20 19 16 13 10 7 4'], ['Ghost', '— — — — — 20 19 16 13 10 7'], ['Lich', '— — — — — — 20 19 16 13 10'], ['Fiend', '— — — — — — — 20 19 16 13']] };
  function turnCol(L) { return L <= 8 ? L - 1 : L <= 13 ? 8 : L <= 18 ? 9 : 10; }

  /* Equipment, Chapter Four (pp73–79). cost in gp, wt in lb */
  var MELEE = [
    ['Axe, battle', '2, or 1 (STR 15+)', '1d8', '1d8', 7, 5, 7], ['Axe, hand', '1', '1d6', '1d4', 5, 1, 4], ['Club', '1', '1d6', '1d3', 3, 0.02, 4], ['Dagger', '1', '1d4', '1d3', 1, 2, 2],
    ['Flail, heavy', '2, or 1 (STR 14+)', '1d6+1', '2d4', 10, 3, 7], ['Flail, light', '1', '1d4+1', '1d4+1', 4, 6, 6], ['Halberd', '2', '1d10', '2d6', 18, 9, 9], ['Javelin', '1', '1d6', '1d4', 2, 0.5, 8],
    ['Lance', '1', '2d4+1', '3d6', 15, 6, 8], ['Mace, heavy', '2, or 1 (STR 13+)', '1d6+1', '1d6', 10, 10, 7], ['Mace, light', '1', '1d4+1', '1d4+1', 5, 4, 6], ['Morning star', '2, or 1 (STR 16+)', '2d4', '1d6+1', 12, 5, 7],
    ['Pick, heavy', '2, or 1 (STR 14+)', '1d6+1', '2d4', 1, 8, 7], ['Pick, light', '1', '1d4+1', '1d4', 4, 5, 5], ['Pole arm', '2', '1d6+1', '1d10', 8, 6, 13], ['Spear', '2 or 1', '1d6', '1d8', 5, 1, 7],
    ['Staff', '2', '1d6', '1d6', 5, 0, 4], ['Sword, bastard/claymore', '2, or 1 (STR 15+)', '2d4', '2d8', 10, 25, 6], ['Sword, broad', '2, or 1 (STR 12+)', '2d4', '1d6+1', 8, 15, 5], ['Sword, long', '1', '1d8', '1d12', 7, 15, 5],
    ['Sword, scimitar/cutlass', '1', '1d8', '1d8', 5, 15, 5], ['Sword, short', '1', '1d6', '1d8', 3, 8, 3], ['Sword, two-handed', '2', '1d10', '3d6', 25, 30, 10], ['Torch', '1', '1d4', '1d4', 1, 0.01, 4],
    ['Trident', '2, or 1 (STR 14+)', '1d6+1', '3d4', 5, 4, 6], ['Warhammer, heavy', '2, or 1 (STR 15+)', '1d6+1', '1d6', 10, 7, 7], ['Warhammer, light', '1', '1d4+1', '1d4', 5, 1, 6]
  ].map(function (r) { return { name: r[0], kind: 'melee', hands: r[1], dmg: r[2], dmgL: r[3], wt: r[4], cost: r[5], speed: r[6] }; });
  /* name, range increment, rate of fire, dmg S/M, dmg L+, wt, cost, use (H hurled / L launched) */
  var MISSILE = [
    ['Bow, long', 70, '2', '1d6', '1d6', 12, 60, 'L'], ['Bow, short', 50, '2', '1d6', '1d6', 8, 15, 'L'], ['Composite bow, long', 60, '2', '1d6', '1d6', 8, 100, 'L'], ['Composite bow, short', 50, '2', '1d6', '1d6', 5, 75, 'L'],
    ['Crossbow, heavy', 80, '1/2', '1d6+1', '1d6+1', 12, 20, 'L'], ['Crossbow, light', 60, '1', '1d4+1', '1d4+1', 4, 12, 'L'], ['Dart', 15, '3', '1d3', '1d2', 0.5, 0.2, 'H'], ['Sling', 35, '1', '1d4+1 (bullet) or 1d4', '1d6+1 or 1d4', 0.5, 0.5, 'L']
  ].map(function (r) { return { name: r[0], kind: 'missile', range: r[1], rof: r[2], dmg: r[3], dmgL: r[4], wt: r[5], cost: r[6], use: r[7] }; });
  /* hurled versions of melee weapons (Table 1.4.2.3d) */
  var THROWN = { 'Axe, hand': [10, '1'], 'Club': [10, '1'], 'Dagger': [10, '2'], 'Javelin': [20, '1'], 'Spear': [15, '1'], 'Warhammer, light': [10, '1'] };
  var AMMO = [['Arrows (dozen)', 4, 2], ['Bolts, heavy crossbow (dozen)', 4, 4], ['Bolts, light crossbow (dozen)', 2, 2], ['Sling bullets (dozen)', 4, 1], ['Sling stones (dozen)', 2, 0]].map(function (r) { return { name: r[0], wt: r[1], cost: r[2], kind: 'gear' }; });
  var ARMOUR = [
    ['Banded', 35, 90, 4, 90], ['Chain mail', 30, 90, 5, 75], ['Elfin mail', 15, 120, 5, null], ['Leather', 15, 120, 8, 5], ['Padded', 10, 90, 8, 4], ['Plate mail', 45, 60, 3, 400],
    ['Ring mail', 35, 90, 7, 30], ['Scale or lamellar', 40, 60, 6, 45], ['Splint', 40, 60, 4, 80], ['Studded leather', 20, 90, 7, 15]
  ].map(function (r) { return { name: r[0], wt: r[1], cap: r[2], ac: r[3], cost: r[4], kind: 'armour' }; });
  var SHIELDS = [['Shield, small', 5, 10, 1], ['Shield, medium', 8, 12, 2], ['Shield, large', 10, 15, 3]].map(function (r) { return { name: r[0], wt: r[1], cost: r[2], vs: r[3], kind: 'shield' }; });
  var GEAR = [
    ['Backpack', 0, 2], ['Bedroll', 5, 0.2], ['Bell', 0, 1], ['Belt', 0, 0.5], ['Blanket, woollen', 2, 0.2], ['Block and tackle', 5, 5], ['Boots, soft', 0, 1], ['Boots, heavy', 0, 2], ['Bottle (wine)', 1, 2], ['Box', 0, 1], ['Caltrops', 2, 1], ['Candle, beeswax', 0, 0.01], ['Canvas (per sq. yd)', 1, 0.1], ['Cauldron and tripod', 15, 2], ['Chain (per 10ft)', 10, 30], ['Chalk, piece', 0, 0.01], ['Chest', 0, 2], ['Cloak', 0, 0.3], ['Crowbar', 5, 2], ['Dice, bone, pair', 0, 0.5],
    ['Firewood (per day)', 3, 0.01], ['Fish hook', 0, 0.1], ['Flask (leather)', 0, 0.03], ['Flint and steel', 0, 1], ['Gloves, kidskin, pair', 0, 3], ['Grappling hook', 4, 1], ['Hammer (tool)', 2, 0.5], ['Holy symbol, silver', 0, 25], ['Holy symbol, pewter', 0, 5], ['Holy symbol, wooden', 0, 0.6], ['Holy water (vial)', 0.5, 25], ['Iron spikes, dozen', 5, 1], ['Ladder (per 10ft)', 20, 0.5], ['Lamp (bronze)', 1, 0.1], ['Lantern, bullseye', 3, 12], ['Lantern, hooded', 2, 7], ['Lock', 0.5, 20], ['Manacles', 2, 15], ['Mirror (small steel)', 0.5, 20],
    ['Mirror (small silver)', 0.5, 45], ['Musical instrument', 1, 5], ['Needle and thread', 0, 0.03], ['Oil, lamp (pint flask)', 1, 0.1], ['Parchment (sheet)', 0, 0.2], ['Piton', 0.5, 0.1], ['Pole (per 10ft)', 8, 0.2], ['Pot, iron', 5, 0.5], ['Pouch, small', 0, 0.2], ['Pouch, large', 0, 0.4], ['Quill (pen)', 0, 0.1], ['Quiver (12 arrows)', 0, 1], ['Quiver (24 arrows)', 0, 2.5], ['Quiver (12 bolts)', 0, 1.2], ['Quiver (24 bolts)', 0, 3], ['Rations, standard (day)', 2, 2], ['Rations, trail (day)', 1, 6],
    ['Robe, linen', 0, 3], ['Rope, hemp (50ft)', 10, 1], ['Rope, silk (50ft)', 5, 10], ['Sack, small', 0, 0.1], ['Sack, large', 0, 0.15], ['Satchel', 0, 1], ['Scrollcase, bone', 0.5, 4], ['Scrollcase, leather', 0.5, 1], ['Shoes, common', 0, 0.5], ['Shovel', 8, 2], ['Signal whistle', 0, 0.8], ['Skillet', 5, 1], ['Soap (per lb)', 1, 0.5], ['Spell book (blank)', 5, 25], ['Tent', 20, 10], ['Thieves’ tools', 1, 30], ['Torch', 1, 0.01], ['Tunic, woollen', 0, 0.3], ['Twine, linen (100ft)', 0.5, 0.08], ['Vellum (sheet)', 0, 0.3], ['Waterskin', 0, 1], ['Whetstone', 0.5, 0.02], ['Wine, pint', 1, 0.5], ['Ale, pint', 1, 0.1], ['Acid flask', 1, 10]
  ].map(function (r) { return { name: r[0], wt: r[1], cost: r[2], kind: 'gear' }; }).concat(AMMO);
  var MOUNTS = [['Horse, cart (draft)', 15], ['Horse, nag', 8], ['Horse, palfrey (riding)', 40], ['Horse, rouncey', 25], ['Horse, war, light', 200], ['Horse, war, medium', 350], ['Horse, war, heavy', 500], ['Mule', 18], ['Pony', 12], ['Saddle and stirrups', 10], ['Reins, bit and bridle', 2]].map(function (r) { return { name: r[0], wt: 0, cost: r[1], kind: 'gear', mount: true }; });
  var OUTFITS = ['Travellers’ clothes: shoes, cloak and hood', 'Foot soldier’s uniform: boots, cloak and hood', 'Linen robe, hat, sandals, satchel with spell book', 'Dark tunic, trousers, soft shoes, cotton gloves, face mask', 'Priestly vestment, ceremonial headgear, shoes'];

  var ALIGNS = ['Lawful Good', 'Neutral Good', 'Chaotic Good', 'Lawful Neutral', 'True Neutral', 'Chaotic Neutral', 'Lawful Evil', 'Neutral Evil', 'Chaotic Evil'];

  /* to-hit needed vs descending AC from the class table (to hit AC 10 = base) */
  function needed(base, ac) { var raw = base + (10 - ac); return raw < 20 ? raw : raw <= 25 ? 20 : raw - 5; }

  return { ABIL: ABIL, ANAME: ANAME, str: str, dex: dex, con: con, intl: intl, wis: wis, cha: cha, STALWART: STALWART, AGECATS: AGECATS, TS: TS, TSNAME: TSNAME, RACES: RACES, RACE_ORDER: RACE_ORDER, CLASSES: CLASSES, CLASS_ORDER: CLASS_ORDER, PRNAME: PRNAME, SAVENAMES: SAVENAMES, band: band, THIEF: THIEF, ASSN: ASSN, MONKTS: MONKTS, dexThief: dexThief, MONK: MONK, TURN: TURN, turnCol: turnCol, MELEE: MELEE, MISSILE: MISSILE, THROWN: THROWN, ARMOUR: ARMOUR, SHIELDS: SHIELDS, GEAR: GEAR, MOUNTS: MOUNTS, OUTFITS: OUTFITS, ALIGNS: ALIGNS, needed: needed };
})();
