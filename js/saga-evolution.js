/* SimulHeures — La cinématique d'évolution dans Fox (25/12/2026)
   Quand Kitsune a changé de forme depuis la dernière visite, même en milieu de semaine, Fox le voit à l'ouverture (js/kitsune3d.js)
   et joue la cinématique de la nouvelle forme, avec le moteur de la Saga (js/saga-manga.js). Une cinématique par forme.
   Avant l'ouverture de la Saga, ou si le téléphone ne suit pas : l'ancienne petite animation de Fox.
   Demande js/saga-donnees.js. N'écrit que SAGA_ETAT (formes déjà vues), pour que l'épisode de la semaine ne la rejoue pas. */
(function(){
  if(!window.Saga)return;
  var NOMS=['','Apprenti','Mage à la flamme bleue','Maître du feu','Guerrier aux deux flammes','Seigneur aux ailes de feu','Chevalier d’argent','Chevalier des glaces','Gardien d’émeraude','Champion d’or et d’émeraude','Phénix légendaire'];
  function vue(f){var s=Saga.etat(),v={};for(var k in s.evoVues||{})v[k]=s.evoVues[k];v[f]='fox';Saga.maj({evoVues:v});}
  function el(t,css,x){var n=document.createElement(t);n.style.cssText=css||'';if(x!==undefined)n.textContent=x;return n;}
  var ouverte=null;
  /* rend une promesse : true si la cinématique a été jouée ou passée, false s'il faut l'ancienne animation */
  function jouer(de,f,essai){
    f=Math.min(10,Math.max(2,+f||0));de=Math.max(1,Math.min(f-1,+de||f-1));
    if(ouverte)return ouverte;
    if(!essai&&(!Saga.ouverte()||(Saga.etat().evoVues||{})[f]))return Promise.resolve(false);
    return ouverte=new Promise(function(fin){
      var boite=el('div','position:fixed;inset:0;z-index:2147483000;background:#150c2b;color:#fff;overflow:hidden;touch-action:manipulation;-webkit-user-select:none;user-select:none');
      boite.setAttribute('role','dialog');boite.setAttribute('aria-modal','true');boite.setAttribute('aria-label','Kitsune évolue');
      var toile=el('canvas','position:absolute;inset:0;width:100%;height:100%;display:none'),X=toile.getContext('2d');boite.appendChild(toile);
      var M=null,ep=null,pret=null,AC=null,src=[],raf=0,fini=false,H=1920,q=1,t0=0,moy=33,prec=0,vu=0;
      /* l'invitation : le doigt sur le bouton autorise aussi le son */
      var c=el('div','position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;padding:calc(env(safe-area-inset-top,0px) + 24px) 24px calc(env(safe-area-inset-bottom,0px) + 24px);background:radial-gradient(circle at 50% 42%,#ffb03a 0,#a8386a 38%,#2a1458 72%,#150c2b 100%)');
      var im=el('img','width:min(70vw,38vh);height:min(70vw,38vh);object-fit:contain;filter:drop-shadow(0 10px 24px rgba(0,0,0,.45))');im.src='../images/saga/kitsune-'+de+'.webp';im.alt='';
      var h=el('h2','font-size:28px;line-height:1.2;margin:18px 0 6px;font-weight:800','Kitsune évolue !'),p=el('p','font-size:16px;line-height:1.45;margin:0 0 22px;color:#ffe9c8','Forme '+f+' sur 10. Tu veux voir comment c’est arrivé ?');
      var go=el('button','width:100%;max-width:340px;min-height:52px;border:0;border-radius:16px;background:linear-gradient(180deg,#ffe07a,#ff9f2e);color:#3d1c00;font:inherit;font-weight:800;font-size:18px','▶ Regarder');go.type='button';
      var non=el('button','margin-top:8px;min-height:44px;padding:0 20px;border:0;background:transparent;color:#fff;font:inherit;font-weight:700;font-size:15px;text-decoration:underline','Passer');non.type='button';
      c.append(im,h,p,go,non);boite.appendChild(c);
      var passer=el('button','position:absolute;right:12px;bottom:calc(env(safe-area-inset-bottom,0px) + 34px);display:none;min-height:44px;padding:0 16px;border-radius:22px;border:1px solid rgba(255,255,255,.4);background:rgba(20,10,44,.6);color:#fff;font:inherit;font-weight:700;font-size:15px','Passer');passer.type='button';boite.appendChild(passer);
      document.body.appendChild(boite);window.kitsuneCinema=true;try{go.focus({preventScroll:true});}catch(e){}
      function couper(){src.forEach(function(s){try{s.stop();}catch(e){}});src=[];if(AC){try{AC.close();}catch(e){}AC=null;}}
      function sortir(ok){if(fini)return;fini=true;cancelAnimationFrame(raf);couper();document.removeEventListener('visibilitychange',cache);removeEventListener('resize',taille);
        if(ok&&!essai)vue(f);
        try{if(M){M.vider();var g=M.E.toile.getContext('webgl2')||M.E.toile.getContext('webgl'),x=g&&g.getExtension('WEBGL_lose_context');M.E.liberer([]);if(x)x.loseContext();}}catch(e){}
        toile.width=toile.height=1;boite.style.transition='opacity .4s';boite.style.opacity='0';window.kitsuneCinema=false;ouverte=null;setTimeout(function(){boite.remove();},420);fin(ok);}
      function taille(){var r=boite.getBoundingClientRect();if(!r.width)return;H=Math.max(1500,Math.min(2500,Math.round(1080*r.height/r.width)));var k=Math.min(devicePixelRatio||1,2.2)*q;toile.width=Math.round(r.width*k);toile.height=Math.round(r.height*k);}
      function image(t){X.setTransform(toile.width/1080,0,0,toile.height/H,0,0);X.globalAlpha=1;X.globalCompositeOperation='source-over';M.dessine(X,Math.min(t,ep.duree-.001),H,ep);M.signature(X,H);}
      function boucle(ms){if(fini)return;raf=requestAnimationFrame(boucle);var t=(ms-t0)/1000,d=ms-prec;prec=ms;vu=t;
        if(d>0&&d<400){moy+=(d-moy)*.06;if(moy>45&&q>.45){q*=.8;moy=33;taille();M.fluide(q);}}
        if(t>=ep.duree)return sortir(true);try{image(t);}catch(e){console.warn('[Fox] cinématique',e);sortir(true);}}
      function cache(){if(!ep||!t0)return;if(document.hidden){cancelAnimationFrame(raf);if(AC)AC.suspend();}else{prec=performance.now();t0=prec-vu*1000;if(AC)AC.resume();raf=requestAnimationFrame(boucle);}}
      document.addEventListener('visibilitychange',cache);addEventListener('resize',taille);
      /* le moteur se charge pendant que la personne lit l'invitation */
      pret=import(new URL('../js/saga-manga.js',location.href).href).then(function(m){return m.manga('../',(navigator.deviceMemory||8)<4?700:800);}).then(function(x){if(fini){return;}M=x;ep=M.evolution(f,de);return M.charger(ep);});
      pret.catch(function(e){console.warn('[Fox] cinématique',e);});
      non.onclick=passer.onclick=function(){sortir(true);};
      go.onclick=function(){
        go.disabled=true;go.textContent='Un instant…';
        try{if(Saga.etat().son!==false){AC=new(window.AudioContext||window.webkitAudioContext)();AC.resume();}}catch(e){AC=null;}
        Promise.race([pret.then(function(){return true;}),new Promise(function(k){setTimeout(k,25000);})]).then(function(ok){
          if(fini)return;if(!ok||!M)return sortir(false);
          M.E.toile.addEventListener('webglcontextlost',function(ev){ev.preventDefault();sortir(true);});
          c.remove();toile.style.display='block';passer.style.display='block';taille();
          raf=requestAnimationFrame(function(ms){t0=prec=ms;try{if(AC){var co=AC.createDynamicsCompressor(),g=AC.createGain();g.gain.value=.8;g.connect(co).connect(AC.destination);src=M.son(AC,g,AC.currentTime+.05,0,ep);}}catch(e){}raf=requestAnimationFrame(boucle);});
        }).catch(function(){sortir(false);});
      };
    });
  }
  window.kitsuneCinematique=jouer;
})();
