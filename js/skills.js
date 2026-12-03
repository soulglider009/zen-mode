/* Zen Mode — SAT skill map (Digital SAT domains and their share of each section) */
(function () {
  const Z = (window.Z = window.Z || {});

  Z.DOMAINS = {
    alg: { sec: 'math', name: 'Algebra', w: 0.35 },
    adv: { sec: 'math', name: 'Advanced Math', w: 0.35 },
    psd: { sec: 'math', name: 'Problem Solving & Data', w: 0.15 },
    geo: { sec: 'math', name: 'Geometry & Trig', w: 0.15 },
    sec: { sec: 'rw', name: 'Grammar & Punctuation', w: 0.26 },
    eoi: { sec: 'rw', name: 'Expression of Ideas', w: 0.2 },
    cas: { sec: 'rw', name: 'Craft & Structure', w: 0.28 },
    ini: { sec: 'rw', name: 'Information & Ideas', w: 0.26 },
  };

  // d: domain, n: display name, tier: 1 must-know / 2 common / 3 rarer, w: share inside its domain
  Z.SKILLS = {
    // ----- Math: Algebra
    lin1: { d: 'alg', n: 'Solving linear equations', tier: 1, w: 3 },
    linfn: { d: 'alg', n: 'Slope & linear functions', tier: 1, w: 3 },
    linword: { d: 'alg', n: 'Linear word problems', tier: 1, w: 2.5 },
    sys: { d: 'alg', n: 'Systems of equations', tier: 1, w: 2.5 },
    ineq: { d: 'alg', n: 'Inequalities', tier: 2, w: 1.5 },
    // ----- Math: Advanced
    exp: { d: 'adv', n: 'Exponents & radicals', tier: 1, w: 2 },
    factor: { d: 'adv', n: 'Factoring & expanding', tier: 1, w: 2.5 },
    quad: { d: 'adv', n: 'Quadratics', tier: 1, w: 3 },
    func: { d: 'adv', n: 'Functions', tier: 2, w: 1.5 },
    expo: { d: 'adv', n: 'Exponential growth', tier: 1, w: 2 },
    nonlin: { d: 'adv', n: 'Absolute value, radical & rational equations', tier: 2, w: 1.5 },
    poly: { d: 'adv', n: 'Polynomials', tier: 3, w: 1 },
    // ----- Math: Problem solving & data
    pct: { d: 'psd', n: 'Percentages', tier: 1, w: 3 },
    ratio: { d: 'psd', n: 'Ratios, rates & units', tier: 1, w: 2.5 },
    stats: { d: 'psd', n: 'Mean, median & spread', tier: 1, w: 2.5 },
    prob: { d: 'psd', n: 'Probability & tables', tier: 2, w: 2 },
    data: { d: 'psd', n: 'Scatterplots & models', tier: 2, w: 2 },
    study: { d: 'psd', n: 'Samples & study design', tier: 2, w: 1.5 },
    // ----- Math: Geometry
    area: { d: 'geo', n: 'Area & volume', tier: 2, w: 2 },
    angle: { d: 'geo', n: 'Angles & triangles', tier: 1, w: 3 },
    right: { d: 'geo', n: 'Right triangles & trig', tier: 1, w: 3 },
    circle: { d: 'geo', n: 'Circles', tier: 2, w: 2 },
    // ----- R&W: Standard English Conventions
    sva: { d: 'sec', n: 'Subject–verb agreement', tier: 1, w: 2.5 },
    pron: { d: 'sec', n: 'Pronouns', tier: 1, w: 2 },
    verb: { d: 'sec', n: 'Verb tense & form', tier: 1, w: 2.5 },
    apos: { d: 'sec', n: 'Plurals & possessives', tier: 1, w: 2 },
    mod: { d: 'sec', n: 'Modifiers', tier: 2, w: 1.5 },
    para: { d: 'sec', n: 'Parallel structure', tier: 2, w: 1 },
    bound: { d: 'sec', n: 'Sentence boundaries', tier: 1, w: 3 },
    semi: { d: 'sec', n: 'Semicolons, colons & dashes', tier: 1, w: 2.5 },
    noness: { d: 'sec', n: 'Nonessential info', tier: 1, w: 2.5 },
    comma: { d: 'sec', n: 'Comma rules', tier: 2, w: 1.5 },
    confused: { d: 'sec', n: 'Confused words', tier: 3, w: 0.6 },
    // ----- R&W: Expression of Ideas
    trans: { d: 'eoi', n: 'Transitions', tier: 1, w: 3 },
    synth: { d: 'eoi', n: 'Rhetorical synthesis', tier: 2, w: 2 },
    // ----- R&W: Craft & Structure
    vocab: { d: 'cas', n: 'Words in context', tier: 1, w: 4 },
    purpose: { d: 'cas', n: 'Purpose & structure', tier: 2, w: 2 },
    cross: { d: 'cas', n: 'Paired texts', tier: 3, w: 0.8 },
    // ----- R&W: Information & Ideas
    main: { d: 'ini', n: 'Main idea & details', tier: 1, w: 2.5 },
    evid: { d: 'ini', n: 'Evidence: support or weaken', tier: 1, w: 2.5 },
    quant: { d: 'ini', n: 'Evidence from data', tier: 2, w: 1.2 },
    infer: { d: 'ini', n: 'Inferences', tier: 1, w: 2.5 },
  };

  // normalise each skill's share within its domain
  const sums = {};
  for (const k in Z.SKILLS) sums[Z.SKILLS[k].d] = (sums[Z.SKILLS[k].d] || 0) + Z.SKILLS[k].w;
  for (const k in Z.SKILLS) {
    const s = Z.SKILLS[k];
    s.id = k;
    s.share = s.w / sums[s.d];
    s.sec = Z.DOMAINS[s.d].sec;
  }
  Z.READING = ['main', 'infer', 'evid', 'purpose', 'cross', 'synth', 'quant'];
})();
