/* SimulHeures — La Saga de Kitsune dans Fox (23/12/2026) : bouton doré dans le dock, bandeau « nouvel épisode »
   et affiche de l'épisode dans la fenêtre de Kitsune. Lecture seule (js/saga-donnees.js). Rien ne s'affiche avant le lancement. */
(function(){
  if(!window.Saga)return;
  var css='#saga-dock{background:linear-gradient(180deg,#ffe07a,#ff9f2e)!important;border-color:#fff1b8!important;box-shadow:0 0 14px rgba(255,190,60,.65)!important;position:relative;min-width:72px!important}'+
   '#saga-dock .dock-label{color:#3d1c00!important;font-weight:900!important}#saga-dock.neuf:after{content:"";position:absolute;top:4px;right:6px;width:13px;height:13px;border-radius:50%;background:#e0202c;border:2px solid #fff}'+
   '#saga-pastille{display:flex;align-items:center;gap:10px;margin:0;left:50%;transform:translateX(-50%);width:max-content;max-width:min(92vw,380px);padding:7px 12px 7px 7px;border-radius:18px;border:1.5px solid #ffd76a;background:rgba(20,10,44,.9);color:#fff;font:inherit;text-align:left;cursor:pointer;box-shadow:0 6px 20px rgba(0,0,0,.45);touch-action:manipulation;position:fixed;z-index:60}'+
   '#saga-pastille img{width:42px;height:42px;object-fit:contain;flex:none}#saga-pastille span{flex:1;min-width:0;font-size:.95rem;font-weight:800;line-height:1.2;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}#saga-pastille small{display:block;color:#ffd76a;font-size:.75rem;font-weight:800}#saga-pastille b{color:#ffd76a}'+
   '#saga-affiche{display:block;width:100%;padding:0;margin:0 0 14px;border:1.5px solid #ffd76a;border-radius:18px;overflow:hidden;background:#150c2b;color:#fff;font:inherit;text-align:left;cursor:pointer;box-shadow:0 8px 24px rgba(0,0,0,.45)}'+
   '#saga-affiche .im{display:block;height:128px;position:relative;background-size:cover;background-position:50% 62%}#saga-affiche .im img{position:absolute;right:14px;bottom:-4px;height:122px;filter:drop-shadow(0 6px 8px rgba(0,0,0,.55))}#saga-affiche .im i{position:absolute;left:12px;top:12px;font-style:normal;font-size:.75rem;font-weight:900;color:#3d1c00;background:#ffd76a;border-radius:9px;padding:4px 9px}'+
   '#saga-affiche .tx{display:block;padding:12px 14px 14px}#saga-affiche .tx b{display:block;font-size:1.12rem;line-height:1.2}#saga-affiche .tx small{display:block;color:#d9d0f5;font-size:.82rem;margin:3px 0 10px;line-height:1.35}#saga-affiche .go{display:block;text-align:center;border-radius:12px;padding:11px;background:linear-gradient(180deg,#ffe07a,#ff9f2e);color:#3d1c00;font-weight:900}';
  var st=document.createElement('style');st.textContent=css;document.head.appendChild(st);
  function el(t,c,x){var n=document.createElement(t);if(c)n.className=c;if(x!==undefined)n.textContent=x;return n;}
  function aller(){location.href='saga.html?de=fox';}
  function maj(){
    ['saga-dock','saga-pastille','saga-affiche'].forEach(function(i){var n=document.getElementById(i);if(n)n.remove();});
    if(!Saga.ouverte())return;
    var e=null,ex=false;try{var E=Saga.construire();e=E[E.length-1]||null;}catch(x){}
    if(!e){try{e=Saga.exemple();ex=true;}catch(x){return;}}
    var neuf=!ex&&Saga.nouveau(e),fox='../images/saga/kitsune-'+(e.evolution?e.formeAvant:e.forme)+'.webp';
    /* dock : toujours là, même quand les annonces sont coupées */
    var dock=document.getElementById('action-dock');
    if(dock){var b=el('button','dock-btn'+(neuf?' neuf':''));b.id='saga-dock';b.type='button';b.setAttribute('aria-label',neuf?'La Saga de Kitsune, nouvel épisode':'La Saga de Kitsune');b.append(el('span','dock-icon','🎬'),el('span','dock-label','La Saga'));b.onclick=aller;dock.insertBefore(b,dock.children[1]||null);}
    /* bandeau : seulement pour un épisode pas encore vu, et si les annonces ne sont pas coupées */
    if(neuf&&Saga.etat().actif!==false&&dock){var p=el('button');p.id='saga-pastille';p.type='button';var im=el('img');im.src=fox;im.alt='';var t=el('span');t.append(el('small','','Nouvel épisode'),document.createTextNode(e.titre));p.append(im,t,el('b','','▶'));p.onclick=aller;document.body.appendChild(p);var place=function(){var h=document.getElementById('gaming-hud');p.style.top=(h?h.getBoundingClientRect().bottom+10:120)+'px';};place();setTimeout(place,1500);window.addEventListener('resize',place);}   /* sous la barre du haut, sans cacher Kitsune ni le dock */
    /* affiche dans la fenêtre de Kitsune */
    var z=document.getElementById('saga-place');
    if(z){var a=el('button');a.id='saga-affiche';a.type='button';var h=el('span','im');h.style.backgroundImage='linear-gradient(90deg,rgba(12,6,32,.45),rgba(12,6,32,0) 60%),url(../images/'+e.decor+'.jpg)';var k=el('img');k.src=fox;k.alt='';h.append(el('i','',neuf?'Nouvel épisode':ex?'Exemple':'Épisode '+e.numero),k);
      var x=el('span','tx');x.append(el('b','',e.titre),el('small','',ex?'La Saga de Kitsune : ta semaine racontée en dessin animé':'La Saga de Kitsune · semaine du '+Saga.periode(e)),el('span','go',neuf?'▶ Regarder l’épisode':'▶ Ouvrir la Saga'));a.append(h,x);a.onclick=aller;z.append(a);}
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',maj);else maj();
  window.addEventListener('pageshow',function(e){if(e.persisted)maj();});
})();
