{
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var sgn = E.sgn, A = R.ABIL;
  var SPELLS = [], REVERSED = ['Reduce', 'Protection from Good', 'Encrypt Magic', 'Confuse Languages'];
  var STEPS = [['abilities', 'Abilities'], ['ancestry', 'Ancestry'], ['class', 'Class'], ['alignment', 'Alignment & hit points'], ['details', 'Details'], ['equipment', 'Equipment'], ['spells', 'Spells'], ['advance', 'Level up'], ['sheet', 'Character sheet'], ['play', 'Play']];
  var METHODS = { hardest: ['Hardest', '3d6 in order'], difficult: ['Difficult', '3d6, arrange'], normal: ['Normal', '4d6 drop lowest, in order'], flexible: ['Flexible', '4d6 drop lowest, arrange'] };

  var S = { view: 'roster', chars: [], cur: null, step: 'abilities', shop: 'weapons', myId: 'local', mode: 'local', admin: false, names: {}, status: '', confirm: null, spellFilter: '' };
  var Store = {
    db: null, user: null,
    key: 'osric-builder-characters',
    local: function () { try { return JSON.parse(localStorage.getItem(this.key) || '[]'); } catch (e) { return []; } },
    setLocal: function (list) { try { localStorage.setItem(this.key, JSON.stringify(list)); return true; } catch (e) { return false; } },
    list: function () {
      var self = this;
      if (!self.db) return Promise.resolve(self.local());
      return self.db.collection('players').get().then(function (ps) {
        var ids = ps.docs.map(function (p) { return p.id; });
        if (ids.indexOf(S.myId) < 0) ids.push(S.myId);
        return Promise.all(ids.map(function (pid) {
          return self.db.collection('players/' + pid + '/characters').get().then(function (q) {
            return q.docs.map(function (dd) { try { var c = JSON.parse(dd.data().json); c.ownerId = pid; return c; } catch (e) { return null; } }).filter(Boolean);
          }).catch(function () { return []; });
        }));
      }).then(function (lists) { return [].concat.apply([], lists); });
    },
    save: function (ch) {
      ch.updated = Date.now();
      if (!this.db) { var l = this.local().filter(function (c) { return c.id !== ch.id; }); l.push(ch); return this.setLocal(l) ? Promise.resolve() : Promise.reject({ message: 'Browser storage is unavailable' }); }
      var D = E.compute(ch);
      var self = this;
      return self.db.doc('players/' + ch.ownerId).set({ updated: ch.updated }).then(function () {
        return self.db.doc('players/' + ch.ownerId + '/characters/' + ch.id).set({ name: ch.name || 'Unnamed', summary: (R.RACES[ch.race] ? R.RACES[ch.race].name + ' ' : '') + D.classLine, updated: ch.updated, json: JSON.stringify(ch) });
      });
    },
    remove: function (ch) {
      if (!this.db) { this.setLocal(this.local().filter(function (c) { return c.id !== ch.id; })); return Promise.resolve(); }
      return this.db.doc('players/' + ch.ownerId + '/characters/' + ch.id).delete();
    }
  };

  function canEdit(ch) { return !ch || S.mode === 'local' || ch.ownerId === S.myId || S.admin; }
  var saveTimer = null;
  function touch() {
    var ch = S.cur; if (!ch || !canEdit(ch)) return;
    S.status = 'Saving…'; paintStatus();
    clearTimeout(saveTimer);
    saveTimer = setTimeout(function () {
      Store.save(ch).then(function () { S.status = S.mode === 'db' ? 'Saved online' : 'Saved in this browser'; paintStatus(); var i = S.chars.findIndex(function (c) { return c.id === ch.id; }); if (i < 0) S.chars.push(ch); else S.chars[i] = ch; })
        .catch(function (e) { S.status = 'Not saved: ' + (e && e.message || 'error'); paintStatus(); });
    }, 700);
  }
  function paintStatus() { var el = $('#status'); if (el) el.textContent = S.status; }
  function change(fn) { fn(S.cur); touch(); render(); }

  /* ---------- roster ---------- */
  function rosterView() {
    var mine = S.chars.filter(function (c) { return c.ownerId === S.myId || S.mode === 'local'; }), others = S.chars.filter(function (c) { return !(c.ownerId === S.myId || S.mode === 'local'); });
    var card = function (c) {
      var D = E.compute(c), r = R.RACES[c.race];
      var who = S.mode === 'db' && c.ownerId !== S.myId ? '<p class="who">' + esc(S.names[c.ownerId] || 'Another player') + '</p>' : '';
      var conf = S.confirm === c.id ? '<div class="confirm">Delete ' + esc(c.name || 'this character') + ' for good? <button class="btn danger" data-act="del-yes" data-id="' + c.id + '">Delete</button> <button class="btn" data-act="del-no">Keep</button></div>' : '';
      return '<article class="rcard"><button class="rmain" data-act="open" data-id="' + c.id + '"><span class="rname">' + esc(c.name || 'Unnamed character') + '</span><span class="rline">' + esc((r ? r.name + ' ' : '') + (D.classLine || 'No class yet')) + '</span><span class="rstats"><b>AC</b> ' + D.ac + ' [' + (20 - D.ac) + '] <b>HP</b> ' + D.hpMax + (c.alignment ? ' <b>·</b> ' + esc(c.alignment) : '') + '</span></button>' + who +
        '<div class="ract">' + (canEdit(c) ? '<button class="btn sm primary" data-act="play" data-id="' + c.id + '">Play</button>' : '') + '<button class="btn sm" data-act="sheet" data-id="' + c.id + '">Sheet</button><button class="btn sm" data-act="export" data-id="' + c.id + '">Export</button>' + (canEdit(c) ? '<button class="btn sm" data-act="dup" data-id="' + c.id + '">Copy</button><button class="btn sm" data-act="del" data-id="' + c.id + '">Delete</button>' : '') + '</div>' + conf + '</article>';
    };
    var empty = '<div class="empty"><svg viewBox="0 0 120 120" aria-hidden="true"><path d="M60 8 L104 34 L104 86 L60 112 L16 86 L16 34 Z" fill="none" stroke="currentColor" stroke-width="4"/><path d="M60 8 L60 112 M16 34 L104 86 M104 34 L16 86" stroke="currentColor" stroke-width="2" opacity=".45"/><text x="60" y="68" text-anchor="middle" font-size="26" font-weight="800" fill="currentColor">20</text></svg><p>No characters yet. Start one and the builder walks you through the OSRIC steps: abilities, ancestry, class, alignment, hit points, money and gear.</p></div>';
    return '<section class="band roster"><div class="wrap"><div class="rhead"><div><h1>OSRIC Character Builder</h1><p class="lede">Make characters by the OSRIC 3.0 rules, keep them ' + (S.mode === 'db' ? 'online for the whole party' : 'in this browser') + ', level them up and print their sheets.</p></div><div class="rbtns"><button class="btn primary" data-act="new">New character</button><label class="btn">Import file<input type="file" id="imp" accept=".json,application/json" hidden></label></div></div>' +
      '<h2 class="sec">' + (S.mode === 'db' ? 'Your characters' : 'Characters') + '</h2>' + (mine.length ? '<div class="rgrid">' + mine.map(card).join('') + '</div>' : empty) +
      (others.length ? '<h2 class="sec">The rest of the party</h2><div class="rgrid">' + others.map(card).join('') + '</div>' : '') +
      '<p class="foot">' + (S.mode === 'db' ? 'Saved online with this page. Anyone you share it with sees the party; Contributors and up can save their own characters, and Editors can change any.' : 'Saved in this browser only. Use Export to keep a file copy.') + ' Rules from the OSRIC 3.0 Player Guide.</p></div></section>';
  }

  /* ---------- editor ---------- */
  function stepDone(key, D) { return !D.issues.some(function (i) { return i[0] === key; }); }
  function editorView() {
    var ch = S.cur, D = E.compute(ch), ro = !canEdit(ch);
    if (ro && S.step !== 'sheet') S.step = 'sheet';
    var nav = STEPS.map(function (s, i) {
      if (ro && s[0] !== 'sheet') return '';
      var done = stepDone(s[0], D), has = ['advance', 'sheet', 'play'].indexOf(s[0]) >= 0 ? '' : (done ? '<i class="ok">✓</i>' : '<i class="todo"></i>');
      return '<button class="step' + (S.step === s[0] ? ' on' : '') + '" data-act="step" data-step="' + s[0] + '"><span class="num">' + (i + 1) + '</span><span class="lab">' + s[1] + '</span>' + has + '</button>';
    }).join('');
    var body = { abilities: stepAbilities, ancestry: stepAncestry, 'class': stepClass, alignment: stepAlign, details: stepDetails, equipment: stepEquip, spells: stepSpells, advance: stepAdvance, sheet: stepSheet, play: stepPlay }[S.step](ch, D);
    var r = R.RACES[ch.race];
    return '<header class="topbar"><div class="tbin"><button class="btn ghost" data-act="home">← Characters</button><div class="tname"><b>' + esc(ch.name || 'New character') + '</b><span>' + esc((r ? r.name + ' ' : '') + (D.classLine || '')) + '</span></div><span id="status" class="status">' + esc(S.status) + '</span></div></header>' +
      '<div class="ed' + (S.step === 'sheet' || S.step === 'play' ? ' wide' : '') + '"><nav class="steps">' + nav + '</nav><main class="panel">' + (ro ? '<p class="note">This character belongs to another player, so it opens read-only.</p>' : '') + body + '</main>' + (S.step === 'sheet' || S.step === 'play' ? '' : '<aside class="summary">' + summary(ch, D) + '</aside>') + '</div>';
  }
  function summary(ch, D) {
    var ab = A.map(function (k) { return '<div class="sab"><small>' + R.PRNAME[k] + '</small><b>' + (D.a[k] ? (k === 'str' ? esc(D.strLabel) : D.a[k]) : '–') + '</b></div>'; }).join('');
    var iss = D.issues.length ? '<ul class="issues">' + D.issues.map(function (i) { return '<li><button data-act="step" data-step="' + i[0] + '">' + esc(i[1]) + '</button></li>'; }).join('') + '</ul>' : '<p class="allok">Ready to play. Everything checks out against the rules.</p>';
    return '<div class="scard"><div class="sabs">' + ab + '</div><div class="sstats"><div><small>Armour class</small><b>' + D.ac + ' <span>[' + (20 - D.ac) + ']</span></b></div><div><small>Hit points</small><b>' + D.hpMax + '</b></div><div><small>To hit AC 10</small><b>' + D.base + '</b></div><div><small>Move</small><b>' + D.move + 'ft</b></div></div>' +
      '<h3>To do</h3>' + iss + '</div>';
  }
  function head(t, p) { return '<h2 class="ptitle">' + t + '</h2>' + (p ? '<p class="pintro">' + p + '</p>' : ''); }
  function seg(name, opts, cur) { return '<div class="seg">' + opts.map(function (o) { return '<button class="' + (o[0] === cur ? 'on' : '') + '" data-act="' + name + '" data-v="' + o[0] + '">' + o[1] + '</button>'; }).join('') + '</div>'; }

  function stepAbilities(ch, D) {
    var m = ch.rules.method, arrange = m === 'difficult' || m === 'flexible';
    var methodBtns = '<div class="methods">' + Object.keys(METHODS).map(function (k) { return '<button class="mcard' + (k === m ? ' on' : '') + '" data-act="method" data-v="' + k + '"><b>' + METHODS[k][0] + '</b><span>' + METHODS[k][1] + '</span></button>'; }).join('') + '</div>';
    var pool = '';
    if (ch.pool.length && !ch.manual) {
      pool = '<div class="pool">' + ch.pool.map(function (p, i) {
        var used = Object.keys(ch.assign).some(function (k) { return ch.assign[k] === i; });
        var dice = p.dice.map(function (v, j) { return '<span class="die' + (j === p.drop ? ' drop' : '') + '">' + v + '</span>'; }).join('');
        return '<div class="pset' + (used && arrange ? ' used' : '') + '"><div class="dice">' + dice + '</div><b>' + p.total + '</b></div>';
      }).join('') + '</div>';
    }
    var r = R.RACES[ch.race];
    var rows = A.map(function (k) {
      var input;
      if (ch.manual) input = '<input type="number" min="3" max="18" id="ab-' + k + '" data-act="manual" data-k="' + k + '" value="' + (ch.base[k] || '') + '">';
      else if (arrange && ch.pool.length) input = '<select id="ab-' + k + '" data-act="assign" data-k="' + k + '"><option value="">–</option>' + ch.pool.map(function (p, i) { var taken = Object.keys(ch.assign).some(function (kk) { return kk !== k && ch.assign[kk] === i; }); return taken ? '' : '<option value="' + i + '"' + (ch.assign[k] === i ? ' selected' : '') + '>' + p.total + '</option>'; }).join('') + '</select>';
      else input = '<span class="bigv">' + (ch.base[k] || '–') + '</span>';
      var adj = r && r.adj[k] ? '<span class="adj">' + sgn(r.adj[k]) + ' ' + r.name + '</span>' : '';
      var fin = D.a[k] ? (k === 'str' ? D.strLabel : D.a[k]) : '–';
      return '<tr><th>' + R.ANAME[k] + '</th><td>' + input + '</td><td>' + adj + '</td><td class="fin">' + esc(fin) + '</td><td class="eff">' + (D.a[k] ? effects(k, D) : '') + '</td></tr>';
    }).join('');
    var ex = '';
    if (D.a.str === 18 && E.hasEx(ch)) ex = '<div class="callout"><b>Exceptional strength.</b> Your class can roll d100 after an 18 Strength. ' + (ch.strEx ? 'You rolled <b>' + (ch.strEx === 100 ? '00 (Strength 19)' : ch.strEx) + '</b>. ' : '') + '<button class="btn sm" data-act="strex">' + (ch.strEx ? 'Reroll' : 'Roll d100') + '</button> <label class="inl">or enter <input type="number" min="1" max="100" id="strex" data-act="strexin" value="' + (ch.strEx || '') + '"></label></div>';
    return head('Ability scores', 'Your group picks one method and everyone uses it (p13). Ancestry adjustments are applied on the next step and shown here.') + methodBtns +
      '<div class="rowbtns"><button class="btn primary" data-act="rollab">' + (ch.pool.length ? 'Roll again' : 'Roll ability scores') + '</button><label class="chk"><input type="checkbox" data-act="manualtog" ' + (ch.manual ? 'checked' : '') + '> Enter scores rolled at the table</label>' + (ch.rollCount > 1 ? '<span class="muted">Rolled ' + ch.rollCount + ' times</span>' : '') + '</div>' + pool +
      '<div class="scroll"><table class="abt"><thead><tr><th>Ability</th><th>' + (arrange && !ch.manual ? 'Assign' : 'Rolled') + '</th><th>Ancestry</th><th>Score</th><th>What it gives</th></tr></thead><tbody>' + rows + '</tbody></table></div>' + ex;
  }
  function effects(k, D) {
    if (k === 'str') return 'To hit ' + sgn(D.S.hit) + ', damage ' + sgn(D.S.dmg) + ', carry ' + D.S.enc + ' lb, doors ' + D.S.minor + ' on d6, bars ' + D.S.major + '%' + (D.monk ? ' (monks get no STR combat bonus)' : '');
    if (k === 'dex') return 'AC ' + sgn(D.Dx.ac) + ' [' + sgn(-D.Dx.ac) + '], missile ' + sgn(D.Dx.missile) + ', surprise ' + sgn(D.Dx.surprise) + ', agility saves ' + sgn(D.Dx.agility);
    if (k === 'con') { var f = R.con(D.a.con, true); return 'HP ' + sgn(D.Cn.hp) + (f.hp !== D.Cn.hp ? ' (' + sgn(f.hp) + ' fighter types)' : '') + ' per die, resurrection ' + D.Cn.res + '%, system shock ' + D.Cn.sys + '%'; }
    if (k === 'int') return D.langMax + ' extra language' + (D.langMax === 1 ? '' : 's') + (D.a.int >= 19 ? ', immune to 1st-level illusions' : '');
    if (k === 'wis') return 'Mental saves ' + sgn(D.W);
    return 'Henchmen ' + D.Ch.henchmen + ', loyalty ' + sgn(D.Ch.loyalty) + '%, reaction ' + sgn(D.Ch.reaction) + '%';
  }

  function stepAncestry(ch, D) {
    var raw = {}; A.forEach(function (k) { raw[k] = ch.base[k]; });
    var cards = R.RACE_ORDER.map(function (k) {
      var r = R.RACES[k], a = {}; A.forEach(function (x) { a[x] = (ch.base[x] || 0) + (r.adj[x] || 0); });
      var fail = D.ready ? E.raceFail(k, a) : [];
      var adj = Object.keys(r.adj).map(function (x) { return R.PRNAME[x] + ' ' + sgn(r.adj[x]); }).join(', ') || 'No changes';
      var cls = r.classes.map(function (c) { return c.map(function (x) { return R.CLASSES[x].name; }).join('/'); }).join(', ');
      return '<button class="opt' + (ch.race === k ? ' on' : '') + (fail.length ? ' bad' : '') + '" data-act="race" data-v="' + k + '"><span class="oname">' + r.name + '</span><span class="ometa">' + adj + ' · ' + r.size + ' · ' + r.move + 'ft' + (r.infra ? ' · infravision' : '') + '</span>' + (fail.length ? '<span class="owarn">Needs ' + esc(fail.join(', ')) + '</span>' : '') + '<span class="oclasses">' + cls + '</span></button>';
    }).join('');
    var r = R.RACES[ch.race];
    var det = r ? '<div class="detail"><h3>' + r.name + ' features</h3><ul>' + r.features.map(function (f) { return '<li>' + esc(f) + '</li>'; }).join('') + '</ul><p><b>Languages:</b> ' + r.langs.join(', ') + ', alignment tongue.</p></div>' : '';
    return head('Ancestry', 'Scores must be in range after the ancestry adjustment (Table 1.2.0a). You may lower a score to qualify, but not raise one.') + '<div class="opts">' + cards + '</div>' + det;
  }

  function stepClass(ch, D) {
    var r = R.RACES[ch.race];
    if (!r) return head('Class') + '<p class="note">Choose an ancestry first; it decides which classes are open.</p>';
    var cur = ch.classes.map(function (c) { return c.key; }).join('/');
    var cards = r.classes.map(function (combo) {
      var id = combo.join('/'), fails = [], lim = [], pr = [];
      combo.forEach(function (k) { var f = E.minsFail(k, D.a); if (f.length) fails.push(R.CLASSES[k].name + ': ' + f.join(', ')); var L = E.limitFor(ch.race, k, D.a); lim.push(R.CLASSES[k].name + ' ' + (L >= R.CLASSES[k].max && L >= 15 ? (R.CLASSES[k].max < 20 ? R.CLASSES[k].max : 'no limit') : L)); var m = E.xpMod(ch, k, D.a); if (m) pr.push(R.CLASSES[k].name + ' ' + (m > 0 ? '+' : '') + m + '% XP'); });
      var C0 = R.CLASSES[combo[0]], hd = combo.map(function (k) { return 'd' + R.CLASSES[k].die; }).join(' + ');
      var blocked = D.ready && fails.length && !ch.rules.subMin;
      return '<button class="opt' + (cur === id ? ' on' : '') + (blocked ? ' bad' : '') + '" data-act="cls" data-v="' + id + '"><span class="oname">' + combo.map(function (k) { return R.CLASSES[k].name; }).join(' / ') + '</span><span class="ometa">Hit dice ' + hd + ' · ' + combo.map(function (k) { return R.CLASSES[k].alignText; }).join('; ') + '</span>' + (fails.length && D.ready ? '<span class="owarn">' + esc(fails.join('; ')) + '</span>' : '') + (pr.length ? '<span class="ogood">' + esc(pr.join(', ')) + '</span>' : '') + '<span class="oclasses">Level limit: ' + esc(lim.join(', ')) + '</span></button>';
    }).join('');
    var det = '';
    if (ch.classes.length) {
      det = ch.classes.map(function (c) {
        var C = R.CLASSES[c.key];
        return '<div class="detail"><h3>' + C.name + '</h3><dl><dt>Armour</dt><dd>' + (C.armour === 'any' ? 'Any' : C.armour.length ? C.armour.join(', ') : 'None') + (C.shield ? (C.shield === 'wooden' ? '; wooden shield' : '; shields') : '; no shield') + '</dd><dt>Weapons</dt><dd>' + (C.weapons === 'any' ? 'Any' : C.weapons.join(', ')) + '</dd><dt>Proficiencies</dt><dd>' + C.prof[0] + ' (more at ' + C.prof[1].join(', ') + '), non-proficient ' + C.nonprof + '</dd><dt>Prime requisite</dt><dd>' + (C.pr.length ? C.pr.map(function (k) { return R.PRNAME[k]; }).join(' and ') + ' 16+ gives +10% XP' : 'None') + '</dd><dt>Starting money</dt><dd>' + C.gold[0] + 'd' + C.gold[1] + (C.gold[2] > 1 ? ' × ' + C.gold[2] : '') + ' gp</dd></dl><ul>' + C.features.map(function (f) { return '<li><b>' + (f[0] > 1 ? 'Level ' + f[0] : 'Level 1') + '.</b> ' + esc(f[1]) + '</li>'; }).join('') + '</ul></div>';
      }).join('');
    }
    var opt = '<label class="chk"><input type="checkbox" data-act="submin" ' + (ch.rules.subMin ? 'checked' : '') + '> Optional rule: allow classes below their minimum scores with an XP penalty (−10% per score short, max −20%)</label>';
    return head('Class', 'Pick one class' + (ch.race !== 'human' ? ', or a multi-class combination your ancestry allows' : '') + '. Multi-classed characters split XP evenly and use the best attack and save tables.') + opt + '<div class="opts">' + cards + '</div>' + det;
  }

  function stepAlign(ch, D) {
    var grid = R.ALIGNS.map(function (al) {
      var ok = ch.classes.every(function (c) { return R.CLASSES[c.key].align(al); });
      return '<button class="al' + (ch.alignment === al ? ' on' : '') + (ok ? '' : ' bad') + '" data-act="align" data-v="' + al + '">' + al + '</button>';
    }).join('');
    var hp = '';
    if (!ch.classes.length) hp = '<p class="note">Choose a class to roll hit points.</p>';
    else {
      var first = ch.hp.log.filter(function (e) { return e.lvl === 1; });
      var lines = ch.hp.log.map(hpLine).join('');
      hp = '<div class="hpbox"><div class="hpbig"><small>Hit points</small><b>' + D.hpMax + '</b></div><div class="hplog">' + (lines || '<p class="muted">Not rolled yet.</p>') + hpAdjList(ch, false) + '</div></div>' +
        (first.length && ch.hp.log.length > first.length ? '' : '<div class="rowbtns"><button class="btn primary" data-act="rollhp">' + (first.length ? 'Reroll first-level hit points' : 'Roll hit points') + '</button><label class="inl">or set total <input type="number" min="1" id="hpset" data-act="hpset" value=""></label></div>') +
        '<p class="muted">' + ch.classes.map(function (c) { var C = R.CLASSES[c.key]; return C.name + ' rolls ' + C.dice(1) + 'd' + C.die; }).join('; ') + '; Constitution adds ' + sgn(D.Cn.hp) + ' per die' + (ch.classes.length > 1 ? '; the total is divided by ' + ch.classes.length + ' for multi-class' : '') + '.</p>';
    }
    return head('Alignment and hit points') + '<div class="algrid">' + grid + '</div>' + (ch.alignment ? '<p class="muted">You speak the ' + esc(ch.alignment) + ' alignment tongue.</p>' : '') + '<h3 class="sub">Hit points</h3>' + hp;
  }
  function hpLine(e) {
    var C = R.CLASSES[e.cls];
    var how = e.dice && e.dice.length ? e.dice.length + 'd' + e.die + ' (' + e.dice.join(', ') + ')' + (e.con ? ' ' + sgn(e.con) + ' CON each' : '') : e.manual ? 'set by hand' : '+' + e.fixed + ' fixed';
    return '<div class="hpl"><span>' + C.name + ' ' + e.lvl + '</span><span>' + how + (e.split > 1 ? ', ÷' + e.split : '') + '</span><b>+' + e.gain + '</b></div>';
  }

  function stepDetails(ch, D) {
    var r = R.RACES[ch.race], cat = E.ageCat(ch);
    var f = function (id, label, val, type, extra) { return '<label class="fld"><span>' + label + '</span><input id="' + id + '" data-act="field" data-k="' + id + '" type="' + (type || 'text') + '" value="' + esc(val) + '" ' + (extra || '') + '></label>'; };
    var langs = '<div class="langs"><p><b>Known:</b> ' + esc(D.langs.join(', ')) + '</p><p>Extra languages: ' + ch.languages.length + ' of ' + D.langMax + '</p><div class="chips">' + ch.languages.map(function (l, i) { return '<span class="chip">' + esc(l) + ' <button data-act="langdel" data-i="' + i + '" aria-label="Remove">×</button></span>'; }).join('') + '</div>' + (ch.languages.length < D.langMax ? '<form class="inl" data-form="lang"><input id="langnew" placeholder="Add a language" list="langlist"><datalist id="langlist">' + ['Elven', 'Dwarfish', 'Gnomish', 'Halfling', 'Orcish', 'Goblin', 'Hobgoblin', 'Kobold', 'Gnoll', 'Bugbear', 'Ogre', 'Giant', 'Lizard man', 'Dragon'].map(function (l) { return '<option>' + l + '</option>'; }).join('') + '</datalist><button class="btn sm">Add</button></form>' : '') + '</div>';
    return head('Details') + '<div class="fgrid">' + f('name', 'Character name', ch.name) + f('player', 'Player', ch.player) + f('gender', 'Gender', ch.gender) + f('deity', 'Deity or patron', ch.deity) + '</div>' +
      '<h3 class="sub">Age, height and weight</h3><p class="muted">Optional in OSRIC. Rolls use your ancestry' + (ch.classes.length > 1 ? ' and the class with the highest starting age' : '') + '.</p><div class="fgrid">' +
      '<label class="fld"><span>Age</span><span class="inl"><input type="number" id="age" data-act="field" data-k="age" value="' + (ch.age || '') + '"><button class="btn sm" data-act="rollage">Roll</button></span></label>' +
      '<label class="fld"><span>Height (inches)</span><span class="inl"><input type="number" id="height" data-act="field" data-k="height" value="' + (ch.height || '') + '"><button class="btn sm" data-act="rollhw">Roll both</button></span></label>' + f('weight', 'Weight (lb)', ch.weight || '', 'number') + '</div>' +
      (r && ch.age ? '<p class="muted">' + E.feet(ch.height) + ' · ' + (cat >= 0 ? R.AGECATS[cat][0] : '') + ' (' + r.name + ' adulthood at ' + r.cats[0] + ').</p>' : '') +
      '<label class="chk"><input type="checkbox" data-act="ageadj" ' + (ch.rules.ageAdj ? 'checked' : '') + '> Apply age adjustments to ability scores (each age category passed through counts)</label>' +
      '<h3 class="sub">Languages</h3>' + langs +
      '<h3 class="sub">Clothes</h3><div class="outfits">' + R.OUTFITS.map(function (o, i) { return '<label class="chk"><input type="radio" name="outfit" data-act="outfit" data-v="' + i + '" ' + (ch.outfit === i ? 'checked' : '') + '> ' + o + '</label>'; }).join('') + '</div>' +
      '<label class="fld"><span>Appearance and background</span><textarea id="appearance" data-act="field" data-k="appearance" rows="3">' + esc(ch.appearance) + '</textarea></label>' +
      '<label class="fld"><span>Notes</span><textarea id="notes" data-act="field" data-k="notes" rows="3">' + esc(ch.notes) + '</textarea></label>';
  }

  function stepEquip(ch, D) {
    if (!ch.classes.length) return head('Equipment') + '<p class="note">Choose a class first; it sets your starting money and what you can use.</p>';
    var m = ch.money, total = E.purse(m);
    var gold = ch.goldRoll ? '<p class="muted">Rolled ' + esc(ch.goldRoll.text) + '.</p>' : '';
    var money = '<div class="purse">' + ['pp', 'gp', 'ep', 'sp', 'cp'].map(function (k) { return '<label class="coin"><span>' + k + '</span><input type="number" min="0" id="m-' + k + '" data-act="coin" data-k="' + k + '" value="' + (m[k] || 0) + '"></label>'; }).join('') + '<div class="ptotal"><small>Worth</small><b>' + E.money(total) + '</b></div><button class="btn primary" data-act="rollgold">' + (ch.goldRoll ? 'Reroll money' : 'Roll starting money') + '</button></div>' + gold + (canEdit(ch) ? moneyForm(ch) : '');
    var cats = [['weapons', 'Weapons'], ['armour', 'Armour'], ['gear', 'Gear'], ['mounts', 'Mounts']];
    var list = { weapons: R.MELEE.concat(R.MISSILE), armour: R.ARMOUR.filter(function (x) { return x.cost !== null; }).concat(R.SHIELDS), gear: R.GEAR, mounts: R.MOUNTS }[S.shop];
    var rows = list.map(function (it) {
      var ok = it.kind === 'armour' ? E.armourAllowed(ch, it.name) && !D.monk : it.kind === 'shield' ? E.shieldAllowed(ch) && !D.monk : (it.kind === 'melee' || it.kind === 'missile') ? E.weaponAllowed(ch, it.name) : true;
      var info = it.kind === 'melee' ? it.dmg + ' / ' + it.dmgL + ' · ' + it.hands + (it.hands === '1' ? ' hand' : ' hands') : it.kind === 'missile' ? it.dmg + ' · ' + it.range + 'ft · ' + it.rof + '/rd' : it.kind === 'armour' ? 'AC ' + it.ac + ' [' + (20 - it.ac) + '] · max ' + it.cap + 'ft' : it.kind === 'shield' ? 'AC −1 [+1] vs ' + it.vs + ' attack' + (it.vs > 1 ? 's' : '') + ' a round' : '';
      return '<tr class="' + (ok ? '' : 'no') + '"><td><b>' + esc(it.name) + '</b>' + (info ? '<small>' + esc(info) + '</small>' : '') + (ok ? '' : '<small class="warn">Not for your class</small>') + '</td><td class="n">' + (it.wt ? it.wt + ' lb' : '—') + '</td><td class="n">' + E.money(it.cost) + '</td><td class="n"><button class="btn sm" data-act="buy" data-v="' + esc(it.name) + '"' + (E.purse(m) < it.cost ? ' disabled' : '') + '>Buy</button></td></tr>';
    }).join('');
    var inv = ch.inv.length ? ch.inv.map(function (it, i) {
      var eq = it.kind === 'armour' ? '<label class="chk sm"><input type="radio" name="armour" data-act="wear" data-i="' + i + '" ' + (ch.armour === it.name ? 'checked' : '') + '> Worn</label>' : it.kind === 'shield' ? '<label class="chk sm"><input type="checkbox" data-act="wield" data-i="' + i + '" ' + (ch.shield === it.name ? 'checked' : '') + '> Carried</label>' : '';
      return '<tr><td><b>' + esc(it.name) + '</b>' + eq + '</td><td class="n"><span class="qty"><button data-act="qty" data-i="' + i + '" data-d="-1" aria-label="Fewer">−</button>' + it.qty + '<button data-act="qty" data-i="' + i + '" data-d="1" aria-label="More">+</button></span></td><td class="n">' + Math.round(it.wt * it.qty * 10) / 10 + ' lb</td><td class="n"><button class="btn sm" data-act="sell" data-i="' + i + '" title="Remove and refund">Return</button> <button class="btn sm" data-act="drop" data-i="' + i + '" title="Remove without refund">Drop</button></td></tr>';
    }).join('') : '<tr><td colspan="4" class="muted">Nothing yet. Buy from the lists below.</td></tr>';
    var custom = '<form class="inl custom" data-form="custom"><input id="cname" placeholder="Add anything else (found or given)"><input id="cwt" type="number" step="0.1" min="0" placeholder="lb"><button class="btn sm">Add free</button></form>';
    var weaps = (ch.classes.some(function (c) { return R.CLASSES[c.key].weapons === 'any'; }) ? R.MELEE.concat(R.MISSILE).map(function (w) { return w.name; }) : [].concat.apply([], ch.classes.map(function (c) { var w = R.CLASSES[c.key].weapons; return w === 'any' ? [] : w; })).concat(ch.gmWeapons || []).filter(function (v, i, s) { return s.indexOf(v) === i; }));
    var gmw = ch.gmWeapons || [], outside = R.MELEE.concat(R.MISSILE).map(function (w) { return w.name; }).filter(function (n) { return gmw.indexOf(n) < 0 && !E.weaponAllowed(ch, n); });
    var gmBlock = '<h3 class="sub">GM exceptions <span class="muted">weapons your GM lets this character use outside the class list</span></h3><div class="chips">' + gmw.map(function (w, i) { var pr = ch.profs.indexOf(w) >= 0; return '<span class="chip">' + esc(w) + (pr ? ' (GM allowed, proficient)' : ' (GM allowed, not proficient)') + ' <button data-act="gmdel" data-i="' + i + '" aria-label="Remove">×</button></span>' + (!pr && D.profUsed < D.profMax ? ' <button class="btn sm" data-act="gmprof" data-v="' + esc(w) + '">Use a proficiency slot on it</button>' : ''); }).join('') + '</div>' + (outside.length ? '<div class="inl"><select id="gmnew"><option value="">Allow a weapon…</option>' + outside.map(function (w) { return '<option>' + esc(w) + '</option>'; }).join('') + '</select><button class="btn sm" data-act="gmadd">Allow</button></div>' : '');
    var profs = '<div class="chips">' + ch.profs.map(function (p, i) { return '<span class="chip' + (ch.spec === p ? ' spec' : '') + '">' + esc(p) + (ch.spec === p ? ' (specialised)' : '') + ' <button data-act="profdel" data-i="' + i + '" aria-label="Remove">×</button></span>'; }).join('') + '</div>' +
      (D.profUsed < D.profMax ? '<div class="inl"><select id="profnew"><option value="">Add a proficiency…</option>' + weaps.filter(function (w) { return ch.profs.indexOf(w) < 0; }).map(function (w) { return '<option>' + esc(w) + '</option>'; }).join('') + '</select><button class="btn sm" data-act="profadd">Add</button></div>' : '') +
      (ch.classes.some(function (c) { return R.CLASSES[c.key].spec; }) ? '<label class="chk"><input type="checkbox" data-act="spectog" ' + (ch.rules.spec ? 'checked' : '') + '> Optional rule: weapon specialisation (+1 to hit, +2 damage; costs 2 slots, 3 for bows, slings and darts)</label>' + (D.canSpec ? '<label class="inl">Specialised weapon <select id="specsel" data-act="spec"><option value="">None</option>' + ch.profs.map(function (p) { return '<option' + (ch.spec === p ? ' selected' : '') + '>' + esc(p) + '</option>'; }).join('') + '</select></label>' : '') : '');
    var encPct = Math.min(100, Math.round(D.load / Math.max(1, D.S.enc) * 100));
    return head('Money and equipment', 'Coins weigh a tenth of a pound each. Armour caps your movement; carrying more than your Strength allowance slows you further.') + money +
      '<div class="enc"><div class="encbar"><i style="width:' + encPct + '%"></i></div><p><b>' + D.load + ' lb</b> carried of ' + D.S.enc + ' lb allowance · ' + D.encText + ' · move ' + D.move + 'ft</p></div>' +
      '<h3 class="sub">Weapon proficiencies <span class="muted">' + D.profUsed + ' of ' + D.profMax + ' used · non-proficient ' + D.nonprof + ' to hit</span></h3>' + profs +
      gmBlock + '<h3 class="sub">Carried</h3><div class="scroll"><table class="inv"><tbody>' + inv + '</tbody></table></div>' + custom +
      '<h3 class="sub">Buy</h3>' + seg('shop', cats, S.shop) + '<div class="scroll shoplist"><table class="shop"><tbody>' + rows + '</tbody></table></div>';
  }

  function spellInfo(list, name) { return SPELLS.filter(function (z) { return z.cls === list && z.name === name; })[0]; }
  function spellText(z, cls) { var t = z.text && z.text.length ? z.text : [z.excerpt || z.summary]; return t.map(function (p) { return '<p class="' + (cls || 'spfull') + (/^[•\d]/.test(p) ? ' li' : '') + (p.length < 70 && !/[.:;!?)]$/.test(p) ? ' sh' : '') + '">' + esc(p) + '</p>'; }).join(''); }
  function statLine(z) { return [z.range && 'Range ' + z.range, z.duration && 'Duration ' + z.duration, z.area && 'Area ' + z.area, z.cast && 'Casting ' + z.cast, z.save && 'Save ' + z.save, z.comp && z.comp].filter(Boolean).join(' · '); }
  function choicesFor(ch, list, lvl) {
    if (list === 'Cleric' || list === 'Druid') return spellsOf(list, lvl).map(function (z) { return z.name; });
    return ch.book.filter(function (b) { return b.list === list && b.level === lvl; }).map(function (b) { return b.name; });
  }
  function prepKey(list, lvl) { return list + '|' + lvl; }
  function prepView(ch, D, editable) {
    var prep = ch.prepared || {}, out = '';
    D.slots.forEach(function (s) {
      s.slots.forEach(function (n, i) {
        if (!n) return;
        var lvl = i + 1, key = prepKey(s.list, lvl), arr = prep[key] || [], opts = choicesFor(ch, s.list, lvl);
        out += '<div class="prepgrp"><h4>' + esc(s.list === 'Magic-User' ? 'Magic-user' : s.list) + ' level ' + lvl + ' <span class="muted">' + arr.slice(0, n).filter(function (p) { return p && p.n; }).length + ' of ' + n + ' memorised</span></h4>';
        for (var j = 0; j < n; j++) {
          var p = arr[j] || {}, z = p.n ? spellInfo(s.list, p.n) : null;
          out += '<div class="prep' + (p.used ? ' used' : '') + '"><div class="prephead">' +
            (editable ? '<select id="prep-' + esc(key) + '-' + j + '" data-act="prep" data-key="' + esc(key) + '" data-i="' + j + '"><option value="">Empty slot</option>' + opts.map(function (o) { return '<option' + (o === p.n ? ' selected' : '') + '>' + esc(o) + '</option>'; }).join('') + '</select>' : '<b>' + esc(p.n || 'Empty slot') + '</b>') +
            (p.n && editable ? '<label class="chk sm"><input type="checkbox" data-act="cast" data-key="' + esc(key) + '" data-i="' + j + '" ' + (p.used ? 'checked' : '') + '> Cast</label>' : '') + '</div>' +
            (z ? '<div class="spdesc"><p class="spstat">' + esc(statLine(z)) + (z.page ? ' · p' + z.page : '') + '</p><p class="spsum">' + esc(z.summary) + '</p><details class="spmore"><summary>Full description</summary>' + spellText(z) + '</details></div>' : '') + '</div>';
        }
        if (!opts.length) out += '<p class="muted">' + (s.list === 'Cleric' || s.list === 'Druid' ? 'Spell list still loading.' : 'No spells of this level in your book yet.') + '</p>';
        out += '</div>';
      });
    });
    return out;
  }
  function spellsOf(list, lvl) { return SPELLS.filter(function (s) { return s.cls === list && (!lvl || s.level === lvl); }); }
  function stepSpells(ch, D) {
    if (!D.slots.length && !D.bookClasses.length) return head('Spells') + '<p class="note">' + (ch.classes.some(function (c) { return c.key === 'paladin' || c.key === 'ranger'; }) ? 'Your class gains spells at higher level (paladins at 9th, rangers at 8th).' : 'Your class does not cast spells.') + '</p>';
    var out = head('Spells', 'Memorise spells into these slots each day. Clerics and druids may pray for any spell on their list; magic-users and illusionists only from their spell book.');
    if (!SPELLS.length) out += '<p class="note">The spell list could not load, so spell names are typed by hand.</p>';
    out += D.slots.map(function (s) { return '<div class="slots"><b>' + esc(s.list === 'Magic-User' ? 'Magic-user' : s.list) + ' spells' + (s.casting !== D.cls.filter(function (c) { return c.key === s.cls; })[0].L ? ' (casting level ' + s.casting + ')' : '') + '</b>' + s.slots.map(function (n, i) { return n ? '<span class="slot"><small>Level ' + (i + 1) + '</small>' + n + '</span>' : ''; }).join('') + '</div>'; }).join('');
    if (D.slots.length) out += '<div class="todayhead"><h3 class="sub">Spells memorised today</h3>' + (canEdit(ch) ? '<button class="btn sm" data-act="newday">New day: restore all slots</button>' : '') + '</div><p class="muted">Pick a spell for each slot. Tick Cast when you use one; the sheet shows the same list with descriptions.</p>' + prepView(ch, D, canEdit(ch));
    D.bookClasses.forEach(function (c) {
      var list = c.C.book || 'Magic-User', need = list === 'Illusionist' ? 3 : 4, rand = list === 'Illusionist' ? 2 : 2;
      var have = ch.book.filter(function (s) { return s.list === list; }), starts = have.filter(function (s) { return s.start; });
      out += '<div class="book"><h3 class="sub">' + (list === 'Illusionist' ? 'Phantasmal' : 'Arcane') + ' spell book</h3>';
      if (starts.length < need) {
        var rolled = starts.filter(function (s) { return s.rolled; }).length;
        out += '<p>Start with ' + need + ' first-level spells: ' + rand + ' rolled at random, then ' + (need - rand) + ' of your choice' + (list === 'Magic-User' ? '. Read magic must be one of them' : '') + '.</p>';
        if (rolled < rand) out += '<button class="btn primary" data-act="rollspells" data-list="' + list + '">Roll ' + (rand - rolled) + ' random spell' + (rand - rolled > 1 ? 's' : '') + '</button>';
        else out += '<div class="inl"><select id="pickspell"><option value="">Choose a first-level spell…</option>' + spellsOf(list, 1).filter(function (s) { return REVERSED.indexOf(s.name) < 0 && !have.some(function (h) { return h.name === s.name; }); }).map(function (s) { return '<option>' + esc(s.name) + '</option>'; }).join('') + '</select><button class="btn sm" data-act="pickspell" data-list="' + list + '">Add</button></div>';
      }
      out += '<ul class="spl">' + have.sort(function (x, y) { return x.level - y.level || (x.name < y.name ? -1 : 1); }).map(function (s) { var info = SPELLS.filter(function (z) { return z.name === s.name && z.cls === list; })[0]; return '<li><span class="lv">' + s.level + '</span><b>' + esc(s.name) + (s.rolled ? ' <span class="muted" style="font-weight:400">(rolled)</span>' : '') + '</b>' + (info ? '<small>' + esc(info.summary) + '</small>' : '') + (canEdit(ch) ? '<button class="x" data-act="spelldel" data-n="' + esc(s.name) + '" data-list="' + list + '" aria-label="Remove">×</button>' : '') + '</li>'; }).join('') + '</ul>';
      var maxLvl = D.slots.filter(function (s) { return s.list === list; }).map(function (s) { return s.slots.filter(function (n) { return n > 0; }).length; })[0] || 1;
      out += '<details><summary>Add a spell found on a scroll or in another book</summary><div class="inl"><select id="addspell-' + list + '">' + [].concat.apply([], [1, 2, 3, 4, 5, 6, 7, 8, 9].filter(function (l) { return l <= maxLvl; }).map(function (l) { return spellsOf(list, l).filter(function (s) { return !have.some(function (h) { return h.name === s.name; }); }).map(function (s) { return '<option value="' + esc(s.name) + '">' + l + ' · ' + esc(s.name) + '</option>'; }); })).join('') + '</select><button class="btn sm" data-act="addspell" data-list="' + list + '">Add to book</button></div><p class="muted">Understanding a found spell: ' + (D.a.int >= 19 ? 90 : D.a.int >= 18 ? 85 : D.a.int >= 17 ? 75 : D.a.int >= 15 ? 65 : D.a.int >= 13 ? 55 : D.a.int >= 11 ? 45 : 35) + '% (Intelligence ' + D.a.int + '). Copying costs 100 gp per spell level.</p></details></div>';
    });
    var prayLists = D.slots.filter(function (s) { return s.list === 'Cleric' || s.list === 'Druid'; });
    prayLists.forEach(function (s) {
      var lv = s.slots.filter(function (n) { return n > 0; }).length;
      out += '<details class="book"><summary>' + s.list + ' spells you can pray for (levels 1–' + lv + ')</summary><ul class="spl">' + SPELLS.filter(function (z) { return z.cls === s.list && z.level <= lv; }).map(function (z) { return '<li><span class="lv">' + z.level + '</span><b>' + esc(z.name) + '</b><small>' + esc(z.summary) + '</small></li>'; }).join('') + '</ul></details>';
    });
    return out;
  }

  function stepAdvance(ch, D) {
    if (!D.cls.length) return head('Level up') + '<p class="note">Choose a class first.</p>';
    var rows = D.cls.map(function (c, i) {
      var pct = c.next ? Math.min(100, Math.round(((c.xp - (c.C.xp[c.L - 1] || 0)) / (c.next - (c.C.xp[c.L - 1] || 0))) * 100)) : 100;
      var capped = c.L >= c.limit;
      return '<div class="lvrow"><div class="lvbadge"><small>' + c.C.name + '</small><b>' + c.L + '</b></div><div class="lvmid"><div class="xpbar"><i style="width:' + Math.max(0, pct) + '%"></i></div><p>' + c.xp.toLocaleString() + ' XP' + (c.next ? ' · next level at ' + c.next.toLocaleString() : ' · top of the table') + (c.mod ? ' · ' + (c.mod > 0 ? '+' : '') + c.mod + '% XP' : '') + (capped ? ' · ' + (R.RACES[ch.race] ? R.RACES[ch.race].name : '') + ' limit ' + c.limit : '') + '</p></div>' +
        (canEdit(ch) ? '<button class="btn ' + (c.canLevel ? 'primary' : '') + '" data-act="levelup" data-i="' + i + '"' + (c.canLevel ? '' : ' disabled') + '>Level up to ' + (c.L + 1) + '</button>' : '') + '</div>';
    }).join('');
    var logs = ch.log.slice().reverse().map(function (e) { return '<li><b>' + esc(e.title) + '</b> <span class="muted">' + new Date(e.at).toLocaleDateString() + '</span>' + (e.text ? '<br>' + esc(e.text) : '') + '</li>'; }).join('');
    var lastLevel = ch.log.filter(function (e) { return e.type === 'level'; }).pop();
    return head('Level up', 'Add experience after each adventure. Each class needs training to rise: 1d3 weeks and 1,500 gp × current level (p89).') +
      (canEdit(ch) ? '<form class="xpform" data-form="xp"><label class="fld"><span>Experience award</span><input type="number" id="xpadd" min="1" placeholder="e.g. 450"></label><label class="fld"><span>What for (optional)</span><input id="xpwhy" placeholder="Treasure from the Sunless Crypt"></label><label class="chk gmxp"><input type="checkbox" id="gmxpon" ' + (ch.rules.gmXpOn ? 'checked' : '') + '> GM bonus <input type="number" id="gmxppct" min="1" max="100" value="' + (ch.rules.gmXp || 10) + '" style="width:4.5em">%</label><button class="btn primary">Add XP</button></form><p class="muted">' + (D.cls.length > 1 ? 'Split evenly between your classes, fractions dropped. ' : '') + 'Prime requisite bonuses are applied automatically. The GM bonus is optional: tick it when the GM grants it, and it adds to any prime requisite bonus.</p><details class="xpfix"' + ((ch.log[ch.log.length - 1] || {}).type === 'xpset' ? ' open' : '') + '><summary>Set XP directly</summary><p class="muted">Type the exact total for each class, with no bonuses added. Use this to fix a mistake or copy XP from a paper sheet.</p>' + xpEdit(ch, D) + '</details>' : '') +
      rows + (lastLevel && canEdit(ch) ? '<p><button class="btn sm" data-act="undolevel">Undo last level-up (' + esc(lastLevel.title) + ')</button></p>' : '') +
      '<h3 class="sub">History</h3>' + (logs ? '<ul class="hist">' + logs + '</ul>' : '<p class="muted">Nothing yet.</p>');
  }

  /* ---------- sheet ---------- */
  function sheetHTML(ch, D) {
    var r = R.RACES[ch.race], acs = [10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0, -1, -2, -3, -4, -5, -6, -7, -8, -9, -10];
    var abl = A.map(function (k) { return '<div class="shab"><small>' + R.ANAME[k] + '</small><b>' + (D.a[k] ? (k === 'str' ? esc(D.strLabel) : D.a[k]) : '–') + '</b><span>' + (D.a[k] ? esc(effects(k, D)) : '') + '</span></div>'; }).join('');
    var thPart = function (list) { return '<table class="tht"><tr><th>Target AC</th>' + list.map(function (x) { return '<td>' + x + '<br><small>[' + (20 - x) + ']</small></td>'; }).join('') + '</tr><tr><th>d20 needed</th>' + list.map(function (x) { return '<td><b>' + R.needed(D.base, x) + '</b></td>'; }).join('') + '</tr></table>'; };
    var th = thPart(acs.slice(0, 11)) + thPart(acs.slice(11));
    var saves = R.SAVENAMES.map(function (n, i) { return '<tr><td>' + n + '</td><td class="n"><b>' + (D.saves[i] || '–') + '</b></td></tr>'; }).join('');
    var smods = [];
    if (D.stalwart) smods.push(sgn(D.stalwart) + ' vs aimed magic items, poison, spells (Stalwart)');
    if (D.W) smods.push(sgn(D.W) + ' vs mind-affecting magic (Wisdom)');
    if (D.Dx.agility) smods.push(sgn(D.Dx.agility) + ' vs aimed items and area spells (Dexterity)');
    if (ch.classes.some(function (c) { return c.key === 'druid'; })) smods.push('+2 vs fire and lightning (Druid)');
    var atk = D.attacks.map(function (w) { return '<tr' + (w.allowed ? '' : ' class="no"') + '><td><b>' + esc(w.name) + '</b>' + (w.spec ? ' ★' : '') + (w.prof ? '' : ' <small>(non-proficient)</small>') + '<br><small>' + esc(w.mode) + (w.speed ? ' · speed ' + w.speed : '') + '</small></td><td class="n">' + sgn(w.hit) + '</td><td>' + esc(w.dmg) + (w.dmod ? sgn(w.dmod) : '') + '</td><td>' + esc(w.dmgL) + (w.dmod ? sgn(w.dmod) : '') + '</td></tr>'; }).join('');
    var ts = D.thief ? '<section class="shs"><h3>Thief skills</h3><table class="tsk">' + R.TS.filter(function (k) { return D.thief.skills[k] !== undefined; }).map(function (k) { return '<tr><td>' + R.TSNAME[k] + '</td><td class="n"><b>' + Math.max(0, D.thief.skills[k]) + '%</b></td></tr>'; }).join('') + (D.thief.backstab ? '<tr><td>Backstab damage</td><td class="n"><b>' + D.thief.backstab + '</b></td></tr>' : '') + '</table></section>' : '';
    var turn = D.turnLevel ? '<section class="shs"><h3>Turn undead <small>as cleric level ' + D.turnLevel + '</small></h3><table class="tsk">' + R.TURN.rows.map(function (row) { var v = row[1].split(' ')[R.turnCol(D.turnLevel)]; return v === '—' ? '' : '<tr><td>' + row[0] + '</td><td class="n"><b>' + v + '</b></td></tr>'; }).join('') + '</table><p class="tiny">Number: roll d20 that high to turn 2d6. T: turned. D: destroyed (2d6). D*: destroyed (1d6+6).</p></section>' : '';
    var memo = [];
    D.slots.forEach(function (s) { s.slots.forEach(function (n, i) { ((ch.prepared || {})[prepKey(s.list, i + 1)] || []).slice(0, n).forEach(function (p) { if (p && p.n) memo.push({ list: s.list, lvl: i + 1, p: p, z: spellInfo(s.list, p.n) }); }); }); });
    var groups = []; memo.forEach(function (m) { var g = groups.filter(function (x) { return x.list === m.list && x.p.n === m.p.n; })[0]; if (g) g.copies.push(m.p); else groups.push({ list: m.list, lvl: m.lvl, p: m.p, z: m.z, copies: [m.p] }); });
    var memoSec = groups.length ? '<section class="shs shmemo"><h3>Spells memorised</h3><div class="memo">' + groups.map(function (m) { return '<div class="memoi"><p class="memoh">' + m.copies.map(function (c) { return '<span class="cbox">' + (c.used ? '✓' : '') + '</span>'; }).join('') + '<b>' + esc(m.p.n) + '</b> <small>' + esc((m.list === 'Magic-User' ? 'Magic-user' : m.list) + ' ' + m.lvl + (m.copies.length > 1 ? ' · ×' + m.copies.length : '') + (m.z && m.z.page ? ' · p. ' + m.z.page : '')) + '</small></p>' + (m.z ? '<p class="tiny">' + esc(statLine(m.z)) + '</p>' + spellText(m.z, 'mtxt') : '') + '</div>'; }).join('') + '</div></section>' : '';
    var slots = D.slots.length ? '<section class="shs"><h3>Spells per day</h3>' + D.slots.map(function (s) { return '<p><b>' + (s.list === 'Magic-User' ? 'Magic-user' : s.list) + ':</b> ' + s.slots.map(function (n, i) { return n ? 'L' + (i + 1) + '×' + n : ''; }).filter(Boolean).join(', ') + '</p>'; }).join('') + (ch.book.length ? '<p><b>Spell book:</b> ' + ch.book.slice().sort(function (x, y) { return x.level - y.level; }).map(function (s) { return esc(s.name) + ' (' + s.level + ')'; }).join(', ') + '</p>' : '') + '</section>' : '';
    var gear = ch.inv.filter(function (it) { return !it.mk; }).map(function (it) { return esc(it.name) + (it.qty > 1 ? ' ×' + it.qty : '') + (ch.armour === it.name ? ' (worn)' : ''); }).join(', ') || '—';
    var magic = ch.inv.filter(function (it) { return it.mk; });
    var magicSec = magic.length ? '<section class="shs shwide2"><h3>Magic items</h3><ul class="feat">' + magic.map(function (it) { return '<li><b>' + esc(it.name) + (it.qty > 1 ? ' ×' + it.qty : '') + '</b> <small>' + esc(it.mk) + '</small>' + (it.charges !== undefined && it.charges !== null ? ' · ' + it.charges + ' charges' : '') + (it.note ? ': ' + esc(it.note) : '') + '</li>'; }).join('') + '</ul></section>' : '';
    var m = ch.money;
    var lv = D.cls.map(function (c) { return '<span><b>' + c.C.name + ' ' + c.L + '</b> ' + c.xp.toLocaleString() + ' XP' + (c.next ? ' / ' + c.next.toLocaleString() : '') + '</span>'; }).join('');
    return '<div class="sheet"><header class="shh"><div class="shn"><small>Character</small><b>' + esc(ch.name || 'Unnamed') + '</b></div><div><small>Player</small><span>' + esc(ch.player || '—') + '</span></div><div><small>Ancestry</small><span>' + esc(r ? r.name : '—') + '</span></div><div><small>Alignment</small><span>' + esc(ch.alignment || '—') + '</span></div><div class="shlv">' + lv + '</div></header>' +
      '<div class="shgrid"><section class="shs shabs">' + abl + '</section>' +
      '<section class="shs shcore"><div class="big"><small>Armour class</small><b>' + D.ac + '</b><span>[' + (20 - D.ac) + ']</span><small>' + (D.monk ? 'Monk' : 'No shield ' + D.acNoShield + ' · rear ' + D.acRear) + '</small></div><div class="big"><small>Hit points</small><b>' + D.hpMax + '</b><span class="box">Current</span></div><div class="big"><small>Move</small><b>' + D.move + '</b><span>ft</span><small>' + esc(D.encText) + '</small></div><div class="big"><small>Base to-hit bonus</small><b>' + sgn(D.bthb) + '</b><small>ascending AC</small></div></section>' +
      '<section class="shs shwide"><h3>Attack matrix <small>(' + (D.cls.length ? 'best class table' : '') + ')</small></h3><div class="scroll">' + th + '</div></section>' +
      '<section class="shs"><h3>Saving throws</h3><table class="tsk">' + saves + '</table>' + (smods.length ? '<p class="tiny">' + smods.join('; ') + '</p>' : '') + '</section>' +
      '<section class="shs shwide2"><h3>Weapons</h3><table class="wpn"><thead><tr><th>Weapon</th><th>To hit</th><th>Dmg S/M</th><th>Dmg L</th></tr></thead><tbody>' + atk + '</tbody></table><p class="tiny">To-hit adjustments add to your d20 roll. Proficiencies: ' + esc(ch.profs.join(', ') || 'none') + '.' + ((ch.gmWeapons || []).length ? ' GM allowed: ' + esc(ch.gmWeapons.join(', ')) + '.' : '') + '</p></section>' +
      ts + turn + classBox(ch, D) + slots +
      '<section class="shs shwide2"><h3>Abilities and features</h3><ul class="feat">' + D.features.map(function (f) { return '<li><b>' + esc(f.src) + (f.lvl > 1 ? ' ' + f.lvl : '') + ':</b> ' + esc(f.text) + '</li>'; }).join('') + '</ul></section>' +
      '<section class="shs"><h3>Languages</h3><p>' + esc(D.langs.concat(ch.languages).join(', ')) + '</p><h3>Money</h3><p>' + ['pp', 'gp', 'ep', 'sp', 'cp'].map(function (k) { return (m[k] || 0) + ' ' + k; }).join(' · ') + '</p></section>' +
      '<section class="shs shwide2"><h3>Equipment <small>' + D.load + ' lb of ' + D.S.enc + '</small></h3><p>' + gear + '</p></section>' + magicSec +
      '<section class="shs"><h3>Details</h3><p>' + [ch.gender, ch.age ? ch.age + ' years' : '', ch.height ? E.feet(ch.height) : '', ch.weight ? ch.weight + ' lb' : '', ch.deity ? 'Deity: ' + ch.deity : ''].filter(Boolean).map(esc).join(' · ') + '</p>' + (ch.appearance ? '<p>' + esc(ch.appearance) + '</p>' : '') + (ch.notes ? '<p>' + esc(ch.notes) + '</p>' : '') + '</section></div>' +
      '<footer class="shf">OSRIC 3.0 · ' + esc(D.Cn.res) + '% resurrection · ' + esc(D.Cn.sys) + '% system shock · henchmen ' + D.Ch.henchmen + ' · surprise ' + sgn(D.Dx.surprise) + '</footer>' + memoSec + '</div>';
  }
  function classBox(ch, D) {
    var rows = [];
    var row = function (k, v) { rows.push('<tr><td>' + esc(k) + '</td><td class="n"><b>' + esc(v) + '</b></td></tr>'); };
    var ord = function (n) { return n + (n % 10 === 1 && n % 100 !== 11 ? 'st' : n % 10 === 2 && n % 100 !== 12 ? 'nd' : n % 10 === 3 && n % 100 !== 13 ? 'rd' : 'th'); };
    var und = function (i) { var t = [[10, 35, 6], [12, 45, 7], [14, 55, 9], [16, 65, 11], [17, 75, 14], [18, 85, 18], [19, 90, 22]]; for (var j = 0; j < t.length; j++) if (i <= t[j][0]) return t[j]; return t[t.length - 1]; };
    D.cls.forEach(function (c) {
      var L = c.L, k = c.key;
      if (k === 'assassin') { row('Assassinate (on surprise)', (50 + 5 * L) + '% − 5% per 2 HD of target'); row('Disguise seen through', '4% (+2% other ancestry)'); }
      if (k === 'paladin') { row('Lay on hands, once a day', (2 * L) + ' hp'); row('Cure disease (touch)', (L >= 10 ? 3 : L >= 5 ? 2 : 1) + '× per week'); }
      if (k === 'ranger') { row('Tracking outdoors', '90%'); row('Tracking urban or dungeon', '65%'); row('Fell handed vs evil humanoids, giants', '+' + L + ' damage'); row('Surprise', 'you −1, foes +1'); }
      if (k === 'fighter' || k === 'paladin' || k === 'ranger') {
        if (L >= 2) row('Heroic assault (foes that can’t have 8+ hp)', L + ' attacks in segment 1');
        var mac = k === 'ranger' ? (L >= 15 ? '2/1' : L >= 8 ? '3/2' : '1/1') : (L >= 13 ? '2/1' : L >= 7 ? '3/2' : '1/1');
        row('Melee attacks per round', mac);
        if (L >= 8) row('Mighty blow', 'negative to-hit need adds to damage');
      }
      if (k === 'magicuser' || k === 'illusionist' || (k === 'ranger' && L >= 9)) {
        var u = und(D.a.int);
        if (k === 'illusionist' && D.a.int < 15) u = [0, 0, 0];
        row('Understand a new spell (INT ' + D.a.int + ')', u[1] + '%'); row('Max spells understood per level', String(u[2]));
        if (k !== 'ranger') row('Copy a spell', '100 gp and 1 hour per spell level');
        if (k !== 'ranger' && L >= 7) row('Brew a potion', 'half its gp value; 1 day per 50 gp');
      }
      if (k === 'druid') { row('Saves vs fire and lightning', '+2'); if (L >= 7) row('Shapeshift 3/day, heals', L >= 14 ? '7d10' : L >= 12 ? '6d10' : L >= 10 ? '5d10' : L >= 8 ? '4d10' : '3d10'); }
      if ((k === 'cleric' || k === 'druid') && D.a.wis >= 13) row('Bonus spells from WIS ' + D.a.wis, 'included in spells per day');
      if ((k === 'cleric' && L >= 7) || (k === 'druid' && L >= 7)) row('Brew potion of healing / extra healing', '200 gp, 2 days / 400 gp, 4 days');
      if ((k === 'cleric' || k === 'druid' || ((k === 'magicuser' || k === 'illusionist') && L >= 7))) { if (L >= 7) row('Scribe a scroll', '1 day and 50 gp per spell level, 20% fail'); }
      if ((k === 'thief' && L >= 10) || (k === 'assassin' && L >= 12)) row('Read scrolls', 'fails on 1 in d4; 5% backfire');
      if (k === 'thief' || k === 'assassin') row('Pick pockets vs level 4+', '−5% per level over 3');
      var next = c.C.features.filter(function (f) { return f[0] > L; })[0];
      if (next) row('Next at ' + ord(next[0]) + ' level', next[1].split(/[:;(]/)[0]);
    });
    if (D.stalwart) row('Stalwart save bonus (CON ' + D.a.con + ')', '+' + D.stalwart);
    return rows.length ? '<section class="shs"><h3>Class abilities <small>at current level</small></h3><table class="tsk">' + rows.join('') + '</table></section>' : '';
  }
  var COINV = { pp: 5, gp: 1, ep: 0.5, sp: 0.1, cp: 0.01 };
  function moneyForm(ch) {
    var log = (ch.moneyLog || []).slice(-3).reverse();
    return '<form class="earnform" data-form="earn"><label class="fld"><span>Money earned or spent</span><span class="earnrow"><input type="number" id="earnamt" min="1" step="1" placeholder="e.g. 47"><select id="earncoin">' + ['gp', 'pp', 'ep', 'sp', 'cp'].map(function (k) { return '<option>' + k + '</option>'; }).join('') + '</select></span></label><label class="fld"><span>What for (optional)</span><input id="earnwhy" placeholder="Share of the hoard"></label><button class="btn primary" data-v="add">Add to purse</button><button class="btn" data-v="spend">Spend</button></form>' +
      (log.length ? '<ul class="earnlog">' + log.map(function (e) { return '<li>' + esc(e.title) + ' <span class="muted">→ ' + esc(e.after) + '</span></li>'; }).join('') + '</ul>' : '');
  }
  function purseText(m) { return ['pp', 'gp', 'ep', 'sp', 'cp'].filter(function (k) { return m[k]; }).map(function (k) { return m[k] + ' ' + k; }).join(', ') || 'nothing'; }
  function xpEdit(ch, D) {
    if (!canEdit(ch) || !D.cls.length) return '';
    return '<div class="xpedit">' + D.cls.map(function (c, i) { return '<label class="fld"><span>' + c.C.name + ' XP</span><input type="number" min="0" step="1" data-act="xpset" data-i="' + i + '" value="' + c.xp + '"></label>'; }).join('') + '</div>';
  }
  var KINDS = ['Potion', 'Scroll', 'Ring', 'Wand, staff or rod', 'Magic weapon', 'Magic armour', 'Miscellaneous magic', 'Treasure'];
  function playOf(ch) { if (!ch.play) ch.play = { hp: null, notes: '', log: [] }; return ch.play; }
  function hpAdjList(ch, edit) { var a = ch.hpAdj || []; return a.length ? '<ul class="hpadj">' + a.map(function (x, i) { return '<li><b>' + sgn(x.amt) + ' max hp</b> ' + esc(x.why || 'permanent change') + (edit ? ' <button class="x" data-act="hpadjdel" data-i="' + i + '" aria-label="Remove this change" title="Remove">×</button>' : '') + '</li>'; }).join('') + '</ul>' : ''; }
  function curHp(ch, D) { var h = (ch.play || {}).hp; return h === null || h === undefined ? D.hpMax : h; }
  function stepPlay(ch, D) {
    var pl = ch.play || {}, hp = curHp(ch, D), max = D.hpMax, pct = max ? Math.max(0, Math.min(100, hp / max * 100)) : 0;
    var state = hp <= -10 ? ['dead', 'Dead (−10 hp).'] : hp <= 0 ? ['down', 'Unconscious. Loses 1 hp a round from blood loss until someone helps; any other damage kills. Dead at −10 (p99).'] : hp <= max / 4 ? ['low', 'Badly hurt.'] : ['', ''];
    var hpBox = '<section class="pcard phpc ' + state[0] + '"><h3>Hit points</h3><div class="phpn"><b>' + hp + '</b><span>of ' + max + '</span></div><div class="phpbar"><i style="width:' + pct + '%"></i></div>' + (state[1] ? '<p class="pstate">' + state[1] + '</p>' : '') +
      '<div class="phpq"><button class="btn" data-act="hp" data-v="-1">−1</button><button class="btn" data-act="hp" data-v="-5">−5</button><button class="btn" data-act="hp" data-v="1">+1</button><button class="btn" data-act="hp" data-v="5">+5</button></div>' +
      '<div class="phpf"><input type="number" id="hpamt" min="1" placeholder="Amount" aria-label="Amount"><button class="btn primary" data-act="hp" data-v="dmg">Damage</button><button class="btn" data-act="hp" data-v="heal">Heal</button></div>' +
      '<details class="pedit hpadjf"' + ((ch.hpAdj || []).length ? ' open' : '') + '><summary>Permanent change to maximum hit points</summary>' + hpAdjList(ch, true) + '<form class="pitemf" data-form="hpadj"><input type="number" id="hpadjamt" placeholder="+3 or −2" aria-label="Change to maximum hit points" style="width:7em"><input id="hpadjwhy" placeholder="Why (e.g. blessing from the shrine)" aria-label="Reason" style="flex:1 1 160px"><button class="btn sm primary">Add</button></form><p class="tiny">Rolled ' + D.hpRolled + (D.hpAdj ? ' ' + sgn(D.hpAdj) + ' permanent' : '') + ' = ' + D.hpMax + ' max.</p></details>' +
      '<button class="btn ghost sm" data-act="hp" data-v="full"' + (pl.hp === null || pl.hp === undefined ? ' disabled' : '') + '>Back to full</button>' +
      ((pl.log || []).length ? '<ul class="plog">' + pl.log.slice(-4).reverse().map(function (e) { return '<li>' + esc(e.t) + ' <span class="muted">→ ' + e.hp + '</span></li>'; }).join('') + '</ul>' : '') + '</section>';
    var stats = '<section class="pcard pstats"><div><small>AC</small><b>' + D.ac + '</b><span>[' + (20 - D.ac) + ']</span></div><div><small>Move</small><b>' + D.move + '</b><span>ft</span></div><div><small>To-hit bonus</small><b>' + sgn(D.bthb) + '</b></div>' +
      '<table class="tsk">' + R.SAVENAMES.map(function (n, i) { return '<tr><td>' + n + '</td><td class="n"><b>' + (D.saves[i] || '–') + '</b></td></tr>'; }).join('') + '</table>' +
      (D.attacks.length ? '<table class="tsk pwpn">' + D.attacks.map(function (w) { return '<tr><td>' + esc(w.name) + '</td><td class="n">' + sgn(w.hit) + '</td><td>' + esc(w.dmg) + (w.dmod ? sgn(w.dmod) : '') + '</td></tr>'; }).join('') + '</table>' : '') + '</section>';
    var groups = [];
    D.slots.forEach(function (s) { s.slots.forEach(function (n, i) { var key = prepKey(s.list, i + 1); ((ch.prepared || {})[key] || []).slice(0, n).forEach(function (p, j) { if (!p || !p.n) return; var g = groups.filter(function (x) { return x.key === key && x.n === p.n; })[0]; if (!g) groups.push(g = { key: key, list: s.list, lvl: i + 1, n: p.n, z: spellInfo(s.list, p.n), idx: [] }); g.idx.push(j); }); }); });
    var left = 0, total = 0; groups.forEach(function (g) { g.idx.forEach(function (j) { total++; if (!ch.prepared[g.key][j].used) left++; }); });
    var spells = D.slots.length ? '<section class="pcard pspells"><div class="todayhead"><h3>Spells <span class="muted">' + left + ' of ' + total + ' left</span></h3><button class="btn sm" data-act="newday">New day</button></div>' +
      (groups.length ? groups.map(function (g) { var allUsed = g.idx.every(function (j) { return ch.prepared[g.key][j].used; }); return '<div class="pspell' + (allUsed ? ' used' : '') + '"><div class="psh">' + g.idx.map(function (j) { var p = ch.prepared[g.key][j]; return '<label class="pcast" title="Cast"><input type="checkbox" data-act="cast" data-key="' + esc(g.key) + '" data-i="' + j + '"' + (p.used ? ' checked' : '') + '><span></span></label>'; }).join('') + '<b>' + esc(g.n) + '</b> <small>' + esc((g.list === 'Magic-User' ? 'Magic-user' : g.list) + ' ' + g.lvl) + '</small></div>' +
        (g.z ? '<p class="tiny">' + esc(statLine(g.z)) + '</p><p class="psum">' + esc(g.z.summary) + '</p><details class="spmore"><summary>Full description' + (g.z.page ? ' (p. ' + g.z.page + ')' : '') + '</summary>' + spellText(g.z) + '</details>' : '') + '</div>'; }).join('') : '<p class="muted">No spells memorised. Choose them on the <button class="linkbtn" data-act="step" data-step="spells">Spells</button> step.</p>') + '</section>' : '';
    var notes = '<section class="pcard pnotes"><h3>Session notes</h3><textarea id="playnotes" data-act="playnotes" rows="10" placeholder="Names, clues, loot, who owes whom…">' + esc(pl.notes || '') + '</textarea><p class="tiny">Saved as you type.</p></section>';
    var money = '<section class="pcard pmoney"><h3>Money <span class="muted">' + esc(purseText(ch.money)) + '</span></h3>' + moneyForm(ch) + '</section>';
    var items = '<section class="pcard pitems"><h3>Items <span class="muted">' + D.load + ' lb of ' + D.S.enc + ' lb · ' + esc(D.encText) + '</span></h3>' +
      (ch.inv.length ? '<table class="pinv"><tbody>' + ch.inv.map(function (it, i) {
        var tag = ch.armour === it.name ? ' <small>(worn)</small>' : ch.shield === it.name ? ' <small>(carried)</small>' : '';
        var mk = it.mk ? ' <span class="ptag">' + esc(it.mk) + '</span>' : '';
        var chg = it.charges !== undefined && it.charges !== null ? '<div class="pchg">Charges <span class="qty"><button data-act="pchg" data-i="' + i + '" data-d="-1" aria-label="Use a charge">−</button>' + it.charges + '<button data-act="pchg" data-i="' + i + '" data-d="1" aria-label="Add a charge">+</button></span></div>' : '';
        var note = it.note ? '<div class="pnote">' + esc(it.note) + '</div>' : '';
        var edit = '<details class="pedit"><summary>Edit</summary><div class="pedf"><label>Type <select data-act="ikind" data-i="' + i + '">' + [''].concat(KINDS).map(function (k) { return '<option value="' + esc(k) + '"' + ((it.mk || '') === k ? ' selected' : '') + '>' + (k || 'Ordinary gear') + '</option>'; }).join('') + '</select></label><label>Charges <input type="number" min="0" data-act="ichg" data-i="' + i + '" value="' + (it.charges !== undefined && it.charges !== null ? it.charges : '') + '" placeholder="none"></label><label class="wide">Notes <input data-act="inote" data-i="' + i + '" value="' + esc(it.note || '') + '" placeholder="What it does, command word, who identified it…"></label></div></details>';
        return '<tr class="' + (it.mk ? 'magic' : '') + '"><td><b>' + esc(it.name) + '</b>' + mk + tag + note + chg + edit + '</td><td class="n"><span class="qty"><button data-act="pqty" data-i="' + i + '" data-d="-1" aria-label="Use or lose one ' + esc(it.name) + '" title="Use or lose one (no refund)">−</button>' + it.qty + '<button data-act="pqty" data-i="' + i + '" data-d="1" aria-label="Add one ' + esc(it.name) + '" title="Add one (free)">+</button></span></td><td class="n muted">' + Math.round(it.wt * it.qty * 10) / 10 + ' lb</td><td class="n"><button class="btn sm ghost" data-act="drop" data-i="' + i + '" title="Remove without refund">Drop</button></td></tr>';
      }).join('') + '</tbody></table>' : '<p class="muted">Nothing carried yet.</p>') +
      '<form class="pitemf" data-form="pitem"><input id="piname" placeholder="Found something? Name it" aria-label="Item name"><select id="pikind" aria-label="Type"><option value="">Ordinary gear</option>' + KINDS.map(function (k) { return '<option>' + esc(k) + '</option>'; }).join('') + '</select><input id="piqty" type="number" min="1" value="1" aria-label="How many" title="How many"><input id="piwt" type="number" min="0" step="0.1" placeholder="lb each" aria-label="Weight each in pounds"><input id="pichg" type="number" min="0" placeholder="Charges" aria-label="Charges (optional)"><input id="pinote" placeholder="Notes: what it does (optional)" aria-label="Notes"><button class="btn sm primary">Add</button></form><p class="tiny">− uses up or loses one, + adds one, both without changing money. Magic bonuses aren\'t added to your numbers automatically; note them here. To buy at book prices, use the Equipment step.</p></section>';
    var extra = (D.thief ? '<section class="pcard"><h3>Thief skills</h3><table class="tsk">' + R.TS.filter(function (k) { return D.thief.skills[k] !== undefined; }).map(function (k) { return '<tr><td>' + R.TSNAME[k] + '</td><td class="n"><b>' + Math.max(0, D.thief.skills[k]) + '%</b></td></tr>'; }).join('') + '</table></section>' : '');
    var acs = [10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0, -1, -2, -3, -4, -5, -6, -7, -8, -9, -10];
    var thPart = function (list) { return '<table class="tht"><tr><th>Target AC</th>' + list.map(function (x) { return '<td>' + x + '<br><small>[' + (20 - x) + ']</small></td>'; }).join('') + '</tr><tr><th>d20 needed</th>' + list.map(function (x) { return '<td><b>' + R.needed(D.base, x) + '</b></td>'; }).join('') + '</tr></table>'; };
    var matrix = '<section class="pcard pmatrix"><h3>Attack matrix <span class="muted">roll this or higher on d20, before weapon and Strength adjustments</span></h3><div class="scroll">' + thPart(acs.slice(0, 11)) + thPart(acs.slice(11)) + '</div></section>';
    var abil = '<section class="pcard pabil"><h3>Abilities</h3>' + A.map(function (k) { return '<div class="pab"><small>' + R.ANAME[k] + '</small><b>' + (D.a[k] ? (k === 'str' ? esc(D.strLabel) : D.a[k]) : '–') + '</b><span>' + (D.a[k] ? esc(effects(k, D)) : '') + '</span></div>'; }).join('') + '</section>';
    return '<div class="play"><div class="pcol">' + hpBox + abil + stats + extra + '</div><div class="pcol pmain">' + matrix + spells + items + money + notes + '</div></div>';
  }
  function stepSheet(ch, D) {
    return '<div class="sheetbar"><p>The sheet updates as you build. Download it as a page you can print, or save the character as a file.</p><div><button class="btn primary" data-act="dlsheet">Download printable sheet</button> <button class="btn" data-act="print">Print</button> <button class="btn" data-act="export" data-id="' + ch.id + '">Export character file</button></div>' + (canEdit(ch) && D.cls.length ? '<div class="xpbarset"><p>Set experience directly (doesn\'t change level; use Level up for that):</p>' + xpEdit(ch, D) + '</div>' : '') + (canEdit(ch) && ch.classes.length ? '<div class="xpbarset"><p>Purse: <b>' + esc(purseText(ch.money)) + '</b> (worth ' + E.money(E.purse(ch.money)) + ')</p>' + moneyForm(ch) + '</div>' : '') + '</div>' + sheetHTML(ch, D);
  }

  /* ---------- actions ---------- */
  function rollAbilities(ch) {
    var four = ch.rules.method === 'normal' || ch.rules.method === 'flexible';
    ch.pool = A.map(function () { var d = E.roll(four ? 4 : 3, 6), drop = -1; if (four) { var mn = Math.min.apply(null, d); drop = d.indexOf(mn); } return { dice: d, drop: drop, total: E.sum(d) - (drop >= 0 ? d[drop] : 0) }; });
    ch.assign = {}; ch.rollCount = (ch.rollCount || 0) + 1; ch.strEx = 0;
    if (ch.rules.method === 'hardest' || ch.rules.method === 'normal') A.forEach(function (k, i) { ch.assign[k] = i; ch.base[k] = ch.pool[i].total; });
    else A.forEach(function (k) { ch.base[k] = 0; });
  }
  function rollHp(ch) {
    var a = E.abilities(ch);
    ch.hp.log = ch.hp.log.filter(function (e) { return e.lvl !== 1; });
    var first = ch.classes.map(function (c) { return E.hpGain(ch, c.key, 1, a); });
    var n = ch.classes.length, raw = 0;
    if (n > 1) { first.forEach(function (e) { e.gain = 0; }); }
    ch.hp.log = first.concat(ch.hp.log);
    if (n > 1) {
      /* multi-class: total of every class's dice and Constitution, divided by the number of classes */
      first.forEach(function (e) { raw += e.dice.reduce(function (t, v) { return t + Math.max(1, v + e.con); }, 0); });
      var share = Math.max(1, Math.floor(raw / n)), each = Math.floor(share / n), rem = share - each * n;
      first.forEach(function (e, i) { e.gain = each + (i === 0 ? rem : 0); });
    }
  }
  function addItem(ch, it, qty) {
    var ex = ch.inv.filter(function (x) { return x.name === it.name; })[0];
    if (ex && it.kind === 'gear') ex.qty += qty || 1;
    else ch.inv.push({ name: it.name, kind: it.kind, wt: it.wt || 0, cost: it.cost || 0, qty: qty || 1 });
    if (it.kind === 'armour' && !ch.armour && E.armourAllowed(ch, it.name)) ch.armour = it.name;
    if (it.kind === 'shield' && !ch.shield && E.shieldAllowed(ch)) ch.shield = it.name;
  }
  function download(name, text, type) {
    var done = false;
    var fallback = function () { if (done) return; done = true; try { var b = new Blob([text], { type: type }), u = URL.createObjectURL(b), l = document.createElement('a'); l.href = u; l.download = name; document.body.appendChild(l); l.click(); setTimeout(function () { URL.revokeObjectURL(u); l.remove(); }, 1000); } catch (e) { } };
    if (window.claude && window.claude.use) {
      window.claude.use('downloads').then(function (dl) {
        if (!dl) return fallback();
        done = true;
        dl.save({ filename: name, data: text }).catch(function (e) { if (e && e.code !== 'declined' && e.code !== 'cancelled') { done = false; fallback(); } });
      }).catch(fallback);
    } else fallback();
  }
  function slug(s) { return (s || 'character').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'character'; }
  function printable(ch) {
    var css = $('#sheetcss').textContent;
    return '<!doctype html><html><head><meta charset="utf-8"><title>' + esc(ch.name || 'Character') + ' – OSRIC sheet</title><link href="https://fonts.googleapis.com/css2?family=Alegreya+SC:wght@700;800&family=Alegreya+Sans:wght@400;700;800&display=swap" rel="stylesheet"><style>:root{--ink:#16181b;--soft:#5b5f66;--rule:#c9cbd0;--tint:#f3f2ee;--red:#b3261e;--bg:#fff}body{margin:0;padding:24px;background:#fff;color:#16181b;font:13px/1.4 "Alegreya Sans",system-ui,sans-serif}' + css + '@page{size:letter;margin:0.4in}@media print{body{padding:0}}</style></head><body>' + sheetHTML(ch, E.compute(ch)) + '<script>window.addEventListener("load",function(){setTimeout(function(){window.print()},400)})<\/script></body></html>';
  }

  var actions = {
    'new': function () { var c = E.blank(S.myId); S.cur = c; S.step = 'abilities'; S.view = 'edit'; S.status = ''; render(); },
    open: function (el) { S.cur = S.chars.filter(function (c) { return c.id === el.dataset.id; })[0]; S.step = canEdit(S.cur) ? (E.compute(S.cur).issues.length ? E.compute(S.cur).issues[0][0] : 'sheet') : 'sheet'; S.view = 'edit'; S.status = ''; render(); window.scrollTo(0, 0); },
    sheet: function (el) { S.cur = S.chars.filter(function (c) { return c.id === el.dataset.id; })[0]; S.step = 'sheet'; S.view = 'edit'; S.status = ''; render(); window.scrollTo(0, 0); },
    home: function () { S.view = 'roster'; S.cur = null; S.confirm = null; render(); refresh(); },
    step: function (el) { S.step = el.dataset.step; render(); var p = $('.panel'); if (p && window.innerWidth < 900) p.scrollIntoView({ block: 'start' }); },
    dup: function (el) { var c = JSON.parse(JSON.stringify(S.chars.filter(function (x) { return x.id === el.dataset.id; })[0])); c.id = E.uid(); c.ownerId = S.myId; c.name = (c.name || 'Character') + ' (copy)'; c.created = Date.now(); S.chars.push(c); Store.save(c).then(render); render(); },
    del: function (el) { S.confirm = el.dataset.id; render(); },
    'del-no': function () { S.confirm = null; render(); },
    'del-yes': function (el) { var c = S.chars.filter(function (x) { return x.id === el.dataset.id; })[0]; S.chars = S.chars.filter(function (x) { return x !== c; }); S.confirm = null; Store.remove(c).then(refresh); render(); },
    'export': function (el) { var c = S.chars.filter(function (x) { return x.id === el.dataset.id; })[0] || S.cur; download(slug(c.name) + '.osric.json', JSON.stringify(c, null, 2), 'application/json'); },
    method: function (el) { change(function (ch) { ch.rules.method = el.dataset.v; ch.pool = []; ch.assign = {}; if (!ch.manual) A.forEach(function (k) { ch.base[k] = 0; }); }); },
    rollab: function () { change(function (ch) { ch.manual = false; rollAbilities(ch); }); },
    strex: function () { change(function (ch) { ch.strEx = E.d(100); }); },
    race: function (el) { change(function (ch) { if (ch.race !== el.dataset.v) { ch.race = el.dataset.v; var r = R.RACES[ch.race], cur = ch.classes.map(function (c) { return c.key; }).join('/'); if (!r.classes.some(function (c) { return c.join('/') === cur; })) { ch.classes = []; ch.hp.log = []; } } }); },
    cls: function (el) { change(function (ch) { var keys = el.dataset.v.split('/'), cur = ch.classes.map(function (c) { return c.key; }).join('/'); if (cur === el.dataset.v) return; ch.classes = keys.map(function (k) { return { key: k, level: 1, xp: 0 }; }); ch.hp.log = []; ch.goldRoll = null; ch.book = []; ch.spec = ''; ch.log = []; if (!E.hasEx(ch)) ch.strEx = 0; }); },
    align: function (el) { change(function (ch) { ch.alignment = el.dataset.v; }); },
    rollhp: function () { change(rollHp); },
    rollage: function () { change(function (ch) { var r = E.ageRoll(ch); if (r) ch.age = r.total; }); },
    rollhw: function () { change(function (ch) { var r = E.hwRoll(ch); if (r) { ch.height = r.h; ch.weight = r.w; } }); },
    langdel: function (el) { change(function (ch) { ch.languages.splice(+el.dataset.i, 1); }); },
    rollgold: function () {
      change(function (ch) {
        var best = null; ch.classes.forEach(function (c) { var g = R.CLASSES[c.key].gold; if (!best || g[0] * g[1] * g[2] > best[0] * best[1] * best[2]) best = g; });
        var dice = E.roll(best[0], best[1]), gp = E.sum(dice) * best[2];
        var spent = ch.inv.reduce(function (t, it) { return t + it.cost * it.qty; }, 0);
        ch.money = { pp: 0, gp: 0, ep: 0, sp: 0, cp: 0 }; ch.money.gp = gp; E.pay(ch.money, spent);
        ch.goldRoll = { text: best[0] + 'd' + best[1] + (best[2] > 1 ? ' × ' + best[2] : '') + ' (' + dice.join(', ') + ') = ' + gp + ' gp' + (spent ? ', less ' + E.money(spent) + ' already spent' : ''), gp: gp };
      });
    },
    shop: function (el) { S.shop = el.dataset.v; render(); },
    buy: function (el) { change(function (ch) { var it = E.findItem(el.dataset.v); if (it && E.pay(ch.money, it.cost || 0)) addItem(ch, it, 1); }); },
    qty: function (el) { change(function (ch) { var it = ch.inv[+el.dataset.i], dlt = +el.dataset.d; if (dlt > 0) { if (E.pay(ch.money, it.cost)) it.qty++; } else if (it.qty > 1) { it.qty--; ch.money.gp += 0; refund(ch, it.cost); } }); },
    sell: function (el) { change(function (ch) { var it = ch.inv.splice(+el.dataset.i, 1)[0]; refund(ch, it.cost * it.qty); unequip(ch, it); }); },
    pchg: function (el) { change(function (ch) { var it = ch.inv[+el.dataset.i]; if (it && it.charges !== undefined && it.charges !== null) it.charges = Math.max(0, it.charges + (+el.dataset.d)); }); },
    hpadjdel: function (el) { change(function (ch) { var a = (ch.hpAdj || []).splice(+el.dataset.i, 1)[0]; if (a && ch.play && ch.play.hp !== null && ch.play.hp !== undefined) { var D = E.compute(ch); ch.play.hp = Math.min(ch.play.hp, D.hpMax); } }); },
    pqty: function (el) { change(function (ch) { var i = +el.dataset.i, it = ch.inv[i]; if (!it) return; if (+el.dataset.d > 0) it.qty++; else if (it.qty > 1) it.qty--; else { ch.inv.splice(i, 1); unequip(ch, it); } }); },
    drop: function (el) { change(function (ch) { var it = ch.inv.splice(+el.dataset.i, 1)[0]; unequip(ch, it); }); },
    wear: function (el) { change(function (ch) { ch.armour = ch.inv[+el.dataset.i].name; }); },
    wield: function (el) { change(function (ch) { var n = ch.inv[+el.dataset.i].name; ch.shield = ch.shield === n ? '' : n; }); },
    play: function (el) { S.cur = S.chars.filter(function (c) { return c.id === el.dataset.id; })[0]; S.step = canEdit(S.cur) ? 'play' : 'sheet'; S.view = 'edit'; S.status = ''; render(); window.scrollTo(0, 0); },
    hp: function (el) { change(function (ch) { var D = E.compute(ch), pl = playOf(ch), cur = curHp(ch, D), v = el.dataset.v, amt = Math.floor(+($('#hpamt') || {}).value || 0);
      if (v === 'full') pl.hp = null; else { var d = v === 'dmg' ? -amt : v === 'heal' ? amt : +v; if (!d) return; pl.hp = Math.max(-10, Math.min(D.hpMax, cur + d)); if (pl.hp === D.hpMax) pl.hp = null; }
      pl.log = (pl.log || []).concat({ at: Date.now(), t: v === 'full' ? 'Healed to full' : (v === 'dmg' || +v < 0 ? 'Took ' + Math.abs(v === 'dmg' ? amt : +v) + ' damage' : 'Healed ' + (v === 'heal' ? amt : +v)), hp: curHp(ch, D) }).slice(-30); }); },
    newday: function () { change(function (ch) { Object.keys(ch.prepared || {}).forEach(function (k) { (ch.prepared[k] || []).forEach(function (p) { if (p) p.used = false; }); }); }); },
    gmprof: function (el) { change(function (ch) { var w = el.dataset.v; if (ch.profs.indexOf(w) < 0) ch.profs.push(w); }); },
    gmadd: function () { var v = $('#gmnew').value; if (v) change(function (ch) { ch.gmWeapons = (ch.gmWeapons || []).concat([v]); var D0 = E.compute(ch); if (ch.profs.indexOf(v) < 0 && D0.profUsed < D0.profMax) ch.profs.push(v); ch.log.push({ type: 'gm', at: Date.now(), title: 'GM allowed ' + v }); }); },
    gmdel: function (el) { change(function (ch) { var w = ch.gmWeapons.splice(+el.dataset.i, 1)[0]; var i = ch.profs.indexOf(w); if (i >= 0 && !E.weaponAllowed(ch, w)) { ch.profs.splice(i, 1); if (ch.spec === w) ch.spec = ''; } }); },
    profadd: function () { var v = $('#profnew').value; if (v) change(function (ch) { ch.profs.push(v); }); },
    profdel: function (el) { change(function (ch) { var p = ch.profs.splice(+el.dataset.i, 1)[0]; if (ch.spec === p) ch.spec = ''; }); },
    rollspells: function (el) {
      change(function (ch) {
        var list = el.dataset.list, pool = spellsOf(list, 1).filter(function (s) { return REVERSED.indexOf(s.name) < 0 && !ch.book.some(function (b) { return b.name === s.name && b.list === list; }); });
        var already = ch.book.filter(function (b) { return b.list === list && b.rolled; }).length;
        for (var i = already; i < 2 && pool.length; i++) { var p = pool.splice(Math.floor(Math.random() * pool.length), 1)[0]; ch.book.push({ name: p.name, level: 1, list: list, start: true, rolled: true }); }
      });
    },
    pickspell: function (el) { var v = $('#pickspell').value; if (v) change(function (ch) { ch.book.push({ name: v, level: 1, list: el.dataset.list, start: true }); }); },
    addspell: function (el) { var sel = $('#addspell-' + el.dataset.list); var v = sel && sel.value; if (v) change(function (ch) { var s = SPELLS.filter(function (z) { return z.name === v && z.cls === el.dataset.list; })[0]; ch.book.push({ name: v, level: s ? s.level : 1, list: el.dataset.list }); ch.log.push({ type: 'spell', at: Date.now(), title: 'Added ' + v + ' to spell book' }); }); },
    spelldel: function (el) { change(function (ch) { ch.book = ch.book.filter(function (b) { return !(b.name === el.dataset.n && b.list === el.dataset.list); }); }); },
    levelup: function (el) { S.lvlDlg = +el.dataset.i; render(); },
    undolevel: function () {
      change(function (ch) {
        var idx = -1; ch.log.forEach(function (e, i) { if (e.type === 'level') idx = i; }); if (idx < 0) return;
        var e = ch.log.splice(idx, 1)[0], c = ch.classes.filter(function (x) { return x.key === e.cls; })[0];
        if (c) c.level = e.from;
        var hi = -1; ch.hp.log.forEach(function (h, i) { if (h.cls === e.cls && h.lvl === e.from + 1) hi = i; }); if (hi >= 0) ch.hp.log.splice(hi, 1);
        if (e.spell) ch.book = ch.book.filter(function (b) { return !(b.name === e.spell && b.list === e.list); });
      });
    },
    dlsheet: function () { download(slug(S.cur.name) + '-sheet.html', printable(S.cur), 'text/html'); },
    print: function () { try { window.print(); } catch (e) { } },
    lvlcancel: function () { S.lvlDlg = null; render(); },
    lvlconfirm: function () {
      var i = S.lvlDlg, spell = ($('#lvlspell') || {}).value || '', manual = +(($('#lvlhp') || {}).value || 0);
      change(function (ch) {
        var c = ch.classes[i], C = R.CLASSES[c.key], a = E.abilities(ch), g = E.hpGain(ch, c.key, c.level + 1, a);
        if (manual > 0) { g.gain = manual; g.dice = []; g.manual = true; }
        ch.hp.log.push(g);
        var e = { type: 'level', at: Date.now(), cls: c.key, from: c.level, title: C.name + ' ' + (c.level + 1), text: '+' + g.gain + ' hp' + (g.dice.length ? ' (rolled ' + g.dice.join(', ') + ')' : '') };
        if (spell) { var list = C.book || 'Magic-User', s = SPELLS.filter(function (z) { return z.name === spell && z.cls === list; })[0]; ch.book.push({ name: spell, level: s ? s.level : 1, list: list }); e.spell = spell; e.list = list; e.text += '; learned ' + spell; }
        c.level += 1; ch.log.push(e);
      });
      S.lvlDlg = null; render();
    }
  };
  function refund(ch, gp) { var cp = Math.round(gp * 100); ch.money.gp += Math.floor(cp / 100); ch.money.sp += Math.floor((cp % 100) / 10); ch.money.cp += cp % 10; }
  function unequip(ch, it) { if (ch.armour === it.name && !ch.inv.some(function (x) { return x.name === it.name; })) ch.armour = ''; if (ch.shield === it.name && !ch.inv.some(function (x) { return x.name === it.name; })) ch.shield = ''; }

  function levelDialog() {
    if (S.lvlDlg == null || !S.cur) return '';
    var ch = S.cur, c = ch.classes[S.lvlDlg], C = R.CLASSES[c.key], L = c.level + 1, a = E.abilities(ch);
    var nd = C.dice(L) - C.dice(L - 1), cm = R.con(a.con, C.fighterType).hp;
    var gained = C.features.filter(function (f) { return f[0] === L; }).map(function (f) { return '<li>' + esc(f[1]) + '</li>'; }).join('');
    var before = E.compute(ch), after = (function () { var cc = JSON.parse(JSON.stringify(ch)); cc.classes[S.lvlDlg].level = L; return E.compute(cc); })();
    var diff = [];
    if (after.base !== before.base) diff.push('To hit AC 10 improves to ' + after.base);
    var sv = R.SAVENAMES.filter(function (n, i) { return after.saves[i] !== before.saves[i]; }); if (sv.length) diff.push('Better saving throws: ' + sv.join(', ').toLowerCase());
    if (after.profMax > before.profMax) diff.push('One more weapon proficiency');
    if (JSON.stringify(after.slots) !== JSON.stringify(before.slots)) diff.push('New spell slots: ' + after.slots.map(function (s) { return s.slots.join('/'); }).join('; '));
    if (after.thief && before.thief && JSON.stringify(after.thief) !== JSON.stringify(before.thief)) diff.push('Thief skills improve');
    if (after.turnLevel !== before.turnLevel) diff.push('Turn undead as a level ' + after.turnLevel + ' cleric');
    var spell = '';
    if (C.book || (c.key === 'ranger' && L > 9)) {
      var list = C.book || 'Magic-User', sl = E.slotsFor(c.key, L, a).filter(function (s) { return s.list === list; })[0], mx = sl ? sl.slots.filter(function (n) { return n > 0; }).length : 1;
      spell = '<label class="fld"><span>New spell for your book (any level you can now cast)</span><select id="lvlspell"><option value="">Choose later</option>' + SPELLS.filter(function (s) { return s.cls === list && s.level <= mx && !ch.book.some(function (b) { return b.name === s.name; }); }).map(function (s) { return '<option value="' + esc(s.name) + '">' + s.level + ' · ' + esc(s.name) + '</option>'; }).join('') + '</select></label>';
    }
    return '<div class="dlg" role="dialog" aria-modal="true" aria-label="Level up"><div class="dlgin"><h2 class="ptitle">' + C.name + ' level ' + L + '</h2><p>Training takes 1d3 weeks and costs ' + (1500 * c.level).toLocaleString() + ' gp.</p>' +
      '<p><b>Hit points:</b> ' + (nd > 0 ? 'roll ' + nd + 'd' + C.die + (cm ? ' ' + sgn(cm) + ' CON' : '') : '+' + C.fixed + ' fixed (no more hit dice)') + (ch.classes.length > 1 ? ', divided by ' + ch.classes.length : '') + '.</p>' +
      '<label class="fld"><span>Rolled at the table? Enter the hit points gained, or leave blank to roll here</span><input type="number" min="1" id="lvlhp"></label>' + spell +
      (gained || diff.length ? '<ul>' + gained + diff.map(function (t) { return '<li>' + esc(t) + '</li>'; }).join('') + '</ul>' : '') +
      '<div class="rowbtns"><button class="btn primary" data-act="lvlconfirm">Level up</button><button class="btn" data-act="lvlcancel">Cancel</button></div></div></div>';
  }

  function render() {
    var app = $('#app');
    app.innerHTML = (S.view === 'roster' || !S.cur) ? rosterView() : editorView() + levelDialog();
  }

  /* events */
  document.addEventListener('click', function (ev) {
    var el = ev.target.closest('[data-act]'); if (!el) return;
    var a = el.dataset.act;
    if (el.tagName === 'INPUT' || el.tagName === 'SELECT' || el.tagName === 'TEXTAREA') return;
    if (actions[a]) { ev.preventDefault(); actions[a](el); }
  });
  document.addEventListener('change', function (ev) {
    var el = ev.target, a = el.dataset && el.dataset.act; if (!a || !S.cur) { if (el.id === 'imp') importFile(el); return; }
    var ch = S.cur;
    if (a === 'assign') change(function () { var k = el.dataset.k; if (el.value === '') { delete ch.assign[k]; ch.base[k] = 0; } else { ch.assign[k] = +el.value; ch.base[k] = ch.pool[+el.value].total; } ch.strEx = 0; });
    else if (a === 'manual') change(function () { ch.base[el.dataset.k] = Math.max(0, Math.min(18, +el.value || 0)); ch.strEx = 0; });
    else if (a === 'manualtog') change(function () { ch.manual = el.checked; if (ch.manual) ch.pool = []; });
    else if (a === 'strexin') change(function () { ch.strEx = Math.max(0, Math.min(100, +el.value || 0)); });
    else if (a === 'submin') change(function () { ch.rules.subMin = el.checked; });
    else if (a === 'ageadj') change(function () { ch.rules.ageAdj = el.checked; });
    else if (a === 'spectog') change(function () { ch.rules.spec = el.checked; if (!el.checked) ch.spec = ''; });
    else if (a === 'spec') change(function () { ch.spec = el.value; });
    else if (a === 'prep') change(function () { ch.prepared = ch.prepared || {}; var arr = ch.prepared[el.dataset.key] = ch.prepared[el.dataset.key] || []; arr[+el.dataset.i] = el.value ? { n: el.value, used: false } : null; });
    else if (a === 'cast') change(function () { var p = ((ch.prepared || {})[el.dataset.key] || [])[+el.dataset.i]; if (p) p.used = el.checked; });
    else if (a === 'outfit') change(function () { ch.outfit = +el.dataset.v; });
    else if (a === 'wear') actions.wear(el);
    else if (a === 'wield') actions.wield(el);
    else if (a === 'xpset') change(function () { var c = ch.classes[+el.dataset.i]; if (!c) return; var v = Math.max(0, Math.floor(+el.value || 0)); if (v === c.xp) return; ch.log.push({ type: 'xpset', at: Date.now(), title: R.CLASSES[c.key].name + ' XP set to ' + v.toLocaleString(), text: 'Was ' + c.xp.toLocaleString() + '.' }); c.xp = v; });
    else if (a === 'ikind') change(function () { var it = ch.inv[+el.dataset.i]; if (it) { if (el.value) it.mk = el.value; else delete it.mk; } });
    else if (a === 'ichg') change(function () { var it = ch.inv[+el.dataset.i]; if (it) { if (el.value === '') delete it.charges; else it.charges = Math.max(0, Math.floor(+el.value)); } });
    else if (a === 'inote') change(function () { var it = ch.inv[+el.dataset.i]; if (it) { var v = el.value.trim(); if (v) it.note = v; else delete it.note; } });
    else if (a === 'coin') change(function () { ch.money[el.dataset.k] = Math.max(0, Math.floor(+el.value || 0)); });
    else if (a === 'hpset') change(function () { var v = Math.max(1, +el.value || 1); ch.hp.log = ch.hp.log.filter(function (e) { return e.lvl !== 1; }); ch.hp.log.unshift({ cls: ch.classes[0].key, lvl: 1, dice: [], manual: true, gain: v, split: 1 }); ch.classes.slice(1).forEach(function (c) { ch.hp.log.splice(1, 0, { cls: c.key, lvl: 1, dice: [], manual: true, gain: 0, split: 1 }); }); });
    else if (a === 'field') { var k = el.dataset.k; ch[k] = el.type === 'number' ? (+el.value || 0) : el.value; touch(); if (k === 'name' || k === 'age' || k === 'height') render(); }
  });
  document.addEventListener('input', function (ev) { var el = ev.target; if (el.id === 'playnotes' && S.cur) { playOf(S.cur).notes = el.value; touch(); return; } if (el.dataset && el.dataset.act === 'field' && S.cur && el.type !== 'number') { S.cur[el.dataset.k] = el.value; touch(); } });
  document.addEventListener('submit', function (ev) {
    var f = ev.target, k = f.dataset.form; if (!k) return; ev.preventDefault();
    if (k === 'lang') { var v = $('#langnew').value.trim(); if (v) change(function (ch) { ch.languages.push(v); }); }
    if (k === 'hpadj') { var ha = Math.round(+$('#hpadjamt').value.replace('−', '-') || 0), hw = $('#hpadjwhy').value.trim(); if (ha) change(function (ch) { ch.hpAdj = (ch.hpAdj || []).concat({ amt: ha, why: hw, at: Date.now() }); var pl = playOf(ch); if (pl.hp !== null && pl.hp !== undefined) { var D = E.compute(ch); pl.hp = Math.min(D.hpMax, pl.hp + Math.max(0, ha)); if (pl.hp === D.hpMax) pl.hp = null; } }); }
    if (k === 'pitem') { var pn = $('#piname').value.trim(), pq = Math.max(1, Math.floor(+$('#piqty').value || 1)), pw = Math.max(0, +$('#piwt').value || 0), pk = $('#pikind').value, pc = $('#pichg').value === '' ? null : Math.max(0, Math.floor(+$('#pichg').value)), pnote = $('#pinote').value.trim();
      if (pn) change(function (ch) { var ex = !pk && !pnote && pc === null ? ch.inv.filter(function (x) { return !x.mk && x.name.toLowerCase() === pn.toLowerCase(); })[0] : null; if (ex) { ex.qty += pq; return; } var it = { name: pn, kind: 'gear', wt: pw, cost: 0, qty: pq }; if (pk) it.mk = pk; if (pnote) it.note = pnote; if (pc !== null) it.charges = pc; ch.inv.push(it); }); }
    if (k === 'custom') { var n = $('#cname').value.trim(), w = +$('#cwt').value || 0; if (n) change(function (ch) { addItem(ch, { name: n, kind: 'gear', wt: w, cost: 0 }, 1); }); }
    if (k === 'earn') {
      var n = Math.floor(+$('#earnamt').value || 0), coin = $('#earncoin').value, note = $('#earnwhy').value.trim(), spend = ev.submitter && ev.submitter.dataset.v === 'spend';
      if (n <= 0 || !COINV[coin]) return;
      var m2 = JSON.parse(JSON.stringify(S.cur.money));
      if (spend) { if ((m2[coin] || 0) >= n) m2[coin] -= n; else if (!E.pay(m2, n * COINV[coin])) { var ai = $('#earnamt'); ai.setCustomValidity('Not enough money in the purse (worth ' + E.money(E.purse(S.cur.money)) + ').'); ai.reportValidity(); ai.oninput = function () { ai.setCustomValidity(''); }; return; } }
      else m2[coin] = (m2[coin] || 0) + n;
      change(function (ch) { ch.money = m2; ch.moneyLog = (ch.moneyLog || []).concat({ at: Date.now(), title: (spend ? 'Spent ' : 'Added ') + n.toLocaleString() + ' ' + coin + (note ? ': ' + note : ''), after: purseText(m2) }).slice(-50); });
    }
    if (k === 'xp') {
      var amt = Math.floor(+$('#xpadd').value || 0), why = $('#xpwhy').value.trim(); if (amt <= 0) return;
      var gmOn = $('#gmxpon').checked, gmPct = Math.max(0, Math.min(100, Math.floor(+$('#gmxppct').value || 0))), gm = gmOn ? gmPct : 0;
      change(function (ch) {
        ch.rules.gmXpOn = gmOn; if (gmPct) ch.rules.gmXp = gmPct;
        var D = E.compute(ch), n = ch.classes.length, parts = [];
        ch.classes.forEach(function (c, i) { var share = Math.floor(amt / n), mod = D.cls[i].mod + gm, got = Math.floor(share * (100 + mod) / 100); var cap = R.CLASSES[c.key].xp; if (c.key === 'assassin') got = Math.min(got, Math.max(0, 1500000 - c.xp)); c.xp += got; parts.push(R.CLASSES[c.key].name + ' +' + got.toLocaleString()); });
        ch.log.push({ type: 'xp', at: Date.now(), title: amt.toLocaleString() + ' XP' + (why ? ': ' + why : ''), text: parts.join(', ') + (gm ? ' (includes GM bonus ' + gm + '%)' : '') });
      });
    }
  });
  function importFile(el) {
    var f = el.files && el.files[0]; if (!f) return;
    var rd = new FileReader();
    rd.onload = function () {
      try { var c = JSON.parse(rd.result); if (!c || !c.base || !c.classes) throw new Error('bad'); var b = E.blank(S.myId); Object.keys(b).forEach(function (k) { if (c[k] === undefined) c[k] = b[k]; }); c.id = E.uid(); c.ownerId = S.myId; S.chars.push(c); Store.save(c).then(function () { S.status = ''; render(); }); render(); }
      catch (e) { S.status = 'That file is not an OSRIC character.'; render(); var el2 = $('.lede'); if (el2) el2.textContent = 'That file is not a character exported from this builder.'; }
    };
    rd.readAsText(f);
  }
  document.addEventListener('keydown', function (ev) { if (ev.key === 'Escape' && S.lvlDlg != null) { S.lvlDlg = null; render(); } });

  function refresh() { return Store.list().then(function (l) { S.chars = l.sort(function (x, y) { return (y.updated || 0) - (x.updated || 0); }); if (S.view === 'roster') render(); resolveNames(); }).catch(function () { }); }
  function resolveNames() {
    if (!Store.user) return;
    var ids = S.chars.map(function (c) { return c.ownerId; }).filter(function (v, i, s) { return v !== S.myId && s.indexOf(v) === i; });
    if (!ids.length) return;
    Store.user.profiles(ids).then(function (ps) { ids.forEach(function (id) { if (ps[id] && ps[id].name) S.names[id] = ps[id].name; }); if (S.view === 'roster') render(); }).catch(function () { });
  }

  fetch('spells.json').then(function (r) { return r.json(); }).then(function (d) { SPELLS = d; if (S.view === 'edit') render(); }).catch(function () { });
  render();
  refresh();
  if (window.claude && window.claude.use) {
    Promise.all([window.claude.use('db'), window.claude.use('user')]).then(function (res) {
      var db = res[0], user = res[1];
      if (!db || !user) return;
      return user.id().then(function (id) {
        if (!id) return;
        Store.db = db; Store.user = user; S.myId = id; S.mode = 'db';
        return Promise.resolve(user.canEdit ? user.canEdit() : false).then(function (ce) { S.admin = !!ce; });
      }).then(function () {
        var loc = Store.local();
        return refresh().then(function () {
          /* bring along anything saved in this browser before online storage was available */
          loc.forEach(function (c) { if (c.ownerId === 'local' && !S.chars.some(function (x) { return x.id === c.id; })) { c.ownerId = S.myId; Store.save(c); S.chars.push(c); } });
          if (loc.length) Store.setLocal([]);
          render();
        });
      });
    }).catch(function () { });
  }
}
