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
})();
