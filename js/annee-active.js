/* SimulHeures — année d'exercice suivie par Fox, le jumeau numérique (M4) et le menu (14/12/2026)
   ACTIVE_YEAR_SUFFIX est l'exercice du compteur annuel (M1). Quand M1 n'est pas utilisé
   (aucune heure sup ni récup saisie sur son exercice) et que les heures sont suivies dans M2,
   c'est l'exercice en cours de M2 qui compte. Même règle que hs-officiel.js : M1 d'abord,
   sauf s'il est vide et que M2 a des heures.
   L'exercice M2 est recalculé ici à partir de ses données (mêmes règles que paye/index.html :
   premier mois d'exercice, clôtures enregistrées, sinon dernier jour de fin de semaine du mois),
   pour que Fox et M4 soient à jour même si on ne passe pas par M2. Le menu l'enregistre
   aussi dans SH_EXO_M2 à chaque ouverture.
   hsAnneeActive() → '2027'
   hsExerciceBornes('2027') → {debut:'2026-12-14', fin:'2027-12-26', source:'M2'} */
(function(){
  var P='CA_HS_TRACKER_V1_';
  function get(k){try{return localStorage.getItem(k)||'';}catch(e){return '';}}
  function json(k){try{return JSON.parse(get(k)||'null');}catch(e){return null;}}
  function iso(d){return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');}
  var RE=/^\d{4}-\d{2}-\d{2}$/;

  function m1Utilise(y){
    var d=json('DATA_REPORT_'+y)||{};
    for(var k in d){if(RE.test(k)&&d[k]&&((+d[k].extra||0)>0||(+d[k].recup||0)>0))return true;}
    return false;
  }

  /* ── M2 : mêmes calculs que paye/index.html ── */
  function m2S(){var s=json(P+'SETTINGS')||{},v=parseInt(s.exoMois,10);return v>=1&&v<=12?v:1;}
  function exoDe(mk){var p=String(mk).split('-').map(Number),S=m2S();if(S===1)return String(p[0]);var deb=p[1]>=S?p[0]:p[0]-1;return String(S<=7?deb:deb+1);}
  function moisExo(N){N=parseInt(N,10);var S=m2S(),deb=S<=7?N:N-1,out=[];for(var i=0;i<12;i++){var d=new Date(deb,S-1+i,1);out.push(d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0'));}return out;}
  function closingDow(){
    var ds=1;
    try{if(window.CCN_API){var r=CCN_API.getGroupeForCCN(parseInt(get('CCN_IDCC')||'0',10));if(r&&r.debutSemaine)ds=r.debutSemaine;}}catch(e){}
    return (ds%7-1+7)%7;
  }
  function dernierJour(y,m,dow){var d=new Date(y,m+1,0);d.setDate(d.getDate()-((d.getDay()-dow+7)%7));return d.getDate();}
  var cache={};
  function data(y){if(!(y in cache))cache[y]=json(P+'DATA_'+y)||{};return cache[y];}
  function cloture(y,m){ /* y, m (0-11) → jour de clôture du mois */
    var mk=y+'-'+String(m+1).padStart(2,'0'),md=data(exoDe(mk))[mk],dow=closingDow();
    if(md&&typeof md.closing==='number'&&new Date(y,m,md.closing).getDay()===dow)return md.closing;
    return dernierJour(y,m,dow);
  }
  function m2Bornes(N){
    var ms=moisExo(N),a=ms[0].split('-').map(Number),z=ms[11].split('-').map(Number);
    var pm=new Date(a[0],a[1]-2,1),deb=new Date(pm.getFullYear(),pm.getMonth(),cloture(pm.getFullYear(),pm.getMonth())+1);
    var fin=new Date(z[0],z[1]-1,cloture(z[0],z[1]-1));
    return {debut:iso(deb),fin:iso(fin)};
  }
  function m2Utilise(){
    try{for(var i=0;i<localStorage.length;i++){var k=localStorage.key(i);
      if(k&&k.indexOf(P+'DATA_')===0){var d=json(k)||{};for(var mk in d){if(d[mk]&&d[mk].days&&Object.keys(d[mk].days).length)return true;}}}}catch(e){}
    return false;
  }
  function vide(o){return !o||!Object.keys(o).length;}
  function m2ExoEnCours(){
    cache={};
    var t=new Date(),mk=t.getFullYear()+'-'+String(t.getMonth()+1).padStart(2,'0'),y=exoDe(mk),nx=String(parseInt(y,10)+1);
    if(iso(t)>m2Bornes(y).fin&&!vide(data(nx)))return nx;
    return y;
  }

  window.hsAnneeActive=function(){
    var y1=get('ACTIVE_YEAR_SUFFIX')||String(new Date().getFullYear());
    if(m1Utilise(y1))return y1;
    if(m2Utilise()){try{return m2ExoEnCours();}catch(e){}}
    var y2=get('SH_EXO_M2');
    if(/^\d{4}$/.test(y2)&&!vide(json(P+'DATA_'+y2)))return y2;
    return y1;
  };
  window.hsExerciceBornes=function(annee){
    var y=String(annee),d1=get('EXERCISE_START_'+y),f1=get('ANNUAL_DATE_'+y);
    if(m1Utilise(y)&&RE.test(d1)&&RE.test(f1))return {debut:d1,fin:f1,source:'M1'};
    if(!m1Utilise(y)&&m2Utilise()){try{cache={};var b=m2Bornes(y);return {debut:b.debut,fin:b.fin,source:'M2'};}catch(e){}}
    if(RE.test(d1)&&RE.test(f1))return {debut:d1,fin:f1,source:'M1'};
    return {debut:y+'-01-01',fin:y+'-12-31',source:'civil'};
  };
  /* À chaque ouverture d'une page qui charge ce fichier (menu, Fox, M4) : on enregistre
     l'exercice M2 en cours, pour les pages qui écoutent les changements (événement storage). */
  try{if(m2Utilise()){var e=m2ExoEnCours();if(get('SH_EXO_M2')!==e)localStorage.setItem('SH_EXO_M2',e);}}catch(err){}
})();
