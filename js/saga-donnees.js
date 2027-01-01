/* SimulHeures — La Saga de Kitsune : lecture des données (22/12/2026)
   Une semaine terminée = un épisode. Ce fichier LIT les heures du compteur annuel (M1) et des heures
   mensualisées (M2) et décide de l'histoire. Il n'écrit rien dans M1, M2 ou Fox : sa seule clé est SAGA_ETAT.
   Partagé par menu.html (annonce d'un nouvel épisode) et fox/saga.html (le jeu).
   - Semaine : commence le jour prévu par la convention (debutSemaine), comme M1.
   - Heures sup : extra − récup − absence (congé payé : règle CP_JURIS_<exercice>), M1 d'abord, sinon M2, jour par jour.
   - Limites strictes, mêmes règles que Fox (moteur .60) : 10 h par jour, 48 h par semaine, 44 h sur 12 semaines,
     7 jours d'affilée ; IDCC 3239 : seulement les plafonds de la convention, pas de contingent.
   - XP : mêmes plafonds et même courbe de niveau que Fox ; le total vient de rpg_xp. */
(function(root){
  'use strict';
  var RE=/^\d{4}-\d{2}-\d{2}$/, M2='CA_HS_TRACKER_V1_DATA_', CLE='SAGA_ETAT';
  function p2(n){return String(n).padStart(2,'0');}
  function iso(d){return d.getFullYear()+'-'+p2(d.getMonth()+1)+'-'+p2(d.getDate());}
  function dat(k){return new Date(k+'T12:00:00');}
  function plus(k,n){var d=dat(k);d.setDate(d.getDate()+n);return iso(d);}
  function r2(x){return Math.round(x*100)/100;}
  function num(x){x=Number(x);return isFinite(x)&&x>0?x:0;}
  var FAUX=null; /* épisode d'exemple : données inventées, en mémoire seulement */
  function get(k){if(FAUX)return k in FAUX?FAUX[k]:null;try{return root.localStorage.getItem(k);}catch(e){return null;}}
  function json(k){try{var o=JSON.parse(get(k)||'null');return o&&typeof o==='object'?o:null;}catch(e){return null;}}
  function cles(){if(FAUX)return Object.keys(FAUX);var o=[];try{for(var i=0;i<root.localStorage.length;i++)o.push(root.localStorage.key(i));}catch(e){}return o;}

  /* Règles de la convention : même ordre que Fox (accord personnalisé, IDCC, droit commun) */
  function regles(){
    var def={seuil:35,taux1:25,palier1:8,taux_inter:null,palier_inter:0,taux2:50,contingent:220,maxHebdo:48,debutSemaine:1},r=null;
    var c=json('CCN_CUSTOM'); if(c&&num(c.seuil))r=c;
    if(!r&&root.CCN_API){try{r=root.CCN_API.getGroupeForCCN(parseInt(get('CCN_IDCC')||'0',10)||0);}catch(e){}}
    var o={},k;for(k in def)o[k]=def[k];if(r)for(k in r)if(r[k]!==null&&r[k]!==undefined)o[k]=r[k];
    return o;
  }
  function tranches(hs,r){
    var a=Math.min(hs,r.palier1),i=0,b=0,out=[];
    if(r.taux_inter&&r.palier_inter){i=Math.min(Math.max(hs-r.palier1,0),r.palier_inter);b=Math.max(hs-r.palier1-r.palier_inter,0);}
    else b=Math.max(hs-r.palier1,0);
    [[a,r.taux1],[i,r.taux_inter],[b,r.taux2]].forEach(function(x){x[0]=r2(x[0]);if(!(x[0]>0))return;
      var z=out[out.length-1];if(z&&z.taux===x[1])z.h=r2(z.h+x[0]);else out.push({h:x[0],taux:x[1]});});
    return out;
  }
  /* Courbe de Fox (fox/js/xp-system.js) */
  function besoin(n){return Math.floor(950+14*n);}
  function niveau(xp){var n=1,t=0;while(t+besoin(n)<=xp){t+=besoin(n);n++;}return {n:n,dans:Math.max(0,xp-t),besoin:besoin(n)};}
  function forme(n){return Math.min(10,Math.ceil(Math.min(Math.max(1,n),50)/5));}

  /* Tous les jours saisis : {date:{x,rec,abs,absHS,cp,src,ex}} */
  function jours(){
    var J={},ks=cles().sort(),m1=[],m2=[],vac={},fer={};
    ks.forEach(function(k){
      if(/^DATA_REPORT_\d{4}$/.test(k))m1.push(k.slice(-4));
      else if(k.indexOf(M2)===0&&/^\d{4}$/.test(k.slice(M2.length)))m2.push(k.slice(-4));
      else if(/^DTE_VACANCES_\d{4}$/.test(k)){var v=json(k)||{};for(var d in v)if(RE.test(d)&&v[d])vac[d]=1;}
    });
    m1.forEach(function(y){var o=json('DATA_REPORT_'+y)||{},juris=get('CP_JURIS_'+y)!=='false';
      /* jours fériés automatiques du compteur annuel : une journée en moins, sauf absence saisie à la main (même règle que M1) */
      if(get('AUTO_FERIE_'+y)==='true'){var sd=json('SPECIAL_DAYS_'+y)||{},de=(get('EXERCISE_START_'+y)||'').slice(0,10),au=(get('ANNUAL_DATE_'+y)||'').slice(0,10);
        for(var f in sd)if(sd[f]==='ferie'&&RE.test(f)&&(de||au?(!de||f>=de)&&(!au||f<=au):f.slice(0,4)===y)&&!(o[f]&&num(o[f].absent)>0))fer[f]=1;}
      for(var d in o){var e=o[d];if(!RE.test(d)||!e||typeof e!=='object')continue;
        var j={x:num(e.extra),rec:num(e.recup),abs:num(e.absent),cp:!!e.cp,src:'M1',ex:y};j.absHS=j.cp&&juris?0:j.abs;
        var a=J[d];if(a&&(a.x||a.rec||a.abs)&&!(j.x||j.rec||j.abs))continue;J[d]=j;}});
    m2.forEach(function(y){var o=json(M2+y)||{};
      for(var mk in o){if(!/^\d{4}-\d{2}$/.test(mk)||!o[mk]||!o[mk].days)continue;
        for(var q in o[mk].days){var h=num(parseFloat(o[mk].days[q])),n=parseInt(q,10);if(!h||!(n>=1&&n<=31))continue;
          var d=mk+'-'+p2(n);if(J[d])continue;J[d]={x:h,rec:0,abs:0,absHS:0,cp:false,src:'M2',ex:y};}}});
    return {J:J,vac:vac,fer:fer};
  }
  function decor(d){var x=dat(d),m=x.getMonth();if(m===11&&x.getDate()>=14)return 'fox-bg-noel';return ['fox-bg','fox-bg-2','fox-bg-3','fox-bg-4'][Math.floor(m/3)];}
  function semaineISO(d){var x=dat(d);x.setDate(x.getDate()-(x.getDay()+6)%7+3);var a=new Date(x.getFullYear(),0,4,12);return {n:1+Math.round(((x-a)/864e5-3+(a.getDay()+6)%7)/7),an:x.getFullYear()};}

  /* Variété : chaque élément tourne à son propre rythme (13 rencontres, 11 soirées, 7 démarches, 5 ciels…),
     donc deux semaines de suite ne se ressemblent jamais, et l'ensemble met des années à se répéter. */
  /* Titre de chaque épisode (le contenu est dans js/saga-episodes.js) */
  var T_EP={"golem-1":"Le dernier dossier","golem-2":"La pile qui repousse","golem-3":"La leçon d’Oru","golem-4":"Le Golem enragé","golem-5":"Vendredi, 17 h","reveil-1":"Cinq heures du matin","reveil-2":"La journée sans fin","reveil-3":"Raiko, plus vite que l’heure","reveil-4":"L’heure volée","reveil-5":"La dernière sonnerie","araignee-1":"Un message à 22 h","araignee-2":"La toile","araignee-3":"Le silence de Mizuki","araignee-4":"Mille notifications","araignee-5":"Hors connexion","hydre-1":"Le planning à trois têtes","hydre-2":"Deux têtes repoussent","hydre-3":"L’équipe","hydre-4":"La réunion de trop","hydre-5":"Une seule tête","ombre-1":"L’Ombre du dimanche soir","ombre-2":"Debout sept jours","ombre-3":"Le thé de Zenji","ombre-4":"Face à face","ombre-5":"Dormir est une victoire","gardien-1":"Le Gardien du compteur","gardien-2":"Le bouclier","gardien-3":"Les pages d’Oru","gardien-4":"La brèche","gardien-5":"Le sablier brisé","dragon-1":"Tout est urgent","dragon-2":"Le ciel en feu","dragon-3":"Le conseil des alliés","dragon-4":"Dragon noir","dragon-5":"La priorité","banc":"Le banc de l’étang","valeur":"Ce que vaut une heure","lettre":"Une lettre à moi-même","non":"Dire non","premier-jour":"Le premier jour","ancien":"Le dernier jour du vieux hibou","silence":"Quand le bruit s’arrête","collegue":"Le collègue qui ne dit rien","cafe":"Lundi matin, café","fiche":"La fiche de paie","midi":"La pause de midi","devoirs":"Le problème de maths","marche":"Le marché du samedi","pluie":"Sous le même parapluie","menage":"Le grand ménage","echecs":"La partie d’échecs","anniversaire":"L’anniversaire oublié","demenagement":"Le déménagement de Raiko","concert":"La première note","panne":"La panne","soir":"Un soir ordinaire","premier-matin":"Le premier matin","plage":"Le téléphone au fond du sac","mer":"Au large","cabane":"La cabane sous la neige","etoiles":"La nuit dehors","desert":"Rien à l’horizon","retour":"Le dernier soir des vacances","nouvel-an":"Dix, neuf, huit…","noel":"Le soir de Noël","halloween":"La nuit des masques","premier-mai":"Un brin de muguet","golem2-1":"La pile du voisin","golem2-2":"Ce qu’on ne m’a pas appris","golem2-3":"À deux contre la montagne","reveil2-1":"Vingt-deux heures, bonjour","reveil2-2":"Le monde à l’envers","reveil2-3":"L’aube","araignee2-1":"Répondre à tous","araignee2-2":"Le groupe sans moi","araignee2-3":"De vive voix","hydre2-1":"La chaise vide","hydre2-2":"Le jeu des chaises","hydre2-3":"Tout le monde assis","ombre2-1":"Elle dit que ça va","ombre2-2":"Tout ce qu’elle porte","ombre2-3":"La liste à deux","gardien2-1":"Il ne sait plus","gardien2-2":"Le livre d’à côté","gardien2-3":"Treize contre une porte","dragon2-1":"La fumée","dragon2-2":"Sous la racine","dragon2-3":"Ce qui était urgent","merci":"Le mot qui manque","promotion":"La proposition","erreur":"L’erreur","savoir-faire":"Ce que je sais faire","temps-perdu":"Le temps perdu","plus-tard":"Plus tard","recette":"La recette de grand-mère","match":"Six à zéro","chat-perdu":"Le chat d’en face","file":"La file d’attente","voisin":"Le voisin du dessus","kermesse":"Le stand des gâteaux","potager":"Trois radis","volcan":"L’île au volcan","perdus":"Perdus","sous-marin":"Sous la surface","manoir":"La chambre du fond","carte":"La carte à l’envers","maison":"Partir sans bouger","anciens":"Chez les anciens","nouvel-an-2":"La première minute","noel-2":"Le Noël de ceux qui travaillent","halloween-2":"Le fantôme prend sa retraite","premier-mai-2":"Le banc du premier mai","tournoi-1":"L’affiche","tournoi-2":"Le match d’essai","tournoi-3":"Raiko contre le vent","tournoi-4":"La veille","tournoi-5":"L’ours endormi","tournoi-6":"La montagne et le livre","tournoi-7":"La finale","tournoi-8":"La coupe","ligue-1":"Le pacte","ligue-2":"Bison et la montagne","ligue-3":"Le raccourci de Raiko","ligue-4":"Le fil de Mizuki","ligue-5":"Zenji pose une question","ligue-6":"Oru et les pages perdues","ligue-7":"Celui qui n’a pas peur du noir","ligue-8":"Tous","lanternes-1":"La nuit où tout s’est éteint","lanternes-2":"La lanterne de midi","lanternes-3":"La lanterne du soir","lanternes-4":"La lanterne du silence","lanternes-5":"La lanterne du dimanche","lanternes-6":"La lanterne du rire","lanternes-7":"La septième","lanternes-8":"Le pont","salle-1":"La porte blanche","salle-2":"La leçon de Raiko","salle-3":"La leçon de Bison","salle-4":"La leçon de Zenji","salle-5":"La dernière leçon","equipes-1":"Il faut être deux","equipes-2":"Marcher sur les pieds","equipes-3":"La foudre et la pierre","equipes-4":"Les petits et les anciens","equipes-5":"Le dîner d’avant","equipes-6":"Papa et maman contre Mimizuku","reve-miroirs":"La salle des dix miroirs","reve-avant":"Celui que j’étais","reve-apres":"Celui qui m’attend","reve-vol":"La nuit où je volais","reve-bureau":"Le bureau sans fin","reve-petit":"Le rêve de Mimizuku","reve-escalier":"L’escalier dans le ciel","reve-armure":"L’armure trop lourde","reve-mizuki":"Ce que Mizuki voit la nuit","reve-monstres":"La nuit des sept fauteuils","avant-mizuki":"La fille au carnet","avant-zenji":"Le premier jour de Zenji","avant-oru":"Le livre volé","avant-raiko":"Le jour où Raiko s’est arrêté","avant-bison":"L’épaule de Bison","avant-mimizuku":"Pourquoi Mimizuku est un hibou","avant-carnet":"Le premier carnet","avant-monstres":"La première feuille","avant-hibou":"La lampe du vieux hibou","petit-cape":"La cape trop grande","petit-lit":"Le monstre sous le lit","petit-course":"La course de l’école","petit-club":"Le club des petits héros","petit-dent":"La dent","petit-question":"La grande question","petit-chef":"Mimizuku, chef pour un jour"};
  var POOL={"vie": ["cafe", "fiche", "midi", "devoirs", "marche", "pluie", "menage", "echecs", "anniversaire", "demenagement", "concert", "panne", "soir", "recette", "match", "chat-perdu", "file", "voisin", "kermesse", "potager"], "petit": ["petit-cape", "petit-lit", "petit-course", "petit-club", "petit-dent", "petit-question", "petit-chef"], "reflexion": ["banc", "valeur", "lettre", "non", "premier-jour", "ancien", "silence", "collegue", "merci", "promotion", "erreur", "savoir-faire", "temps-perdu", "plus-tard"], "reves": ["reve-miroirs", "reve-avant", "reve-apres", "reve-vol", "reve-bureau", "reve-petit", "reve-escalier", "reve-armure", "reve-mizuki", "reve-monstres"], "origines": ["avant-mizuki", "avant-zenji", "avant-oru", "avant-raiko", "avant-bison", "avant-mimizuku", "avant-carnet", "avant-monstres", "avant-hibou"], "vacances": ["premier-matin", "plage", "mer", "cabane", "etoiles", "desert", "retour", "volcan", "perdus", "sous-marin", "manoir", "carte", "maison", "anciens"]};
  /* Le monstre de la semaine : un par limite dépassée. Plusieurs limites la même semaine : le Dragon des urgences. */
  var MONSTRE={semaine:'golem',jour:'reveil',moyenne:'hydre',repos:'ombre',contingent:'gardien',plusieurs:'dragon'},NOM_M={golem:'le Golem des dossiers',reveil:'le Réveil-démon',araignee:'l’Araignée des messages',hydre:'l’Hydre des plannings',ombre:'l’Ombre de fatigue',gardien:'le Gardien du compteur',dragon:'le Dragon des urgences'};
  /* les histoires en chapitres, dans l'ordre où elles arrivent (nombre de chapitres) : monstres, puis entre deux un tournoi, une quête, une alliance… */
  var ARCS={golem:5,tournoi:8,araignee:5,ombre:5,reveil:5,lanternes:8,hydre:5,gardien:5,salle:5,dragon:5,ligue:8,golem2:3,araignee2:3,equipes:6,ombre2:3,reveil2:3,hydre2:3,gardien2:3,dragon2:3},FETE={an:'nouvel-an',noel:'noel',halloween:'halloween',muguet:'premier-mai'},
      PREMIERE='2026-12-25'; /* premier épisode : la dernière semaine terminée au lancement (1er janvier 2027), quel que soit son jour de début. Rien d'avant n'est montré. */
  /* L'ordre n'est pas fixe : il se construit semaine après semaine, avec la vraie vie de la personne.
     - limite dépassée : la saga du monstre de cette limite commence, ou reprend là où elle en était (une semaine sur trois reste calme) ;
     - congés : un épisode de vacances ; grande fête : son épisode, un nouveau chaque année ;
     - semaine ordinaire : la saga en cours avance d'un chapitre ; un épisode calme s'intercale une semaine sur deux
       sans heures sup, une sur trois sinon. Faire plus d'heures ne débloque donc jamais de meilleurs épisodes.
     Tout le monde repart du chapitre 1 au lancement.
     AUCUN ÉPISODE NE REVIENT tant qu'il en reste un jamais vu : quand une famille est finie, on pioche dans les autres.
     Un épisode déjà regardé reste celui de sa semaine, même si la personne corrige ensuite ses heures (SAGA_ETAT.epVus). */
  function choisir(W){
    var ch,cours,vu,sans=0,tour=0,raz=false,figes=etat().epVus||{};
    function neuf(){ch={};cours=null;vu={};}
    neuf();
    function arcDe(id){var a=/^(.+)-(\d)$/.exec(id);return a&&ARCS[a[1]]?a:null;}
    function saut(m){while((ch[m]||0)<ARCS[m]&&vu[m+'-'+((ch[m]||0)+1)])ch[m]=(ch[m]||0)+1;}
    function reste(m){saut(m);return (ch[m]||0)<ARCS[m];}
    function combat(m){m=m||cours;if(!m||!reste(m)){m=null;for(var k in ARCS)if(reste(k)){m=k;break;}}if(!m){cours=null;return null;}ch[m]=(ch[m]||0)+1;cours=ch[m]<ARCS[m]?m:null;return m+'-'+ch[m];}
    /* le monstre d'une limite dépassée : sa première saga, puis la deuxième une fois la Ligue vaincue */
    function saga(x){return reste(x)?x:!reste('ligue')&&reste(x+'2')?x+'2':null;}
    function pige(L){for(var i=0;i<L.length;i++){var r=POOL[L[i]].filter(function(x){return !vu[x];});if(r.length)return r[0];}return null;}
    W.forEach(function(e,ie){
      if(!raz&&e.fin>=PREMIERE){raz=true;neuf();sans=0;tour=0;}
      var id=figes[e.cle],f=FETE[e.v.fete],m=null;
      if(!id||!T_EP[id]){id=null;
        /* semaines variées (avec et sans heures sup sur les 8 dernières) : calme quand il n'y en a pas, combat quand il y en a,
           avec une pause au bout de 4 combats. Semaines toutes pareilles : on alterne, sinon ce serait toujours la même chose. */
        var zero=0,avec=0;for(var z=Math.max(0,ie-7);z<=ie;z++){var q8=W[z];if(q8.type==='conges')continue;if(q8.hs>0)avec++;else zero++;}
        var mixte=zero>0&&avec>0,calme=mixte?(e.hs>0?sans>=4:true):sans>=(e.hs>0?2:1),GC=['vie','petit','reflexion','reves','origines'],duo=GC.slice(tour%5).concat(GC.slice(0,tour%5));
        if(f)id=!vu[f]?f:!vu[f+'-2']?f+'-2':null;
        if(e.boss&&sans<2&&(!id||e.boss==='plusieurs')){
          var C=[MONSTRE[e.boss]];e.limites.forEach(function(l){C.push(MONSTRE[l.t]);});if(e.franchi)C.push(MONSTRE.contingent);
          C=C.map(saga).filter(Boolean);m=C.filter(function(x){return x===cours;})[0]||C[0]||null;if(m)id=combat(m);}
        if(!id&&e.type==='conges')id=pige(['vacances'].concat(duo));
        if(!id&&calme){id=pige(duo);if(id)tour++;}
        if(!id)id=combat(null)||pige(duo.concat('vacances'));
        if(!id){neuf();id=combat(null);}                                          /* tout a été vu : on recommence */
      }else{var w=arcDe(id);if(w){ch[w[1]]=Math.max(ch[w[1]]||0,+w[2]);cours=ch[w[1]]<ARCS[w[1]]?w[1]:null;}}
      vu[id]=1;
      var arc=arcDe(id);sans=arc?sans+1:0;
      e.ep=id;e.monstre=arc?NOM_M[arc[1].replace(/2$/,'')]||null:null;e.titre=T_EP[id];e.chapitre=arc?+arc[2]:0;e.chapitres=arc?ARCS[arc[1]]:0;
    });
  }
  var CIELS={'fox-bg':['clair','aurore','brume','nuit','tempete'],'fox-bg-2':['clair','pluie','couchant','nuit','brume'],'fox-bg-3':['clair','couchant','orage','nuit','pluie'],'fox-bg-4':['clair','orage','brume','nuit','pluie'],'fox-bg-noel':['clair','aurore','tempete','nuit','brume']};
  var DATES={'01-01':'an','01-06':'rois','02-02':'crepes','02-14':'amour','03-20':'printemps','04-01':'avril','05-01':'muguet','06-21':'musique','07-14':'national','08-12':'etoiles','10-31':'halloween','12-25':'noel'};
  function paques(y){var a=y%19,b=Math.floor(y/100),c=y%100,d=Math.floor(b/4),e=b%4,f=Math.floor((b+8)/25),g=Math.floor((b-f+1)/3),h=(19*a+b-d-g+15)%30,i=Math.floor(c/4),k=c%4,l=(32+2*e+2*i-h-k)%7,m=Math.floor((a+11*h+22*l)/451),n=h+l-7*m+114;return y+'-'+p2(Math.floor(n/31))+'-'+p2(n%31+1);}
  function feteDe(jours){var f=null;jours.forEach(function(j){f=f||DATES[j.d.slice(5)]||(paques(+j.d.slice(0,4))===j.d?'paques':null);});return f;}

  function construire(auj,historique){
    auj=auj||iso(new Date());
    var R=regles(),D=jours(),J=D.J,vac=D.vac,fer=D.fer,ds=(R.debutSemaine||1),ds0=ds%7;
    var dates=Object.keys(J).filter(function(d){return J[d].x||J[d].rec||J[d].abs;}).concat(Object.keys(vac)).sort();
    dates=dates.filter(function(d){return d<=auj;});
    if(!dates.length)return [];
    function lundi(d){var x=dat(d);return plus(d,-((x.getDay()-ds0+7)%7));}
    var c3239=!!R.sansContingent,maxSem=c3239?(R.maxHebdo||48):48,maxEnMoy=c3239&&!!R.maxHebdoMoyenne;
    var nMoy=c3239?(R.maxMoyenneSemaines||0):12,maxMoy=c3239?(R.maxMoyenne||48):44;
    var debut=lundi(dates[0]),lim=lundi(plus(auj,-7*208));if(debut<lim)debut=lim;
    var W=[],dernierAvecSaisie='',cum={},courant=lundi(auj);
    for(var w=debut;w<=courant;w=plus(w,7)){
      var ex='',bases={};
      var e={cle:w,fin:plus(w,6),jours:[],hs:0,total:0,conges:0,offs:0,saisies:0,src:{}},sx=0,sr=0,sa=0,capJ=0,moy=0,M1=false;for(var z=0;z<7;z++){var jz=J[plus(w,z)];if(jz&&jz.src==='M1')M1=true;}
      for(var i=0;i<7;i++){
        var d=plus(w,i),j=J[d]||null;
        if(j){e.src[j.src]=1;ex=ex||j.ex;}
        var by=j?j.ex:d.slice(0,4);if(!(by in bases))bases[by]=R.seuil;
        var base=bases[by],bj=i<5?base/5:0,pause=0,h=bj,ferie=M1&&i<5&&!!fer[d];
        if(j){sx+=j.x;sr+=j.rec+j.absHS;if(i<5)sa+=j.absHS;capJ+=Math.min(5,j.x);pause=j.rec+j.abs;h=bj+j.x-pause;if(j.x||j.rec||j.abs)e.saisies++;}
        if(ferie){sa+=bj;h=Math.max(0,(j?j.x-j.rec:0));}
        if(vac[d]&&!(j&&j.x)){pause=Math.max(pause,bj);h=0;}
        h=r2(Math.max(0,h));
        var libre=h===0,cong=libre&&i<5&&(pause>0)&&!ferie;
        if(cong)e.conges++;if(libre)e.offs++;
        moy+=cong?bj:h; e.total+=h;
        /* Au-delà de 13 h, impossible avec 11 h de repos : la semaine a sans doute été saisie en une fois */
        e.jours.push({d:d,js:dat(d).getDay(),h:h,x:j?r2(j.x):0,conge:cong,cp:!!(j&&j.cp)||!!vac[d],groupe:h>13});
      }
      e.base=R.seuil;
      e.ex=ex||e.fin.slice(0,4);/* même calcul que le compteur annuel : les absences et les fériés réduisent la semaine, une récup n'efface pas les heures sup */
      e.hs=r2(Math.max(0,Math.max(0,R.seuil-sa)+sx-R.seuil));e.total=r2(e.total);e.pourMoyenne=e.conges>=3?e.base:moy;
      e.xpH=Math.max(0,Math.min(35,capJ)-sr);
      e.enCours=w===courant;if(e.saisies||e.conges)dernierAvecSaisie=w;
      W.push(e);
    }
    /* Contingent : cumul de l'exercice, calé sur le total officiel du module */
    var tot={};W.forEach(function(e){tot[e.ex]=(tot[e.ex]||0)+e.hs;});
    var dec={};Object.keys(tot).forEach(function(y){var o=null;try{o=root.hsOfficiel&&!FAUX?root.hsOfficiel(y):null;}catch(x){}dec[y]=o&&o.total>tot[y]?o.total-tot[y]:0;});
    /* XP : le total de Fox moins ce qui a été gagné après chaque semaine */
    var an={},somme=0;W.forEach(function(e){var a=an[e.ex]||0,g=Math.min(e.xpH,Math.max(0,450-a));an[e.ex]=a+g;e.xp=Math.floor(g*100);somme+=e.xp;});
    /* Le total est celui de Fox, jamais plus : si Fox a déjà compté ces heures, on prend son XP tel quel ;
       sinon, ce qu'il créditera à sa prochaine ouverture (le plus grand des deux modules, sans les additionner). */
    var par={M1:0,M2:0};W.forEach(function(e){for(var m in e.src)par[m]+=e.xp;});
    var rpg=num(get('rpg_xp')),credit=Math.max(par.M1,par.M2),lc=json('FOX_LAST_CUMUL');
    var total=rpg&&lc&&Math.max(num(lc.m1),num(lc.m2))*100>=credit-50?rpg:Math.max(rpg,credit),reste=somme,energie=100;
    W.forEach(function(e,i){
      e.xpAvant=Math.max(0,total-reste);reste-=e.xp;var xp=e.xpApres=Math.max(0,total-reste);e.nivAvant=niveau(e.xpAvant);e.nivApres=niveau(xp);
      e.formeAvant=forme(e.nivAvant.n);e.forme=forme(e.nivApres.n);e.evolution=e.forme>e.formeAvant;
      cum[e.ex]=(cum[e.ex]===undefined?dec[e.ex]:cum[e.ex]);var av=cum[e.ex];cum[e.ex]=av+e.hs;
      e.contingent=c3239?null:{max:R.contingent,avant:r2(av),apres:r2(cum[e.ex]),pct:Math.round(cum[e.ex]/R.contingent*100)};
      e.franchi=!c3239&&e.hs>0&&av<=R.contingent&&cum[e.ex]>R.contingent;
      e.auDela=!c3239&&e.hs>0&&cum[e.ex]>R.contingent;
      e.tranches=tranches(e.hs,R);
      /* Limites dépassées */
      var L=[],pause=e.conges>=3;
      if(e.saisies&&!pause){
        if(!maxEnMoy&&e.total>maxSem)L.push({t:'semaine',max:maxSem,trop:r2(e.total-maxSem)});
        if(!c3239){
          var jl=e.jours.filter(function(j){return j.h>10&&!j.groupe;});if(jl.length)L.push({t:'jour',n:jl.length,h:Math.max.apply(null,jl.map(function(j){return j.h;})),max:10});
          if(e.jours.every(function(j){return j.h>0;}))L.push({t:'repos'});
        }
      }
      if(nMoy&&i>=nMoy-1&&e.hs>0){var s=0;for(var k=i-nMoy+1;k<=i;k++)s+=W[k].pourMoyenne;e.moyenne=r2(s/nMoy);if(e.moyenne>maxMoy)L.push({t:'moyenne',n:nMoy,max:maxMoy,h:e.moyenne});}
      e.limites=L;
      /* Une seule saisie dans la semaine : c'est peut-être toute la semaine notée d'un coup → on signale, sans boss */
      e.aVerifier=L.length===1&&L[0].t==='jour'&&e.saisies===1;
      var lourd=e.total>R.seuil+.6*(maxSem-R.seuil);
      e.type=pause?'conges':L.length&&!e.aVerifier?'boss':e.franchi?'contingent':e.hs===0?'calme':lourd||e.aVerifier?'combat':'pieces';
      /* Énergie : baisse avec les heures en plus, remonte avec le repos. Elle ne vient QUE du jeu. */
      e.energieAvant=energie;
      var bas=Math.max(6,energie-Math.round(e.hs*3+L.length*14)),rep=Math.max(0,e.offs)*9+(e.hs===0?14:0)+e.conges*7;
      energie=Math.min(100,bas+rep);e.energieBasse=bas;e.energie=energie;
      e.victoire=!(e.type==='boss'&&e.offs===0);
      e.decor=decor(plus(e.cle,3));var si=semaineISO(plus(e.cle,3));e.numero=si.n;e.saison=Math.max(2027,si.an);
      var n=Math.round(dat(e.cle).getTime()/6048e5),v=e.v={n:n,rencontre:n%13,repos:0,allure:0,ciel:CIELS[e.decor][n%5],niveau:n%5,fete:feteDe(e.jours),espece:0,fin:0};
      v.coup=n;v.fin=n%7;
      e.recit=0;
      e.boss=null;if(e.type==='boss')['repos','semaine','jour','moyenne'].some(function(k){return L.some(function(l){return l.t===k;})?(e.boss=k,true):false;});else if(e.type==='contingent')e.boss='contingent';
      e.nLimites=L.length+(e.franchi?1:0);if(e.boss&&e.boss!=='repos'&&e.nLimites>1)e.boss='plusieurs';
      e.jourMax=r2(Math.max.apply(null,e.jours.map(function(j){return j.groupe?0:j.h;})));var jm=Math.round((e.jourMax-Math.floor(e.jourMax))*60);e.jourMax=Math.floor(e.jourMax)+' h'+(jm?' '+p2(jm):'');
      e.theme=e.boss||e.type;
      e.src=Object.keys(e.src).join(' et ');e.ds=ds;e.seuil=R.seuil;e.maxSem=maxSem;e.maxEnMoy=maxEnMoy;e.c3239=c3239;
      /* pas de saisie récente : l'appli n'est plus remplie, on ne raconte rien */
      e.vide=!e.saisies&&!e.conges;
    });
    W.forEach(function(e,i){if(!e.vide)return;var a=0;for(var k=Math.max(0,i-3);k<i;k++)if(!W[k].vide)a=1;e.muet=!a;});
    W=W.filter(function(e){return !e.enCours&&!e.muet;});choisir(W);
    /* 01/01/2027 : les semaines d'avant le lancement comptent pour l'XP et le niveau, mais ne sont pas des épisodes (sauf exemple, démo et Sandbox) */
    return historique||FAUX||root.SAGA_TEST?W:W.filter(function(e){return e.fin>=PREMIERE;});
  }

  /* les semaines d'exemple gardent la convention de la personne */
  function faux(o,f){['CCN_IDCC','CCN_CUSTOM'].forEach(function(k){var v=get(k);if(v!=null&&!(k in o))o[k]=v;});FAUX=o;try{return f();}finally{FAUX=null;}}
  /* XP réel de la personne : la forme de Kitsune ne dépasse jamais ce qu'elle a débloqué */
  function xpActuel(){try{var E=construire(null,true);if(E.length)return E[E.length-1].xpApres;}catch(e){}return num(get('rpg_xp'));}
  function exemple(){
    var reel=String(xpActuel());
    var a=iso(new Date()),d=dat(a);d.setDate(d.getDate()-(d.getDay()+6)%7-7);var o={},k=iso(d);
    [4,3,3,3,2].forEach(function(x,i){o[plus(k,i)]={extra:x};});
    var S={rpg_xp:reel};S['DATA_REPORT_'+k.slice(0,4)]=JSON.stringify(o);
    return faux(S,function(){var E=construire(a);return E[E.length-1];});
  }
  /* Démo (fox/saga.html?demo) : 52 semaines inventées qui passent par tous les cas */
  function annee(){
    var a=iso(new Date()),d=dat(a);d.setDate(d.getDate()-(d.getDay()+6)%7-7*52);var S={rpg_xp:'52600'},cp={absent:7,cp:true},o={},
      M=[[1,0,2],[2,2,3,3,2],[],[1,1,1],[4,3,3,3,2],[0,2,0,2],[],[3,3,2,2,2],[2],[cp,cp,cp,cp,cp],[1,2,1,2,1],[2,2,2,2,2,4],[1,1],[1,1,1,1,1,3,2],[],[3,2,3,2,2],[0,0,4]];
    for(var i=0;i<52;i++){var k=plus(iso(d),7*i),m=M[i%M.length];m.forEach(function(x,j){if(x){var q=plus(k,j),y=q.slice(0,4);(o[y]=o[y]||{})[q]=typeof x==='object'?x:{extra:x};}});}
    for(var y in o)S['DATA_REPORT_'+y]=JSON.stringify(o[y]);
    return faux(S,function(){return construire(a);});
  }
  function etat(){return json(CLE)||{};}
  function maj(o){var e=etat();for(var k in o)e[k]=o[k];try{root.localStorage.setItem(CLE,JSON.stringify(e));}catch(x){}return e;}
  /* Annonce dans le menu : 'proposer' (jamais demandé), 'episode' (activé, nouvel épisode) ou null */
  var DEBUT='2027-01-01';   /* lancement : avant cette date, rien n'est affiché dans le menu ni dans Fox (SAGA_TEST : Sandbox seulement) */
  function ouverte(auj){return !!root.SAGA_TEST||(auj||iso(new Date()))>=DEBUT;}
  function nouveau(e){var s=etat();return !!e&&!e.exemple&&!(s.vu&&s.vu>=e.cle)&&(dat(iso(new Date()))-dat(e.fin))/864e5<=28;}
  function annonce(auj){
    auj=auj||iso(new Date());var s=etat();if(s.actif===false||!ouverte(auj))return null;
    var E=construire(auj),d=E[E.length-1],vieux=!d||(dat(auj)-dat(d.fin))/864e5>28;
    /* première ouverture du menu après le lancement : on présente la Saga à tout le monde, une fois par jour, deux fois au plus */
    if(s.actif!==true){if(s.propose===auj)return null;if(vieux){d=exemple();d.exemple=true;}return {quoi:'proposer',ep:d};}
    if(vieux)return null;
    if(s.vu&&s.vu>=d.cle)return null;
    if(s.tard===d.cle+'|'+auj||(s.reports===d.cle&&s.nReports>=2))return null;
    return {quoi:'episode',ep:d};
  }
  function plusTard(ep,auj){auj=auj||iso(new Date());var s=etat();return maj({tard:ep.cle+'|'+auj,reports:ep.cle,nReports:s.reports===ep.cle?(s.nReports||0)+1:1});}
  function h(x){var a=Math.floor(x+1e-9),m=Math.round((x-a)*60);if(m===60){a++;m=0;}return a+' h'+(m?' '+p2(m):'');}
  var MOIS=['janvier','février','mars','avril','mai','juin','juillet','août','septembre','octobre','novembre','décembre'];
  function periode(e){var a=dat(e.cle),b=dat(e.fin),j=function(d){return d.getDate()===1?'1er':d.getDate();};return j(a)+(a.getMonth()===b.getMonth()?'':' '+MOIS[a.getMonth()])+' au '+j(b)+' '+MOIS[b.getMonth()];}
  function resume(e){
    if(e.type==='conges')return e.conges+' jours de pause';
    if(e.type==='calme')return 'Aucune heure sup notée';
    var L={semaine:'plus de '+h(e.maxSem)+' dans la semaine',jour:'une journée à plus de 10 h',moyenne:'moyenne trop haute',repos:'aucun jour de repos'};
    return h(e.hs)+' sup'+(e.limites.length?', '+L[e.limites[0].t]:e.franchi?', contingent dépassé':'');
  }
  root.Saga={exemple:exemple,xpActuel:xpActuel,ouverte:ouverte,nouveau:nouveau,annee:annee,construire:construire,annonce:annonce,plusTard:plusTard,etat:etat,maj:maj,h:h,periode:periode,resume:resume,niveau:niveau,forme:forme,regles:regles,CLE:CLE};
  if(typeof module!=='undefined'&&module.exports)module.exports=root.Saga;
})(typeof window!=='undefined'?window:globalThis);
