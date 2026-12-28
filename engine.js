/* Character engine: derives every number on the sheet from a stored character. */
var E = (function () {
  var A = R.ABIL;
  function d(n) { return 1 + Math.floor(Math.random() * n); }
  function roll(n, s) { var r = []; for (var i = 0; i < n; i++) r.push(d(s)); return r; }
  function sum(a) { return a.reduce(function (x, y) { return x + y; }, 0); }
  function sgn(n) { return n > 0 ? '+' + n : n < 0 ? '−' + Math.abs(n) : '0'; }
  function uid() { return 'c' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }

  function blank(ownerId) {
    return {
      id: uid(), v: 1, ownerId: ownerId || 'local', name: '', player: '', created: Date.now(), updated: Date.now(),
      rules: { method: 'normal', subMin: false, spec: false, ageAdj: false, ac: 'both' },
      pool: [], assign: {}, base: { str: 0, dex: 0, con: 0, int: 0, wis: 0, cha: 0 }, rollCount: 0, manual: false, strEx: 0,
      race: '', classes: [], alignment: '', hp: { log: [], max: 0, cur: 0 },
      age: 0, height: 0, weight: 0, gender: '', deity: '', languages: [], outfit: 0, notes: '', appearance: '',
      money: { pp: 0, gp: 0, ep: 0, sp: 0, cp: 0 }, goldRoll: null, inv: [], armour: '', shield: '', profs: [], spec: '',
      book: [], spellRolls: [], log: [], gmWeapons: []
    };
  }

  function ageCat(ch) {
    var r = R.RACES[ch.race]; if (!r || !ch.age) return -1;
    var c = r.cats, a = ch.age;
    return a < c[0] ? 0 : a < c[1] ? 1 : a < c[2] ? 2 : a < c[3] ? 3 : 4;
  }
  function abilities(ch) {
    var r = R.RACES[ch.race], out = {}, ac = ch.rules.ageAdj ? ageCat(ch) : -1;
    A.forEach(function (k) {
      var v = ch.base[k] || 0; if (!v) { out[k] = 0; return; }
      if (r && r.adj[k]) v += r.adj[k];
      if (ac >= 0) {
        var adj = 0;
        for (var i = 0; i <= ac; i++) adj += R.AGECATS[i][1][k] || 0;
        var nv = v + adj, rg = r.range[k];
        if (k !== 'wis') nv = Math.max(rg[0], Math.min(rg[1], nv)); else nv = Math.max(rg[0], nv);
        if (adj !== 0) v = nv;
      }
      out[k] = v;
    });
    return out;
  }
  function hasEx(ch) { return ch.classes.some(function (c) { return R.CLASSES[c.key].exStr; }); }
  function effStr(ch, a) { if (a.str === 18 && hasEx(ch) && ch.strEx === 100) return { s: 19, ex: 0 }; return { s: a.str, ex: (a.str === 18 && hasEx(ch)) ? ch.strEx : 0 }; }
  function strLabel(ch, a) { var e = effStr(ch, a); if (a.str === 18 && hasEx(ch) && ch.strEx > 0 && ch.strEx < 100) return '18/' + (ch.strEx < 10 ? '0' : '') + ch.strEx; if (a.str === 18 && hasEx(ch) && ch.strEx === 100) return '18/00'; return String(e.s); }

  function limitFor(race, key, a) {
    var r = R.RACES[race]; if (!r) return 20;
    var l = r.limits[key]; if (l === undefined) l = 99; if (typeof l === 'function') l = l(a);
    return Math.min(l, R.CLASSES[key].max);
  }
  function minsFail(key, a) { var m = R.CLASSES[key].min, f = []; Object.keys(m).forEach(function (k) { if ((a[k] || 0) < m[k]) f.push(R.PRNAME[k] + ' ' + m[k]); }); return f; }
  function raceFail(race, a) { var r = R.RACES[race], f = []; A.forEach(function (k) { var v = a[k], g = r.range[k]; if (v && (v < g[0] || v > g[1])) f.push(R.PRNAME[k] + ' ' + g[0] + '–' + g[1]); }); return f; }
  function xpMod(ch, key, a) {
    var c = R.CLASSES[key], fails = minsFail(key, a).length;
    if (fails) return fails === 1 ? -10 : fails === 2 ? -15 : -20;
    if (c.pr.length && c.pr.every(function (k) { return a[k] >= 16; })) return 10;
    return 0;
  }
  function profCount(key, L) { var p = R.CLASSES[key].prof; return p[0] + p[1].filter(function (x) { return x <= L; }).length; }

  function conHp(ch, key, a) { return R.con(a.con, R.CLASSES[key].fighterType).hp; }
  function rollHpDie(ch, key, a) { var c = R.CLASSES[key], v = d(c.die); if (a.con >= 19 && v === 1) v = 2; return v; }
  /* hit points gained by class `key` going from level L-1 to L (L=1 is first level) */
  function hpGain(ch, key, L, a, forced) {
    var c = R.CLASSES[key], n = ch.classes.length || 1;
    var nd = c.dice(L) - (L > 1 ? c.dice(L - 1) : 0), dice = [], cm = conHp(ch, key, a), raw;
    if (nd > 0) { for (var i = 0; i < nd; i++) dice.push(forced ? forced[i] : rollHpDie(ch, key, a)); raw = dice.reduce(function (t, v) { return t + Math.max(1, v + cm); }, 0); }
    else raw = c.fixed;
    var gain = Math.max(1, Math.floor(raw / n));
    return { cls: key, lvl: L, dice: dice, die: c.die, con: nd > 0 ? cm : 0, fixed: nd > 0 ? 0 : c.fixed, gain: gain, split: n };
  }

  function armourAllowed(ch, name) {
    if (!name) return true;
    return ch.classes.some(function (c) { var al = R.CLASSES[c.key].armour; return al === 'any' || al.indexOf(name) >= 0; });
  }
  function shieldAllowed(ch) { return ch.classes.some(function (c) { return R.CLASSES[c.key].shield; }); }
  function weaponAllowed(ch, name) {
    if ((ch.gmWeapons || []).indexOf(name) >= 0) return true;
    return ch.classes.some(function (c) { var w = R.CLASSES[c.key].weapons; return w === 'any' || w.indexOf(name) >= 0; });
  }
  function findItem(name) {
    var all = R.MELEE.concat(R.MISSILE, R.ARMOUR, R.SHIELDS, R.GEAR, R.MOUNTS);
    for (var i = 0; i < all.length; i++) if (all[i].name === name) return all[i];
    return null;
  }
  function purse(m) { return (m.pp || 0) * 5 + (m.gp || 0) + (m.ep || 0) / 2 + (m.sp || 0) / 10 + (m.cp || 0) / 100; }
  function coins(m) { return (m.pp || 0) + (m.gp || 0) + (m.ep || 0) + (m.sp || 0) + (m.cp || 0); }
  function pay(m, cost) {
    var cp = Math.round(cost * 100), small = (m.gp || 0) * 100 + (m.sp || 0) * 10 + (m.cp || 0);
    if (small < cp) { small += (m.pp || 0) * 500 + (m.ep || 0) * 50; m.pp = 0; m.ep = 0; }
    if (small < cp) return false;
    small -= cp; m.gp = Math.floor(small / 100); m.sp = Math.floor((small % 100) / 10); m.cp = small % 10; return true;
  }
  function money(gp) { if (gp >= 1) { var g = Math.round(gp * 100) / 100; return (g % 1 ? g.toFixed(2).replace(/0$/, '') : g) + ' gp'; } if (gp >= 0.1 && Math.round(gp * 100) % 10 === 0) return Math.round(gp * 10) + ' sp'; if (gp <= 0) return 'Free'; return Math.round(gp * 100) + ' cp'; }

  function slotsFor(c, L, a) {
    var C = R.CLASSES[c]; if (!C.slots) return [];
    var s = C.slots(L); if (!s) return [];
    var lists = s.multi || [s];
    return lists.map(function (x) {
      var sl = (x.slots || []).slice();
      if (x.wisBonus) { var b = [[13, 0], [14, 0], [15, 1], [16, 1], [17, 2], [18, 3]]; b.forEach(function (p) { if (a.wis >= p[0] && sl[p[1]]) sl[p[1]] += 1; }); }
      return { list: x.list, slots: sl, casting: s.casting || L, cls: c };
    }).filter(function (x) { return x.slots.some(function (n) { return n > 0; }); });
  }

  function compute(ch) {
    var D = { issues: [], notes: [] }, a = abilities(ch), race = R.RACES[ch.race];
    D.a = a; D.ready = A.every(function (k) { return a[k] > 0; });
    var es = effStr(ch, a); D.strLabel = strLabel(ch, a);
    D.S = R.str(es.s || 3, es.ex); D.Dx = R.dex(a.dex || 3); D.Cn = R.con(a.con || 3, false); D.W = R.wis(a.wis || 3); D.Ch = R.cha(a.cha || 3); D.langMax = race ? race.extra(a) : R.intl(a.int || 3);
    var monk = ch.classes.some(function (c) { return c.key === 'monk'; });
    if (monk) D.S = { hit: 0, dmg: 0, enc: D.S.enc, minor: D.S.minor, major: D.S.major };
    D.monk = monk;

    if (!D.ready) D.issues.push(['abilities', 'Roll or enter all six ability scores.']);
    if (!ch.race) D.issues.push(['ancestry', 'Choose an ancestry.']);
    else if (D.ready) { var rf = raceFail(ch.race, a); if (rf.length) D.issues.push(['ancestry', race.name + ' needs ' + rf.join(', ') + '.']); }
    if (!ch.classes.length) D.issues.push(['class', 'Choose a class.']);
    ch.classes.forEach(function (c) {
      var f = minsFail(c.key, a); if (D.ready && f.length && !ch.rules.subMin) D.issues.push(['class', R.CLASSES[c.key].name + ' needs ' + f.join(', ') + '.']);
    });
    if (D.ready && hasEx(ch) && a.str === 18 && !ch.strEx) D.issues.push(['abilities', 'Roll exceptional strength (d100) for your 18 Strength.']);
    if (!ch.alignment) D.issues.push(['alignment', 'Choose an alignment.']);
    else ch.classes.forEach(function (c) { if (!R.CLASSES[c.key].align(ch.alignment)) D.issues.push(['alignment', R.CLASSES[c.key].name + ': ' + R.CLASSES[c.key].alignText.toLowerCase() + '.']); });
    if (ch.classes.length && !ch.hp.log.length) D.issues.push(['alignment', 'Roll hit points.']);
    if (!ch.name.trim()) D.issues.push(['details', 'Give your character a name.']);
    if (ch.classes.length && !ch.goldRoll) D.issues.push(['equipment', 'Roll starting money.']);

    /* classes, levels */
    D.cls = ch.classes.map(function (c) {
      var C = R.CLASSES[c.key], L = c.level, lim = limitFor(ch.race, c.key, a);
      var next = L < C.xp.length ? C.xp[L] : null;
      return { key: c.key, C: C, L: L, xp: c.xp, next: next, limit: lim, mod: xpMod(ch, c.key, a), canLevel: next !== null && c.xp >= next && L < lim, base: C.th(L) };
    });
    D.classLine = D.cls.map(function (c) { return c.C.name + ' ' + c.L; }).join(' / ');
    D.base = D.cls.length ? Math.min.apply(null, D.cls.map(function (c) { return c.base; })) : 11;
    D.bthb = 10 - D.base;
    D.saves = [0, 1, 2, 3, 4].map(function (i) { return D.cls.length ? Math.min.apply(null, D.cls.map(function (c) { return R.band(c.C.saves, c.L)[i + 1]; })) : 0; });
    D.stalwart = race && race.stalwart ? R.STALWART(a.con) : 0;

    /* hit points */
    D.hpRolled = ch.hp.log.reduce(function (t, e) { return t + e.gain; }, 0);
    D.hpAdj = (ch.hpAdj || []).reduce(function (t, a) { return t + (a.amt || 0); }, 0);
    D.hpMax = Math.max(1, D.hpRolled + D.hpAdj);

    /* armour class */
    var arm = ch.armour ? findItem(ch.armour) : null, sh = ch.shield ? findItem(ch.shield) : null;
    if (monk) { var ml = D.cls.filter(function (c) { return c.key === 'monk'; })[0]; D.ac = R.MONK.ac[ml.L - 1]; }
    else { D.ac = (arm ? arm.ac : 10) + (sh ? -1 : 0) + D.Dx.ac; }
    D.acNoShield = monk ? D.ac : (arm ? arm.ac : 10) + D.Dx.ac;
    D.acRear = monk ? D.ac : (arm ? arm.ac : 10);
    if (arm && !armourAllowed(ch, arm.name)) D.issues.push(['equipment', arm.name + ' is not allowed for your class.']);
    if (sh && !shieldAllowed(ch)) D.issues.push(['equipment', 'Your class cannot use a shield.']);
    if (monk && (arm || sh)) D.issues.push(['equipment', 'Monks cannot wear armour or carry a shield.']);

    /* encumbrance and movement */
    var wt = 0; ch.inv.forEach(function (it) { wt += (it.wt || 0) * (it.qty || 1); });
    D.coinWt = coins(ch.money) / 10; D.load = Math.round((wt + D.coinWt) * 10) / 10;
    var over = D.load - D.S.enc;
    D.encBand = over <= 0 ? 0 : over <= 40 ? 1 : over <= 80 ? 2 : over <= 120 ? 3 : 4;
    var baseMove = race ? race.move : 120;
    if (monk) { var mk = D.cls.filter(function (c) { return c.key === 'monk'; })[0]; baseMove = 150 + 10 * (mk.L - 1); }
    var cap = arm ? arm.cap : 999; D.moveBase = Math.min(baseMove, cap);
    D.move = Math.round(D.moveBase * [1, 0.75, 0.5, 0.25, 0][D.encBand]);
    D.encText = ['Unencumbered', 'Three-quarter movement', 'Half movement', 'Quarter movement', 'Cannot move'][D.encBand];

    /* proficiencies */
    D.profMax = D.cls.length ? Math.max.apply(null, D.cls.map(function (c) { return profCount(c.key, c.L); })) : 0;
    D.nonprof = D.cls.length ? Math.max.apply(null, D.cls.map(function (c) { return c.C.nonprof; })) : 0;
    D.canSpec = ch.rules.spec && D.cls.some(function (c) { return c.C.spec; });
    var specCost = 0; if (D.canSpec && ch.spec) { specCost = /^(Bow|Composite bow|Sling|Dart)/.test(ch.spec) ? 2 : 1; }
    D.profUsed = ch.profs.length + specCost;
    if (D.profUsed > D.profMax && ch.classes.length) D.issues.push(['equipment', 'Too many weapon proficiencies (' + D.profUsed + ' of ' + D.profMax + ').']);
    if (ch.classes.length && D.profUsed < D.profMax) { var np0 = ch.inv.filter(function (it) { return (it.kind === 'melee' || it.kind === 'missile') && it.name !== 'Torch' && ch.profs.indexOf(it.name) < 0 && weaponAllowed(ch, it.name); }).map(function (it) { return it.name; }); if (np0.length) D.issues.push(['equipment', 'Not proficient with ' + np0.join(', ') + ' (' + (D.profMax - D.profUsed) + ' proficiency slot' + (D.profMax - D.profUsed === 1 ? '' : 's') + ' unused).']); }
    ch.profs.forEach(function (p) { if (!weaponAllowed(ch, p)) D.issues.push(['equipment', p + ' is not a weapon your class may use.']); });

    /* attacks */
    var racial = function (w) { var b = 0; if (ch.race === 'elf' && /Bow|bow|Sword, (short|long)/.test(w.name) && !/Crossbow/.test(w.name)) b += 1; if (ch.race === 'halfling' && (/Bow|bow/.test(w.name) && !/Crossbow/.test(w.name) || w.name === 'Sling')) b += 3; return b; };
    D.attacks = [];
    var mlv = monk ? D.cls.filter(function (c) { return c.key === 'monk'; })[0].L : 0;
    var monkWB = monk ? Math.max(0, Math.floor(mlv / 2) - (a.str >= 15 ? 0 : 1)) : 0;
    ch.inv.forEach(function (it) {
      if (it.kind !== 'melee' && it.kind !== 'missile') return;
      var w = findItem(it.name) || it, prof = ch.profs.indexOf(w.name) >= 0 || ch.spec === w.name, sp = D.canSpec && ch.spec === w.name;
      var np = prof ? 0 : D.nonprof, allowed = weaponAllowed(ch, w.name);
      if (w.kind === 'melee') {
        D.attacks.push({ name: w.name, mode: 'Melee', hit: D.S.hit + racial(w) + (sp ? 1 : 0) + np, dmg: w.dmg, dmgL: w.dmgL, dmod: D.S.dmg + (sp ? 2 : 0) + monkWB, speed: w.speed, prof: prof, allowed: allowed, spec: sp });
        if (R.THROWN[w.name]) D.attacks.push({ name: w.name, mode: 'Thrown ' + R.THROWN[w.name][0] + 'ft, ' + R.THROWN[w.name][1] + '/rd', hit: D.Dx.missile + racial(w) + (sp ? 1 : 0) + np, dmg: w.dmg, dmgL: w.dmgL, dmod: D.S.dmg + (sp ? 2 : 0), prof: prof, allowed: allowed, spec: sp });
      } else {
        D.attacks.push({ name: w.name, mode: w.range + 'ft, ' + w.rof + '/rd', hit: D.Dx.missile + racial(w) + (sp ? 1 : 0) + np, dmg: w.dmg, dmgL: w.dmgL, dmod: (w.use === 'H' ? D.S.dmg : 0) + (sp ? 2 : 0), prof: prof, allowed: allowed, spec: sp });
      }
    });
    if (monk) D.attacks.unshift({ name: 'Open hand', mode: R.MONK.attacks[mlv - 1] + ' per round', hit: 0, dmg: R.MONK.dmg[mlv - 1], dmgL: R.MONK.dmg[mlv - 1], dmod: 0, prof: true, allowed: true });
    else D.attacks.push({ name: 'Fist or kick', mode: 'Melee', hit: D.S.hit, dmg: '1d2', dmgL: '1d2', dmod: D.S.dmg, prof: true, allowed: true });

    /* thief skills */
    D.thief = null;
    var tk = D.cls.filter(function (c) { return c.key === 'thief' || c.key === 'assassin' || c.key === 'monk'; });
    if (tk.length) {
      var best = {}, back = null, dx = R.dexThief(a.dex), ra = race ? race.thief : [0, 0, 0, 0, 0, 0, 0, 0], idx = { climb: 1, hide: 2, listen: 3, locks: 4, pockets: 5, read: 6, quiet: 7, traps: 8 };
      tk.forEach(function (c) {
        if (c.key === 'monk') {
          var m = R.MONKTS[Math.min(c.L, 17)], mi = { climb: 0, hide: 1, listen: 2, locks: 3, quiet: 4, traps: 5 };
          Object.keys(mi).forEach(function (k) { var v = m[mi[k]] + dx[R.TS.indexOf(k)]; if (best[k] === undefined || v > best[k]) best[k] = v; });
        } else {
          var t = (c.key === 'thief' ? R.THIEF : R.ASSN)[Math.min(c.L, c.key === 'thief' ? 20 : 15)];
          if (!back || +t[0].slice(1) > +back.slice(1)) back = t[0];
          R.TS.forEach(function (k, i) { var v = t[idx[k]] + dx[i] + ra[i]; if (best[k] === undefined || v > best[k]) best[k] = v; });
        }
      });
      D.thief = { skills: best, backstab: back };
    }

    /* turning */
    var tl = 0; D.cls.forEach(function (c) { if (c.C.turn) tl = Math.max(tl, c.C.turn(c.L)); });
    D.turnLevel = tl;

    /* spells */
    D.slots = []; D.cls.forEach(function (c) { D.slots = D.slots.concat(slotsFor(c.key, c.L, a)); });
    D.bookClasses = D.cls.filter(function (c) { return c.C.book || (c.key === 'ranger' && c.L >= 9); });
    D.bookClasses.forEach(function (c) {
      var list = c.C.book || 'Magic-User', have = ch.book.filter(function (s) { return s.list === list; });
      var need = (c.C.book === 'Illusionist' ? 3 : 4);
      if (c.key === 'ranger') need = 4;
      var firsts = have.filter(function (s) { return s.start; }).length;
      if (firsts < need) D.issues.push(['spells', 'Choose ' + (need - firsts) + ' more starting ' + (list === 'Illusionist' ? 'phantasmal' : 'arcane') + ' spell' + (need - firsts === 1 ? '' : 's') + '.']);
      if (list === 'Magic-User' && !have.some(function (s) { return s.name === 'Read Magic'; }) && firsts >= need) D.issues.push(['spells', 'A magic-user’s book must include read magic.']);
    });

    /* features */
    D.features = [];
    D.cls.forEach(function (c) { c.C.features.forEach(function (f) { if (f[0] <= c.L) D.features.push({ src: c.C.name, lvl: f[0], text: f[1] }); }); });
    if (monk) R.MONK.abilities(mlv, a).forEach(function (t) { D.features.push({ src: 'Monk', lvl: mlv, text: t }); });
    if (race) race.features.forEach(function (t) { D.features.push({ src: race.name, lvl: 0, text: t }); });

    /* languages */
    D.langs = race ? race.langs.slice() : ['Common'];
    if (ch.alignment) D.langs.push(ch.alignment + ' tongue');
    if (ch.classes.some(function (c) { return c.key === 'druid'; })) D.langs.push('Druids’ Cant');
    if (ch.classes.some(function (c) { return c.key === 'thief'; })) D.langs.push('Thieves’ Cant');
    if (ch.languages.length > D.langMax) D.issues.push(['details', 'Too many extra languages (' + ch.languages.length + ' of ' + D.langMax + ').']);
    return D;
  }

  function ageRoll(ch) {
    var r = R.RACES[ch.race]; if (!r || !ch.classes.length) return null;
    var best = null;
    ch.classes.forEach(function (c) { var f = r.age[c.key]; if (f && (!best || f[0] > best[0])) best = f; });
    if (!best) return null;
    var dice = roll(best[1], best[2]); return { total: best[0] + sum(dice), text: best[0] + ' + ' + best[1] + 'd' + best[2] + ' (' + dice.join(', ') + ')' };
  }
  function hwRoll(ch) {
    var r = R.RACES[ch.race]; if (!r) return null;
    var hd = roll(r.height[1], r.height[2]), wd = roll(r.weight[1], r.weight[2]), h = r.height[0] + sum(hd), w = r.weight[0] + sum(wd), v = d(6);
    if (v === 1) { h -= d(4); w -= d(20); } if (v === 6) { h += d(4); w += d(20); }
    return { h: h, w: w };
  }
  function feet(inches) { return inches ? Math.floor(inches / 12) + '′ ' + (inches % 12) + '″' : ''; }

  return { d: d, roll: roll, sum: sum, sgn: sgn, uid: uid, blank: blank, abilities: abilities, compute: compute, hpGain: hpGain, limitFor: limitFor, minsFail: minsFail, raceFail: raceFail, xpMod: xpMod, armourAllowed: armourAllowed, shieldAllowed: shieldAllowed, weaponAllowed: weaponAllowed, findItem: findItem, purse: purse, pay: pay, money: money, ageRoll: ageRoll, hwRoll: hwRoll, feet: feet, ageCat: ageCat, profCount: profCount, hasEx: hasEx, slotsFor: slotsFor };
})();
