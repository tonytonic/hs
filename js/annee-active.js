/* SimulHeures — année d'exercice suivie par Fox, le jumeau numérique (M4) et le menu (14/12/2026)
   ACTIVE_YEAR_SUFFIX est l'exercice du compteur annuel (M1). Quand M1 n'est pas utilisé
   (aucune heure sup ni récup saisie sur son exercice) et que les heures sont suivies dans M2,
   c'est l'exercice en cours de M2 qui compte : M2 l'enregistre dans SH_EXO_M2 à chaque
   ouverture (il passe à l'année suivante après la clôture de décembre, une fois ouverte).
   Même règle que hs-officiel.js : M1 d'abord, sauf s'il est vide et que M2 a des heures.
   hsAnneeActive() → '2027' */
(function(){
  function m1Utilise(y){
    try{var d=JSON.parse(localStorage.getItem('DATA_REPORT_'+y)||'{}');
      for(var k in d){if(/^\d{4}-\d{2}-\d{2}$/.test(k)&&d[k]&&((+d[k].extra||0)>0||(+d[k].recup||0)>0))return true;}
    }catch(e){}
    return false;
  }
  window.hsAnneeActive=function(){
    var y1='';try{y1=localStorage.getItem('ACTIVE_YEAR_SUFFIX')||'';}catch(e){}
    if(!y1)y1=String(new Date().getFullYear());
    if(m1Utilise(y1))return y1;
    var y2='';try{y2=localStorage.getItem('SH_EXO_M2')||'';}catch(e){}
    if(/^\d{4}$/.test(y2)){
      try{var d2=localStorage.getItem('CA_HS_TRACKER_V1_DATA_'+y2);if(d2&&d2!=='{}')return y2;}catch(e){}
    }
    return y1;
  };
  /* Bornes de l'exercice affiché : M1 (EXERCISE_START_ / ANNUAL_DATE_) s'il est utilisé,
     sinon celles enregistrées par M2, sinon l'année civile.
     hsExerciceBornes('2027') → {debut:'2026-12-14', fin:'2027-12-12', source:'M2'} */
  window.hsExerciceBornes=function(annee){
    var y=String(annee),re=/^\d{4}-\d{2}-\d{2}$/,g=function(k){try{return localStorage.getItem(k)||'';}catch(e){return '';}};
    var d1=g('EXERCISE_START_'+y),f1=g('ANNUAL_DATE_'+y);
    if(m1Utilise(y)&&re.test(d1)&&re.test(f1))return {debut:d1,fin:f1,source:'M1'};
    try{var o=JSON.parse(g('SH_EXO_M2_BORNES')||'{}')||{};var b=o[y];
      if(b&&re.test(b.debut)&&re.test(b.fin)&&!m1Utilise(y))return {debut:b.debut,fin:b.fin,source:'M2'};}catch(e){}
    if(re.test(d1)&&re.test(f1))return {debut:d1,fin:f1,source:'M1'};
    return {debut:y+'-01-01',fin:y+'-12-31',source:'civil'};
  };
})();
