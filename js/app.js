/*
 * 앱 동작입니다. 내용은 data/climate.js, 설정은 js/config.js에서 바꿉니다.
 */
(function () {
  'use strict';

  var CFG = window.APP_CONFIG;
  var DATA = window.APP_DATA;
  var ART = window.APP_ART;

  var STEPS = [
    { key: 'start', label: '시작' },
    { key: 'open', label: '생각 열기' },
    { key: 'compare', label: '① 비교' },
    { key: 'city', label: '② 도시' },
    { key: 'link', label: '③ 잇기' },
    { key: 'think', label: '④ 생각' },
    { key: 'sim', label: '⑤ 만들기' },
    { key: 'habit', label: '⑥ 습관' },
    { key: 'finish', label: '마무리' }
  ];

  /* ---------- 저장 ---------- */

  function freshSim() { return { phase: 1, tiles: freshTiles(), tool: 'apt', snaps: [] }; }
  function freshTiles() {
    var t = [];
    for (var i = 0; i < 20; i++) t.push('forest');
    t[7] = 'apt'; t[12] = 'road';
    return t;
  }
  function freshState() {
    return {
      student: { num: '', name: '' },
      step: 0,
      maxStep: 0,
      open: { guess: null },
      compare: { found: {}, hint: false, q: {} },
      city: { at: 0, res: {} },
      link: { pool: shuffle(DATA.chain.map(function (c) { return c.id; })), slots: [null, null, null, null, null], locked: {}, tries: 0, done: false, first: false, ox: {} },
      think: { act: null, effect: '', reason: '', after: '' },
      sim: freshSim(),
      simDone: null,
      simQ: {},
      habit: { did: {}, shown: false, promise: '' },
      learned: '',
      guess2: null
    };
  }

  var preview = /[?&]preview/.test(location.search);
  var state = load();

  function load() {
    try {
      var raw = localStorage.getItem(CFG.storageKey);
      if (raw) {
        var s = JSON.parse(raw);
        var base = freshState();
        Object.keys(base).forEach(function (k) { if (s[k] === undefined) s[k] = base[k]; });
        return s;
      }
    } catch (e) { /* 저장소를 못 써도 앱은 동작한다 */ }
    return freshState();
  }

  function save() {
    try { localStorage.setItem(CFG.storageKey, JSON.stringify(state)); } catch (e) { /* 무시 */ }
  }

  /* ---------- 도움 함수 ---------- */

  function $(sel, root) { return (root || document).querySelector(sel); }
  function $all(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function ieyo(word) {
    var c = String(word).charCodeAt(String(word).length - 1);
    return (c >= 0xAC00 && c <= 0xD7A3 && (c - 0xAC00) % 28 !== 0) ? '이에요' : '예요';
  }

  function shuffle(arr) {
    var a = arr.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }

  function say(el, html, kind) {
    if (!el) return;
    el.className = 'feedback ' + (kind || '');
    el.innerHTML = html;
  }

  function byId(list, id) { return list.filter(function (x) { return x.id === id; })[0]; }
  function len(s) { return String(s || '').trim().length; }
  function cityArt(c) {
    if (c.image) return '<img class="art" src="' + esc(c.image) + '" alt="' + esc(c.name) + ' 사진">';
    return ART[c.art] ? ART[c.art]() : '';
  }
  // 쓰기 칸: 쓰는 대로 저장하고, 화상 키보드에 가리지 않게 한다
  function wireText(sel, obj, key, after) {
    var el = $(sel);
    el.addEventListener('input', function () { obj[key] = el.value; save(); if (after) after(); });
    el.addEventListener('focus', function () { setTimeout(function () { el.scrollIntoView({ block: 'center' }); }, 300); });
  }

  /*
   * 고르기 문제 하나를 그린다. 틀리면 힌트, 두 번째에도 틀리면 정답과 까닭.
   * q: { text, type: 'ox'|'choice', choices, answer, hint, explain }
   * rec: 기록 객체 { tries, done, first, picked } (이 함수가 채운다)
   */
  function choiceBlock(box, q, rec, onDone) {
    var opts = q.type === 'ox'
      ? [{ label: '○ 맞아요', val: true }, { label: '✕ 아니에요', val: false }]
      : q.choices.map(function (c, i) { return { label: c, val: i }; });
    box.innerHTML =
      '<p class="q-text">' + esc(q.text) + '</p>' +
      '<div class="choices ' + (q.type === 'ox' ? 'ox' : '') + '">' +
      opts.map(function (o, i) { return '<button type="button" class="choice" data-i="' + i + '">' + esc(o.label) + '</button>'; }).join('') +
      '</div><div class="feedback" aria-live="polite"></div>';
    var fb = $('.feedback', box);

    function lock(rightIdx, pickedIdx) {
      $all('.choice', box).forEach(function (b, i) {
        b.disabled = true;
        if (i === rightIdx) b.classList.add('is-right');
        else if (i === pickedIdx) b.classList.add('is-wrong');
      });
    }
    var rightIdx = opts.map(function (o) { return o.val; }).indexOf(q.answer);

    if (rec.done) {
      lock(rightIdx, rec.picked);
      say(fb, (rec.first ? '○ 맞아요! ' : '정답을 확인했어요. ') + esc(q.explain), 'good');
      return;
    }
    $all('.choice', box).forEach(function (b) {
      b.addEventListener('click', function () {
        var i = Number(b.getAttribute('data-i'));
        rec.tries = (rec.tries || 0) + 1;
        if (i === rightIdx) {
          rec.done = true; rec.first = rec.tries === 1; rec.picked = i;
          lock(rightIdx, i);
          say(fb, '○ 맞아요! ' + esc(q.explain), 'good');
        } else if (rec.tries === 1) {
          b.disabled = true; b.classList.add('is-wrong');
          say(fb, '✕ 다시 생각해 봐요. ' + esc(q.hint), 'hint');
          save();
          return;
        } else {
          rec.done = true; rec.first = false; rec.picked = i;
          lock(rightIdx, i);
          var ans = opts[rightIdx].label;
          say(fb, '정답은 \'' + esc(ans) + '\'' + ieyo(ans) + '. ' + esc(q.explain), 'info');
        }
        save();
        if (onDone) onDone();
      });
    });
  }

  /* ---------- 단계 조건 ---------- */

  function foundCount() { return DATA.changes.filter(function (c) { return state.compare.found[c.id]; }).length; }
  function cityLeft() { return DATA.cities.filter(function (c) { return !(state.city.res[c.id] || {}).done; }).length; }
  function habitCount() { return Object.keys(state.habit.did).filter(function (k) { return state.habit.did[k]; }).length; }

  function blockReason(key) {
    if (key === 'start') {
      if (!len(state.student.num)) return '번호를 써야 해요.';
      if (CFG.requireName && !len(state.student.name)) return '이름을 써야 해요.';
    }
    if (key === 'open' && state.open.guess === null) return '내 생각을 하나 고르면 다음으로 갈 수 있어요.';
    if (key === 'compare') {
      var left = DATA.changes.length - foundCount();
      if (left) return '달라진 점을 ' + left + '개 더 찾으면 다음으로 갈 수 있어요.';
      if (!state.compare.q.done) return '아래 문제를 풀면 다음으로 갈 수 있어요.';
    }
    if (key === 'city' && cityLeft()) return '도시 ' + cityLeft() + '곳을 더 알아보면 다음으로 갈 수 있어요.';
    if (key === 'link') {
      if (!state.link.done) return '카드 5장을 차례대로 놓고 "확인하기"를 눌러요.';
      if (!state.link.ox.done) return '아래 ○✕ 문제를 풀면 다음으로 갈 수 있어요.';
    }
    if (key === 'think') {
      if (!state.think.act) return '달라진 생활 모습을 하나 골라요.';
      if (len(state.think.effect) < CFG.minChars) return '"기후변화에 미치는 영향" 칸에 적어도 ' + CFG.minChars + '글자를 써 봐요.';
      if (len(state.think.reason) < CFG.minChars) return '"그렇게 생각한 근거" 칸에 적어도 ' + CFG.minChars + '글자를 써 봐요.';
    }
    if (key === 'sim' && CFG.requireSim) {
      if (!state.simDone) return '두 가지 미션을 마치면 다음으로 갈 수 있어요.';
      if (!state.simQ.done) return '도시 만들기를 마치고 문제를 풀면 다음으로 갈 수 있어요.';
    }
    if (key === 'habit') {
      if (!state.habit.shown) return '"내 습관 살펴보기"를 눌러 봐요.';
      if (len(state.habit.promise) < 2) return '나의 다짐을 쓰면 다음으로 갈 수 있어요.';
    }
    return '';
  }

  /* ---------- 화면 그리기 ---------- */

  var app = $('#app');
  var cleanup = null;

  function go(i) {
    if (cleanup) { cleanup(); cleanup = null; }
    state.step = i;
    if (i > state.maxStep) state.maxStep = i;
    save();
    render();
    window.scrollTo(0, 0);
    var h = $('h1, h2', app);
    if (h) { h.setAttribute('tabindex', '-1'); h.focus({ preventScroll: true }); }
  }

  function renderProgress() {
    var nav = $('#progress');
    if (state.step === 0) { nav.hidden = true; return; }
    nav.hidden = false;
    nav.innerHTML = STEPS.map(function (s, i) {
      if (i === 0) return '';
      var can = preview || i <= state.maxStep;
      return '<button type="button" class="pill' + (i === state.step ? ' is-now' : '') + '" data-go="' + i + '"' +
        (can ? '' : ' disabled') + (i === state.step ? ' aria-current="step"' : '') + '>' + esc(s.label) + '</button>';
    }).join('');
    $all('[data-go]', nav).forEach(function (b) {
      b.addEventListener('click', function () { go(Number(b.getAttribute('data-go'))); });
    });
  }

  function nextBar(key) {
    return '<div class="next-bar"><p class="next-why" aria-live="polite"></p>' +
      '<button type="button" class="btn primary" id="next-btn">다음</button></div>';
  }

  function wireNext(key) {
    var btn = $('#next-btn');
    if (!btn) return;
    function refresh() {
      var why = blockReason(key);
      btn.disabled = !!why && !preview;
      $('.next-why').textContent = why;
    }
    btn.addEventListener('click', function () {
      if (blockReason(key) && !preview) return refresh();
      go(state.step + 1);
    });
    refresh();
    return refresh;
  }

  function render() {
    renderProgress();
    ({ start: viewStart, open: viewOpen, compare: viewCompare, city: viewCity, link: viewLink,
       think: viewThink, sim: viewSim, habit: viewHabit, finish: viewFinish })[STEPS[state.step].key]();
  }

  /* ---------- 시작 ---------- */

  function viewStart() {
    app.innerHTML =
      '<section class="card">' +
      '<p class="badge">' + esc(CFG.subtitle) + '</p>' +
      '<h1>' + esc(CFG.title) + ' <span aria-hidden="true">🏙️</span></h1>' +
      '<p class="lead">사회 시간에 여행한 도시들을 다시 찾아가요. 우리 생활과 기후변화가 어떤 관련이 있는지 알아봐요.</p>' +
      '<div class="form-row">' +
      '<label>번호 <input id="num" type="text" inputmode="numeric" maxlength="3" autocomplete="off" value="' + esc(state.student.num) + '"></label>' +
      '<label>이름 <input id="name" type="text" maxlength="10" autocomplete="off" value="' + esc(state.student.name) + '"></label>' +
      '</div>' +
      '<h2 class="sub">오늘의 미션</h2>' +
      '<ol class="mission">' +
      '<li>과거와 현재 그림에서 달라진 점을 찾아요.</li>' +
      '<li>다섯 도시에서 사람들의 활동을 살펴봐요.</li>' +
      '<li>도시화와 기후변화의 관련성을 이어 봐요.</li>' +
      '<li>근거를 들어 내 생각을 쓰고 토의해요.</li>' +
      '<li>도시를 만들며 기체의 양을 살펴봐요.</li>' +
      '<li>나의 생활 습관을 돌아봐요.</li>' +
      '</ol>' +
      nextBar('start').replace('>다음<', '>출발하기<') +
      '</section>';
    var refresh = wireNext('start');
    wireText('#num', state.student, 'num', refresh);
    wireText('#name', state.student, 'name', refresh);
  }

  /* ---------- 생각 열기 ---------- */

  function guessButtons(cur) {
    return '<div class="choices">' + DATA.opening.choices.map(function (c, i) {
      return '<button type="button" class="choice' + (cur === i ? ' is-picked' : '') + '" data-guess="' + i + '" aria-pressed="' + (cur === i) + '">' + (cur === i ? '✔ ' : '') + esc(c) + '</button>';
    }).join('') + '</div>';
  }

  function wireGuess(root, set) {
    $all('[data-guess]', root).forEach(function (b) {
      b.addEventListener('click', function () {
        var i = Number(b.getAttribute('data-guess'));
        set(i); save();
        root.innerHTML = guessButtons(i);
        wireGuess(root, set);
        $('[data-guess="' + i + '"]', root).focus({ preventScroll: true });
      });
    });
  }

  function viewOpen() {
    var O = DATA.opening;
    app.innerHTML =
      '<section class="card">' +
      '<h2>생각 열기: 취소된 겨울 축제</h2>' +
      '<div class="story"><div>' + ART.festival() + '</div><div>' +
      O.lines.map(function (l) { return '<p>' + esc(l) + '</p>'; }).join('') +
      '<p class="bubble">💭 ' + esc(O.bubble) + '</p></div></div>' +
      '<div class="qbox"><p class="q-text">' + esc(O.question) + '</p><div id="guess">' + guessButtons(state.open.guess) + '</div>' +
      '<p class="sub-note">지금은 정답이 없어요. 수업이 끝날 때 다시 물어볼게요.</p></div>' +
      nextBar('open') + '</section>';
    var refresh = wireNext('open');
    wireGuess($('#guess'), function (i) { state.open.guess = i; refresh(); });
  }

  /* ---------- ① 과거와 현재 ---------- */

  function viewCompare() {
    var S = state.compare;
    app.innerHTML =
      '<section class="card">' +
      '<h2>① 과거와 현재 비교하기</h2>' +
      '<p class="guide">같은 지역의 과거와 현재 모습이에요.<br>현재 그림에서 달라진 곳 다섯 군데를 눌러 봐요.</p>' +
      '<div class="scenes">' +
      '<figure class="scene"><figcaption>과거</figcaption><div class="scene-pic">' + ART.past() + '</div></figure>' +
      '<figure class="scene"><figcaption>현재 👆</figcaption><div class="scene-pic" id="now-pic">' + ART.present() +
      DATA.changes.map(function (c, i) {
        return '<button type="button" class="spot" data-id="' + c.id + '" aria-label="달라진 곳 ' + (i + 1) + '" style="left:' + c.box[0] + '%;top:' + c.box[1] + '%;width:' + c.box[2] + '%;height:' + c.box[3] + '%"></button>';
      }).join('') + '</div></figure></div>' +
      '<div class="feedback" id="cmp-fb" aria-live="polite"></div>' +
      '<ul class="found-list" id="found"></ul>' +
      '<button type="button" class="btn" id="hint">어디인지 힌트 보기</button>' +
      '<div id="cmp-after" hidden><p class="term">🏙️ ' + esc(DATA.urbanTerm) + '</p><div class="qbox" id="cmp-q"></div></div>' +
      nextBar('compare') + '</section>';
    var refresh = wireNext('compare');

    function draw() {
      $('#now-pic').classList.toggle('spots-hint', !!S.hint);
      $all('.spot').forEach(function (b) {
        var on = !!S.found[b.getAttribute('data-id')];
        b.classList.toggle('is-found', on);
        b.innerHTML = on ? '<b>✔</b>' : '';
        if (on) b.setAttribute('aria-label', byId(DATA.changes, b.getAttribute('data-id')).name + ', 찾았어요');
      });
      $('#found').innerHTML = DATA.changes.map(function (c) {
        return S.found[c.id]
          ? '<li><b>' + esc(c.name) + '</b><br>과거: ' + esc(c.past) + '<br>현재: ' + esc(c.now) + '</li>' : '';
      }).join('') + (foundCount() < DATA.changes.length ? '<li class="is-empty">아직 ' + (DATA.changes.length - foundCount()) + '개가 숨어 있어요.</li>' : '');
      var all = foundCount() === DATA.changes.length;
      $('#hint').hidden = all || S.hint;
      if (all && $('#cmp-after').hidden) {
        $('#cmp-after').hidden = false;
        var q = DATA.changeQuestion; q.type = 'choice';
        choiceBlock($('#cmp-q'), q, S.q, refresh);
      }
      refresh();
    }
    $('#now-pic').addEventListener('click', function (e) {
      var b = e.target.closest('.spot');
      if (!b) { say($('#cmp-fb'), '이곳 말고 다른 곳도 살펴봐요. 과거에는 없던 것이 무엇일까요?', 'hint'); return; }
      var c = byId(DATA.changes, b.getAttribute('data-id'));
      S.found[c.id] = true; save();
      say($('#cmp-fb'), '○ 찾았어요! ' + esc(c.now), 'good');
      draw();
    });
    $('#hint').addEventListener('click', function () { S.hint = true; save(); draw(); });
    draw();
  }

  /* ---------- ② 도시 탐구 ---------- */

  function viewCity() {
    app.innerHTML =
      '<section class="card">' +
      '<h2>② 도시 탐구: 사람들은 무엇을 할까요?</h2>' +
      '<p class="guide">사회 시간에 배운 도시들이에요.<br>단서를 읽고, 기후변화에 영향을 줄 수 있는 사람들의 활동을 골라요.</p>' +
      '<div class="city-tabs"></div><div id="city-box"></div>' +
      '<p class="term" id="city-note" hidden>🌏 ' + esc(DATA.cityNote) + '</p>' +
      nextBar('city') + '</section>';
    var refresh = wireNext('city');

    function tabs() {
      $('.city-tabs').innerHTML = DATA.cities.map(function (c, i) {
        var now = i === state.city.at;
        return '<button type="button" class="city-tab' + (now ? ' is-now' : '') + '" data-i="' + i + '" aria-pressed="' + now + '">' +
          ((state.city.res[c.id] || {}).done ? '✔ ' : '') + esc(c.short) + '</button>';
      }).join('');
      $all('.city-tab').forEach(function (b) {
        b.addEventListener('click', function () { show(Number(b.getAttribute('data-i'))); });
      });
      $('#city-note').hidden = cityLeft() > 0;
    }
    function show(i) { state.city.at = i; save(); tabs(); box(); }
    function box() {
      var c = DATA.cities[state.city.at];
      var rec = state.city.res[c.id] || (state.city.res[c.id] = {});
      var act = byId(DATA.activities, c.act);
      $('#city-box').innerHTML =
        '<div class="postcard"><div>' + cityArt(c) + '<p class="postcard-name">' + esc(c.name) + '</p>' +
        '<p class="remember">📖 사회에서 배웠어요<br><b>' + esc(c.remember) + '</b></p></div>' +
        '<div><p class="clue">🔎 ' + esc(c.clue) + '</p><div class="qbox" id="city-q"></div>' +
        '<button type="button" class="btn" id="city-next" hidden>다음 도시로</button></div></div>';
      function after() {
        tabs(); refresh();
        var nx = DATA.cities.map(function (d, k) { return k; }).filter(function (k) { return !(state.city.res[DATA.cities[k].id] || {}).done; })[0];
        if (nx === undefined) return;
        var nb = $('#city-next');
        nb.hidden = false;
        nb.onclick = function () { show(nx); $('.city-tabs').scrollIntoView({ block: 'center' }); };
      }
      choiceBlock($('#city-q'), {
        type: 'choice', text: '단서와 어울리는 활동은 무엇일까요?',
        choices: DATA.activities.map(function (a) { return a.icon + ' ' + a.name; }),
        answer: DATA.activities.indexOf(act), hint: c.hint, explain: act.effect
      }, rec, after);
      if (rec.done) after();
    }
    tabs(); box();
  }

  /* ---------- ③ 관련성 잇기 ---------- */

  function viewLink() {
    var S = state.link;
    app.innerHTML =
      '<section class="card">' +
      '<h2>③ 도시화와 기후변화의 관련성 잇기</h2>' +
      '<p class="guide">일이 일어나는 차례를 생각해 봐요.<br>카드를 1번부터 5번 자리까지 끌어다 놓아요. 카드를 누르고 자리를 눌러도 돼요.</p>' +
      '<div class="feedback" id="link-fb" aria-live="polite"></div>' +
      '<div class="link-area" id="link-root"><div class="chain" id="chain"></div>' +
      '<div class="pool" id="pool" aria-label="카드 놓아두는 곳"></div></div>' +
      '<button type="button" class="btn primary" id="check">확인하기</button>' +
      '<div class="qbox" id="link-ox" hidden></div>' +
      nextBar('link') + '</section>';
    var refresh = wireNext('link');
    var drag = null;

    function cardHtml(id) {
      var c = byId(DATA.chain, id), lock = S.done || S.locked[id];
      return '<div class="link-card' + (lock ? ' is-locked' : ' is-free') + '" data-id="' + id + '"><span aria-hidden="true">' + c.icon + '</span>' + (lock ? '○ ' : '') + esc(c.text) + '</div>';
    }
    function draw() {
      $('#chain').innerHTML = S.slots.map(function (id, i) {
        return '<div class="slot zone" data-i="' + i + '" data-n="' + (i + 1) + '" aria-label="' + (i + 1) + '번 자리">' + (id ? cardHtml(id) : (i + 1) + '번 자리') + '</div>';
      }).join('');
      $('#pool').hidden = S.done;
      $('#pool').className = 'pool zone';
      $('#pool').innerHTML = S.pool.length ? S.pool.map(cardHtml).join('') : '<p>카드를 모두 놓았어요. "확인하기"를 눌러요.</p>';
      $('#check').hidden = S.done;
      $('#check').disabled = S.pool.length > 0;
      if (S.done) {
        var ox = $('#link-ox');
        if (ox.hidden) { ox.hidden = false; choiceBlock(ox, DATA.chainOx, S.ox, refresh); }
      }
      if (drag) drag.refresh();
      refresh();
    }
    function result() {
      say($('#link-fb'), (S.first ? '○ 맞아요! ' : '바른 차례를 확인했어요. ') + esc(DATA.chainExplain), S.first ? 'good' : 'info');
    }
    drag = window.PointerDrag.attach({
      root: $('#link-root'),
      itemSelector: '.link-card.is-free',
      zoneSelector: '.zone',
      canDrop: function (item, zone) { return !$('.is-locked', zone) && !zone.contains(item); },
      onDrop: function (item, zone) {
        var id = item.getAttribute('data-id');
        var from = S.slots.indexOf(id);
        if (from >= 0) S.slots[from] = null; else S.pool.splice(S.pool.indexOf(id), 1);
        if (zone.id === 'pool') S.pool.push(id);
        else {
          var to = Number(zone.getAttribute('data-i')), old = S.slots[to];
          S.slots[to] = id;
          if (old) { if (from >= 0) S.slots[from] = old; else S.pool.push(old); } // 자리에 있던 카드와 바꾼다
        }
        save(); draw();
      }
    });
    $('#check').addEventListener('click', function () {
      S.tries += 1;
      var ok = DATA.chain.filter(function (c, i) { return S.slots[i] === c.id; }).length;
      if (ok === DATA.chain.length) {
        S.done = true; S.first = true;
      } else if (S.tries === 1) {
        S.slots = S.slots.map(function (id, i) {
          if (id === DATA.chain[i].id) { S.locked[id] = true; return id; }
          S.pool.push(id); return null;
        });
        say($('#link-fb'), '✕ 다시 생각해 봐요. ' + (ok ? '맞은 카드 ' + ok + '장은 그대로 두었어요. ' : '') + esc(DATA.chainHint), 'hint');
      } else {
        S.done = true; S.first = false;
        S.slots = DATA.chain.map(function (c) { return c.id; });
      }
      save(); draw();
      if (S.done) result();
      $('#link-fb').scrollIntoView({ block: 'start' });
    });
    draw();
    if (S.done) result();
    cleanup = function () { drag.destroy(); };
  }

  /* ---------- ④ 내 생각 ---------- */

  function viewThink() {
    var S = state.think;
    app.innerHTML =
      '<section class="card">' +
      '<h2>④ 근거를 들어 내 생각 쓰기</h2>' +
      '<p class="guide">① 달라진 생활 모습을 하나 골라요. ② 기후변화에 미치는 영향을 써요. ③ 친구들과 토의해요.</p>' +
      '<p class="q-text">달라진 우리의 생활 모습</p>' +
      '<div class="choices" id="acts"></div>' +
      '<p class="feedback" id="act-tip" aria-live="polite"></p>' +
      '<label class="write">기후변화에 미치는 영향<textarea id="effect" rows="2" maxlength="200" placeholder="예) 자동차가 많아지면 공기 중으로 기체가 많이 나와서…">' + esc(S.effect) + '</textarea></label>' +
      '<label class="write">그렇게 생각한 근거<textarea id="reason" rows="2" maxlength="200" placeholder="예) 왜냐하면 서울에는 자동차가 3백만 대 넘게 있고…">' + esc(S.reason) + '</textarea></label>' +
      '<div class="term"><b>💬 친구들과 토의해요</b><ul class="tips"><li>"나는 ~라고 생각해. 왜냐하면 ~"이라고 말해요.</li><li>친구의 근거를 끝까지 들어요.</li></ul></div>' +
      '<label class="write">토의하고 더 알게 된 생각 (안 써도 돼요)<textarea id="after" rows="2" maxlength="200" placeholder="예) 친구의 말을 듣고 쓰레기도 관련이 있다는 것을 알았어요.">' + esc(S.after) + '</textarea></label>' +
      nextBar('think') + '</section>';
    var refresh = wireNext('think');
    function draw() {
      $('#acts').innerHTML = DATA.activities.map(function (a) {
        var on = S.act === a.id;
        return '<button type="button" class="choice' + (on ? ' is-picked' : '') + '" data-a="' + a.id + '" aria-pressed="' + on + '">' + (on ? '✔ ' : '') + a.icon + ' ' + esc(a.name) + '</button>';
      }).join('');
      if (S.act) {
        var cs = DATA.cities.filter(function (c) { return c.act === S.act; }).map(function (c) { return c.short; });
        say($('#act-tip'), '② 도시 탐구에서 ' + esc(cs.join(', ')) + '의 단서를 떠올리면 근거를 찾기 쉬워요.', 'info');
      }
      $all('[data-a]').forEach(function (b) {
        b.addEventListener('click', function () {
          S.act = b.getAttribute('data-a'); save(); draw(); refresh();
          $('[data-a="' + S.act + '"]').focus({ preventScroll: true });
        });
      });
    }
    draw();
    wireText('#effect', S, 'effect', refresh);
    wireText('#reason', S, 'reason', refresh);
    wireText('#after', S, 'after');
  }

  /* ---------- ⑤ 도시 만들기 ----------
   * 이해를 돕기 위한 간단한 모형이다. 숫자는 실제 값이 아니다.
   * gas: 한 칸이 내보내는 기체. 숲이 한 칸 줄 때마다 기체가 1씩 더 남는다.
   * 도로 1칸은 아파트 2칸, 공장 1칸은 아파트 3칸의 사람이 살 수 있게 해 준다.
   */
  var BASE_GAS = 20;
  var ROAD_ICON = '<svg class="road-icon" viewBox="0 0 32 32" aria-hidden="true"><path d="M11 3 H21 L30 29 H2 Z" fill="#4b5563"/>' +
    '<path d="M16 5 V9 M16 13 V18 M16 22 V28" stroke="#fff" stroke-width="2.6"/></svg>';
  var KINDS = {
    forest: { name: '숲', icon: '🌳', cls: 't-forest', gas: -1 },
    apt: { name: '아파트', icon: '🏢', cls: 't-apt', gas: 2, home: 1 },
    road: { name: '도로', icon: ROAD_ICON, cls: 't-road', gas: 3, road: 1 },
    factory: { name: '공장', icon: '🏭', cls: 't-factory', gas: 5, work: 1 },
    apt2: { name: '아파트', tool: '전기를 아끼는 아파트', icon: '🏢', cls: 't-apt', gas: 1, home: 1, leaf: 1 },
    road2: { name: '버스길', tool: '버스길', icon: '🚌', cls: 't-road', gas: 1, road: 1, leaf: 1 },
    factory2: { name: '공장', tool: '연료를 아끼는 공장', icon: '🏭', cls: 't-factory', gas: 2, work: 1, leaf: 1 }
  };
  var TOOLS = { 1: ['apt', 'road', 'factory', 'forest'], 2: ['apt2', 'road2', 'factory2', 'forest'] };
  var NEED = { apt: '사람이 살아요', road: '아파트 2칸에 1칸', factory: '아파트 3칸에 1칸', forest: '기체를 줄여요' };

  function measure(tiles) {
    var r = { home: 0, road: 0, work: 0, forest: 0, gas: BASE_GAS };
    tiles.forEach(function (t) {
      var k = KINDS[t];
      r.home += k.home || 0; r.road += k.road || 0; r.work += k.work || 0;
      r.gas += k.gas;
      if (t === 'forest') r.forest += 1;
    });
    // 첫 아파트 한 칸은 공장이 없어도 산다
    r.people = Math.min(r.home, r.road * 2, r.work * 3 + 1) * 10;
    return r;
  }

  function shortMsg(m) {
    if (m.people >= m.home * 10) return m.home ? '사람이 더 오려면 아파트가 필요해요.' : '아파트가 있어야 사람이 살 수 있어요.';
    if (m.road * 2 <= m.work * 3 + 1) return '도로가 모자라요. 길이 있어야 사람이 더 올 수 있어요.';
    return '일할 곳이 모자라요. 공장이 있어야 사람이 더 올 수 있어요.';
  }

  function cmpTable(snaps) {
    var names = ['처음', '도시를 키웠을 때', '생활을 바꿨을 때'];
    return '<table class="cmp"><thead><tr><th scope="col">때</th><th scope="col">사람</th><th scope="col">숲</th><th scope="col">기체의 양</th></tr></thead><tbody>' +
      snaps.map(function (s, i) {
        var d = i ? s.gas - snaps[i - 1].gas : 0;
        return '<tr><th scope="row">' + names[i] + '</th><td>' + s.people + '</td><td>' + s.forest + '칸</td><td><b>' + s.gas + '</b>' + (d > 0 ? ' (▲ 늘었어요)' : d < 0 ? ' (▼ 줄었어요)' : '') + '</td></tr>';
      }).join('') + '</tbody></table>';
  }

  function viewSim() {
    app.innerHTML =
      '<section class="card">' +
      '<h2>⑤ 도시 만들기</h2>' +
      '<p class="guide">만들 것을 고르고, 땅을 눌러 도시를 만들어요. 기체의 양이 어떻게 달라지는지 살펴봐요.</p>' +
      '<div id="sim-box"></div>' +
      '<div class="qbox" id="sim-q" hidden></div>' +
      '<p class="sub-note">이해를 돕기 위해 간단하게 만든 도시예요. 숫자는 실제 값이 아니에요.</p>' +
      nextBar('sim') + '</section>';
    var refresh = wireNext('sim');
    var box = $('#sim-box');

    function play() {
      var S = state.sim;
      if (!S.snaps.length) S.snaps.push(measure(S.tiles));
      box.innerHTML =
        '<div class="mission-box"><p><b>' + (S.phase === 1
          ? '미션 1. 도시를 키워요</b><br>사람을 ' + CFG.simPeople + '까지 모아요. 도로와 공장도 필요해요.'
          : '미션 2. 기체를 줄여요</b><br>사람은 ' + CFG.simPeople + ' 그대로 두고, 기체를 ' + CFG.simGas + '까지 줄여요. 🌱 표시가 있는 것으로 바꿔 봐요.') + '</p></div>' +
        '<div class="sim"><div class="town"><div class="haze"></div><div class="tiles"></div></div><div>' +
        '<div class="meters"><div class="meter" id="m-people"><p></p><div class="bar" aria-hidden="true"><i></i><span class="goal"></span></div></div>' +
        '<div class="meter" id="m-gas"><p></p><div class="bar" aria-hidden="true"><i></i>' + (S.phase === 2 ? '<span class="goal"></span>' : '') + '</div></div></div>' +
        '<div class="tools">' + TOOLS[S.phase].map(function (t) {
          var k = KINDS[t], more = k.gas > 0;
          return '<button type="button" class="tool" data-t="' + t + '"><b>' + k.icon + (k.leaf ? '🌱' : '') + ' ' + esc(k.tool || k.name) + '</b>' +
            (S.phase === 1 ? '<span>' + NEED[t] + '</span>' : '<span class="' + (more ? 'plus' : 'minus') + '">기체 ' + (more ? '+' : '−') + Math.abs(k.gas) + '</span>') + '</button>';
        }).join('') + '</div></div></div>' +
        '<div class="feedback info" id="sim-fb" aria-live="polite">' + (S.phase === 1 ? '땅을 눌러 봐요. 잘못 지으면 다른 것으로 바꿀 수 있어요.' : '지금 있는 건물을 눌러 🌱 건물로 바꿔 봐요.') + '</div>' +
        '<div class="finish-btns"><button type="button" class="btn primary" id="sim-go"></button>' +
        '<button type="button" class="btn" id="sim-reset">이 도시 다시 만들기</button></div>';

      $('.tiles').innerHTML = S.tiles.map(function (t, i) { return '<button type="button" class="tile" data-i="' + i + '"></button>'; }).join('');
      function paint() {
        var m = measure(S.tiles), peopleOk = m.people >= CFG.simPeople;
        $all('.tile').forEach(function (b, i) {
          var k = KINDS[S.tiles[i]];
          b.className = 'tile ' + k.cls;
          b.innerHTML = '<span class="e" aria-hidden="true">' + k.icon + '</span>' + (k.leaf ? '<span class="leaf">🌱</span>' : '') + k.name;
        });
        $all('.tool').forEach(function (b) {
          var on = b.getAttribute('data-t') === S.tool;
          b.classList.toggle('is-now', on); b.setAttribute('aria-pressed', on);
        });
        $('#m-people p').textContent = '🧑‍🤝‍🧑 사람 ' + m.people + ' / 목표 ' + CFG.simPeople;
        $('#m-people i').style.transform = 'scaleX(' + Math.min(1, m.people / 100) + ')';
        $('#m-people .goal').style.left = CFG.simPeople + '%';
        $('#m-gas p').textContent = '💨 기체의 양 ' + m.gas + (S.phase === 2 ? ' / 목표 ' + CFG.simGas + '까지 줄이기' : '');
        $('#m-gas i').style.transform = 'scaleX(' + Math.min(1, m.gas / 80) + ')';
        if (S.phase === 2) $('#m-gas .goal').style.left = Math.min(98, CFG.simGas / 80 * 100) + '%';
        $('.haze').style.opacity = Math.min(.6, m.gas / 90);
        var ok = peopleOk && (S.phase === 1 || m.gas <= CFG.simGas);
        var g = $('#sim-go');
        g.disabled = !ok;
        g.textContent = S.phase === 1 ? '미션 2로 가기' : '결과 보기';
        return m;
      }
      $all('.tool').forEach(function (b) {
        b.addEventListener('click', function () { S.tool = b.getAttribute('data-t'); save(); paint(); });
      });
      $all('.tile').forEach(function (b) {
        b.addEventListener('click', function () {
          var i = Number(b.getAttribute('data-i')), old = S.tiles[i];
          if (old === S.tool) { say($('#sim-fb'), '이미 있는 것과 같아요. 다른 땅을 눌러 봐요.', 'hint'); return; }
          var before = measure(S.tiles);
          S.tiles[i] = S.tool; save();
          var m = paint(), d = m.gas - before.gas;
          var msg = (d > 0 ? '▲ 기체가 ' + d + ' 늘었어요. ' : d < 0 ? '▼ 기체가 ' + (-d) + ' 줄었어요. ' : '기체의 양은 그대로예요. ') +
            (old === 'forest' ? '숲이 한 칸 줄었어요. ' : '');
          if (m.people < CFG.simPeople) msg += shortMsg(m);
          else if (S.phase === 1) msg += '사람이 다 모였어요. "미션 2로 가기"를 눌러요.';
          else msg += m.gas <= CFG.simGas ? '목표를 이뤘어요. "결과 보기"를 눌러요.' : '기체를 ' + (m.gas - CFG.simGas) + ' 더 줄여야 해요.';
          say($('#sim-fb'), msg, d > 0 ? 'hint' : 'info');
        });
      });
      $('#sim-go').addEventListener('click', function () {
        S.snaps[S.phase] = measure(S.tiles);
        if (S.phase === 1) { S.phase = 2; S.tool = 'road2'; save(); play(); }
        else { S.phase = 3; state.simDone = S.snaps.slice(0, 3); save(); done(); refresh(); }
        $('h2', app).scrollIntoView({ block: 'center' });
      });
      $('#sim-reset').addEventListener('click', function () { state.sim = freshSim(); save(); play(); });
      paint();
    }

    function done() {
      box.innerHTML =
        '<div class="mission-box"><p><b>🎉 두 미션을 모두 해냈어요!</b><br>내가 만든 도시의 기록을 살펴봐요.</p></div>' +
        cmpTable(state.simDone) +
        '<p class="term">🌏 도시 한 곳이 아니라 세계 여러 곳에서 나온 기체가 쌓여서 지구의 기온을 높여요.</p>' +
        '<button type="button" class="btn" id="sim-again">도시 또 만들기</button>';
      $('#sim-again').addEventListener('click', function () {
        state.sim = freshSim(); save(); $('#sim-q').hidden = true; play();
      });
      var q = DATA.simQuestion; q.type = 'choice';
      $('#sim-q').hidden = false;
      choiceBlock($('#sim-q'), q, state.simQ, refresh);
    }
    if (state.sim.phase === 3 && state.simDone) done(); else play();
  }

  /* ---------- ⑥ 생활 습관 ---------- */

  function habitLists() {
    var did = DATA.habits.filter(function (h, i) { return state.habit.did[i]; });
    function list(kind, none) {
      var l = did.filter(function (h) { return h.kind === kind; });
      return l.length ? '<ul>' + l.map(function (h) { return '<li>' + h.icon + ' ' + esc(h.text) + '<br>→ ' + esc(h.why) + '</li>'; }).join('') + '</ul>' : '<p>' + none + '</p>';
    }
    return '<div class="habit-result"><div class="up"><h3>▲ 기체를 늘릴 수 있는 행동</h3>' + list('up', '고른 것이 없어요.') + '</div>' +
      '<div class="down"><h3>▼ 기체를 줄이는 행동</h3>' + list('down', '고른 것이 없어요. 하나씩 시작해 봐요.') + '</div></div>';
  }

  function viewHabit() {
    var S = state.habit;
    app.innerHTML =
      '<section class="card">' +
      '<h2>⑥ 나의 생활 습관 돌아보기</h2>' +
      '<p class="guide">요즘 내가 한 행동을 모두 골라요. 잘못을 찾는 활동이 아니니 솔직하게 골라요.</p>' +
      '<div class="choices" id="habits"></div>' +
      '<div class="finish-btns"><button type="button" class="btn primary" id="look">내 습관 살펴보기</button></div>' +
      '<div class="feedback" id="hab-fb" aria-live="polite"></div>' +
      '<div id="hab-after"></div>' +
      '<label class="write" id="promise-box" hidden>나의 다짐<textarea id="promise" rows="2" maxlength="150" placeholder="예) 방을 나갈 때 에어컨과 불을 끄겠어요.">' + esc(S.promise) + '</textarea></label>' +
      nextBar('habit') + '</section>';
    var refresh = wireNext('habit');
    function showAfter() {
      $('#hab-after').innerHTML = S.shown ? habitLists() : '';
      $('#promise-box').hidden = !S.shown;
      $('#look').hidden = S.shown;
    }
    function draw() {
      $('#habits').innerHTML = DATA.habits.map(function (h, i) {
        var on = !!S.did[i];
        return '<button type="button" class="choice' + (on ? ' is-picked' : '') + '" data-h="' + i + '" aria-pressed="' + on + '">' + (on ? '✔ ' : '') + h.icon + ' ' + esc(h.text) + '</button>';
      }).join('');
      $all('[data-h]').forEach(function (b) {
        b.addEventListener('click', function () {
          var i = b.getAttribute('data-h');
          S.did[i] = !S.did[i]; save(); draw(); showAfter();
          $('[data-h="' + i + '"]').focus({ preventScroll: true });
        });
      });
    }
    $('#look').addEventListener('click', function () {
      if (!habitCount()) { say($('#hab-fb'), '내가 한 행동을 1개 이상 골라 봐요.', 'hint'); return; }
      say($('#hab-fb'), '', '');
      S.shown = true; save(); showAfter(); refresh();
    });
    wireText('#promise', S, 'promise', refresh);
    draw(); showAfter();
  }

  /* ---------- 마무리 ---------- */

  function viewFinish() {
    var act = byId(DATA.activities, state.think.act);
    var first = DATA.cities.filter(function (c) { return (state.city.res[c.id] || {}).first; }).length;
    function rec(title, body) { return '<div class="record"><p class="rec-title">' + title + '</p>' + body + '</div>'; }
    app.innerHTML =
      '<section class="card" id="print-area">' +
      '<h2>마무리: 나의 탐구 기록</h2>' +
      '<p class="who">' + esc(state.student.num) + '번 ' + esc(state.student.name) + '</p>' +
      '<div class="record-grid">' +
      rec('① 과거와 현재', '<p>달라진 점 ' + foundCount() + '개를 찾았어요.</p><p>' + esc(DATA.changes.filter(function (c) { return state.compare.found[c.id]; }).map(function (c) { return c.name; }).join(', ')) + '</p>') +
      rec('② 도시 탐구', '<ul>' + DATA.cities.map(function (c) { return '<li><b>' + esc(c.short) + '</b>: ' + esc(byId(DATA.activities, c.act).name) + '</li>'; }).join('') + '</ul><p>한 번에 맞힌 도시: ' + first + '곳</p>') +
      rec('③ 관련성 잇기', '<p>' + DATA.chain.map(function (c) { return c.icon + ' ' + esc(c.text); }).join('\n↓ ') + '</p>') +
      rec('④ 내 생각', '<p>' + (act ? '<b>' + act.icon + ' ' + esc(act.name) + '</b>\n영향: ' + esc(state.think.effect) + '\n근거: ' + esc(state.think.reason) + (len(state.think.after) ? '\n토의 뒤: ' + esc(state.think.after) : '') : '아직 안 했어요.') + '</p>') +
      rec('⑤ 도시 만들기', state.simDone ? cmpTable(state.simDone) : '<p>아직 안 했어요.</p>') +
      rec('⑥ 나의 다짐', '<p>' + (len(state.habit.promise) ? esc(state.habit.promise) : '아직 안 썼어요.') + '</p>') +
      '</div>' +
      '<div class="qbox"><p class="q-text">다시 물어볼게요. ' + esc(DATA.opening.question) + '</p>' +
      (state.open.guess !== null ? '<p>처음 생각: ' + esc(DATA.opening.choices[state.open.guess]) + '</p>' : '') +
      '<div id="guess2">' + guessButtons(state.guess2) + '</div></div>' +
      '<label class="write">기후변화와 인간 활동의 관련성을 예를 들어 써요<textarea id="learned" rows="3" maxlength="250" placeholder="예) 도시가 커지면서 석유와 석탄을 많이 써요. 그래서…">' + esc(state.learned) + '</textarea></label>' +
      '<p class="term">👋 ' + esc(DATA.nextLesson) + '</p>' +
      '<div class="finish-btns no-print">' +
      '<button type="button" class="btn" id="print">인쇄하기</button>' +
      '<button type="button" class="btn" id="shot">이미지 저장</button>' +
      '<button type="button" class="btn danger" id="reset">처음부터 다시</button>' +
      '</div><div class="no-print"><div class="feedback" id="fin-fb" aria-live="polite"></div></div></section>';
    wireGuess($('#guess2'), function (i) { state.guess2 = i; });
    wireText('#learned', state, 'learned');
    $('#print').addEventListener('click', function () {
      (document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve()).then(function () { window.print(); });
    });
    $('#shot').addEventListener('click', saveImage);
    $('#reset').addEventListener('click', function () {
      if (!window.confirm('기록을 모두 지우고 처음부터 다시 할까요?')) return;
      try { localStorage.removeItem(CFG.storageKey); } catch (e) { /* 무시 */ }
      state = freshState();
      go(0);
    });
  }

  var H2C_URL = 'https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js';
  function loadHtml2canvas() {
    return new Promise(function (resolve, reject) {
      if (window.html2canvas) return resolve(window.html2canvas);
      var s = document.createElement('script');
      s.src = H2C_URL;
      s.onload = function () { window.html2canvas ? resolve(window.html2canvas) : reject(); };
      s.onerror = reject;
      document.head.appendChild(s);
    });
  }
  function saveImage() {
    var fb = $('#fin-fb');
    say(fb, '이미지를 만들고 있어요…', 'info');
    loadHtml2canvas()
      .then(function () { return document.fonts ? document.fonts.ready : null; })
      .then(function () { return window.html2canvas($('#print-area'), { backgroundColor: '#ffffff', scale: 2, ignoreElements: function (el) { return el.classList && el.classList.contains('no-print'); } }); })
      .then(function (canvas) {
        var a = document.createElement('a');
        a.download = '기후와도시_' + (state.student.num || '') + '번.png';
        a.href = canvas.toDataURL('image/png');
        a.click();
        say(fb, '이미지를 저장했어요.', 'good');
      })
      .catch(function () { say(fb, '이미지 저장이 잘 안 됐어요. "인쇄하기"를 누르고 "PDF로 저장"을 골라 봐요.', 'hint'); });
  }

  /* ---------- 앱 열기 ---------- */

  // 교사 미리보기·점검용: index.html#step=3 처럼 열면 그 단계로 간다 (?preview를 붙이면 모든 단계를 열 수 있다)
  var m = /step=(\d+)/.exec(location.hash);
  if (m) {
    var want = Math.min(STEPS.length - 1, Number(m[1]));
    if (preview || want <= state.maxStep) state.step = want;
  }
  if (state.step > state.maxStep) state.maxStep = state.step;
  render();
})();
