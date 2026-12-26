/* SimulHeures — La Saga de Kitsune : annonce dans le menu (22/12/2026)
   À partir du 1er janvier 2027, première ouverture du menu : on présente la Saga (« Voir mon premier épisode » ou « Ça ne m’intéresse pas »).
   Refusée, elle reste dans Fox, sans aucune annonce.
   Ensuite, seulement si c'est activé : une fenêtre quand une semaine terminée donne un nouvel épisode.
   Réglage dans Paramètres du menu. Lit M1 et M2, n'écrit que la clé SAGA_ETAT. Demande js/saga-donnees.js. */
(function(){
  if(!window.Saga)return;
  var boite=null;
  function fermer(){if(boite){boite.remove();boite=null;document.removeEventListener('keydown',touche);}}
  function touche(e){if(e.key==='Escape'&&boite)boite.plusTard();}
  function el(t,css,txt){var n=document.createElement(t);n.style.cssText=css;if(txt!==undefined)n.textContent=txt;return n;}
  function montrer(a){
    var e=a.ep,prop=a.quoi==='proposer';if(boite)return;
    boite=el('div','position:fixed;inset:0;z-index:99990;background:rgba(6,3,16,.72);display:flex;align-items:center;justify-content:center;padding:calc(env(safe-area-inset-top,0px) + 16px) 18px calc(env(safe-area-inset-bottom,0px) + 16px);');
    boite.id='saga-annonce';boite.setAttribute('role','dialog');boite.setAttribute('aria-modal','true');boite.setAttribute('aria-labelledby','saga-t');
    var c=el('div','width:100%;max-width:380px;max-height:100%;overflow-y:auto;background:#150c2b;border:1px solid rgba(255,214,110,.55);border-radius:24px;color:#fff;text-align:center;box-shadow:0 20px 60px rgba(0,0,0,.6);');
    var h=el('div','height:'+(prop?210:190)+'px;position:relative;overflow:hidden;border-radius:23px 23px 0 0;background:#20123f url(images/'+e.decor+'.jpg) 50% 62%/cover;');
    var im=el('img','position:absolute;left:50%;bottom:-6px;height:'+(prop?196:176)+'px;transform:translateX(-50%);filter:drop-shadow(0 8px 10px rgba(0,0,0,.5));');im.src='images/saga/kitsune-'+(e.evolution?e.formeAvant:e.forme)+'.webp';im.alt='';h.appendChild(im);c.appendChild(h);
    var b=el('div','padding:18px 20px 20px;');
    b.appendChild(el('div','color:#ffd76a;font-size:13.5px;font-weight:800;',prop?'Nouveau':'La Saga de Kitsune'+(e.chapitre?' · chapitre '+e.chapitre+' sur '+e.chapitres:'')));
    var t=el('div','font-size:22px;font-weight:800;line-height:1.2;margin:4px 0 8px;',prop?'La Saga de Kitsune':e.titre);t.id='saga-t';b.appendChild(t);
    if(prop){b.appendChild(el('div','font-size:15px;line-height:1.45;color:#fff;margin-bottom:12px;','Ta semaine devient un petit dessin animé. Un nouvel épisode t’attend chaque début de semaine.'));
      [['🎬','Des combats, et des moments calmes'],['🦊','Ton Kitsune évolue avec ton XP'],['🃏','Tes badges deviennent des cartes']].forEach(function(l){var r=el('div','display:flex;gap:10px;align-items:center;text-align:left;font-size:14.5px;line-height:1.35;color:#d9d0f5;padding:5px 2px;');r.appendChild(el('span','font-size:20px;flex:none;width:26px;text-align:center;',l[0]));r.appendChild(el('span','',l[1]));b.appendChild(r);});b.appendChild(el('div','height:14px;'));}
    else b.appendChild(el('div','font-size:14.5px;line-height:1.5;color:#d9d0f5;margin-bottom:16px;','Semaine du '+Saga.periode(e)+' : '+Saga.resume(e).replace(/^A/,'a')+'.'+(e.evolution?' Kitsune évolue !':'')));
    function bouton(txt,css,f){var x=el('button','display:block;width:100%;min-height:48px;border-radius:14px;font:inherit;font-weight:800;font-size:16px;cursor:pointer;touch-action:manipulation;'+css,txt);x.type='button';x.onclick=f;b.appendChild(x);return x;}
    var go=bouton(prop?e.exemple?'▶ Voir un exemple':'▶ Voir mon premier épisode':'▶ Regarder','border:0;background:linear-gradient(180deg,#ffe07a,#ff9f2e);color:#3d1c00;',function(){Saga.maj({actif:true});location.href='fox/saga.html'+(e.exemple?'':'?ep='+e.cle);});
    boite.plusTard=function(){
      if(prop){var n=(Saga.etat().nPropose||0)+1,d=new Date();Saga.maj({propose:d.getFullYear()+'-'+('0'+(d.getMonth()+1)).slice(-2)+'-'+('0'+d.getDate()).slice(-2),nPropose:n});if(n>=2)Saga.maj({actif:false});}
      else Saga.plusTard(e);
      fermer();};
    if(prop)bouton('Ça ne m’intéresse pas','margin-top:10px;border:1px solid rgba(255,255,255,.25);background:transparent;color:#fff;',function(){Saga.maj({actif:false});fermer();});
    else{bouton('Plus tard','margin-top:10px;border:1px solid rgba(255,255,255,.25);background:transparent;color:#fff;',boite.plusTard);
      bouton('Ne plus m’annoncer les épisodes','margin-top:4px;min-height:44px;border:0;background:transparent;color:#bfb3e2;font-weight:600;font-size:13.5px;',function(){Saga.maj({actif:false});fermer();});}
    if(prop)b.appendChild(el('div','font-size:12.5px;color:#a99fc9;margin-top:12px;line-height:1.4;','Tes heures ne sont jamais modifiées. Si tu refuses, plus d’annonce : la Saga reste dans Fox, et tu peux la réactiver dans Paramètres.'));
    c.appendChild(b);boite.appendChild(c);boite.addEventListener('click',function(x){if(x.target===boite)boite.plusTard();});
    document.body.appendChild(boite);document.addEventListener('keydown',touche);try{go.focus({preventScroll:true});}catch(x){}
  }
  /* Une autre fenêtre est ouverte (premier lancement, rappels, sauvegarde…) : on attend, on ne se superpose jamais */
  function occupe(){
    if(document.documentElement.classList.contains('sh-boot')||document.hidden)return true;
    var n=document.elementFromPoint(innerWidth/2,innerHeight/2);
    while(n&&n!==document.body&&n!==document.documentElement){var s=getComputedStyle(n);if(s.position==='fixed'&&(parseInt(s.zIndex,10)||0)>=100&&n.offsetWidth>innerWidth*.9&&n.offsetHeight>innerHeight*.8)return true;n=n.parentElement;}
    var a=document.activeElement;return !!(a&&/^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName));
  }
  function verifier(){
    try{
      if(location.hash==='#sauvegarde')return;
      var a=Saga.annonce();if(!a||(a.quoi==='proposer'&&localStorage.getItem('MENU_MODE_PRO')==='1'))return;
      var n=0;(function essai(){if(boite)return;if(!occupe())return montrer(a);if(++n<12)setTimeout(essai,2500);})();
    }catch(e){console.warn('[Saga] annonce',e);}
  }
  /* Réglage dans Paramètres */
  window.sagaTestAnnonce=function(){Saga.maj({actif:undefined,propose:undefined,nPropose:0});fermer();var a=Saga.annonce();if(a)montrer(a);};   /* bouton présent dans le Sandbox seulement */
  window.sagaReglage=function(bascule){
    var z=document.getElementById('sagaReglages');if(z)z.hidden=!Saga.ouverte();
    var b=document.getElementById('sagaOpt');if(bascule)Saga.maj({actif:Saga.etat().actif!==true});if(!b)return;
    var on=Saga.etat().actif===true;b.setAttribute('aria-pressed',on?'true':'false');b.textContent=on?'🎬 Annonces activées':'🎬 Annonces désactivées';
  };
  function pret(){window.sagaReglage();setTimeout(verifier,1400);}
  if(document.readyState==='complete')pret();else window.addEventListener('load',pret);
  window.addEventListener('pageshow',function(e){if(e.persisted)window.sagaReglage();});
})();
