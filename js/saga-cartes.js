/* SimulHeures — La Saga de Kitsune : les cartes à collectionner (23/12/2026)
   Une carte = un badge de Fox. La liste des badges vient de fox/js/badges.js, ceux gagnés de rpg_unlocked_badges.
   LECTURE SEULE pour Fox : ce fichier ne débloque rien. Il note seulement, dans SAGA_ETAT, les cartes déjà montrées. */
'use strict';
const Cartes=(()=>{
 const RAR={common:{n:'Commune',e:1,c:['#eef3fb','#93a3ba','#4c5a70'],l:'200,215,240'},rare:{n:'Rare',e:2,c:['#d6ecff','#4a9bff','#123f9c'],l:'110,175,255'},epic:{n:'Épique',e:3,c:['#f3dcff','#a64dff','#4a0f96'],l:'190,110,255'},legendary:{n:'Légendaire',e:4,c:['#fff6c2','#ffc02e','#a8560c'],l:'255,205,90'}},ORD=['common','rare','epic','legendary'];
 const CW=640,CH=920;let liste=null;
 const tout=()=>{if(!liste){try{liste=badgeSystem.badges.map((b,i)=>Object.assign({},b,{no:i+1}))}catch(e){liste=[]}}return liste};
 const de=id=>tout().find(b=>b.id===id),src=id=>'../images/saga/carte-'+id+'.webp';
 function gagnees(){let a=[];try{a=JSON.parse(localStorage.getItem('rpg_unlocked_badges')||'[]')}catch(e){}return Array.isArray(a)?a.filter((x,i)=>de(x)&&a.indexOf(x)===i):[]}
 const force=id=>ORD.indexOf(de(id).rarity);
 /* cartes à montrer dans un épisode : les nouvelles vont au dernier épisode, trois au plus (les plus rares), le reste va droit dans l'album */
 function pour(e,dernier){if(e.exemple)return e.cartes||[];const s=Saga.etat(),par=s.cartesEp||{};if(!dernier)return (par[e.cle]||[]).filter(de);
  const vues=s.cartes||[],n=gagnees().filter(x=>!vues.includes(x));if(!n.length)return (par[e.cle]||[]).filter(de);
  const m=n.slice().sort((a,b)=>force(b)-force(a)||b-a).slice(0,3).reverse();par[e.cle]=m;const k=Object.keys(par).sort();while(k.length>60)delete par[k.shift()];
  Saga.maj({cartes:vues.concat(n),cartesEp:par});e.cartesEnPlus=n.length-m.length;return m}
 const nouvelles=()=>{const v=Saga.etat().cartes||[];return gagnees().filter(x=>!v.includes(x)).length};
 const imgs={},faites={};
 const image=id=>imgs[id]||(imgs[id]=new Promise(ok=>{const i=new Image();i.onload=()=>ok(i);i.onerror=()=>{delete imgs[id];ok(null)};i.src=src(id)}));
 const bo=(c,x,y,w,h,r)=>{c.beginPath();c.moveTo(x+r,y);c.arcTo(x+w,y,x+w,y+h,r);c.arcTo(x+w,y+h,x,y+h,r);c.arcTo(x,y+h,x,y,r);c.arcTo(x,y,x+w,y,r);c.closePath()};
 const toile=l=>{const t=document.createElement('canvas');t.width=l;t.height=Math.round(l*CH/CW);const c=t.getContext('2d');c.scale(l/CW,l/CW);c.textBaseline='middle';return [t,c]};
 const etoile=(c,x,y,r)=>{c.beginPath();for(let i=0;i<10;i++){const a=-Math.PI/2+i*Math.PI/5,z=i%2?r*.46:r;c.lineTo(x+Math.cos(a)*z,y+Math.sin(a)*z)}c.closePath();c.fill()};
 function dessine(b,im,l){const [t,c]=toile(l),R=RAR[b.rarity]||RAR.common,T='Lilita,"DM Sans",system-ui,sans-serif';
  let g=c.createLinearGradient(0,0,CW,CH);[[0,R.c[0]],[.28,R.c[1]],[.5,R.c[0]],[.72,R.c[1]],[1,R.c[2]]].forEach(z=>g.addColorStop(...z));bo(c,0,0,CW,CH,44);c.fillStyle=g;c.fill();
  g=c.createLinearGradient(0,20,0,CH);g.addColorStop(0,'#2b1b52');g.addColorStop(1,'#120a28');bo(c,18,18,CW-36,CH-36,30);c.fillStyle=g;c.fill();
  /* image */
  c.save();bo(c,38,104,564,618,20);c.clip();if(im)c.drawImage(im,38,104,564,618);else{g=c.createRadialGradient(320,400,20,320,400,380);g.addColorStop(0,R.c[1]);g.addColorStop(1,'#120a28');c.fillStyle=g;c.fillRect(38,104,564,618);c.font='240px system-ui,sans-serif';c.textAlign='center';c.fillStyle='#fff';c.fillText(b.icon,320,420)}c.restore();
  bo(c,38,104,564,618,20);c.strokeStyle=R.c[1];c.lineWidth=6;c.stroke();
  /* nom */
  c.textAlign='left';let z=46;c.font=z+'px '+T;while(c.measureText(b.name).width>470&&z>26){z-=2;c.font=z+'px '+T}c.fillStyle='#fff';c.fillText(b.name,46,64);
  c.textAlign='right';c.font='40px system-ui,sans-serif';c.fillText(b.icon,594,64);
  /* rareté, à cheval sur l'image */
  const n=R.n.toUpperCase();c.font='800 25px "DM Sans",system-ui,sans-serif';const w=c.measureText(n).width+R.e*30+58;bo(c,320-w/2,698,w,50,25);g=c.createLinearGradient(0,698,0,748);g.addColorStop(0,R.c[0]);g.addColorStop(1,R.c[1]);c.fillStyle=g;c.fill();c.fillStyle='#1c0f36';for(let i=0;i<R.e;i++)etoile(c,320-w/2+34+i*30,723,13);c.textAlign='left';c.fillText(n,320-w/2+R.e*30+30,724);
  /* texte */
  c.textAlign='center';c.fillStyle='#f0eaff';c.font='600 30px "DM Sans",system-ui,sans-serif';const L=[''];for(const m of b.description.replace(/ ([+%>])/g,'\u00a0$1').split(' ')){const q=(L[L.length-1]+' '+m).trim();if(c.measureText(q).width>530&&L[L.length-1])L.push(m);else L[L.length-1]=q}L.slice(0,2).forEach((q,i)=>c.fillText(q,320,(L.length>1?785:802)+i*38));
  c.font='700 22px "DM Sans",system-ui,sans-serif';c.fillStyle=R.c[0];c.textAlign='left';c.fillText('La Saga de Kitsune',46,874);c.textAlign='right';c.fillText(String(b.no).padStart(2,'0')+' / '+tout().length,594,874);return t}
 async function carte(id,l=CW){const k=id+'|'+l;if(faites[k])return faites[k];const im=await image(id);const t=dessine(de(id),im,l);if(im)faites[k]=t;return t}
 const dos={};function verso(l=CW){if(dos[l])return dos[l];const [t,c]=toile(l);let g=c.createLinearGradient(0,0,CW,CH);[[0,'#fff0b8'],[.3,'#d9952a'],[.55,'#ffe08a'],[1,'#8a4a0c']].forEach(z=>g.addColorStop(...z));bo(c,0,0,CW,CH,44);c.fillStyle=g;c.fill();
  c.save();bo(c,20,20,CW-40,CH-40,30);c.clip();g=c.createRadialGradient(320,460,40,320,460,560);g.addColorStop(0,'#6a35c9');g.addColorStop(1,'#1a0c3a');c.fillStyle=g;c.fillRect(0,0,CW,CH);c.lineWidth=4;
  for(let y=0;y<17;y++)for(let x=-1;x<8;x++)for(let r=1;r<4;r++){c.strokeStyle='rgba(190,150,255,.13)';c.beginPath();c.arc(x*90+(y%2)*45+20,y*58+60,r*15,Math.PI,0);c.stroke()}c.restore();
  c.fillStyle='#1a0c3a';c.beginPath();c.arc(320,460,190,0,7);c.fill();c.strokeStyle='#ffd35c';c.lineWidth=12;c.stroke();
  /* tête de renard */
  const p=(f,...q)=>{c.fillStyle=f;c.beginPath();q.forEach(([x,y])=>c.lineTo(320+x,460+y));c.closePath();c.fill()};for(const s of[-1,1]){p('#ff8a2b',[s*118,-122],[s*20,-52],[s*112,20]);p('#5a2408',[s*102,-92],[s*48,-46],[s*98,-6])}
  p('#ff8a2b',[-114,-8],[-46,-62],[46,-62],[114,-8],[60,62],[0,122],[-60,62]);for(const s of[-1,1]){p('#fff4e0',[s*114,-8],[s*32,26],[0,122],[s*60,62]);p('#2a1206',[s*70,-4],[s*26,16],[s*34,-8])}p('#2a1206',[-17,92],[17,92],[0,122]);p('#ffd35c',[0,-50],[13,-30],[0,-10],[-13,-30]);
  c.textAlign='center';c.font='54px Lilita,system-ui,sans-serif';c.fillStyle='#ffd35c';c.fillText('La Saga',320,170);c.fillText('de Kitsune',320,755);return dos[l]=t}

 /* ── l'album ── */
 const el=(t,k,x)=>{const n=document.createElement(t);if(k)n.className=k;if(x!==undefined)n.textContent=x;return n};let page=null,vue=null,obs=null;
 function fermer(){if(vue){vue.remove();vue=null}if(obs){obs.disconnect();obs=null}if(page){page.remove();page=null}}
 function album(montre){fermer();const a=new Set(montre||gagnees()),T=tout();
  page=el('div','album');const h=el('header'),f=el('button','rond','✕');f.setAttribute('aria-label','Fermer mes cartes');f.onclick=fermer;h.append(f,el('h1','','Mes cartes'),el('span','cpt',T.filter(b=>a.has(b.id)).length+' sur '+T.length));const c=el('div','corps');page.append(h,c);document.getElementById('scene').append(page);
  if(!a.size)c.append(el('p','note','Chaque badge gagné dans Fox devient une carte. Ta première arrivera dans un prochain épisode.'));
  obs=new IntersectionObserver(E=>E.forEach(x=>{if(!x.isIntersecting||x.target.fait)return;x.target.fait=1;const id=+x.target.dataset.id;carte(id,300).then(t=>{const q=document.createElement('canvas');q.width=t.width;q.height=t.height;q.getContext('2d').drawImage(t,0,0);x.target.replaceChildren(q)})}),{root:c,rootMargin:'300px'});
  for(const r of ORD.slice().reverse()){const L=T.filter(b=>b.rarity===r);c.append(el('div','sais',RAR[r].n+'s · '+L.filter(b=>a.has(b.id)).length+' sur '+L.length));const g=el('div','grille');for(const b of L){const ok=a.has(b.id),z=el(ok?'button':'div','carte'+(ok?' '+r:' cachee'));if(ok){z.dataset.id=b.id;z.setAttribute('aria-label',b.name+', carte '+RAR[r].n.toLowerCase()+' : '+b.description);z.onclick=()=>ouvrir(b.id,T.filter(q=>a.has(q.id)).map(q=>q.id));obs.observe(z)}else{const q=document.createElement('canvas'),v=verso(200);q.width=v.width;q.height=v.height;q.getContext('2d').drawImage(v,0,0);z.append(q);z.setAttribute('role','img');z.setAttribute('aria-label','Carte à découvrir')}g.append(z)}c.append(g)}
  c.append(el('p','note','Les cartes suivent les badges de Fox. Les cartes retournées gardent leur surprise.'))}
 function ouvrir(id,L){if(vue)vue.remove();vue=el('div','vuecarte');const b=de(id),k=el('div','grande '+b.rarity),holo=el('i'),f=el('button','rond','✕');f.setAttribute('aria-label','Fermer la carte');f.onclick=()=>{vue.remove();vue=null};vue.onclick=e=>{if(e.target===vue)f.onclick()};
  k.append(holo);carte(id).then(t=>k.prepend(t));const nav=el('div','rang'),i=L.indexOf(id);[['◀',-1,'Carte précédente'],['▶',1,'Carte suivante']].forEach(([s,d,n])=>{const q=el('button','petit',s);q.setAttribute('aria-label',n);q.onclick=()=>ouvrir(L[(i+d+L.length)%L.length],L);nav.append(q)});vue.append(f,k);if(L.length>1)vue.append(nav);page.append(vue);
  const incline=(x,y)=>{k.classList.add('main');k.style.transform=`rotateY(${(x-.5)*34}deg) rotateX(${(.5-y)*26}deg)`;holo.style.backgroundPosition=`${x*100}% ${y*100}%`};k.onpointermove=e=>{const r=vue.getBoundingClientRect();incline(Math.max(0,Math.min(1,(e.clientX-r.left)/r.width)),Math.max(0,Math.min(1,(e.clientY-r.top)/r.height)))};k.onpointerdown=k.onpointermove;k.onpointerup=k.onpointerleave=k.onpointercancel=()=>{k.classList.remove('main');k.style.transform=''}}
 return {RAR,CW,CH,tout,de,gagnees,nouvelles,pour,carte,verso,album,fermer,preparer:L=>Promise.all(L.map(x=>carte(x).then(t=>[x,t]))).then(Object.fromEntries)};
})();
