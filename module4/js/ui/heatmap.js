/**
 * Heatmap — Calendrier annuel redesigné
 * Affichage par mois avec couleurs de risque et légende claire
 */
(function(global){
'use strict';

class Heatmap {
  constructor(container){ this._container = container; }

  render(state){
    if(!this._container) return;
    // Convertit décimal → h:mm  ex: 8.25 → "8h15",  0.25 → "0h15"
    const fmtH = v => {
      if (!v) return '0h00';
      const h = Math.floor(v);
      const m = Math.round((v - h) * 60);
      return h + 'h' + String(m).padStart(2,'0');
    };
    const scores = state && state.scores;
    const norm   = state && state.norm;
    // Fusionner m1.days + données M2 (pour afficher les HS même si seulement M2 renseigné)
    const m1days = (state && state.raw && state.raw.m1 && state.raw.m1.days) || {};
    const m2raw  = (state && state.raw && state.raw.m2 && state.raw.m2.months) || {};
    const days   = Object.assign({}, ...Object.entries(m2raw).map(([mk, md]) => {
      const out = {};
      Object.entries(md.rawDays || {}).forEach(([d, hs]) => {
        const key = mk + '-' + String(d).padStart(2, '0');
        if (!m1days[key]) {  // M1 prioritaire
          const _s = String(hs).trim();
          const h = _s.includes(':')
            ? (parseFloat(_s.split(':')[0])||0) + (parseFloat(_s.split(':')[1])||0)/60
            : parseFloat(_s.replace(',','.')) || 0;
          if (h > 0) out[key] = { extra: h, recup: 0, absent: 0 };
        }
      });
      return out;
    }), m1days);
    const year   = (state && state.raw && state.raw.year) || new Date().getFullYear();

    const riskLevel = (extra, absent) => {
      if(absent) return 'absent';
      if(extra === undefined) return 'empty';
      if(extra >= 4) return 'crit';
      if(extra >= 2.5) return 'danger';
      if(extra >= 1) return 'warn';
      return 'ok';
    };

    const COLORS = {
      ok:     { bg:'rgba(0,255,204,0.25)',  label:'Journée normale' },
      warn:   { bg:'rgba(255,179,0,0.30)',  label:'+1 à 2.5h HS' },
      danger: { bg:'rgba(255,102,0,0.35)',  label:'+2.5 à 4h HS' },
      crit:   { bg:'rgba(255,34,68,0.45)',  label:'+4h HS et plus' },
      absent: { bg:'rgba(0,200,255,0.08)',  label:'Absence / repos' },
      empty:  { bg:'rgba(0,200,255,0.04)',  label:'Non renseigné' },
    };

    const MONTHS = ['Janv','Févr','Mars','Avr','Mai','Juin','Juil','Août','Sept','Oct','Nov','Déc'];

    // Stats de l'exercice affiché (26/09/2026) : du début de l'exercice à la clôture annuelle
    // (31/12 à défaut) — avant, toutes les années chargées de M1 et M2 étaient comptées.
    const _ld = d => d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
    // 14/12/2026 : bornes de l'exercice suivi (M1, ou M2 si M1 est vide) — js/annee-active.js
    const _bornes = window.hsExerciceBornes ? hsExerciceBornes(year) : null;
    const _exDeb = _bornes ? _bornes.debut : ((/^\d{4}-\d{2}-\d{2}$/.test(localStorage.getItem('EXERCISE_START_'+year)||'')) ? localStorage.getItem('EXERCISE_START_'+year) : year+'-01-01');
    const _exFin = _bornes ? _bornes.fin : ((/^\d{4}-\d{2}-\d{2}$/.test(localStorage.getItem('ANNUAL_DATE_'+year)||'')) ? localStorage.getItem('ANNUAL_DATE_'+year) : year+'-12-31');
    const _auj = _ld(new Date());
    const allEntries = Object.entries(days).filter(([k]) => k >= _exDeb && k <= _exFin && k <= _auj);
    const daysHS     = allEntries.filter(([,e]) => !e.absent && e.extra > 0).length;
    const totalHS    = allEntries.reduce((s,[,e]) => s + (e.extra||0), 0);
    const maxExtraDay = allEntries.reduce((m,[d,e]) => e.extra > m.v ? {d, v:e.extra} : m, {d:null,v:0});
    // Jours travaillés = tous les jours ouvrés depuis le 1er janvier jusqu'à aujourd'hui
    // Exclut : jours de repos configurés (CCN ou DTE), absences, fériés M1, vacances module4
    // FIX format compat : DTE_REST_DAYS peut être stocké soit en Array [0,6] (whatif-panel)
    // soit en Object {sat:true,sun:true} (autres modules) — on accepte les deux + versionné
    const _restSet = new Set();
    try {
      // 1) Tenter d'abord la version versionnée (DTE_REST_DAYS_VERSIONED) — la plus récente
      const _versionedRaw = localStorage.getItem('DTE_REST_DAYS_VERSIONED');
      if (_versionedRaw) {
        const _versions = JSON.parse(_versionedRaw);
        if (Array.isArray(_versions) && _versions.length > 0) {
          // Prendre la dernière version (la plus récente)
          const _last = _versions[_versions.length - 1];
          if (_last && Array.isArray(_last.jours)) {
            _last.jours.forEach(d => { if (typeof d === 'number') _restSet.add(d); });
          }
        }
      }
    } catch(_){}
    // 2) Si pas trouvé, fallback sur DTE_REST_DAYS (format Array OU Object)
    if (_restSet.size === 0) {
      try {
        const _raw = localStorage.getItem('DTE_REST_DAYS');
        if (_raw) {
          const _parsed = JSON.parse(_raw);
          if (Array.isArray(_parsed)) {
            // Format Array [0,6]
            _parsed.forEach(d => { if (typeof d === 'number') _restSet.add(d); });
          } else if (_parsed && typeof _parsed === 'object') {
            // Format Object {sat:true, sun:true, mon:false, ...}
            const _map = {sun:0, mon:1, tue:2, wed:3, thu:4, fri:5, sat:6};
            Object.entries(_parsed).forEach(([k,v]) => {
              if (v && _map.hasOwnProperty(k)) _restSet.add(_map[k]);
            });
          }
        }
      } catch(_){}
    }
    // 3) Fallback final : sat+dim par défaut si toujours vide
    if (_restSet.size === 0) {
      _restSet.add(0); _restSet.add(6);
    }
    // Compléter avec les jours de repos hebdo issus de la CCN active (si différents)
    try {
      if (typeof window.CCN_API !== 'undefined') {
        const idcc = parseInt(localStorage.getItem('CCN_IDCC') || '0');
        const grp = window.CCN_API.getGroupeForCCN(idcc);
        if (grp && Array.isArray(grp.joursReposHebdo)) {
          grp.joursReposHebdo.forEach(d => { if (typeof d === 'number') _restSet.add(d); });
        }
      }
    } catch(_) {}
    // Charger fériés et vacances (M1, M4, M5)
    const _feries = {};
    const _vacances = {};
    for (const y of [Number(year)-1, Number(year), Number(year)+1]) {
      try { const sd=JSON.parse(localStorage.getItem('SPECIAL_DAYS_'+y)||'{}'); Object.entries(sd).forEach(([d,t])=>{ if(t==='ferie') _feries[d]=true; }); } catch(_){}
      try { const fd=JSON.parse(localStorage.getItem('DTE_FERIES_'+y)||'{}'); Object.keys(fd).forEach(d=>{ _feries[d]=true; }); } catch(_){}
      try { const vac=JSON.parse(localStorage.getItem('DTE_VACANCES_'+y)||'{}'); Object.keys(vac).forEach(d=>{ _vacances[d]=true; }); } catch(_){}
      // M5 (Mizuki temps partiel) — partage les vacances avec M4 si présentes
      try { const vac5=JSON.parse(localStorage.getItem('M5_VACANCES_'+y)||'{}'); Object.keys(vac5).forEach(d=>{ _vacances[d]=true; }); } catch(_){}
    }
    // Date de début exercice — depuis EXERCISE_START_<year> (M1) ou défaut au 1er janvier
    const _exStartRaw = _exDeb;
    let _startYear;
    if (/^\d{4}-\d{2}-\d{2}$/.test(_exStartRaw)) {
      _startYear = new Date(_exStartRaw + 'T00:00:00');
    } else {
      _startYear = new Date(year, 0, 1);
    }
    const _today = new Date(); _today.setHours(0,0,0,0);
    let daysWorked = 0;
    let daysOff    = 0; // jours non travaillés (repos+férié+vacances+absence)
    const _finCompte = new Date(Math.min(_today.getTime(), new Date(_exFin + 'T00:00:00').getTime()));
    for (let d = new Date(_startYear); d <= _finCompte; d.setDate(d.getDate()+1)) {
      const dow = d.getDay();
      if (_restSet.has(dow)) { daysOff++; continue; } // jour de repos hebdo CCN exclu
      const dk = d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
      if (_feries[dk] || _vacances[dk]) { daysOff++; continue; } // férié ou vacances exclus
      const e = days[dk];
      if (e && e.absent) { daysOff++; continue; } // absence saisie exclue
      daysWorked++;
    }
    // Calculer depuis totalHS local (inclut M1+M2 mergés) — plus fiable que norm
    const _heatCCN = (typeof CCN_API !== 'undefined')
      ? (CCN_API.getGroupeForCCN(parseInt(localStorage.getItem('CCN_IDCC')||'0')) || {contingent:220})
      : {contingent:220};
    const _heatLimit = _heatCCN.contingent;
    const contingentPct = _heatCCN.sansContingent ? 0 : (totalHS > 0 ? (totalHS / _heatLimit) * 100 : (norm ? (norm._contingentPct || 0) : 0)); // 04/10/2026 : pas de contingent (IDCC 3239)

    // Génération des mois
    // 14/12/2026 : les mois de l'exercice (ex. décembre 2026 → décembre 2027 quand
    // l'exercice commence le 14/12), et plus seulement janvier → décembre.
    const _moisListe = [];
    { let cy = parseInt(_exDeb.slice(0,4),10), cm = parseInt(_exDeb.slice(5,7),10)-1;
      const fy = parseInt(_exFin.slice(0,4),10), fm = parseInt(_exFin.slice(5,7),10)-1;
      while ((cy < fy || (cy === fy && cm <= fm)) && _moisListe.length < 14) { _moisListe.push([cy, cm]); cm++; if (cm > 11) { cm = 0; cy++; } } }
    if (!_moisListe.length) for (let m = 0; m < 12; m++) _moisListe.push([Number(year), m]);
    const monthsHTML = _moisListe.map(([yr, m]) => {
      const year = yr;
      const monthKey = `${year}-${String(m+1).padStart(2,'0')}`;
      const daysInMonth = new Date(year, m+1, 0).getDate();
      const firstDow = new Date(year, m, 1).getDay(); // 0=dim

      // Cellules
      let cells = '';
      // Cases vides avant le 1er
      for(let i=0; i<firstDow; i++) cells += `<div></div>`;
      for(let day=1; day<=daysInMonth; day++){
        const dateKey = `${year}-${String(m+1).padStart(2,'0')}-${String(day).padStart(2,'0')}`;
        const entry   = days[dateKey];
        const dow     = new Date(year, m, day).getDay();
        // Jour de repos hebdo selon configuration utilisateur (DTE_REST_DAYS) ou CCN active
        // _restSet est calculé en début de fonction → respecte le choix dynamique de l'utilisateur
        const isRestDay = _restSet.has(dow);
        const dateObj  = new Date(year, m, day);
        const isPast   = dateObj <= new Date();
        const isFerie  = _feries[dateKey];
        const isVac    = _vacances[dateKey];
        let level, titleTxt;
        const horsExo = dateKey < _exDeb || dateKey > _exFin;
        if (horsExo) {
          level    = 'empty';
          titleTxt = `J${day} : hors exercice`;
        } else if (entry) {
          level    = riskLevel(entry.extra, entry.absent);
          titleTxt = entry.absent ? `J${day} : Absence` : `J${day} : +${entry.extra||0}h HS`;
        } else if (isRestDay) {
          level    = 'absent';
          // Libellé selon le jour : "Weekend" si sam/dim, "Repos hebdo" sinon
          const dayName = ['Dimanche','Lundi','Mardi','Mercredi','Jeudi','Vendredi','Samedi'][dow];
          const isClassicWE = (dow === 0 || dow === 6);
          titleTxt = isClassicWE ? `J${day} : Weekend (${dayName})` : `J${day} : Repos hebdo (${dayName})`;
        } else if (isFerie) {
          level    = 'absent';
          titleTxt = `J${day} : Jour férié`;
        } else if (isVac) {
          level    = 'absent';
          titleTxt = `J${day} : Vacances`;
        } else if (isPast) {
          level    = 'ok';  // jour ouvré passé sans HS = journée normale
          titleTxt = `J${day} : Journée normale`;
        } else {
          level    = 'empty';
          titleTxt = `J${day}`;
        }
        const col  = COLORS[level];
        const title = titleTxt;
        cells += `<div title="${title}" style="
          aspect-ratio:1;background:${col.bg};${horsExo?'opacity:.3;':''}
          border:1px solid ${level==='crit'?'rgba(255,34,68,0.4)':level==='danger'?'rgba(255,102,0,0.3)':'rgba(0,200,255,0.06)'};
          cursor:crosshair;transition:transform .1s;
          ${level==='crit'?'animation:cell-crit 1.5s ease-in-out infinite;':''}
        " onmouseover="this.style.transform='scale(1.6)';this.style.zIndex=10;this.style.position='relative'"
           onmouseout="this.style.transform='';this.style.zIndex=''"></div>`;
      }

      return `<div style="min-width:85px;">
        <div style="font-family:var(--font-mono);font-size:8px;color:var(--text-muted);
          text-align:center;margin-bottom:4px;letter-spacing:.1em;">${MONTHS[m]}${_moisListe.length>12||_moisListe[0][0]!==_moisListe[_moisListe.length-1][0]?' '+String(year).slice(2):''}</div>
        <div style="display:grid;grid-template-columns:repeat(7,1fr);gap:1px;">
          ${['D','L','M','M','J','V','S'].map(d=>`<div style="font-family:var(--font-mono);font-size:6px;color:var(--text-muted);text-align:center;">${d}</div>`).join('')}
          ${cells}
        </div>
      </div>`;
    }).join('');

    this._container.innerHTML = `
      <!-- Stats rapides -->
      <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:5px;margin-bottom:10px;">
        ${[
          ['JOURS TRAV.',     daysWorked + (daysOff>0 ? '<span style="font-size:10px;color:var(--text-muted);"> (-'+daysOff+' off)</span>' : ''), 'var(--animus)'],
          ['JOURS AVEC HS',    daysHS,     daysHS>50?'var(--orange)':daysHS>20?'var(--amber)':'var(--sync)'],
          // TOTAL HS masqué
          // CONTINGENT supprimé de l'affichage (décalage M4 vs M2 — affiché dans M2 uniquement)
          ['PIC HS/JOUR',      maxExtraDay.v ? '+'+fmtH(maxExtraDay.v) : '—', maxExtraDay.v>=4?'var(--red)':maxExtraDay.v>=2?'var(--amber)':'var(--sync)'],
        ].map(([l,v,col]) => `<div style="background:rgba(0,10,25,.9);border:1px solid rgba(0,200,255,0.1);padding:6px;text-align:center;" title="${l==='JOURS TRAV.' ? daysWorked+' jours réellement travaillés depuis début exercice. (-'+daysOff+' jours OFF : repos hebdo / fériés / vacances / absences). Total : '+(daysWorked+daysOff)+' jours calendaires écoulés.' : ''}">
          <div style="font-family:var(--font-hud);font-size:16px;font-weight:700;color:${col};">${v}</div>
          <div style="font-family:var(--font-mono);font-size:7px;color:var(--text-muted);">${l}</div>
        </div>`).join('')}
      </div>

      <!-- Légende -->
      <div style="display:flex;gap:10px;margin-bottom:10px;flex-wrap:wrap;align-items:center;
        padding:5px 8px;background:rgba(0,10,25,.6);border:1px solid rgba(0,200,255,0.08);">
        <span style="font-family:var(--font-mono);font-size:7px;color:var(--text-muted);letter-spacing:.1em;">LÉGENDE :</span>
        ${Object.entries(COLORS).map(([k,v]) => `
          <span style="display:flex;align-items:center;gap:4px;font-family:var(--font-mono);font-size:8px;color:var(--text-muted);">
            <span style="width:10px;height:10px;background:${v.bg};border:1px solid rgba(0,200,255,0.2);display:inline-block;"></span>
            ${v.label}
          </span>`).join('')}
      </div>

      <!-- Grille calendrier -->
      <div style="overflow-x:auto;-webkit-overflow-scrolling:touch;">
        <div style="display:grid;grid-template-columns:repeat(6,1fr);gap:8px;min-width:560px;">
          ${monthsHTML}
        </div>
      </div>`;
  }
}

global.Heatmap = Heatmap;
}(typeof window !== 'undefined' ? window : global));
