/*
 * 그림(SVG)입니다. 도시 그림은 social_4_2_3_118_121 앱에서 가져왔고, 나머지는 새로 그렸습니다.
 * 도시 사진을 쓰려면 data/climate.js의 image 칸에 사진 주소를 씁니다.
 */
(function () {
  'use strict';

  function svg(inner, sky) {
    return '<svg viewBox="0 0 320 200" role="img" aria-hidden="true" focusable="false" class="art">' +
      '<rect width="320" height="200" fill="' + (sky || '#bfe3ff') + '"/>' + inner + '</svg>';
  }

  function apartments() {
    var s = '';
    var xs = [10, 58, 106, 154, 202, 250];
    xs.forEach(function (x, i) {
      var h = 110 + (i % 3) * 18;
      s += '<rect x="' + x + '" y="' + (170 - h) + '" width="42" height="' + h + '" fill="' + (i % 2 ? '#f5f5f4' : '#e7e5e4') + '" stroke="#a8a29e"/>';
      for (var r = 0; r < Math.floor(h / 16) - 1; r++) {
        s += '<rect x="' + (x + 7) + '" y="' + (170 - h + 8 + r * 16) + '" width="10" height="7" fill="#93c5fd"/>';
        s += '<rect x="' + (x + 25) + '" y="' + (170 - h + 8 + r * 16) + '" width="10" height="7" fill="#93c5fd"/>';
      }
    });
    return s;
  }

  function tree(x, y, k) {
    k = k || 1;
    return '<g transform="translate(' + x + ' ' + y + ') scale(' + k + ')"><rect x="-3" y="-12" width="6" height="14" fill="#92400e"/>' +
      '<circle cx="0" cy="-22" r="13" fill="#22a052"/><circle cx="-6" cy="-15" r="9" fill="#2bb35f"/><circle cx="7" cy="-15" r="9" fill="#1b8f47"/></g>';
  }
  function house(x, y) {
    return '<g transform="translate(' + x + ' ' + y + ')"><rect x="0" y="0" width="44" height="26" fill="#fef3c7" stroke="#92400e"/>' +
      '<path d="M-6 0 L22 -18 L50 0 Z" fill="#c2553a"/><rect x="17" y="8" width="11" height="18" fill="#92400e"/></g>';
  }
  function car(x, y, c) {
    return '<g transform="translate(' + x + ' ' + y + ')"><path d="M6 -8 L11 -16 H27 L33 -8 Z" fill="#e0f2fe" stroke="' + c + '" stroke-width="2"/>' +
      '<rect x="0" y="-9" width="40" height="11" rx="4" fill="' + c + '"/><circle cx="9" cy="3" r="4.5" fill="#1f2937"/><circle cx="31" cy="3" r="4.5" fill="#1f2937"/>' +
      '<circle cx="-6" cy="-1" r="3.5" fill="#9ca3af"/><circle cx="-13" cy="-4" r="4.5" fill="#d1d5db"/></g>';
  }
  function tower(x, y, w, h, c) {
    var s = '<rect x="' + x + '" y="' + (y - h) + '" width="' + w + '" height="' + h + '" fill="' + c + '" stroke="#64748b"/>';
    for (var r = 0; r < Math.floor(h / 13) - 1; r++) for (var i = 0; i < 2; i++)
      s += '<rect x="' + (x + 5 + i * (w - 18)) + '" y="' + (y - h + 7 + r * 13) + '" width="8" height="6" fill="#fde68a"/>';
    return s;
  }
  function person(x, y, c, hair) {
    return '<g transform="translate(' + x + ' ' + y + ')"><path d="M-10 22 Q0 2 10 22 Z" fill="' + c + '"/><circle r="8" fill="#fde3c8"/>' +
      '<path d="M-8 0 A8 8 0 0 1 8 0 Q0 -5 -8 0" fill="' + hair + '"/><circle cx="-3" cy="2" r="1" fill="#1f2937"/><circle cx="3" cy="2" r="1" fill="#1f2937"/></g>';
  }
  function scene(label, inner) {
    return '<svg viewBox="0 0 400 260" role="img" aria-label="' + label + '" class="art"><rect width="400" height="260" fill="#bfe3ff"/>' + inner + '</svg>';
  }

  window.APP_ART = {
    past: function () {
      var s = '<path d="M0 90 Q90 30 190 82 Q290 24 400 86 V260 H0 Z" fill="#86d991"/><path d="M0 140 Q200 95 400 140 V260 H0 Z" fill="#a7e8a0"/>';
      for (var i = 0; i < 26; i++) s += tree(20 + (i * 53) % 370, 84 + (i % 4) * 17 + (i % 3) * 4, .85);
      s += '<path d="M0 182 Q130 150 270 184 T400 176 V206 Q300 212 210 194 T0 214 Z" fill="#d6a96c"/>';
      s += house(40, 146) + house(214, 136);
      s += '<g stroke="#1f2937" stroke-width="2" fill="none"><circle cx="140" cy="186" r="7"/><circle cx="162" cy="186" r="7"/><path d="M140 186 l7 -11 h10 l5 11 M147 175 l4 11 h-11 M157 175 l-2 -5 h5"/></g>';
      for (i = 0; i < 6; i++) s += tree(24 + i * 44, 246 - (i % 2) * 8, 1);
      s += '<circle cx="340" cy="160" r="54" fill="#fff7ed" stroke="#fff" stroke-width="5"/>' +
        '<path d="M290 180 h100 a54 54 0 0 1 -100 0" fill="#e7c08a"/>' + person(322, 160, '#f8fafc', '#374151') + person(358, 166, '#fbbf24', '#78350f') +
        '<g transform="translate(340 152) rotate(20)"><circle r="8" fill="#38bdf8"/><rect x="-1.5" y="7" width="3" height="10" fill="#92400e"/></g>';
      return scene('과거의 모습. 들판에 나무가 많고 흙길에 자전거가 있어요. 집 안에서 부채를 부쳐요.', s);
    },
    present: function () {
      var s = '<path d="M0 90 Q90 30 190 82 Q290 24 400 86 V260 H0 Z" fill="#a9d8a4"/><path d="M0 140 Q200 95 400 140 V260 H0 Z" fill="#c9dcc0"/>';
      s += '<g fill="#a8a29e" opacity=".85"><circle cx="301" cy="38" r="9"/><circle cx="312" cy="25" r="12"/><circle cx="349" cy="36" r="9"/><circle cx="361" cy="23" r="12"/></g>' +
        '<rect x="292" y="46" width="13" height="50" fill="#9ca3af"/><rect x="340" y="46" width="13" height="50" fill="#9ca3af"/>' +
        '<path d="M274 98 V74 l26 -12 v12 l26 -12 v12 l26 -12 v12 l26 -12 V98 Z" fill="#cbd5e1" stroke="#475569"/>';
      s += tower(112, 134, 34, 88, '#f5f5f4') + tower(150, 134, 32, 74, '#bfdbfe') + tower(186, 134, 36, 94, '#e7e5e4');
      s += tree(30, 132, .9) + tree(62, 128, .8) + tree(250, 122, .8);
      s += '<path d="M0 150 H400 V198 H0 Z" fill="#6b7280"/><path d="M0 174 H400" stroke="#fff" stroke-width="3" stroke-dasharray="16 12"/>';
      s += car(18, 168, '#7c3aed') + car(104, 168, '#ef4444') + car(176, 168, '#f59e0b') + car(232, 168, '#0ea5e9') + car(120, 192, '#10b981') + car(210, 192, '#2563eb');
      s += '<circle cx="340" cy="160" r="54" fill="#fce7f3" stroke="#fff" stroke-width="5"/><path d="M290 180 h100 a54 54 0 0 1 -100 0" fill="#e7c08a"/>' +
        '<rect x="318" y="114" width="44" height="13" rx="3" fill="#fff" stroke="#64748b"/><path d="M326 131 q-4 6 0 11 M340 131 q-4 6 0 11 M354 131 q-4 6 0 11" stroke="#0ea5e9" stroke-width="2.5" fill="none"/>' +
        '<rect x="299" y="146" width="34" height="24" rx="2" fill="#1f2937"/><rect x="302" y="149" width="28" height="18" fill="#7dd3fc"/><rect x="311" y="170" width="10" height="8" fill="#475569"/>' +
        person(358, 162, '#14b8a6', '#78350f');
      s += '<g transform="translate(14 206)"><path d="M0 44 Q40 -8 84 44 Z" fill="#a8a29e"/><path d="M12 38 q-4 -20 10 -22 q14 2 10 22 z" fill="#374151"/><path d="M44 40 q-4 -22 10 -24 q14 2 10 24 z" fill="#1f2937"/>' +
        '<path d="M34 24 h10 l-2 14 h-6 z" fill="#fff" stroke="#64748b"/><rect x="66" y="30" width="14" height="11" fill="#d6a96c" stroke="#92400e"/><path d="M39 24 l3 -9" stroke="#ef4444" stroke-width="2"/></g>';
      s += '<rect x="130" y="214" width="66" height="46" fill="#fef3c7" stroke="#92400e"/><path d="M122 214 h82 l-10 -10 h-62 z" fill="#c2553a"/><rect x="140" y="224" width="16" height="13" fill="#93c5fd"/><rect x="168" y="224" width="16" height="13" fill="#93c5fd"/>' + tree(236, 250, .9);
      return scene('현재의 모습. 건물, 공장, 도로와 자동차, 전기를 쓰는 집, 쓰레기가 있어요.', s);
    },
    festival: function () {
      return scene('겨울 축제장. 얼음이 얼지 않은 물가에 축제 취소 표지판이 있어요.',
        '<rect y="120" width="400" height="140" fill="#d9c39a"/><path d="M0 200 Q120 170 260 200 T400 190 V260 H0 Z" fill="#38a3d9"/>' +
        '<path d="M30 220 q15 -6 30 0 t30 0 M210 232 q15 -6 30 0 t30 0" stroke="#e0f2fe" stroke-width="3" fill="none"/>' +
        '<path d="M0 20 Q200 70 400 20" stroke="#475569" stroke-width="2" fill="none"/>' +
        [20, 75, 130, 185, 240, 295, 350].map(function (x, i) { var y = 26 + 19 * (1 - Math.pow((x + 12 - 200) / 200, 2)); return '<path d="M' + x + ' ' + y + ' h26 l-13 26 z" fill="' + (i % 2 ? '#14b8a6' : '#ef4444') + '"/>'; }).join('') +
        '<rect x="96" y="130" width="12" height="56" fill="#92400e"/><rect x="32" y="82" width="140" height="62" rx="6" fill="#e2a86f" stroke="#78350f" stroke-width="3"/>' +
        '<text x="102" y="108" font-size="17" font-weight="700" text-anchor="middle" fill="#451a03">얼음이 안 얼어</text><text x="102" y="131" font-size="17" font-weight="700" text-anchor="middle" fill="#451a03">축제 취소</text>' +
        '<g transform="translate(262 122) scale(1.7)">' + person(0, 0, '#a16207', '#9ca3af') + '</g><g transform="translate(314 138) scale(1.35)">' + person(0, 0, '#e11d48', '#78350f') + '</g>');
    },
    seoul: function () {
      return svg(tower(12, 150, 40, 100, '#e2e8f0') + tower(60, 150, 40, 120, '#bfdbfe') + tower(108, 150, 40, 84, '#f5f5f4') + tower(222, 150, 40, 116, '#e7e5e4') + tower(270, 150, 40, 90, '#bfdbfe') +
        '<path d="M150 150 Q185 105 220 150 Z" fill="#4ade80"/><rect x="183" y="62" width="4" height="66" fill="#475569"/><rect x="176" y="88" width="18" height="12" rx="4" fill="#f8fafc" stroke="#475569"/>' +
        '<rect y="150" width="320" height="50" fill="#6b7280"/>' + car(20, 172, '#ef4444') + car(82, 172, '#f59e0b') + car(144, 172, '#2563eb') + car(206, 172, '#10b981') + car(268, 172, '#7c3aed') + car(52, 194, '#0ea5e9') + car(124, 194, '#ec4899') + car(196, 194, '#f97316'), '#cfe8ff');
    },
    goyang: function () {
      return svg(apartments() +
        '<rect y="170" width="320" height="30" fill="#86efac"/>' +
        '<rect x="0" y="178" width="320" height="10" fill="#6b7280"/>', '#cfe8ff');
    },
    sejong: function () {
      return svg(
        '<rect y="160" width="320" height="40" fill="#86efac"/>' +
        '<path d="M20 160 Q160 70 300 160 Z" fill="#e0f2fe"/>' +
        '<rect x="40" y="110" width="240" height="50" rx="8" fill="#f8fafc" stroke="#64748b" stroke-width="2"/>' +
        '<rect x="40" y="110" width="240" height="10" fill="#cbd5e1"/>' +
        [60, 95, 130, 165, 200, 235].map(function (x) { return '<rect x="' + x + '" y="128" width="22" height="22" fill="#93c5fd"/>'; }).join('') +
        '<rect x="152" y="70" width="4" height="40" fill="#475569"/>' +
        '<path d="M156 72 h30 v18 h-30 z" fill="#fca5a5"/>' +
        '<text x="160" y="190" font-size="14" text-anchor="middle" fill="#14532d">정부청사</text>', '#dbeafe');
    },
    changwon: function () {
      var s = '';
      [20, 110, 200].forEach(function (x) {
        s += '<path d="M' + x + ' 160 v-40 l20 -14 v14 l20 -14 v14 l20 -14 v14 l20 -14 v54 z" fill="#bfdbfe" stroke="#475569" stroke-width="2"/>';
      });
      s += '<rect x="280" y="70" width="14" height="90" fill="#9ca3af"/><circle cx="287" cy="58" r="10" fill="#e5e7eb"/><circle cx="296" cy="44" r="8" fill="#f3f4f6"/>';
      return svg(s + '<rect y="160" width="320" height="40" fill="#d6d3d1"/><rect x="0" y="176" width="320" height="8" fill="#6b7280"/>', '#e5e7eb');
    },
    seogwipo: function () {
      return svg(
        '<path d="M50 130 Q160 0 270 130 Z" fill="#4ade80"/>' +
        '<path d="M0 120 Q90 40 200 110 Q260 80 320 112 V200 H0 Z" fill="#86efac"/>' +
        '<rect y="140" width="320" height="60" fill="#38bdf8"/>' +
        '<path d="M0 150 q20 -6 40 0 t40 0 t40 0 t40 0 t40 0 t40 0 t40 0 t40 0" stroke="#e0f2fe" stroke-width="3" fill="none"/>' +
        '<path d="M230 140 q15 -30 30 0 z" fill="#78716c"/>' +
        '<circle cx="270" cy="40" r="16" fill="#fde047"/>' +
        '<path d="M60 150 v-34 M60 116 q-14 -4 -20 6 M60 116 q14 -4 20 6 M60 116 q-4 -12 6 -16" stroke="#166534" stroke-width="4" fill="none"/>', '#bae6fd');
    }
  };
})();
