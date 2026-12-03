/* Zen Mode — Yuzu the capybara. One SVG, moods switched with data-mood, hats swapped by id. */
(function () {
  const Z = window.Z;
  const INK = '#141a2e';
  const HAT = {
    yuzu:
      '<circle cx="100" cy="33" r="15" fill="#ffb627"/><circle cx="94" cy="28" r="4.5" fill="#ffe08a" opacity=".85"/>' +
      '<path d="M100 19 q10 -13 22 -5 q-10 9 -22 5z" fill="#3fbf6a"/><path d="M100 20 v-5" stroke="#5a3622" stroke-width="2.5" stroke-linecap="round"/>',
    shades:
      `<rect x="52" y="69" width="38" height="22" rx="9" fill="${INK}"/><rect x="110" y="69" width="38" height="22" rx="9" fill="${INK}"/>` +
      `<path d="M88 77 h24" stroke="${INK}" stroke-width="5"/><path d="M59 75 h9 M117 75 h9" stroke="#fff" stroke-width="3" opacity=".55" stroke-linecap="round"/>`,
    band:
      '<path d="M43 68 q57 -18 114 0 v11 q-57 -18 -114 0z" fill="#ff5d7d"/><path d="M155 70 l18 -9 l-3 11 l11 7 l-20 2z" fill="#e23f62"/>',
    phones:
      '<path d="M42 86 q-6 -66 58 -66 q64 0 58 66" fill="none" stroke="#2b3350" stroke-width="8" stroke-linecap="round"/>' +
      '<rect x="29" y="74" width="22" height="36" rx="10" fill="#4cc9ff"/><rect x="149" y="74" width="22" height="36" rx="10" fill="#4cc9ff"/>',
    cap:
      '<path d="M48 62 q0 -40 52 -40 q52 0 52 40z" fill="#4cc9ff"/><path d="M142 60 q38 -2 46 13 q-26 -6 -50 -1z" fill="#2a8fd0"/><circle cx="100" cy="22" r="4.5" fill="#2a8fd0"/>',
    crown:
      '<path d="M62 54 l4 -32 l17 17 l17 -24 l17 24 l17 -17 l4 32z" fill="#ffc933" stroke="#e08a00" stroke-width="3" stroke-linejoin="round"/>' +
      '<circle cx="100" cy="43" r="4.5" fill="#ff5d7d"/><circle cx="76" cy="45" r="3" fill="#4cc9ff"/><circle cx="124" cy="45" r="3" fill="#4cc9ff"/>',
    wizard:
      '<path d="M62 54 l32 -58 q4 -6 8 0 l36 58z" fill="#6a4bd8"/><ellipse cx="100" cy="54" rx="52" ry="9" fill="#5236b5"/>' +
      '<path d="M96 22 l3 7 l7 1 l-5 5 l1 7 l-6 -4 l-6 4 l1 -7 l-5 -5 l7 -1z" fill="#ffe08a"/>',
    halo: '<ellipse cx="100" cy="20" rx="32" ry="8" fill="none" stroke="#ffe08a" stroke-width="6"/><ellipse cx="100" cy="20" rx="32" ry="8" fill="none" stroke="#fff" stroke-width="1.5" opacity=".7"/>',
    grad:
      '<path d="M70 40 v16 q30 12 60 0 v-16z" fill="#1b2340"/><path d="M100 12 l54 19 l-54 19 l-54 -19z" fill="#2b3350"/>' +
      '<path d="M154 31 v24" stroke="#ffbe2e" stroke-width="3" stroke-linecap="round"/><circle cx="154" cy="58" r="5" fill="#ffbe2e"/>',
    party:
      '<path d="M72 54 l28 -54 l28 54z" fill="#ff5d7d"/><path d="M86 28 l26 6 M79 42 l40 8" stroke="#ffe08a" stroke-width="5" stroke-linecap="round"/><circle cx="100" cy="0" r="8" fill="#ffe08a"/>',
    flower:
      '<g transform="translate(142 46)"><circle cx="0" cy="-10" r="8" fill="#ff8fc0"/><circle cx="9.5" cy="-3" r="8" fill="#ff8fc0"/><circle cx="6" cy="8" r="8" fill="#ff8fc0"/>' +
      '<circle cx="-6" cy="8" r="8" fill="#ff8fc0"/><circle cx="-9.5" cy="-3" r="8" fill="#ff8fc0"/><circle cx="0" cy="0" r="6" fill="#ffe08a"/></g>',
    bow: '<path d="M100 147 l-24 -13 v26z M100 147 l24 -13 v26z" fill="#ff5d7d"/><circle cx="100" cy="147" r="6.5" fill="#d83a5c"/>',
  };

  Z.buddy = function (hat, mood) {
    const h = HAT[hat] || HAT.yuzu;
    const onBody = hat === 'bow';
    return (
      `<svg class="buddy" data-mood="${mood || 'idle'}" viewBox="0 0 200 200" role="img" aria-label="Yuzu the capybara">` +
      '<ellipse class="b-shadow" cx="100" cy="189" rx="58" ry="8" fill="#000" opacity=".28"/>' +
      '<g class="b-all">' +
      '<ellipse cx="64" cy="184" rx="15" ry="7" fill="#7a4c2a"/><ellipse cx="136" cy="184" rx="15" ry="7" fill="#7a4c2a"/>' +
      '<ellipse cx="100" cy="152" rx="64" ry="36" fill="#c98d58"/><ellipse cx="100" cy="163" rx="38" ry="20" fill="#e3b885" opacity=".55"/>' +
      (onBody ? '' : '') +
      '<g class="b-head">' +
      '<ellipse cx="54" cy="50" rx="13" ry="12" fill="#a8703f"/><ellipse cx="54" cy="52" rx="6" ry="6" fill="#7a4c2a"/>' +
      '<ellipse cx="146" cy="50" rx="13" ry="12" fill="#a8703f"/><ellipse cx="146" cy="52" rx="6" ry="6" fill="#7a4c2a"/>' +
      '<rect x="42" y="44" width="116" height="98" rx="46" fill="#c98d58"/>' +
      '<rect x="64" y="90" width="72" height="48" rx="24" fill="#a8703f"/>' +
      '<ellipse cx="100" cy="99" rx="12" ry="7.5" fill="#5a3622"/>' +
      '<path class="b-mouth" d="M100 106 v7 M89 120 q11 8 22 0" fill="none" stroke="#5a3622" stroke-width="3.5" stroke-linecap="round"/>' +
      '<path class="b-frown" d="M89 125 q11 -8 22 0" fill="none" stroke="#5a3622" stroke-width="3.5" stroke-linecap="round"/>' +
      '<ellipse cx="60" cy="101" rx="9" ry="5.5" fill="#ff8fa3" opacity=".6"/><ellipse cx="140" cy="101" rx="9" ry="5.5" fill="#ff8fa3" opacity=".6"/>' +
      `<g class="e e-zen" fill="none" stroke="${INK}" stroke-width="4" stroke-linecap="round"><path d="M61 79 q8 6 16 0"/><path d="M123 79 q8 6 16 0"/></g>` +
      `<g class="e e-joy" fill="none" stroke="${INK}" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"><path d="M60 85 l9 -9 l9 9"/><path d="M122 85 l9 -9 l9 9"/></g>` +
      `<g class="e e-open"><circle cx="69" cy="80" r="7" fill="${INK}"/><circle cx="131" cy="80" r="7" fill="${INK}"/><circle cx="71.5" cy="77.5" r="2.4" fill="#fff"/><circle cx="133.5" cy="77.5" r="2.4" fill="#fff"/></g>` +
      `<g class="e e-sad"><path d="M61 77 q8 2 15 7 M139 77 q-8 2 -15 7" fill="none" stroke="${INK}" stroke-width="4" stroke-linecap="round"/><path d="M73 90 q-5 8 0 11 q5 -3 0 -11z" fill="#7ce8ff"/></g>` +
      `<g class="b-fireshades">${HAT.shades}</g>` +
      (onBody ? '' : `<g class="b-hat">${h}</g>`) +
      '</g>' +
      (onBody ? `<g class="b-hat">${h}</g>` : '') +
      '</g></svg>'
    );
  };

  // swap mood; "for" ms later fall back to the resting mood stored on the element
  Z.mood = function (el, mood, forMs) {
    if (!el) return;
    const svg = el.querySelector('.buddy');
    if (!svg) return;
    clearTimeout(el._moodT);
    svg.setAttribute('data-mood', mood);
    if (forMs) el._moodT = setTimeout(() => svg.setAttribute('data-mood', el.dataset.rest || 'idle'), forMs);
    else el.dataset.rest = mood;
  };
})();
