// ===== LEGAL ENGINE =====
// FOX_SCENARIOS est chargé par ../../js/scenarios-fox-data.js
// Ce fichier fournit les fonctions d'analyse juridique

console.log(`✅ FOX Legal Engine : ${typeof FOX_SCENARIOS !== 'undefined' ? FOX_SCENARIOS.length : 0} scénarios disponibles`);

function foxFindScenario(id) {
  return FOX_SCENARIOS.find(s => s.id === id) || null;
}

function foxFilterByCategory(category) {
  return FOX_SCENARIOS.filter(s => s.category === category);
}

function foxFilterByRisk(risk) {
  return FOX_SCENARIOS.filter(s => s.risk === risk);
}

function foxFilterByTag(tag) {
  return FOX_SCENARIOS.filter(s => s.tags && s.tags.includes(tag));
}

function foxSearchByName(query) {
  const q = query.toLowerCase();
  return FOX_SCENARIOS.filter(s => s.name.toLowerCase().includes(q));
}

function foxScenarioEngine(gameState) {
  if (!gameState) return { gameState, triggered: [] };

  const triggered = [];
  const totalHours  = gameState.totalWeeklyHours  || 0;
  const hasNight    = gameState.hasNightWork       || false;
  const hasSunday   = gameState.hasSundayWork      || false;
  const hasSaturday = gameState.hasSaturdayWork    || false;

  if (totalHours <= 35)                 triggered.push(foxFindScenario(1));
  else if (totalHours <= 40)            triggered.push(foxFindScenario(2));
  else if (totalHours <= 45)            triggered.push(foxFindScenario(3));
  else if (totalHours >= 48)            triggered.push(foxFindScenario(4));

  if (hasNight && totalHours <= 35)     triggered.push(foxFindScenario(11));
  if (hasSunday)                        triggered.push(foxFindScenario(22));
  if (hasSaturday && !hasSunday)        triggered.push(foxFindScenario(21));
  if (hasSaturday && hasSunday)         triggered.push(foxFindScenario(23));

  const unique = [...new Map(
    triggered.filter(Boolean).map(s => [s.id, s])
  ).values()];

  return { gameState, triggered: unique };
}

// ═══════════════════════════════════════════════════════════════
//  FOX SCENARIO ENGINE — VERSION EXPERTE (réécrite le 22/12/2026)
//  Analyse d'une semaine saisie dans l'onglet Analyse, replacée dans
//  le contexte des modules (12 dernières semaines de M1 et M2, contingent officiel M1 ou M2).
//  Toutes les limites viennent de la convention choisie (ccn/conventions-collectives.js) :
//  seuil des heures sup, majorations, contingent, durée maximale (IDCC 3239 compris).
//  Ce qui est autorisé (dimanche, contingent dépassé avec repos dû, travail de nuit)
//  n'est pas compté comme une infraction : c'est une information.
// ═══════════════════════════════════════════════════════════════

const FOX_JOURS = ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim'];

/* Règles de la convention active (même source que Kitsune et les modules). */
function _leRegles() {
  try { if (typeof _kitsuneGetCCN === 'function') { const r = _kitsuneGetCCN(); if (r) return r; } } catch (_) {}
  try {
    if (typeof CCN_API !== 'undefined') {
      const r = CCN_API.getGroupeForCCN(parseInt(localStorage.getItem('CCN_IDCC') || '0'));
      if (r) return r;
    }
  } catch (_) {}
  return { seuil: 35, taux1: 25, palier1: 8, taux_inter: null, palier_inter: 0, taux2: 50, contingent: 220, maxHebdo: 48 };
}

/* 22/12/2026 : semaines de travail des deux modules.
   M1 (compteur annuel) : durée de base + heures sup - récup - absences saisies.
   M2 (heures mensualisées) n'enregistre que les heures sup jour par jour : la semaine est estimée
   à « seuil de la convention + heures sup de la semaine ». Une semaine présente dans M1 garde M1.
   La semaine en cours n'est comptée qu'à partir du vendredi (comme le module-reader). */
function _leSemaines(seuil, m1Weeks) {
  const iso = (typeof moduleReader !== 'undefined' && moduleReader._getISOWeek) ? (d => moduleReader._getISOWeek(d)) : null;
  const map = {};
  (m1Weeks || []).forEach(w => { if (w && w.week && !w.sansSaisie) map[w.week] = { week: w.week, total: Number(w.totalHours) || 0, src: 'M1' }; });
  if (iso) {
    const m2 = {};
    try {
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i), m = k && k.match(/^CA_HS_TRACKER_V1_DATA_(\d{4})$/);
        if (!m) continue;
        const yd = JSON.parse(localStorage.getItem(k) || '{}');
        Object.entries(yd).forEach(([mk, mo]) => {
          if (!/^\d{4}-\d{2}$/.test(mk) || !mo || !mo.days) return;
          const [y, mm] = mk.split('-').map(Number);
          Object.entries(mo.days).forEach(([d, h]) => {
            const hs = parseFloat(h) || 0, dd = parseInt(d, 10);
            if (hs <= 0 || !dd) return;
            const key = iso(y + '-' + String(mm).padStart(2, '0') + '-' + String(dd).padStart(2, '0'));
            m2[key] = (m2[key] || 0) + hs;
          });
        });
      }
    } catch (_) {}
    const now = new Date(), dow = now.getDay();
    const cur = iso(now.getFullYear() + '-' + String(now.getMonth() + 1).padStart(2, '0') + '-' + String(now.getDate()).padStart(2, '0'));
    Object.entries(m2).forEach(([wk, hs]) => {
      if (map[wk]) return;
      if (wk === cur && dow >= 1 && dow <= 4) return;
      map[wk] = { week: wk, total: seuil + hs, src: 'M2' };
    });
  }
  const list = Object.values(map).sort((a, b) => a.week.localeCompare(b.week));
  // Semaines CONSÉCUTIVES : une semaine sans saisie compte pour la durée de base
  if (!list.length || !iso || typeof moduleReader._semainesConsecutives !== 'function') return list;
  return moduleReader._semainesConsecutives(list.map(w => ({ week: w.week, year: w.week.slice(0, 4), extra: 0, recup: 0, absent: 0, totalHours: w.total, src: w.src })))
    .map(w => ({ week: w.week, total: w.sansSaisie ? seuil : w.totalHours, src: w.src || 'base' }));
}

/* 22/12/2026 : score de fatigue du module-reader (même barème), mais calculé sur les semaines
   des deux modules (M1 + M2) au lieu des seules semaines de M1. */
function _leFatigue(semaines, seuil) {
  const l = semaines.slice(-12).map(w => w.total);
  if (!l.length) return { score: 0, level: 'sain' };
  const avg = l.reduce((a, b) => a + b, 0) / l.length;
  let score = Math.min(25, Math.max(0, avg - 35) * 3);
  score += Math.min(20, l.filter(t => t > 48).length * 6);
  if (l.length >= 4) {
    const half = Math.floor(l.length / 2), m = a => a.reduce((x, y) => x + y, 0) / a.length;
    if (m(l.slice(half)) > m(l.slice(0, half)) + 2) score += 8;
  }
  if (l.length >= 12 && avg > 44) score += 12;
  try {
    const cum = (typeof moduleReader !== 'undefined' && moduleReader.getCumulatedHours) ? moduleReader.getCumulatedHours() : null;
    if (cum) {
      score += Math.min(12, Object.values(cum.perYear || {}).filter(y => (y.net || 0) > 100).length * 6);
      if (cum.totalAbsent > 30) score += 5;
      if ((cum.years || []).length >= 3) score += 3;
      if ((cum.years || []).length >= 5) score += 4;
    }
  } catch (_) {}
  const f = Math.min(100, Math.round(score));
  return { score: f, level: f < 20 ? 'sain' : f < 40 ? 'vigilance' : f < 60 ? 'risque' : f < 80 ? 'danger' : 'critique' };
}

const _leH = h => (typeof _fmtH === 'function') ? _fmtH(h) : (Math.round(h * 100) / 100 + ' h');

/* Texte des majorations, selon la convention. */
function _leMajTxt(hs, r) {
  if (typeof _kitsuneMajTxt === 'function') { try { return _kitsuneMajTxt(hs); } catch (_) {} }
  const t1 = Number(r.taux1 || 25), t2 = Number(r.taux2 || 50), p1 = Number(r.palier1 || 8);
  if (t1 === t2 && !r.taux_inter) return _leH(hs) + ' à +' + t1 + ' %';
  const a = Math.min(hs, p1), b = Math.max(0, hs - p1);
  return [a > 0 ? _leH(a) + ' à +' + t1 + ' %' : '', b > 0 ? _leH(b) + ' à +' + t2 + ' %' : ''].filter(Boolean).join(' puis ');
}

function foxScenarioEngineExpert(gameState) {
  if (!gameState) return _emptyEngineResult();
  const ctx = _buildContext(gameState);
  const v = [], infos = [], sc = [];

  _analyzeCurrentWeek(ctx, v, infos, sc);
  _analyzeRest(ctx, v, infos, sc);
  _analyzeRollingAverage(ctx, v, infos, sc);
  _analyzeNightWork(ctx, v, infos, sc);
  _analyzeWeekendHoliday(ctx, v, infos, sc);
  _analyzeContingent(ctx, v, infos, sc);
  _analyzeBurnout(ctx, v, infos, sc);

  // IDCC 3239 : on écarte les fiches qui citent les limites du Code du travail (non applicables, L7221-2)
  let list = [...new Map(sc.filter(Boolean).map(s => [s.id, s])).values()];
  if (ctx.c3239 && typeof _kitsuneParleContingent === 'function') {
    list = list.filter(s => !_kitsuneParleContingent((s.conseil && s.conseil.message) || ''));
  }

  const riskScore = _computeRiskScore(v, ctx);
  return {
    context: ctx,
    violations: v,
    infos,
    matchedScenarios: list.slice(0, 10),
    riskScore,
    riskLevel: _riskLevel(riskScore),
    burnoutSignal: ctx.burnoutScore >= 60,
    summary: _buildSummary(v, riskScore, ctx),
    timestamp: new Date().toISOString(),
  };
}

// ─── Contexte ─────────────────────────────────────────────────────
function _buildContext(gs) {
  const r = _leRegles();
  const c3239 = !!r.sansContingent;
  const mr = (typeof moduleReader !== 'undefined') ? moduleReader : null;
  // Moyenne : 12 semaines (L3121-22) ; en 3239 la durée de la convention (art. 134 : 12 sem. ; art. 96.3 : 4 mois ≈ 17 sem.)
  const nMoy = c3239 ? (Number(r.maxMoyenneSemaines) || 0) : 12;
  let rolling = { avgTotal: 0, violations: { over48: 0 }, trend: 'stable', weeks: [], weeksAnalyzed: 0 };
  try { if (mr && mr.getRollingAnalysis) rolling = mr.getRollingAnalysis(Math.max(12, nMoy)); } catch (_) {}
  // Contingent : total officiel du module (M1 ou M2), comme partout dans Fox
  let annee = null, off = null;
  try { annee = window.hsAnneeActive ? hsAnneeActive() : (localStorage.getItem('ACTIVE_YEAR_SUFFIX') || String(new Date().getFullYear())); } catch (_) {}
  try { off = (annee && typeof window.hsOfficiel === 'function') ? window.hsOfficiel(annee) : null; } catch (_) {}
  const dh = (gs.dailyHours || []).map(h => Number(h) || 0);
  const weekly = Number(gs.weeklyHours || gs.totalWeeklyHours || dh.reduce((a, b) => a + b, 0)) || 0;
  const seuilN = Number(r.seuil) || 35;
  const semaines = _leSemaines(seuilN, rolling.weeks);
  // La semaine analysée (réelle ou simulée) remplace la même semaine dans l'historique : elle compte une fois
  let cleSem = '';
  if (gs.semaine && mr && mr._getISOWeek) {
    cleSem = mr._getISOWeek(gs.semaine);
    const k = semaines.findIndex(w => w.week === cleSem);
    if (k >= 0) semaines[k] = Object.assign({}, semaines[k], { total: weekly });
    else if (semaines.length && cleSem > semaines[semaines.length - 1].week) semaines.push({ week: cleSem, total: weekly, src: 'base' });
  }
  // Tendance sur les 12 dernières semaines des deux modules
  let trend = 'stable';
  const l12 = semaines.slice(-12).map(w => w.total);
  if (l12.length >= 6) {
    const half = Math.floor(l12.length / 2), mean = a => a.reduce((x, y) => x + y, 0) / a.length;
    const a = mean(l12.slice(0, half)), b = mean(l12.slice(half));
    trend = b > a + 2 ? 'hausse' : b < a - 2 ? 'baisse' : 'stable';
  }
  const burnout = _leFatigue(semaines, seuilN);
  return {
    regles: r, c3239, semaines, cleSem,
    idcc: (() => { try { return localStorage.getItem('CCN_IDCC') || ''; } catch (_) { return ''; } })(),
    seuil: Number(r.seuil) || 35,
    maxSem: c3239 ? (Number(r.maxHebdo) || 48) : 48,
    maxSemEnMoyenne: c3239 && !!r.maxHebdoMoyenne,
    maxMoy: c3239 ? (Number(r.maxMoyenne) || 48) : 44,
    nMoy,
    contingent: c3239 ? 0 : (Number(r.contingent) || 220),
    weeklyHours: weekly,
    dailyHours: dh,
    hasNight: !!gs.hasNightWork,
    hasSunday: !!gs.hasSundayWork || dh[6] > 0,      // heures saisies le dimanche = case cochée
    hasSaturday: !!gs.hasSaturdayWork || dh[5] > 0,
    hasHoliday: !!gs.hasHolidayWork,
    joursTravailles: dh.filter(h => h > 0).length,
    annee, hsAnnee: off ? Number(off.total) || 0 : null, hsSource: off ? off.source : null,
    rolling, trend,
    burnoutScore: Number(burnout.score) || 0, burnoutLevel: burnout.level || 'sain',
  };
}

// ─── Semaine saisie ───────────────────────────────────────────────
function _analyzeCurrentWeek(ctx, v, infos, sc) {
  const h = ctx.weeklyHours, hs = Math.max(0, h - ctx.seuil);
  if (hs > 0) {
    infos.push({ label: `${_leH(hs)} sup au-delà de ${_leH(ctx.seuil)} : ${_leMajTxt(hs, ctx.regles)}`,
                 article: ctx.c3239 ? 'CCN 3239'
                        : (ctx.seuil === 35 && Number(ctx.regles.taux1) === 25 && Number(ctx.regles.taux2) === 50 && !ctx.regles.taux_inter ? 'L3121-28, L3121-36' : 'convention') });
  }
  if (!ctx.maxSemEnMoyenne && h > ctx.maxSem) {
    v.push({ code: 'V01', label: `Semaine de ${_leH(h)} : plus que le maximum de ${_leH(ctx.maxSem)}`, severity: 'critique',
             article: ctx.c3239 ? 'CCN 3239' : 'L3121-20', value: h });
    if (!ctx.c3239) sc.push(foxFindScenario(4));
  } else if (!ctx.c3239 && h >= 45) {
    sc.push(foxFindScenario(3));          // « 45 h approche la limite de 48 h »
  } else if (h <= ctx.seuil && !ctx.hasSunday && ctx.dailyHours.every(d => d <= 10)) {
    sc.push(foxFindScenario(1));   // « Conforme » : seulement si rien d'autre à signaler
  }
  if (!ctx.c3239) {   // 10 h par jour : Code du travail (non applicable en 3239)
    ctx.dailyHours.forEach((d, i) => {
      if (d > 10) {
        v.push({ code: 'V05', label: `Journée de ${_leH(d)} (${FOX_JOURS[i]}) : plus de 10h`, severity: 'moyen', article: 'L3121-18', value: d });
      }
    });
  }
}

// ─── Repos ────────────────────────────────────────────────────────
// Les heures saisies ne disent pas à quelle heure on commence : on signale seulement ce qui est certain.
function _analyzeRest(ctx, v, infos, sc) {
  if (ctx.c3239) return;
  ctx.dailyHours.forEach((d, i) => {
    if (d > 13) v.push({ code: 'V03', label: `${FOX_JOURS[i]} : ${_leH(d)} de travail, il reste moins de 11 h de repos`, severity: 'critique', article: 'L3131-1', value: d });
  });
  if (ctx.joursTravailles >= 7) {
    v.push({ code: 'V09', label: '7 jours travaillés sur 7 : pas de jour de repos dans la semaine', severity: 'élevé', article: 'L3132-1', value: 7 });
    sc.push(foxFindScenario(53));
  } else if (ctx.joursTravailles === 6) {
    sc.push(foxFindScenario(6));
  }
}

// ─── Moyenne sur plusieurs semaines (données de M1) ───────────────
function _analyzeRollingAverage(ctx, v, infos, sc) {
  const sem = ctx.semaines || [];
  const weeks = sem.map(w => w.total);
  const srcTxt = list => { const s = new Set(list.map(w => w.src).filter(x => x !== 'base')); return s.size > 1 ? 'M1 et M2' : (s.values().next().value || 'M1'); };
  const estim = list => list.some(w => w.src === 'M2') ? (list.some(w => w.src === 'M1') ? ' ; semaines M2 = ' : ' : ') + _leH(ctx.seuil) + ' + tes heures sup' : '';
  const n = ctx.nMoy;
  if (n && weeks.length >= n) {
    const lastW = sem.slice(-n), avg = lastW.reduce((a, w) => a + w.total, 0) / n;
    if (avg > ctx.maxMoy) {
      v.push({ code: 'V02', label: `Moyenne de ${_leH(avg)} sur tes ${n} dernières semaines (${srcTxt(lastW)}${estim(lastW)}) : plus que ${_leH(ctx.maxMoy)}`, severity: 'élevé',
               article: ctx.c3239 ? 'CCN 3239' : 'L3121-22', value: avg });
    }
  }
  if (!ctx.maxSemEnMoyenne) {
    const l12 = sem.slice(-12), overW = l12.filter(w => w.week !== ctx.cleSem && w.total > ctx.maxSem), over = overW.length;
    if (over > 0) v.push({ code: 'V01b', label: `${over} ${ctx.cleSem ? (over > 1 ? 'autres semaines' : 'autre semaine') : (over > 1 ? 'semaines' : 'semaine')} au-dessus de ${_leH(ctx.maxSem)} sur les 12 dernières (${srcTxt(overW)}${estim(overW)})`, severity: 'élevé',
                           article: ctx.c3239 ? 'CCN 3239' : 'L3121-20', value: over });
  }
  if (ctx.trend === 'hausse') {
    infos.push({ label: `Tes heures augmentent depuis quelques semaines (${srcTxt(sem.slice(-12))})`, article: '' });
  }
}

// ─── Nuit ─────────────────────────────────────────────────────────
function _analyzeNightWork(ctx, v, infos, sc) {
  if (!ctx.hasNight) return;
  if (!ctx.c3239) infos.push({ label: 'Travail de nuit : majoration seulement si ta convention la prévoit. Repos compensateur si tu es « travailleur de nuit » (en général, au moins 3h de nuit 2 fois par semaine)', article: 'L3122-5, L3122-8' });
}

// ─── Samedi, dimanche, jour férié ─────────────────────────────────
function _analyzeWeekendHoliday(ctx, v, infos, sc) {
  if (ctx.hasSunday) {
    infos.push({ label: 'Travail le dimanche : autorisé seulement dans certains cas (dérogation), avec les contreparties prévues', article: 'L3132-3, L3132-12' });
  }
  if (ctx.hasHoliday) {
    infos.push({ label: 'Jour férié travaillé : majoré seulement si ta convention le prévoit (sauf le 1er mai : +100 %)', article: 'L3133-6' });
  }
}

// ─── Contingent annuel ────────────────────────────────────────────
// Le dépasser n'est pas interdit : chaque heure au-delà ouvre droit à une contrepartie
// obligatoire en repos (50 % jusqu'à 20 salariés, 100 % au-delà, L3121-30 et L3121-38).
function _analyzeContingent(ctx, v, infos, sc) {
  if (ctx.c3239 || !ctx.contingent || ctx.hsAnnee == null) return;
  const lim = ctx.contingent, h = ctx.hsAnnee, pct = Math.round(h / lim * 100);
  if (h > lim) {
    const dep = h - lim;
    infos.push({ label: `Contingent dépassé : ${_leH(h)} / ${_leH(lim)} (${ctx.annee}). Repos dû pour les ${_leH(dep)} au-delà : ${_leH(dep * 0.5)} (20 salariés ou moins) ou ${_leH(dep)} (plus de 20)`,
                 article: 'L3121-30, L3121-38' });
    sc.push(foxFindScenario(4));
  } else if (pct >= 80) {
    infos.push({ label: `Contingent : ${_leH(h)} / ${_leH(lim)} (${pct} %) en ${ctx.annee}`, article: 'L3121-30' });
    sc.push(foxFindScenario(3));
  }
}

// ─── Fatigue (score calculé sur les 12 dernières semaines de M1) ──
function _analyzeBurnout(ctx, v, infos, sc) {
  if (ctx.burnoutScore < 40) return;
  infos.push({ label: `Charge de tes dernières semaines : ${ctx.burnoutScore}/100 (calculée sur tes heures M1 et M2, pas un avis médical)`, article: '' });
  // Pas de fiche santé (insomnie, démotivation…) : des heures saisies ne permettent pas de déduire un symptôme.
}

// ─── Score (0-100) ────────────────────────────────────────────────
function _computeRiskScore(violations, ctx) {
  const w = { critique: 30, 'élevé': 20, moyen: 10 };
  let s = violations.reduce((a, x) => a + (w[x.severity] || 5), 0);
  s += Math.min(20, ctx.burnoutScore * 0.2);
  const hs = Math.max(0, ctx.weeklyHours - ctx.seuil);
  s += Math.min(15, hs * 1.5);
  if (ctx.trend === 'hausse') s += 5;
  if (violations.length) s = Math.max(25, s);   // une limite dépassée n'est jamais « Sain »
  return Math.min(100, Math.round(s));
}

function _riskLevel(score) {
  if (score < 25) return { label: 'Sain',      color: '#4CAF50', emoji: '💚' };
  if (score < 50) return { label: 'Vigilance', color: '#FF8C42', emoji: '💛' };
  if (score < 75) return { label: 'Risque',    color: '#FF6B35', emoji: '🧡' };
  return                 { label: 'Danger',    color: '#E53935', emoji: '🔴' };
}

function _buildSummary(violations, score, ctx) {
  let nom = '';
  try { nom = localStorage.getItem('CCN_NOM') || ''; } catch (_) {}
  const ccn = nom ? ` [${nom}]` : '';
  if (!violations.length) return `✅ Dans les limites${ccn} : aucune durée maximale ni repos minimum dépassé.`;
  const top = violations.slice(0, 2).map(x => x.label).join(' · ');
  const suite = violations.length > 2 ? ` + ${violations.length - 2} autre${violations.length > 3 ? 's' : ''}` : '';
  return `⚠️ ${violations.length} limite${violations.length > 1 ? 's' : ''} dépassée${violations.length > 1 ? 's' : ''}${ccn} — ${top}${suite}`;
}

function _emptyEngineResult() {
  return { violations: [], infos: [], matchedScenarios: [], riskScore: 0,
           riskLevel: _riskLevel(0), burnoutSignal: false,
           summary: 'Aucune donnée', timestamp: new Date().toISOString() };
}

// foxScenarioEngine() (plus haut) reste pour les anciens appels.
