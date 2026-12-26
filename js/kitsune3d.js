/* SimulHeures — Kitsune et son décor en 3D (14/12/2026)
   On passe le Fox 2D en 3D façon dessin animé, sans rien changer à ce que fait Fox :
   - #bg-decor (image de saison) garde son dessin mais prend du relief (carte de profondeur + parallaxe) ;
   - #kitsune-svg (image du renard) est remplacé par Kitsune en 3D, au même endroit :
     il garde le flottement, le clic (popup Fox) et les classes CSS du 2D.
   - Kitsune parle : quand la bulle #kitsune-bubble-text change, sa bouche bouge le temps de la phrase.
   - Il évolue (comme un Pokémon) quand le palier change : updatePNJLevel() met data-tier sur #kitsune-svg.
   - Humeur : pénalité (gameState.burnout) élevée → oreilles basses, yeux fatigués ; XP gagnée → petit saut.
   Le Kitsune est construit en code (formes arrondies, matières douces). Des modèles .glb générés
   depuis les 10 images pourront le remplacer plus tard (KITSUNE_GLB, voir chargerGlb()).
   Toujours actif (sans WebGL, Fox reste en 2D).
   Three.js r170 (MIT) en local : js/vendor/three.module.min.js + RoomEnvironment.js. */
import * as THREE from './vendor/three.module.min.js';
import { RoomEnvironment } from './vendor/RoomEnvironment.js';
import { GLTFLoader } from './vendor/GLTFLoader.js';
import { mergeVertices } from './vendor/BufferGeometryUtils.js';
import { atelier, FORMES3D, HAUTEUR } from './kitsune-3d.js';   // 22/12/2026 : Kitsune modélisé en 3D (images/saga3d/kitsune-N.glb)

const LS = { get(k){ try { return localStorage.getItem(k); } catch(e){ return null; } }, set(k,v){ try { localStorage.setItem(k,v); } catch(e){} } };

function webglOk(){ try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch(e){ return false; } }

function demarrer(){
  try { bulleAnimee(); } catch(e) { console.warn('[Kitsune] bulle', e); }
  const img = document.getElementById('kitsune-svg'), montrer = () => { if (img) img.style.visibility = ''; };   // le dessin est caché par la page en attendant la 3D
  if (!webglOk()) return montrer();
  const centre = document.getElementById('kitsune-center');
  if (!img || !centre) return montrer();
  let D = null;
  try { D = decor3D(); } catch(e) { console.warn('[Kitsune 3D] décor', e); }
  /* Par défaut : Kitsune (l'image de son palier) marche dans le décor. FOX_3D_MODE = 'modele' : Kitsune en 3D au centre. */
  const modele = LS.get('FOX_3D_MODE') === 'modele' || !D;
  try { if (modele) renard3D(img, centre); else renardScene(img, centre, D); }
  catch(e) { console.warn('[Kitsune 3D] renard', e); img.style.opacity = ''; }
  montrer();
}

/* ════════════════════════════ LA BULLE S'ANIME (22/12/2026) ════════════════════════════
   Quand le message change vraiment : la bulle rebondit et les mots arrivent un par un pendant que Kitsune parle.
   Le vrai texte (#kitsune-bubble-text) n'est jamais modifié : on l'efface à l'œil et on joue une copie par-dessus.
   La bulle suit Kitsune et sa pointe le vise. Mouvement réduit demandé sur le téléphone → rien ne bouge. */
const BULLE = { el: null, suivre(){}, parler: null, cache(){} };
function bulleAnimee(){
  const b = document.getElementById('kitsune-bubble'), tx = document.getElementById('kitsune-bubble-text'); if (!b || !tx) return;
  const calme = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  const st = document.createElement('style');
  st.textContent = `#kitsune-bubble.k3{transform:translate(calc(-50% + var(--kx,0px)),var(--ky,0px));transform-origin:var(--kq,50%) 100%;transition:opacity .35s}
#kitsune-bubble.k3:active{transform:translate(calc(-50% + var(--kx,0px)),var(--ky,0px)) scale(.97)}
#kitsune-bubble.k3 .bubble-tail{left:var(--kq,50%)}
#kitsune-bubble.k3-cache{opacity:0;pointer-events:none}
#kitsune-bubble.k3-pop{animation:k3pop .55s cubic-bezier(.3,1.5,.5,1)}
@keyframes k3pop{0%{scale:.3;opacity:0}55%{scale:1.06;opacity:1}100%{scale:1}}
#kitsune-bubble.k3-parle #kitsune-bubble-text{opacity:0}
#kitsune-bubble-mots{position:absolute;inset:0 -4px;pointer-events:none;color:#1a0a00;font-weight:600;line-height:1.4;text-align:center}
#kitsune-bubble-mots i{font-style:normal;display:inline-block;opacity:0;animation:k3mot .28s ease-out forwards}
@keyframes k3mot{from{opacity:0;transform:translateY(7px) scale(.7)}to{opacity:1;transform:none}}`;
  document.head.appendChild(st); b.classList.add('k3'); BULLE.el = b;
  let der = '', quand = -1e9, copie = null, fin = 0;
  const net = () => { clearTimeout(fin); if (copie) { copie.remove(); copie = null; } b.classList.remove('k3-parle', 'k3-pop'); };
  function jouer(){
    const txt = (tx.textContent || '').trim(); if (!txt || txt === der) return;
    der = txt; const now = performance.now(); net();
    if (now - quand < 15000) return;                                       // deux messages coup sur coup : le deuxième s'affiche sans animation
    quand = now; const n = txt.split(/\s+/).length, pas = Math.min(.11, 3.6 / n);
    if (BULLE.parler) BULLE.parler(Math.min(4.2, n * pas + .5));
    if (calme) return;
    copie = tx.cloneNode(true); copie.id = 'kitsune-bubble-mots'; copie.setAttribute('aria-hidden', 'true');
    copie.querySelectorAll('script').forEach(x => x.remove());
    let i = 0; const T = document.createTreeWalker(copie, NodeFilter.SHOW_TEXT), L = []; while (T.nextNode()) L.push(T.currentNode);
    L.forEach(nd => { const f = document.createDocumentFragment(); nd.textContent.split(/(\s+)/).forEach(m => { if (!m) return; if (/^\s+$/.test(m)) return f.append(' ');
      const e = document.createElement('i'); e.textContent = m; e.style.animationDelay = (.25 + i++ * pas) + 's'; f.append(e); }); nd.replaceWith(f); });
    const c = getComputedStyle(tx), cb = getComputedStyle(b); copie.style.fontSize = c.fontSize; copie.style.padding = cb.padding; b.appendChild(copie);
    b.classList.add('k3-parle', 'k3-pop'); fin = setTimeout(net, (.25 + n * pas + .4) * 1000);
  }
  new MutationObserver(jouer).observe(tx, { childList: true, characterData: true, subtree: true });
  BULLE.jouer = jouer; setTimeout(jouer, 900);
  /* x, haut : tête de Kitsune en pixels d'écran. La bulle reste entière, sous le bandeau du haut. */
  let L = 0, H = 0, base = 0, mesure = 0, gx = null, gy = 0;
  BULLE.suivre = (x, haut, d) => {
    if (calme || document.body.classList.contains('popup-open')) return;
    if ((mesure -= d) <= 0) { mesure = .5; L = b.offsetWidth; H = b.offsetHeight; base = b.offsetTop; if (!L) return; }
    const W = innerWidth, cx = Math.max(L / 2 + 8, Math.min(W - L / 2 - 8, x)), t = Math.max(HAUTMIN(), haut - H - 16);
    if (gx === null) { gx = cx; gy = t; } const k = Math.min(1, d * 5); gx += (cx - gx) * k; gy += (t - gy) * k;
    b.style.setProperty('--kx', (gx - W / 2).toFixed(1) + 'px'); b.style.setProperty('--ky', (gy - base + Math.sin(performance.now() / 700) * 2.5).toFixed(1) + 'px');
    b.style.setProperty('--kq', Math.max(22, Math.min(L - 22, x - gx + L / 2)).toFixed(1) + 'px');
  };
  BULLE.cache = v => b.classList.toggle('k3-cache', !!v);
}
const HAUTMIN = () => { const e = document.getElementById('hud-xp'); return (HAUTMIN.v = HAUTMIN.v && Math.random() > .02 ? HAUTMIN.v : (e ? Math.max(100, e.getBoundingClientRect().bottom + 22) : 120)); };

/* ════════════════════════════ Utilitaires ════════════════════════════ */
const rnd = (a, b) => a + Math.random() * (b - a);
const auj = new Date(), mois = auj.getMonth(), jour = auj.getDate();
const FETES = (mois === 11 && jour >= 14) || (mois === 0 && jour <= 6);
const SAISON = (mois <= 1 || mois === 11) ? 'hiver' : mois <= 4 ? 'printemps' : mois <= 7 ? 'ete' : 'automne';
function haloTex(){
  if (haloTex.t) return haloTex.t;
  const cv = document.createElement('canvas'); cv.width = cv.height = 64; const x = cv.getContext('2d');
  const g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.35, 'rgba(255,255,255,.45)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = g; x.fillRect(0, 0, 64, 64); haloTex.t = new THREE.CanvasTexture(cv); return haloTex.t;
}
/* ════════════════════════════ LE DÉCOR EN RELIEF (ton image de saison, avec de la profondeur) ════════════════════════════
   On garde l'image de saison telle quelle (#bg-decor). À côté de chaque image, une carte de profondeur
   (fox-bg-xxx-depth.png : blanc = proche, noir = loin) dit à quelle distance est chaque pixel.
   Le décor est redessiné en WebGL : quand la « caméra » bouge un peu, le premier plan glisse plus que
   le fond (parallaxe), avec gestion des recouvrements. Ça donne un vrai effet de profondeur sans
   changer le dessin. La caméra respire doucement ; elle suit aussi l'inclinaison du téléphone
   (gyroscope) ou la souris sur ordinateur. Si la carte manque, l'image 2D reste affichée. */
function decor3D(){
  const bg = document.getElementById('bg-decor'); if (!bg) return;
  const cv = document.createElement('canvas'); cv.id = 'fox3d-decor';
  cv.style.cssText = 'position:fixed;inset:0;width:100vw;height:100vh;z-index:-998;pointer-events:none;display:block;opacity:0;transition:opacity .8s ease';
  document.body.insertBefore(cv, document.body.firstChild);
  const r = new THREE.WebGLRenderer({ canvas: cv, antialias: false, powerPreference: 'low-power' });
  r.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75)); r.outputColorSpace = THREE.SRGBColorSpace;
  const scene = new THREE.Scene(), cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 2);
  const U = { tCol: { value: null }, tDep: { value: null }, uCover: { value: new THREE.Vector2(1, 1) }, uOff: { value: new THREE.Vector2() },
              uZoom: { value: 0 }, uFocus: { value: .55 }, uCam: { value: new THREE.Vector3(.5, .5, 1) }, uC: { value: new THREE.Vector2(.5, .6) }, uT: { value: 0 },
              uChute: { value: [0, 0, 0].map(() => new THREE.Vector4(-1, -1, -1, -1)) }, uEau: { value: [0, 0].map(() => new THREE.Vector4(-1, -1, -1, -1)) } };
  scene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: U, depthTest: false, depthWrite: false,
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: `
      uniform sampler2D tCol, tDep; uniform vec2 uCover, uOff, uC; uniform vec3 uCam; uniform float uZoom, uFocus, uT; varying vec2 vUv;
      uniform vec4 uChute[3]; uniform vec4 uEau[2];
      float D(vec2 p){ return pow(texture2D(tDep, p).r, 0.75); }
      float h1(vec2 x){ return fract(sin(dot(x, vec2(127.1, 311.7))) * 43758.5453); }
      float bruit(vec2 x){ vec2 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
        return mix(mix(h1(i), h1(i + vec2(1.0, 0.0)), f.x), mix(h1(i + vec2(0.0, 1.0)), h1(i + vec2(1.0)), f.x), f.y); }
      float zone(vec4 r, vec2 p){ vec2 a = smoothstep(r.xy, r.xy + 0.02, p) * (1.0 - smoothstep(r.zw - 0.02, r.zw, p)); return a.x * a.y; }
      vec2 P(vec2 b, float z){ float k = z - uFocus; return uC + (b - uC - uOff * k) / (1.0 + uZoom * k); }
      void main(){
        vec2 b = uCam.xy + (vUv - 0.5) * uCover / uCam.z;          // caméra : centre et zoom (suit Kitsune)
        float z0 = 1.0, z1 = 1.0;
        for (int i = 1; i <= 26; i++) { z1 = 1.0 - float(i) / 26.0; if (D(P(b, z1)) >= z1) break; z0 = z1; }
        for (int k = 0; k < 5; k++) { float m = (z0 + z1) * 0.5; if (D(P(b, m)) >= m) z1 = m; else z0 = m; }
        vec2 p = clamp(P(b, z1), 0.001, 0.999);
        /* cascades qui coulent, eau qui ondule et scintille */
        float mc = max(max(zone(uChute[0], p), zone(uChute[1], p)), zone(uChute[2], p));
        float me = max(zone(uEau[0], p), zone(uEau[1], p));
        vec2 q = p;
        if (mc > 0.0) { q.y += (bruit(vec2(p.x * 90.0, p.y * 14.0 + uT * 3.0)) - 0.5) * 0.007 * mc;
                        q.x += (bruit(vec2(p.x * 60.0, p.y * 30.0 + uT * 4.0)) - 0.5) * 0.002 * mc; }
        if (me > 0.0) { q.x += sin(p.y * 420.0 + uT * 1.6 + sin(p.x * 60.0) * 2.0) * 0.0012 * me; q.y += sin(p.x * 90.0 + uT * 1.1) * 0.0008 * me; }
        vec4 c = texture2D(tCol, q);
        if (mc > 0.0) c.rgb += vec3(0.85, 0.93, 1.0) * smoothstep(0.62, 0.95, bruit(vec2(p.x * 140.0, p.y * 9.0 + uT * 5.0))) * 0.22 * mc;
        if (me > 0.0) c.rgb += vec3(1.0, 0.95, 0.8) * smoothstep(0.8, 0.97, bruit(p * vec2(260.0, 520.0) + vec2(uT * 0.7, uT * 0.2))) * 0.3 * me;
        float l = dot(c.rgb, vec3(.3, .59, .11));
        c.rgb *= 1.0 + smoothstep(.72, .98, l) * 0.12 * sin(uT * 2.2 + p.x * 37.0 + p.y * 53.0);   // les lumières scintillent
        gl_FragColor = c;
      #include <colorspace_fragment>
      }` })));

  /* flocons devant/derrière le décor, chacun à sa profondeur */
  let neige = null; const NZ = [];
  if (SAISON === 'hiver') {
    const n = 110, pos = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { NZ.push({ x: rnd(-1.1, 1.1), y: rnd(-1.1, 1.1), z: Math.random(), v: rnd(.05, .12) }); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    neige = new THREE.Points(g, new THREE.PointsMaterial({ map: haloTex(), color: 0xffffff, size: 7, sizeAttenuation: false, transparent: true, opacity: .85, depthWrite: false, depthTest: false }));
    scene.add(neige);
  }

  let iw = 2, ih = 3, pret = false, prof = null;
  const hooks = [];
  const taille = () => { const w = innerWidth, h = innerHeight; r.setSize(w, h, false);
    const as = w / h, ai = iw / ih, m = 0.93;                     // 7 % de marge pour que les bords ne se voient jamais
    U.uCover.value.set(as > ai ? m : m * as / ai, as > ai ? m * ai / as : m); };
  addEventListener('resize', taille);

  const tl = new THREE.TextureLoader();
  let charge = 0;
  function charger(){
    const src = bg.getAttribute('src'); if (!src) return;
    const dep = src.replace(/(\.[a-z0-9]+)(\?.*)?$/i, '-depth.png'), id = ++charge;
    Promise.all([tl.loadAsync(src), tl.loadAsync(dep)]).then(([c, d]) => {
      if (id !== charge) return;
      c.colorSpace = THREE.SRGBColorSpace; c.minFilter = THREE.LinearFilter; c.generateMipmaps = false;
      [U.tCol.value, U.tDep.value].forEach(t => t && t.dispose());
      U.tCol.value = c; U.tDep.value = d; iw = c.image.width; ih = c.image.height; taille();
      { const c2 = document.createElement('canvas'); c2.width = 128; c2.height = 192; const x = c2.getContext('2d'); x.drawImage(d.image, 0, 0, 128, 192);
        prof = x.getImageData(0, 0, 128, 192).data; }
      pret = true; cv.style.opacity = '1'; bg.style.visibility = 'hidden';
    }).catch(e => { console.warn('[Kitsune 3D] pas de carte de profondeur pour', src, e); pret = false; cv.style.opacity = '0'; bg.style.visibility = ''; });
  }
  new MutationObserver(charger).observe(bg, { attributes: true, attributeFilter: ['src'] });
  charger();

  /* inclinaison du téléphone / souris */
  const incl = { x: 0, y: 0 }, lisse = { x: 0, y: 0 }; let ref = null;
  addEventListener('deviceorientation', e => { if (e.gamma == null) return;
    if (!ref) ref = { g: e.gamma, b: e.beta };
    ref.g += (e.gamma - ref.g) * .004; ref.b += (e.beta - ref.b) * .004;        // le point neutre suit lentement ta façon de tenir le téléphone
    incl.x = Math.max(-1, Math.min(1, (e.gamma - ref.g) / 18)); incl.y = Math.max(-1, Math.min(1, (e.beta - ref.b) / 18)); });
  addEventListener('pointermove', e => { if (e.pointerType !== 'mouse') return; incl.x = (e.clientX / innerWidth - .5) * 2; incl.y = (e.clientY / innerHeight - .5) * 2; }, { passive: true });
  if (typeof DeviceOrientationEvent !== 'undefined' && typeof DeviceOrientationEvent.requestPermission === 'function' && !LS.get('FOX_3D_GYRO')) {
    addEventListener('pointerdown', function demande(){                         // iPhone : Safari demande l'accord une fois
      removeEventListener('pointerdown', demande);
      DeviceOrientationEvent.requestPermission().then(s => LS.set('FOX_3D_GYRO', s)).catch(() => LS.set('FOX_3D_GYRO', 'denied'));
    }, { once: true });
  }

  let t0 = performance.now(), acc = 0, prec = t0;
  function boucle(now){
    requestAnimationFrame(boucle); if (window.kitsuneCinema) return;   // la cinématique d'évolution passe devant : la scène attend
    acc += (now - prec) / 1000; prec = now;
    if (acc < 1 / 30) return; const d = Math.min(acc, .1); acc = 0;
    if (document.hidden || !pret) return;
    const t = (now - t0) / 1000;
    lisse.x += (incl.x - lisse.x) * Math.min(1, d * 4); lisse.y += (incl.y - lisse.y) * Math.min(1, d * 4);
    const ox = Math.sin(t * .23) * .018 + lisse.x * .035, oy = Math.sin(t * .17 + 1) * .008 - lisse.y * .02;
    U.uOff.value.set(ox, oy); U.uZoom.value = .05 + Math.sin(t * .11) * .035; U.uT.value = t;
    if (neige) { const a = neige.geometry.attributes.position;
      NZ.forEach((f, i) => { f.y -= f.v * d * (0.6 + f.z); f.x += Math.sin(t * .8 + i) * d * .02; if (f.y < -1.15) { f.y = 1.15; f.x = rnd(-1.1, 1.1); }
        const k = f.z - .5; a.setXYZ(i, f.x + ox * k * 6, f.y + oy * k * 6, 0); });
      a.needsUpdate = true; }
    hooks.forEach(f => f(t, d));
    r.render(scene, cam);
  }
  requestAnimationFrame(boucle);
  /* pour placer Kitsune dans le décor : profondeur d'un point de l'image et sa position à l'écran (-1..1) */
  const profondeur = (u, v) => { if (!prof) return .7; const x = Math.max(0, Math.min(127, Math.round(u * 127))), y = Math.max(0, Math.min(191, Math.round(v * 191)));
    return Math.pow(prof[(y * 128 + x) * 4] / 255, .75); };
  const ecran = (u, v, z) => { const k = z - U.uFocus.value, C = U.uC.value, o = U.uOff.value, s = 1 + U.uZoom.value * k, vt = 1 - v;
    const bx = C.x + (u - C.x) * s + o.x * k, by = C.y + (vt - C.y) * s + o.y * k;
    const cm = U.uCam.value;
    return { x: (.5 + (bx - cm.x) * cm.z / U.uCover.value.x) * 2 - 1, y: (.5 + (by - cm.y) * cm.z / U.uCover.value.y) * 2 - 1, s: s * cm.z }; };
  animerDecor({ scene, hooks, profondeur, ecran, U, src: () => bg.getAttribute('src') });
  return { r, scene, hooks, profondeur, ecran, pret: () => pret, U, src: () => bg.getAttribute('src') };
}

/* ════════════════════════════ LE DÉCOR S'ANIME ════════════════════════════
   Pour chaque décor : cascades qui coulent et eau qui ondule (dans le shader, zones ci-dessous),
   et selon la saison : feux d'artifice et étoiles filantes (Noël), papillons (printemps),
   mouettes (été), feuilles qui tombent (automne). La neige d'hiver est gérée plus haut. */
const DECORS = {   /* zones en 0..1 dans l'image (x0, y0, x1, y1), y vers le bas */
  'fox-bg-noel': { chutes: [[.40, .33, .47, .43], [.57, .33, .66, .43]], eau: [[.42, .44, .78, .58]], ciel: [.15, .01, .95, .20], effets: ['feux', 'filantes'] },
  'fox-bg':      { chutes: [[.38, .30, .52, .40]], eau: [[.28, .40, .72, .50]], ciel: [.1, .02, .9, .16], effets: [] },
  'fox-bg-2':    { chutes: [[.33, .37, .42, .47], [.52, .36, .59, .46]], eau: [[.35, .47, .76, .58]], ciel: [.1, .02, .9, .18], effets: ['papillons'] },
  'fox-bg-3':    { chutes: [], eau: [[.0, .38, 1, .50]], ciel: [.05, .03, .95, .25], effets: ['mouettes'] },
  'fox-bg-4':    { chutes: [[.33, .37, .43, .47], [.50, .38, .60, .47]], eau: [[.30, .48, .62, .56]], ciel: [.05, .02, .95, .18], effets: ['feuilles'] },
};
function texDessin(f, w = 64, h = 64){ const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }
function animerDecor(D){
  const nomDecor = () => ((D.src() || '').split('/').pop() || '').split('?')[0].replace(/\.[a-z]+$/i, '').toLowerCase();
  let actuel = null, cfg = null, objets = [];
  const vider = () => { objets.forEach(o => D.scene.remove(o.sp)); objets = []; };
  const pxNdc = n => n * 2 / innerHeight;          // taille en pixels → unités écran
  const add = (o, couleur, tex, additif = true) => { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex || haloTex(), color: couleur, transparent: true, depthTest: false, depthWrite: false, blending: additif ? THREE.AdditiveBlending : THREE.NormalBlending }));
    sp.renderOrder = 2; sp.visible = false; D.scene.add(sp); o.sp = sp; objets.push(o); return o; };   // visible après sa première mise en place
  const texPapillon = texDessin(x => { x.fillStyle = '#fff'; for (const s of [-1, 1]) { x.beginPath(); x.ellipse(32 + s * 14, 24, 14, 18, s * .4, 0, 7); x.fill(); x.beginPath(); x.ellipse(32 + s * 11, 44, 9, 12, -s * .3, 0, 7); x.fill(); } x.fillStyle = '#333'; x.fillRect(30, 18, 4, 34); });
  const texMouette = texDessin(x => { x.strokeStyle = '#fff'; x.lineWidth = 6; x.lineCap = 'round'; x.beginPath(); x.moveTo(4, 26); x.quadraticCurveTo(18, 12, 32, 34); x.quadraticCurveTo(46, 12, 60, 26); x.stroke(); });
  const texFeuille = texDessin(x => { x.fillStyle = '#fff'; x.beginPath(); x.moveTo(32, 4); x.quadraticCurveTo(62, 30, 32, 60); x.quadraticCurveTo(2, 30, 32, 4); x.fill(); x.strokeStyle = 'rgba(0,0,0,.35)'; x.lineWidth = 2; x.beginPath(); x.moveTo(32, 8); x.lineTo(32, 58); x.stroke(); });
  const texFilante = texDessin((x, w, h) => { const g = x.createLinearGradient(0, 0, w, 0); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(.85, 'rgba(255,255,255,.8)'); g.addColorStop(1, 'rgba(255,255,255,1)'); x.fillStyle = g; x.fillRect(0, h / 2 - 2, w, 4); }, 128, 8);
  let feuT = 1, filT = 5;
  function preparer(){
    vider(); actuel = nomDecor(); cfg = DECORS[actuel] || DECORS['fox-bg'];
    const tv = r => new THREE.Vector4(r[0], 1 - r[3], r[2], 1 - r[1]);
    D.U.uChute.value.forEach((v, i) => v.copy(cfg.chutes[i] ? tv(cfg.chutes[i]) : new THREE.Vector4(-1, -1, -1, -1)));
    D.U.uEau.value.forEach((v, i) => v.copy(cfg.eau[i] ? tv(cfg.eau[i]) : new THREE.Vector4(-1, -1, -1, -1)));
    if (cfg.effets.includes('papillons')) for (let i = 0; i < 6; i++) add({ type: 'papillon', u: rnd(.25, .75), v: rnd(.55, .8), a: rnd(0, 6.28), ph: rnd(0, 6) }, [0xffd34d, 0x8fd3ff, 0xff9fd0, 0xffffff][i % 4], texPapillon, false);
    if (cfg.effets.includes('mouettes')) for (let i = 0; i < 3; i++) add({ type: 'mouette', u: rnd(0, 1), v: rnd(cfg.ciel[1] + .03, cfg.ciel[3]), vit: rnd(.015, .03), ph: rnd(0, 6) }, 0xffffff, texMouette, false);
    if (cfg.effets.includes('feuilles')) for (let i = 0; i < 22; i++) add({ type: 'feuille', u: rnd(0, 1), v: rnd(0, 1), vit: rnd(.02, .05), ph: rnd(0, 6), z: rnd(.3, 1) }, [0xe0701a, 0xc8401a, 0xf0a020, 0x9a3010][i % 4], texFeuille, false);
  }
  function feuArtifice(){ const c = cfg.ciel, u = rnd(c[0], c[2]), v = rnd(c[1] + .02, c[3]), coul = [0xffd060, 0xff5fd0, 0x5fc8ff, 0xb070ff, 0xff7040, 0x7dff9a][Math.floor(Math.random() * 6)];
    add({ type: 'fusee', u, v: c[3] + .12, cible: v, coul }, 0xfff0c0); }
  function eclat(u, v, coul){ const n = 42; for (let i = 0; i < n; i++) { const a = i / n * 6.28 + rnd(-.05, .05), s = rnd(.05, .1);
    add({ type: 'etin', u, v, vu: Math.cos(a) * s, vv: Math.sin(a) * s * .75, t: 0, vie: rnd(1.3, 2) }, coul); } }
  D.hooks.push((t, d) => {
    if (nomDecor() !== actuel) preparer();
    if (cfg.effets.includes('feux')) { feuT -= d; if (feuT <= 0) { feuArtifice(); feuT = rnd(1.2, 3); } }
    if (cfg.effets.includes('filantes')) { filT -= d; if (filT <= 0) { const c = cfg.ciel; add({ type: 'filante', u: rnd(c[0], c[2] - .2), v: rnd(c[1], c[3] - .05), t: 0 }, 0xffffff, texFilante); filT = rnd(6, 14); } }
    for (let i = objets.length - 1; i >= 0; i--) { const o = objets[i], sp = o.sp, m = sp.material; let z = .05, taille = 6, fin = false;
      if (o.type === 'fusee') { o.v -= d * .25; taille = 5; if (o.v <= o.cible) { eclat(o.u, o.v, o.coul); fin = true; } }
      else if (o.type === 'etin') { o.t += d; o.u += o.vu * d; o.v += o.vv * d; o.vv += d * .05; o.vu *= 1 - d * .8; o.vv *= 1 - d * .6;
        m.opacity = Math.max(0, 1 - o.t / o.vie) * (.7 + .3 * Math.sin(o.t * 30 + i)); taille = 5 * (1 - o.t / o.vie * .5); fin = o.t > o.vie; }
      else if (o.type === 'filante') { o.t += d; o.u += d * .5; o.v += d * .18; m.rotation = -Math.atan2(.18 * innerHeight, .5 * innerWidth); m.opacity = Math.sin(Math.min(1, o.t / .9) * Math.PI); fin = o.t > .9; }
      else if (o.type === 'papillon') { o.a += (Math.sin(t * .7 + o.ph) * 1.5) * d; o.u += Math.cos(o.a) * .03 * d; o.v += Math.sin(o.a) * .02 * d;
        if (o.u < .15 || o.u > .85 || o.v < .5 || o.v > .85) o.a += Math.PI * d * 2; z = D.profondeur(o.u, o.v); taille = 14 + z * 12; }
      else if (o.type === 'mouette') { o.u += o.vit * d; if (o.u > 1.1) { o.u = -.1; o.v = rnd(cfg.ciel[1] + .03, cfg.ciel[3]); } o.v += Math.sin(t * .8 + o.ph) * .004 * d; taille = 14; }
      else if (o.type === 'feuille') { o.v += o.vit * d; o.u += Math.sin(t * 1.3 + o.ph) * .02 * d; m.rotation = t * 1.5 + o.ph; z = o.z; taille = 10 + o.z * 12; if (o.v > 1.02) { o.v = -.02; o.u = rnd(0, 1); } }
      if (fin) { D.scene.remove(sp); objets.splice(i, 1); continue; }
      const e = D.ecran(o.u, o.v, z), k = pxNdc(taille) * (e.s || 1);
      sp.position.set(e.x, e.y, 0); sp.visible = true;
      if (o.type === 'papillon') sp.scale.set(k * innerHeight / innerWidth * (.25 + Math.abs(Math.sin(t * 14 + o.ph)) * .75), k, 1);
      else if (o.type === 'mouette') sp.scale.set(k * innerHeight / innerWidth, k * (.6 + Math.abs(Math.sin(t * 5 + o.ph)) * .4), 1);
      else if (o.type === 'filante') sp.scale.set(pxNdc(90) * innerHeight / innerWidth, pxNdc(5), 1);
      else sp.scale.set(k * innerHeight / innerWidth, k, 1);
    }
  });
}

/* ════════════════════════════ KITSUNE QUI MARCHE DANS LE DÉCOR ════════════════════════════
   Kitsune = l'image de son palier (foxplayer.webp … foxplayer-10.webp, comme le Fox 2D), posée dans le décor
   en relief. L'image est découpée en petits carrés et déformée pour l'animer :
   - tête qui tourne, hoche et regarde autour (pivot au cou, réglé pour chaque palier) ;
   - ailes de feu qui battent (paliers 5 et 10), épées/bâton/livre qui se balancent (autres paliers) ;
   - queue qui remue, foulée des jambes, rebond, respiration.
   Il se promène sur le chemin, puis part au château : au pied de la falaise il lance un grappin,
   grimpe à la corde, visite le château et redescend en rappel. Il sautille quand il parle (bulle),
   saute quand tu gagnes de l'XP, et évolue comme un Pokémon (lévitation, tourbillon, éclat). */
function renardScene(img, centre, D){
  img.style.opacity = '0';
  new MutationObserver(() => { if (img.style.opacity !== '0') img.style.opacity = '0'; }).observe(img, { attributes: true, attributeFilter: ['style'] });
  const urlPalier = p => new URL(p <= 1 ? 'foxplayer.webp' : `foxplayer-${p}.webp`, new URL('../images/', location.href)).href;
  /* galerie de test de la Sandbox (js/saga-demo.js) : montre une forme au choix, le temps de cet onglet, sans rien enregistrer */
  const essai = (() => { try { return Math.min(10, parseInt(sessionStorage.getItem('FOX_TEST_FORME') || '0', 10) || 0); } catch(e){ return 0; } })();
  const palierImg = () => { if (essai) return essai; const t = parseInt(img.getAttribute('data-tier') || '0', 10); if (t >= 1) return Math.min(10, t);
    /* Fox n'a pas encore calculé le niveau : la dernière forme vue ici, sinon le niveau enregistré (jamais la forme 1 par défaut) */
    const vu = parseInt(LS.get('FOX_3D_PALIER') || '0', 10); if (vu >= 1) return Math.min(10, vu);
    const m = (img.getAttribute('src') || '').match(/foxplayer-(\d+)/); if (m) return +m[1];
    const l = (window._fox_pre && +window._fox_pre.lvl) || parseInt(LS.get('rpg_level') || '1', 10) || 1; return Math.min(10, Math.ceil(Math.min(l, 50) / 5)) || 1; };
  const ASP = () => innerHeight / innerWidth;

  /* Réglages de l'animation pour chaque image (repères dans l'image recadrée : x -0,5..0,5, y 0 = pieds .. 1 = haut)
     cou : hauteur du cou ; hx : position de la tête ; ail : 0 rien, 1 objets tenus (balancement), 2 ailes (battement) ;
     sy : hauteur des épaules ; q : position de la queue. */
  const RIG = { 1: { cou: .58, hx: -.05, ail: 1, sy: .55, q: [.32, .25] }, 2: { cou: .58, hx: -.05, ail: 1, sy: .55, q: [.35, .30] },
    3: { cou: .62, hx: 0, ail: 1, sy: .60, q: [.30, .25] }, 4: { cou: .70, hx: 0, ail: 1, sy: .60, q: [.25, .20] },
    5: { cou: .72, hx: 0, ail: 2, sy: .55, q: [.25, .25] }, 6: { cou: .70, hx: 0, ail: 0, sy: .60, q: [.32, .30] },
    7: { cou: .72, hx: 0, ail: 1, sy: .55, q: [.30, .25] }, 8: { cou: .72, hx: 0, ail: 1, sy: .55, q: [.30, .20] },
    9: { cou: .72, hx: 0, ail: 1, sy: .55, q: [.30, .20] }, 10: { cou: .70, hx: 0, ail: 2, sy: .50, q: [.30, .20] } };

  /* image du palier → texture recadrée sur le personnage (on cherche les pixels opaques) */
  const cacheTex = {};
  function texture(p){
    if (cacheTex[p]) return cacheTex[p];
    return cacheTex[p] = new Promise((ok, ko) => { const im = new Image(); im.onload = () => {
      const c = document.createElement('canvas'), W = 160, H = Math.round(160 * im.height / im.width); c.width = W; c.height = H;
      const x = c.getContext('2d'); x.drawImage(im, 0, 0, W, H); const a = x.getImageData(0, 0, W, H).data;
      let x0 = W, x1 = 0, y0 = H, y1 = 0;
      for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) if (a[(j * W + i) * 4 + 3] > 40) { if (i < x0) x0 = i; if (i > x1) x1 = i; if (j < y0) y0 = j; if (j > y1) y1 = j; }
      const t = new THREE.Texture(im); t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true;
      ok({ p, t, rig: RIG[p] || RIG[1], r: new THREE.Vector4(x0 / W, 1 - (y1 + 1) / H, (x1 + 1) / W, 1 - y0 / H), asp: ((x1 - x0 + 1) / W * im.width) / ((y1 - y0 + 1) / H * im.height) }); };
      im.onerror = ko; im.src = urlPalier(p); });
  }

  const U = { tex: { value: null }, uR: { value: new THREE.Vector4(0, 0, 1, 1) }, uPh: { value: 0 }, uMarche: { value: 0 }, uT: { value: 0 },
              uBlanc: { value: 0 }, uFlip: { value: 1 }, uEcrase: { value: 0 }, uAlpha: { value: 1 },
              uCou: { value: .6 }, uHx: { value: 0 }, uTete: { value: 0 }, uHoche: { value: 0 }, uAile: { value: 0 }, uSy: { value: .55 },
              uBat: { value: 0 }, uQ: { value: new THREE.Vector2(.3, .25) }, uQueue: { value: 0 }, uPenche: { value: 0 } };
  const geo = new THREE.PlaneGeometry(1, 1, 16, 32); geo.translate(0, .5, 0);       // pieds à l'origine
  const mat = new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthTest: false, depthWrite: false, side: THREE.DoubleSide,
    vertexShader: `
      uniform float uPh, uMarche, uT, uFlip, uEcrase, uCou, uHx, uTete, uHoche, uAile, uSy, uBat, uQueue, uPenche; uniform vec2 uQ; varying vec2 vUv;
      vec2 rot(vec2 v, float a){ float c = cos(a), s = sin(a); return vec2(v.x * c - v.y * s, v.x * s + v.y * c); }
      void main(){
        vUv = uv; vec3 p = position; vec2 o = p.xy;
        /* ailes / objets tenus : pivot aux épaules */
        float cote = o.x < 0.0 ? -1.0 : 1.0;
        float wA = step(0.5, uAile) * smoothstep(0.16, 0.30, abs(o.x)) * smoothstep(uSy - 0.40, uSy - 0.12, o.y);
        vec2 ep = vec2(0.17 * cote, uSy);
        p.xy = mix(p.xy, rot(o - ep, uBat * cote) + ep, wA);
        /* queue */
        float wQ = 1.0 - smoothstep(0.0, 0.24, distance(o, uQ));
        p.x += sin(uQueue) * 0.05 * wQ; p.y += cos(uQueue * 1.3) * 0.012 * wQ;
        /* tête : pivot au cou */
        float wH = smoothstep(uCou - 0.07, uCou + 0.03, o.y) * (1.0 - smoothstep(0.16, 0.27, abs(o.x - uHx)));
        vec2 cou = vec2(uHx, uCou);
        p.xy = mix(p.xy, rot(p.xy - cou, uTete) + cou + vec2(0.0, uHoche), wH);
        /* jambes, rebond, respiration */
        float bas = 1.0 - smoothstep(0.0, 0.34, o.y);
        float cj = smoothstep(-0.12, 0.12, o.x) * 2.0 - 1.0;
        p.x += sin(uPh) * 0.07 * bas * cj * uMarche;
        p.y += abs(sin(uPh)) * 0.035 * uMarche * (1.0 - bas * 0.6);
        p.y *= 1.0 + sin(uT * 2.2) * 0.012 * (1.0 - uMarche) - uEcrase * 0.12;
        p.x *= 1.0 + uEcrase * 0.08;
        float a = sin(uPh) * 0.045 * uMarche + sin(uT * 0.9) * 0.015 + uPenche;
        p.xy = rot(p.xy, a);
        p.x *= uFlip;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
      }`,
    fragmentShader: `
      uniform sampler2D tex; uniform vec4 uR; uniform float uBlanc, uAlpha; varying vec2 vUv;
      void main(){
        vec4 c = texture2D(tex, mix(uR.xy, uR.zw, vUv));
        if (c.a < 0.03) discard;
        c.rgb = mix(c.rgb, vec3(1.0), uBlanc);
        gl_FragColor = vec4(c.rgb, c.a * uAlpha);
      #include <colorspace_fragment>
      }` });
  const renard = new THREE.Mesh(geo, mat); renard.renderOrder = 5; D.scene.add(renard);
  /* ── Kitsune modélisé en 3D : rendu à part (transparent), puis posé dans le décor à la place de l'image.
     L'image reste affichée tant que le modèle n'est pas pretM, s'il manque, ou si le téléphone est trop lent. ── */
  const G3 = 1.18;                                                  // un peu plus grand que le dessin (qui comptait ses ailes et ses épées dans sa hauteur)
  const M3 = { a: null, rt: null, mesh: null, k: 0, ang: .35, salut: 0, ko: false, lent: 0, n: 640, etat: {}, att: 0, vide: false, net: false };
  const force3 = LS.get('FOX_KITSUNE_3D') === 'force';
  if (LS.get('FOX_KITSUNE_3D') === '0') M3.ko = true;
  const U3 = { tex: { value: null }, uBlanc: { value: 0 }, uAlpha: { value: 0 } };
  const ok3 = p => !M3.ko && M3.etat[p] === 2;
  const LUM = { 'fox-bg-noel': { c: 0xffe2b8, i: 1.9, k: 0x8fb4ff, j: 1.0, e: .55 }, 'fox-bg-4': { c: 0xffdcae, i: 2, k: 0xffc48a, j: 1.4, e: .58 } }, LUM0 = { c: 0xfff0d8, i: 2, k: 0xffe2b0, j: 1.3, e: .62 };
  function prepare3(p){                                              // charge le modèle du palier (une seule fois), sans bloquer Fox
    if (M3.ko || M3.etat[p] || !FORMES3D.includes(p) || (navigator.connection && navigator.connection.saveData && !force3)) return Promise.resolve();
    M3.etat[p] = 1;
    return (async () => { try {
      if (!M3.a) { M3.a = atelier(D.r); M3.rt = new THREE.WebGLRenderTarget(M3.n, M3.n, { type: THREE.HalfFloatType, samples: 4 }); U3.tex.value = M3.rt.texture;
        const g = new THREE.PlaneGeometry(1, 1); g.translate(0, .5 - M3.a.PIED, 0);
        M3.mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: U3, transparent: true, depthTest: false, depthWrite: false, premultipliedAlpha: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
          vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
          fragmentShader: `uniform sampler2D tex; uniform float uBlanc, uAlpha; varying vec2 vUv;
            vec3 neutre(vec3 c){ float x = min(c.r, min(c.g, c.b)), o = x < 0.08 ? x - 6.25 * x * x : 0.04; c -= o; float p = max(c.r, max(c.g, c.b)); if (p < 0.76) return c;
              float d = 0.24, n = 1.0 - d * d / (p + d - 0.76); c *= n / p; float g = 1.0 - 1.0 / (0.15 * (p - n) + 1.0); return mix(c, vec3(n), g); }
            void main(){ vec4 t = texture2D(tex, vUv); if (t.a < 0.004) discard; vec3 c = mix(neutre(max(t.rgb / t.a, 0.0)), vec3(1.0), uBlanc);
              gl_FragColor = vec4(c, 1.0);
              #include <colorspace_fragment>
              gl_FragColor = vec4(gl_FragColor.rgb * t.a * uAlpha, t.a * uAlpha); }` }));
        M3.mesh.renderOrder = 5; M3.mesh.visible = false; D.scene.add(M3.mesh); }
      await M3.a.charger(p, new URL(`../images/saga3d/kitsune-${p}.glb`, location.href).href);
      await M3.a.chauffer(p); M3.etat[p] = 2;
    } catch(e) { console.warn('[Kitsune 3D] modèle indisponible, image gardée', p, e); M3.etat[p] = 3; } })();
  }
  function rendre3(p, q){
    const R = D.r, a0 = R.getClearAlpha(), c0 = R.getClearColor(new THREE.Color()), n = ((D.src() || '').split('/').pop() || '').replace(/\.[a-z]+(\?.*)?$/i, '').toLowerCase();
    if (!M3.a.preparer(p, q)) return false;
    M3.a.eclairer(LUM[n] || LUM0); R.setRenderTarget(M3.rt); R.setClearColor(0x000000, 0); R.clear(); R.render(M3.a.scene, M3.a.cam); R.setRenderTarget(null); R.setClearColor(c0, a0); return true;
  }
  const ombre = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: haloTex(), color: 0x000000, transparent: true, opacity: .45, depthTest: false, depthWrite: false }));
  ombre.renderOrder = 4; D.scene.add(ombre);

  /* calque en pixels (corde, grappin, anneaux) : x, y en pixels depuis le centre de l'écran */
  const px = new THREE.Group(); D.scene.add(px);
  const majPx = () => px.scale.set(2 / innerWidth, 2 / innerHeight, 1); majPx(); addEventListener('resize', majPx);
  const versPx = (x, y) => new THREE.Vector2(x * innerWidth / 2, y * innerHeight / 2);
  const NC = 26, cordeTex = (() => { const c = document.createElement('canvas'); c.width = 32; c.height = 16; const x = c.getContext('2d'); x.fillStyle = '#d9b077'; x.fillRect(0, 0, 32, 16);
    x.strokeStyle = '#7a4f22'; x.lineWidth = 4; for (let i = -1; i < 3; i++) { x.beginPath(); x.moveTo(i * 16, 16); x.lineTo(i * 16 + 14, 0); x.stroke(); } x.fillStyle = 'rgba(255,244,214,.55)'; x.fillRect(0, 3, 32, 4); x.fillStyle = 'rgba(50,26,8,.55)'; x.fillRect(0, 0, 32, 2); x.fillRect(0, 14, 32, 2);
    const t = new THREE.CanvasTexture(c); t.wrapS = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; return t; })();
  const cordeGeo = new THREE.BufferGeometry(); cordeGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(NC * 6), 3)); cordeGeo.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(NC * 4), 2));
  { const ix = []; for (let i = 0; i < NC - 1; i++) ix.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); cordeGeo.setIndex(ix); }
  const corde = new THREE.Mesh(cordeGeo, new THREE.MeshBasicMaterial({ map: cordeTex, side: THREE.DoubleSide, transparent: true, depthTest: false, depthWrite: false }));
  corde.frustumCulled = false; corde.renderOrder = 6; corde.visible = false; px.add(corde);
  const crochetTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d');
    x.lineCap = 'round'; for (const [coul, plus] of [['#141a24', 7], ['#aab6c8', 0]]) { x.strokeStyle = coul; x.lineWidth = 7 + plus; x.beginPath(); x.moveTo(32, 56); x.lineTo(32, 10); x.stroke();
      x.lineWidth = 6 + plus; for (const s of [-1, 1]) { x.beginPath(); x.moveTo(32, 28); x.quadraticCurveTo(32 + 23 * s, 28, 32 + 20 * s, 9); x.stroke(); } }
    x.strokeStyle = '#7d8796'; x.lineWidth = 3; x.beginPath(); x.arc(32, 58, 5, 0, 6.3); x.stroke();
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
  const crochet = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: crochetTex, transparent: true, depthTest: false, depthWrite: false }));
  crochet.renderOrder = 7; crochet.visible = false; px.add(crochet);
  /* une vraie corde tressée qui suit une courbe : L = liste de points (pixels), ep = épaisseur */
  function tracerCorde(L, ep){ const p = cordeGeo.attributes.position, u = cordeGeo.attributes.uv; let tot = 0; const cum = [0]; for (let i = 1; i < L.length; i++) cum.push(tot += Math.hypot(L[i].x - L[i - 1].x, L[i].y - L[i - 1].y));
    corde.visible = tot > 2; if (!corde.visible) return; const Q = []; for (let i = 0, j = 0; i < NC; i++) { const s = tot * i / (NC - 1); while (j < L.length - 2 && cum[j + 1] < s) j++; const k = (s - cum[j]) / Math.max(1e-6, cum[j + 1] - cum[j]); Q.push([L[j].x + (L[j + 1].x - L[j].x) * k, L[j].y + (L[j + 1].y - L[j].y) * k]); }
    for (let i = 0; i < NC; i++) { const a = Q[Math.max(0, i - 1)], b = Q[Math.min(NC - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, nx = -dy / l * ep / 2, ny = dx / l * ep / 2;
      p.setXYZ(i * 2, Q[i][0] + nx, Q[i][1] + ny, 0); p.setXYZ(i * 2 + 1, Q[i][0] - nx, Q[i][1] - ny, 0); const s = tot * i / (NC - 1) / (ep * 2.2); u.setXY(i * 2, s, 1); u.setXY(i * 2 + 1, s, 0); }
    p.needsUpdate = u.needsUpdate = true; }
  const anneauTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d');
    const g = x.createRadialGradient(64, 64, 40, 64, 64, 62); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(.7, 'rgba(255,240,190,.9)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = g; x.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(c); })();
  const anneaux = [];
  function anneau(c, taille, coul){ const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: anneauTex, color: coul, transparent: true, blending: THREE.AdditiveBlending, depthTest: false, depthWrite: false }));
    m.renderOrder = 8; m.position.set(c.x, c.y, 0); px.add(m); anneaux.push({ m, t: 0, taille }); }
  const etincelles = [];
  const etMat = new THREE.SpriteMaterial({ map: haloTex(), color: 0xffffff, transparent: true, blending: THREE.AdditiveBlending, depthTest: false, depthWrite: false });
  function etincelle(c, vx, vy, coul, taille, vie, spirale){ const sp = new THREE.Sprite(etMat.clone()); sp.material.color.set(coul); sp.scale.set(taille, taille, 1); sp.renderOrder = 9;
    sp.position.set(c.x, c.y, 0); px.add(sp); etincelles.push({ sp, vx, vy, t: 0, vie, spirale }); }

  let palier = palierImg(), forme = null;
  const montre = f => { forme = f; U.tex.value = f.t; U.uR.value.copy(f.r); U.uCou.value = f.rig.cou; U.uHx.value = f.rig.hx; U.uAile.value = f.rig.ail; U.uSy.value = f.rig.sy; U.uQ.value.set(f.rig.q[0], f.rig.q[1]); };
  const poser = p => { texture(p).then(montre); prepare3(p); };
  texture(palier).then(montre); setTimeout(() => prepare3(palier), 60);

  /* Chemins de chaque décor (0..1 dans l'image, de gauche à droite et de haut en bas).
     balade : promenade ; avant : jusqu'au bord de l'eau (pied) ; pied → mur : balancier au-dessus de l'eau ;
     mur → haut : escalade de la paroi entre les cascades ; apres : jusqu'au château. */
  const CHEMINS = {
    'fox-bg-noel': { balade: [[.42, .80], [.60, .78], [.52, .72], [.40, .76], [.58, .70], [.47, .83], [.64, .82], [.36, .82]],
                     avant: [[.56, .72], [.58, .65]], pied: [.585, .615], mur: [.555, .452], haut: [.545, .337], apres: [[.62, .325], [.71, .305]] },
    'fox-bg':      { balade: [[.42, .80], [.58, .78], [.50, .70], [.38, .74], [.56, .66], [.46, .84], [.62, .82]],
                     avant: [[.52, .64]], pied: [.575, .582], mur: [.545, .428], haut: [.54, .336], apres: [[.62, .322], [.67, .29]] },
    'fox-bg-2':    { balade: [[.42, .82], [.56, .76], [.50, .70], [.62, .66], [.46, .86], [.66, .80]],
                     avant: [[.55, .67]], pied: [.565, .618], mur: [.525, .468], haut: [.53, .380], apres: [[.61, .366], [.665, .335]] },
    'fox-bg-3':    { balade: [[.42, .82], [.56, .76], [.48, .70], [.60, .66], [.44, .86], [.64, .80]],
                     avant: [[.52, .64], [.58, .57], [.64, .52]], apres: [[.70, .48]] },
    'fox-bg-4':    { balade: [[.42, .82], [.56, .76], [.50, .70], [.38, .76], [.58, .66], [.46, .86], [.64, .80]],
                     avant: [[.53, .66]], pied: [.555, .608], mur: [.535, .470], haut: [.535, .377], apres: [[.61, .365], [.665, .325]] },
  };
  const chemin = () => { const n = ((D.src() || '').split('/').pop() || '').split('?')[0].replace(/\.[a-z]+$/i, '').toLowerCase(); return CHEMINS[n] || CHEMINS['fox-bg']; };
  const P = (a, x = {}) => Object.assign({ u: a[0], v: a[1] }, x);
  const pos = { u: .5, v: .8 }; let cible = null, attente = 1.5, dir = 1, vitesse = .055, file = [], balades = 0, action = null, visite = 0;
  function voyage(){
    const c = chemin(), aller = c.avant.map(a => P(a)), retour = [];
    if (c.pied) { aller.push(P(c.pied, { grappin: 'monte', mur: c.mur, vers: c.haut })); }
    c.apres.forEach((a, i) => aller.push(P(a, i === c.apres.length - 1 ? { pause: rnd(9, 14), chateau: true } : {})));
    c.apres.slice(0, -1).reverse().forEach(a => retour.push(P(a)));
    if (c.pied) retour.push(P(c.haut, { grappin: 'descend', mur: c.mur, vers: c.pied }));
    c.avant.slice().reverse().forEach(a => retour.push(P(a)));
    retour.push(P(c.balade[0], { pause: rnd(3, 6) }));
    /* on part de l'étape du trajet la plus proche (pas de retour en arrière) */
    let k0 = 0, dmin = 9; c.avant.forEach((p, i) => { const dd = Math.hypot(p[0] - pos.u, p[1] - pos.v); if (dd < dmin) { dmin = dd; k0 = i; } });
    file = aller.slice(k0).concat(retour); cible = file.shift(); balades = 0;
  }
  const humeur = { saut: 0, parle: 0, ecrase: 0 };
  const choisir = () => { if (balades >= 3 && Math.random() < .6) return voyage();
    const E = chemin().balade; let c; do { c = E[Math.floor(Math.random() * E.length)]; } while (E.length > 1 && cible && c[0] === cible.u && c[1] === cible.v); cible = P(c); balades++; };
  const suivant = () => { if (file.length) cible = file.shift(); else choisir(); };

  /* zone cliquable qui suit Kitsune (ouvre la popup Fox comme avant) */
  const zone = document.createElement('div');
  zone.style.cssText = 'position:fixed;z-index:5;cursor:pointer;-webkit-tap-highlight-color:transparent';
  zone.addEventListener('click', () => { humeur.saut = 1; M3.salut = 1.6; try { centre.click(); } catch(e){} });
  document.body.appendChild(zone);
  const indice = document.getElementById('kitsune-tap-hint');
  if (indice) { zone.appendChild(indice); indice.style.cssText += ';position:absolute;left:50%;top:100%;transform:translateX(-50%);white-space:nowrap;margin:0'; }

  /* Fox réécrit la bulle et l'XP toutes les 5 s même quand rien ne change : on ne réagit qu'à un vrai changement. */
  BULLE.parler = sec => { humeur.parle = sec; };
  const hudXp = document.getElementById('hud-xp'), xpDe = () => parseFloat((hudXp.textContent || '').replace(/[^\d.]/g, '')) || 0;
  let dernierXp = hudXp ? xpDe() : 0;
  if (hudXp) new MutationObserver(() => { const x = xpDe(); if (x > dernierXp) humeur.saut = 1; dernierXp = x; }).observe(hudXp, { childList: true, characterData: true, subtree: true });

  /* ── évolution (comme un Pokémon) : il s'élève, tourbillonne entre l'ancienne et la nouvelle forme, éclat de lumière ── */
  const evoTxt = document.createElement('div');
  evoTxt.style.cssText = 'position:fixed;left:50%;bottom:calc(env(safe-area-inset-bottom,0px) + 16px);transform:translateX(-50%);z-index:9000;background:rgba(255,255,255,.96);color:#1d1d2b;border:3px solid #2b3a78;border-radius:14px;padding:12px 16px;font:700 15px system-ui,sans-serif;text-align:center;display:none;max-width:84vw;box-shadow:0 8px 30px rgba(0,0,0,.35)';
  const voile = document.createElement('div');
  voile.style.cssText = 'position:fixed;inset:0;z-index:4;pointer-events:none;background:radial-gradient(ellipse at 50% 60%,rgba(255,255,255,0) 0,rgba(6,8,24,.75) 70%);opacity:0;transition:opacity .6s';
  const flash = document.createElement('div');
  flash.style.cssText = 'position:fixed;inset:0;z-index:8998;pointer-events:none;background:#fff;opacity:0;transition:opacity .5s';
  document.body.append(voile, flash, evoTxt);
  let evo = null;
  async function evoluer(de, a){
    const [fa, fn] = await Promise.all([texture(de), texture(a), Promise.race([Promise.all([prepare3(de), prepare3(a)]), new Promise(k => setTimeout(k, 6000))])]);
    BULLE.cache(true);
    evo = { t: 0, fa, fn, a, lev: 0, tour: 0 }; cible = null; file = []; action = null; corde.visible = crochet.visible = false;
    voile.style.opacity = '1'; evoTxt.style.display = 'block'; evoTxt.innerHTML = 'Quoi ? <b>Kitsune</b> évolue\u00a0!';
  }
  const NOMS = FORMES.map(f => f.nom);
  function majEvo(d, centrePx, hPx){
    evo.t += d; const t = evo.t;
    evo.lev = t < 5.8 ? Math.min(1, evo.lev + d * .8) : Math.max(0, evo.lev - d * .7);
    if (t < 1.2) { U.uBlanc.value = t / 1.2; }
    else if (t < 5.4) { U.uBlanc.value = 1;
      const k = (t - 1.2) / 4.2, vit = 2 + k * k * 22; evo.tour += d * vit;                 // tourne de plus en plus vite
      montre(Math.cos(evo.tour) > 0 ? evo.fn : evo.fa);
      if (Math.random() < d * 18) { const a = rnd(0, 6.28), r = hPx * rnd(.9, 1.4);           // lumières aspirées en spirale
        etincelle(new THREE.Vector2(centrePx.x + Math.cos(a) * r, centrePx.y + Math.sin(a) * r), 0, 0, Math.random() < .5 ? 0xffe08a : 0x9fd8ff, rnd(6, 14), 1.1, { c: centrePx.clone(), a, r }); }
      if (Math.floor(t * 1.5) !== Math.floor((t - d) * 1.5)) anneau(centrePx, hPx * 1.2, 0xffe6a0); }
    else if (!evo.fini) { evo.fini = true; evo.tour = 0; montre(evo.fn);
      flash.style.transition = 'none'; flash.style.opacity = '.9'; requestAnimationFrame(() => { flash.style.transition = 'opacity .9s'; flash.style.opacity = '0'; });
      anneau(centrePx, hPx * 2.4, 0xffffff); anneau(centrePx, hPx * 1.6, 0xffc860);
      for (let i = 0; i < 70; i++) { const a = rnd(0, 6.28), v = rnd(120, 420); etincelle(centrePx, Math.cos(a) * v, Math.sin(a) * v, i % 3 ? 0xffe08a : 0xffffff, rnd(6, 16), 1.4); }
      evoTxt.innerHTML = `Félicitations ! Kitsune est devenu<br><b style="color:#e8601c">${NOMS[evo.a - 1] || 'Kitsune'}</b> !`; }
    else if (t < 6.8) U.uBlanc.value = Math.max(0, 1 - (t - 5.4) / 1.2);
    else if (t > 9.5) { U.uBlanc.value = 0; voile.style.opacity = '0'; evoTxt.style.display = 'none'; evo = null; humeur.saut = 1; attente = 2; M3.salut = 2; BULLE.cache(false); if (M3.a) M3.a.liberer([palier]); for (const k in M3.etat) if (+k !== palier && M3.etat[k] === 2) delete M3.etat[k]; }
  }
  window.kitsune3dEvoluer = (de, a) => { if (!evo) evoluer(de || Math.max(1, palier - 1), a || palier); };
  /* 25/12/2026 : à l'ouverture de Fox, la cinématique propre à la nouvelle forme (js/saga-evolution.js) ; sinon l'animation d'ici */
  let cinema = false;
  function lancerEvo(de, a, essaiCine){
    const c = window.kitsuneCinematique; if (!c) return evoluer(de, a);
    cinema = true; BULLE.cache(true);
    c(de, a, essaiCine).then(ok => { cinema = false; if (!ok) return evoluer(de, a); poser(a); BULLE.cache(false); humeur.saut = 1; attente = 2; M3.salut = 2; }, () => { cinema = false; evoluer(de, a); });
  }
  function verifierPalier(){
    if (essai) { if (!verifierPalier.fait) { verifierPalier.fait = 1; if (essai > 1) { palier = essai; poser(essai - 1); setTimeout(() => lancerEvo(essai - 1, essai, true), 2500); } } return; }
    if (evo || cinema || !img.hasAttribute('data-tier')) return;
    const p = palierImg(), vu = parseInt(LS.get('FOX_3D_PALIER') || '0', 10) || 0;
    /* au chargement, Fox annonce parfois « niveau 1 » un court instant : une forme plus basse n'est crue que si elle dure */
    if (vu && p < vu && !essai) { if (verifierPalier.bas !== p) { verifierPalier.bas = p; clearTimeout(verifierPalier.att); verifierPalier.att = setTimeout(() => { verifierPalier.sur = p; verifierPalier(); }, 6000); return; } if (verifierPalier.sur !== p) return; } else { clearTimeout(verifierPalier.att); verifierPalier.bas = verifierPalier.sur = 0; }
    if (vu && p > vu) { const de = vu; palier = p; LS.set('FOX_3D_PALIER', String(p)); poser(de); cinema = true; setTimeout(() => lancerEvo(de, p), 900); return; }
    if (p !== palier) { palier = p; poser(p); }
    if (p !== vu) LS.set('FOX_3D_PALIER', String(p));
  }
  new MutationObserver(verifierPalier).observe(img, { attributes: true, attributeFilter: ['data-tier', 'src'] });
  verifierPalier();

  /* ── grappin : il lance le crochet en haut de la falaise, grimpe à la corde (ou redescend en rappel) ── */
  const lisse = x => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); }, part = (t, a, b) => Math.max(0, Math.min(1, (t - a) / (b - a)));
  function grappin(de, mur, vers, monte){ const h = monte ? vers : [de.u, de.v], b = monte ? [de.u, de.v] : vers, pt = q => ({ u: q[0], v: q[1], z: D.profondeur(q[0], q[1]) });
    action = { t: 0, monte, B: pt(b), M: pt(mur), H: pt(h), z: 0, vu: {} };
    /* le pied, le mur et le sommet restent à des profondeurs qui se suivent, même si l'image a un objet à cet endroit */
    const cov = D.U.uCover.value; action.sous = Math.min(.6, (.10 * G3 * cov.y / 2 * .80) / Math.max(.02, action.M.v - action.H.v));   // fraction de la paroi qu'occupe son corps : il s'accroche sous le bord
    action.M.z = Math.min(action.M.z, action.B.z); action.H.z = Math.min(action.H.z, action.M.z); action.z = monte ? action.B.z : action.H.z; }
  /* début de chaque temps, en secondes */
  const TM = { face: 0, lasso: .5, lance: 1.7, croche: 2.2, saute: 2.75, mur: 4.05, tire: .52, n: 5 }; TM.haut = TM.mur + .25 + TM.n * TM.tire; TM.pose = TM.haut + .85; TM.fin = TM.pose + 1.0;
  const TD = { face: 0, part: .75, bond: .74, n: 3 }; TD.mur = TD.part + TD.n * TD.bond; TD.saute = TD.mur + .3; TD.sol = TD.saute + 1.3; TD.fin = TD.sol + .9;
  const entre2 = (a, b, k) => { pos.u = a.u + (b.u - a.u) * k; pos.v = a.v + (b.v - a.v) * k; action.z = a.z + (b.z - a.z) * k; };
  const poussiere = (n, f = 1) => { action.nuage = { n, f }; };
  const une = (A, nom, f) => { if (!A.vu[nom]) { A.vu[nom] = 1; f(); } };
  /* renvoie la pose et la corde du moment, et déplace Kitsune ; null quand c'est fini */
  function joueGrappin(A, t){
    const T = A.t, cote = A.M.u >= A.B.u ? 1 : -1, dos = cote * (Math.PI - .5), g = { tour: dos, vent: .5, vise: 0, corde: null };
    if (A.monte) { const X = TM;
      if (T < X.saute) { entre2(A.B, A.M, 0); const k = part(T, X.lasso, X.lance);
        g.vise = .30 * lisse(part(T, X.lasso + .5, X.lance + .2));
        if (T < X.lance) { A.ang = 5 * k + 11 * k * k; g.lasso = { g: lisse(part(T, X.lasso - .3, X.lasso + .15)), a: A.ang }; g.plie = .12 * lisse(k); g.vent = .4 + .5 * k; if (T > X.lasso - .1) g.mode = 'lasso'; }
        else if (T < X.croche) { g.att = { k: .3 + .5 * part(T, X.lance, X.croche), cote: 'D' }; g.mode = 'vol'; g.k = part(T, X.lance, X.croche); }
        else { une(A, 'croche', () => { A.eclat = 1; }); const q = part(T, X.croche, X.saute); g.mode = 'tendu'; g.mou = 1 - lisse(q * 1.6); g.corde = { g: lisse(q * 2), ph: 0 }; g.elan = .15; g.plie = .5 * Math.sin(Math.PI * part(q, .25, 1)); g.pieds = 1 - lisse(q * 2); } }
      else if (T < X.mur) { const k = part(T, X.saute, X.mur), e = lisse(k); entre2(A.B, A.M, e); pos.v -= .030 * Math.sin(Math.PI * k) * (1 - .4 * k);   // balancier : il s'envole, passe au-dessus de l'eau, arrive les pieds en avant
        if (k < .05) une(A, 'saut', () => poussiere(9)); g.mode = 'tendu'; g.corde = { g: 1, ph: 0 }; g.elan = lisse(k * 2.2); g.roule = cote * (.10 - .62 * Math.sin(Math.PI * Math.min(1, k * 1.05)) * Math.cos(Math.PI * k * .9)) ; g.pivot = 1.05; g.vent = 1.5; g.air = 1; g.vise = .12; }
      else if (T < X.haut) { une(A, 'mur', () => { poussiere(14, 1.2); A.choc = 1; }); const x = Math.max(0, T - X.mur - .25) / X.tire, n = Math.min(X.n - 1, Math.floor(x)), f = Math.min(1, x - n), k = (n + lisse(Math.min(1, f / .72))) / X.n;   // une traction, un temps d'arrêt, une traction…
        entre2(A.M, A.H, k * (1 - A.sous)); g.mode = 'tendu'; g.corde = { g: 1, ph: (n + lisse(f)) * Math.PI + Math.PI / 2 }; g.elan = Math.max(0, 1 - (T - X.mur) * 3); g.roule = Math.sin((n + lisse(f)) * Math.PI) * .10 + Math.sin(t * 2.3) * .03; g.pivot = 1.05; g.vent = .75; g.air = 1; g.vise = .10;
        if (f > .1 && x > 0) une(A, 'pas' + n, () => poussiere(4, .7)); if (n >= 3 && g.pieds === undefined) g.pieds = 0; }
      else if (T < X.pose) { const k = part(T, X.haut, X.pose), s0 = 1 - A.sous, a = { u: A.M.u + (A.H.u - A.M.u) * s0, v: A.M.v + (A.H.v - A.M.v) * s0, z: A.H.z }; entre2(a, A.H, lisse(k)); pos.v -= .045 * Math.sin(Math.PI * Math.pow(k, 1.25));   // il se hisse et passe le bord en salto
        g.corde = { g: 1 - lisse(k * 3), ph: Math.PI / 2 }; g.mode = k < .22 ? 'tendu' : 'pose'; g.salto = 2 * Math.PI * lisse(part(k, .12, .92)); g.plie = .75 * Math.sin(Math.PI * k); g.tour = dos; g.vent = 1.6; g.air = 1; g.vise = 0; }
      else { une(A, 'pose', () => { poussiere(16, 1.2); humeur.ecrase = 1; M3.salut = 1.5; }); entre2(A.H, A.H, 0); const k = part(T, X.pose, X.fin); g.tour = cote * -.25; g.plie = .7 * Math.exp(-(T - X.pose) * 7); g.mode = k < .5 ? 'retour' : 'range'; g.k = lisse(k * 2); g.vent = .6; }
      if (T >= X.fin) return null; }
    else { const X = TD;
      if (T < X.part) { entre2(A.H, A.H, 0); const k = part(T, .1, X.part); g.mode = 'pose'; g.corde = { g: lisse(k * 1.5), ph: Math.PI / 2 }; g.elan = lisse(k * 2 - 1); g.plie = .45 * lisse(k); g.pieds = 1 - k; une(A, 'croche', () => { A.eclat = 1; }); if (k > .3) g.mode = 'tendu'; }
      else if (T < X.mur) { const x = (T - X.part) / X.bond, n = Math.min(X.n - 1, Math.floor(x)), f = Math.min(1, x - n), e = n + (f < .16 ? 0 : lisse((f - .16) / .84)); entre2(A.H, A.M, e / X.n);          // rappel : il pousse sur la roche, s'écarte, retombe plus bas
        const ec = Math.sin(Math.PI * part(f, .1, 1)); A.z += .05 * ec; pos.u += cote * -.016 * ec; g.mode = 'tendu'; g.corde = { g: 1, ph: Math.PI / 2 }; g.elan = 1 - .5 * ec; g.plie = f < .16 ? .5 : 0; g.roule = cote * .22 * ec; g.pivot = 1.05; g.vent = .5 + 1.2 * ec; g.air = 1; if (n < 9) une(A, 'b' + n, () => poussiere(9)); }
      else if (T < X.saute) { une(A, 'mur', () => poussiere(9)); entre2(A.M, A.M, 0); g.mode = 'tendu'; g.corde = { g: 1, ph: Math.PI / 2 }; g.elan = 1; g.plie = .5 * part(T, X.mur, X.saute); g.air = 1; g.tour = -cote * .6; }
      else if (T < X.sol) { const k = part(T, X.saute, X.sol); entre2(A.M, A.B, lisse(k)); pos.v -= .034 * Math.sin(Math.PI * k); g.mode = k < .82 ? 'tendu' : 'lache'; g.corde = { g: 1 - lisse(part(k, .8, 1)), ph: Math.PI / 2 }; g.elan = lisse(k * 2.5); g.roule = -cote * (.10 - .55 * Math.sin(Math.PI * Math.min(1, k * 1.05)) * Math.cos(Math.PI * k * .9)); g.pivot = 1.05; g.vent = 1.5; g.air = 1; g.tour = -cote * .6; }
      else { une(A, 'sol', () => { poussiere(16, 1.2); humeur.ecrase = 1; M3.salut = 1.2; }); entre2(A.B, A.B, 0); const k = part(T, X.sol, X.fin); g.tour = -cote * .25; g.plie = .7 * Math.exp(-(T - X.sol) * 7); g.mode = k < .7 ? 'retour' : 'range'; g.k = lisse(k / .7); g.vent = .6; }
      if (T >= X.fin) return null; }
    return g; }

  let gros = 0;
  let ph = 0, marche = 0, regard = 0, regardC = 0, regardT = 2, zLisse = -1;
  D.hooks.push((t, d) => {
    if (!forme) { renard.visible = ombre.visible = false; zone.style.display = 'none'; return; }
    renard.visible = ombre.visible = true; zone.style.display = '';
    if (humeur.parle > 0) humeur.parle -= d;
    let bouge = false, grimpe = 0, penche = 0, G = null;
    const enVisite = !cible && attente > 0 && visite > 0;
    if (visite > 0) visite -= d;
    /* comportement */
    if (action) {
      const A = action; A.t += d; dir = A.M.u >= A.B.u ? 1 : -1; G = joueGrappin(A, t);
      if (!G) { const f = A.monte ? A.H : A.B; pos.u = f.u; pos.v = f.v; action = null; corde.visible = crochet.visible = false; suivant(); }
      else { grimpe = G.corde && G.corde.g > .5 ? 1 : 0; bouge = !!G.air; }
    } else if (!evo && humeur.parle <= 0) {
      if (!cible) { attente -= d; if (attente <= 0) suivant(); }
      else { const du = cible.u - pos.u, dv = cible.v - pos.v, L = Math.hypot(du, dv * 1.6);
        if (L < .004) { const c = cible; cible = null;
          if (c.grappin) grappin(c, c.mur, c.vers, c.grappin === 'monte');
          else if (c.pause !== undefined) { attente = c.pause; if (c.chateau) { visite = c.pause; humeur.saut = 1; M3.salut = 2.6; } }
          else if (file.length) cible = file.shift();
          else attente = rnd(2, 7); }
        else { const z = D.profondeur(pos.u, pos.v), v = vitesse * (.2 + z * .9) * d;
          pos.u += du / L * Math.min(v, L); pos.v += dv / L * Math.min(v, L) / 1.6; bouge = true; if (Math.abs(du) > .002) dir = du > 0 ? 1 : -1; M3.cap = dv < -.35 * L ? (du >= 0 ? 1 : -1) * (Math.PI - Math.min(.75, Math.abs(du) / L * 1.1) ) : Math.max(-.8, Math.min(.8, 1.1 * du / L)) || .3 * dir; } } }
    marche += ((bouge ? 1 : 0) - marche) * Math.min(1, d * 6);
    ph += d * (grimpe ? 7 : 9) * marche;
    /* sauts */
    let saut = 0;
    if (humeur.parle > 0) saut = Math.abs(Math.sin(t * 7)) * .015;
    if (humeur.saut > 0) { humeur.saut = Math.max(0, humeur.saut - d * 1.8); saut = Math.sin((1 - humeur.saut) * Math.PI) * .09; if (humeur.saut === 0) humeur.ecrase = 1; }
    humeur.ecrase = Math.max(0, humeur.ecrase - d * 5);
    /* tête : regarde autour, hoche quand il parle, lève les yeux vers le château */
    regardT -= d; if (regardT < 0) { regardC = rnd(-.22, .22); regardT = rnd(1.5, 4); }
    regard += (regardC - regard) * Math.min(1, d * 3);
    let tete = marche > .5 ? Math.sin(ph * .5) * .05 : regard, hoche = marche > .5 ? Math.abs(Math.sin(ph)) * .008 : Math.sin(t * 1.3) * .004;
    if (humeur.parle > 0) { tete = Math.sin(t * 4) * .12; hoche = Math.sin(t * 9) * .014; }
    if (enVisite) { tete = Math.sin(t * .8) * .18; hoche = .012; }
    if (grimpe) { tete = Math.sin(ph * .5) * .08; }
    U.uTete.value = tete; U.uHoche.value = hoche;
    /* ailes / objets */
    const R = forme.rig;
    let bat = 0;
    if (R.ail === 2) bat = .1 + Math.sin(t * (evo ? 12 : marche > .5 || grimpe ? 7 : enVisite ? 6 : 3)) * (evo || enVisite ? .34 : .2);
    else if (R.ail === 1) bat = Math.sin(t * 1.6) * .05 + Math.sin(ph) * .05 * marche + (grimpe ? Math.sin(ph) * .12 : 0) + (humeur.parle > 0 ? Math.sin(t * 5) * .08 : 0);
    U.uBat.value = bat;
    U.uQueue.value = t * (marche > .5 ? 6 : humeur.parle > 0 || enVisite ? 8 : 2.6);
    U.uPenche.value = (G && G.roule ? G.roule : penche) + (grimpe ? Math.sin(ph) * .06 : 0);
    /* caméra : quand Kitsune s'éloigne (château, falaise), elle zoome doucement et le suit */
    /* profondeur de Kitsune : pendant le grappin, de la falaise au bord (sans regarder l'eau ou le panneau en dessous) ;
       en marchant, lissée pour qu'un objet du premier plan (panneau, cadeau) ne le fasse pas grossir d'un coup */
    let zb = D.profondeur(pos.u, pos.v);
    if (action) zb = action.z;
    zLisse = zLisse < 0 || action ? zb : zLisse + (zb - zLisse) * Math.min(1, d * 1.5);
    const z = zLisse, petit = .07 + Math.pow(z, 1.5) * .5;
    gros += ((action ? 1 : 0) - gros) * Math.min(1, d * 1.6); const base = petit + gros * Math.max(0, .10 - petit);   // sur la paroi il est loin : on l'agrandit un peu pour bien le voir
    { const cm = D.U.uCam.value, cov = D.U.uCover.value, Z = Math.min(action ? 3 : 2.4, Math.max(1, (action ? .33 : .3) / base)), vit = action ? 2.4 : 1.2, vise = action && G ? G.vise || 0 : 0;
      cm.z += (Z - cm.z) * Math.min(1, d * .8);
      const hx = .5 * cov.x / cm.z, hy = .5 * cov.y / cm.z;
      const cx = cm.z > 1.01 ? Math.min(1 - hx, Math.max(hx, pos.u + (action ? (action.H.u - pos.u) * vise : 0))) : .5, cy = cm.z > 1.01 ? Math.min(1 - hy, Math.max(hy, 1 - pos.v - (action ? (action.H.v - pos.v) * vise : 0) + (action ? .1 : .2) * cov.y / cm.z)) : .5;
      cm.x += (cx - cm.x) * Math.min(1, d * vit); cm.y += (cy - cm.y) * Math.min(1, d * vit); }
    /* place à l'écran, taille selon la distance */
    const ec = D.ecran(pos.u, pos.v, z);
    const h = base * ec.s, w = h * forme.asp * ASP();
    const lev = evo ? lisse(evo.lev) * .14 : 0;
    /* Kitsune en 3D : il se tourne vers où il va, mais reste tourné vers toi ; quand il s'éloigne sur le chemin, on le voit de dos, la cape au vent), parle avec la bouche et les mains */
    { const p = forme.p, pretM = ok3(p); M3.k = evo && evo.t > 1.2 ? (pretM ? 1 : 0) : Math.max(0, Math.min(1, M3.k + (pretM ? d : -d) * 2.5));
      /* 26/12/2026 : on ne montre plus le dessin plat pendant le chargement, Kitsune arrive directement en 3D.
         Le dessin reste en secours : modèle absent, téléphone trop lent, ou plus de 12 s d'attente. */
      const charge = !pretM && !evo && !M3.ko && M3.etat[p] !== 3 && FORMES3D.includes(p) && (force3 || !(navigator.connection && navigator.connection.saveData));
      M3.att = charge ? M3.att + d : 0; const vide = charge && M3.att < 12;
      if (vide !== M3.vide) { M3.vide = vide; if (!cinema) BULLE.cache(vide);
        if (!vide && pretM) { M3.net = true; M3.k = 0; const c = versPx(ec.x, ec.y + h * .5), H = h * innerHeight / 2; anneau(c, H * 1.1, 0xffe6a0);
          for (let i = 0; i < 26; i++) { const a = rnd(0, 6.28), v = rnd(40, 170); etincelle(c, Math.cos(a) * v, Math.sin(a) * v, i % 3 ? 0xffe08a : 0xffffff, rnd(5, 12), .9); } } }
      if (M3.k >= 1 || !pretM) M3.net = false;
      if (M3.salut > 0) M3.salut -= d;
      if (pretM) {
        const parle = humeur.parle > 0 ? Math.min(1, humeur.parle * 4) : 0;
        let but = G ? G.tour : bouge && M3.cap !== undefined ? M3.cap : parle || M3.salut > 0 ? 0 : .32 * dir;
        if (evo) but = 0;
        let e = (but - M3.ang) % (2 * Math.PI); if (e > Math.PI) e -= 2 * Math.PI; if (e < -Math.PI) e += 2 * Math.PI; M3.ang += e * Math.min(1, d * 5);
        const sl = M3.salut > 0 ? Math.min(1, M3.salut * 2.5) * (.85 + .15 * Math.sin(t * 9)) : 0;
        const q = { t, ph, marche: G ? 0 : marche, tour: M3.ang + (evo ? evo.tour : 0), parle, vent: G ? G.vent : evo ? 1.2 : .3 + marche * .7, accroupi: G ? G.plie || 0 : saut > 0 ? Math.min(.5, saut * 4) : 0,
          salut: Math.max(sl, G ? G.salut || 0 : 0, evo && evo.t > 5.4 && evo.t < 9 ? 1 : 0, parle * (.16 + .14 * Math.sin(t * 3.1))) };
        if (G) { q.corde = G.corde; q.lasso = G.lasso; q.elan = G.elan; q.roule = G.roule; q.salto = G.salto; q.pivot = G.pivot; q.att = G.att; }
        if (!rendre3(p, q)) M3.etat[p] = 3;
        const c = h * G3 * M3.a.V / (HAUTEUR[p] || 1); M3.mesh.position.set(ec.x, ec.y + saut * 2 + lev, 0); M3.mesh.scale.set(c * ASP(), c, 1);
        /* trop lent pendant un moment : image plus petite, puis retour au dessin */
        if (!force3 && !document.hidden) { M3.lent = d > .075 && d < .1 + 1e-6 ? M3.lent + d : Math.max(0, M3.lent - d * .5);
          if (M3.lent > 4) { M3.lent = 0; if (M3.n > 400) { M3.n = 384; M3.rt.setSize(384, 384); } else { M3.ko = true; console.warn('[Kitsune 3D] téléphone trop lent, image gardée'); } } }
      }
      if (M3.mesh) { M3.mesh.visible = pretM && M3.k > 0; U3.uAlpha.value = M3.k; U3.uBlanc.value = U.uBlanc.value; }
      U.uAlpha.value = M3.vide || M3.net ? 0 : 1 - M3.k; renard.visible = U.uAlpha.value > 0; }
    if (!evo) BULLE.suivre((ec.x + 1) / 2 * innerWidth, (1 - (ec.y + saut * 2 + h * (ok3(forme.p) ? G3 * 1.05 : 1.04) + 1) / 2) * innerHeight, d);
    renard.position.set(ec.x, ec.y + saut * 2 + lev, 0); renard.scale.set(w, h, 1);
    if (evo && evo.t > 1.2 && evo.t < 5.4) U.uFlip.value = Math.cos(evo.tour) >= 0 ? Math.max(.08, Math.abs(Math.cos(evo.tour))) : -Math.max(.08, Math.abs(Math.cos(evo.tour)));
    else U.uFlip.value += ((dir > 0 ? 1 : -1) - U.uFlip.value) * Math.min(1, d * 8);
    U.uPh.value = ph; U.uMarche.value = grimpe ? .8 : G ? 0 : marche; U.uT.value = t; U.uEcrase.value = humeur.ecrase;
    ombre.visible = !(G && G.air) && !M3.vide; ombre.position.set(ec.x, ec.y + h * .01, 0); ombre.scale.set(w * .9, h * .1, 1); ombre.material.opacity = .45 * Math.max(0, 1 - saut * 4 - lev * 5);
    /* corde et grappin */
    if (action && G) { const A = action, eh = D.ecran(A.H.u, A.H.v - .006, A.H.z), ancre = versPx(eh.x, eh.y), hp = h * innerHeight / 2, p3 = ok3(forme.p), V2 = THREE.Vector2;
      const mainDe = c => { const m = p3 && M3.a.main(forme.p, c); return m ? versPx(M3.mesh.position.x + m[0] * .5 * M3.mesh.scale.x, M3.mesh.position.y + (m[1] * .5 + .5 - M3.a.PIED) * M3.mesh.scale.y) : versPx(ec.x + w * .22 * (c === 'D' ? dir : -dir), ec.y + h * .74); };
      const md = mainDe('D'), mg = mainDe('G'), ep = Math.max(2.6, hp * .036), ch = Math.max(15, hp * .27); let L = null, bout = null, ang = 0; corde.renderOrder = 6;
      const queue = (de, long) => { const R = []; for (let i = 1; i <= 7; i++) { const k = i / 7; R.push(new V2(de.x + Math.sin(t * 4 - k * 4) * hp * .06 * k * (1 + (G.roule || 0)) - (G.roule || 0) * long * .5 * k, de.y - long * k)); } return R; };
      if (G.mode === 'lasso') { const r = hp * (.30 + .20 * lisse(part(A.t, TM.lasso, TM.lance))), k = lisse(part(A.t, TM.lasso - .1, TM.lasso + .3)), at = q => new V2(md.x + Math.cos(q) * r * k, md.y + hp * .16 * k + Math.sin(q) * r * .34 * k); bout = at(A.ang); L = [md]; for (let i = 6; i >= 0; i--) L.push(at(A.ang - i * .30).lerp(md, i / 7)); ang = Math.atan2(Math.cos(A.ang) * .34, -Math.sin(A.ang)) - Math.PI / 2; }
      else if (G.mode === 'vol') { const k = G.k, haut = innerHeight * .07, at = q => { const v = md.clone().lerp(ancre, q); v.y += Math.sin(q * Math.PI) * haut; return v; }; bout = at(k); L = []; for (let i = 0; i <= 14; i++) { const s = i / 14, v = at(s * k); v.x += Math.sin(s * 15 - A.t * 26) * hp * .055 * Math.sin(Math.PI * s); v.y -= Math.sin(Math.PI * s) * hp * .10 * k; L.push(v); } const b0 = at(Math.max(0, k - .03)), b1 = at(k + .03); ang = Math.atan2(b1.y - b0.y, b1.x - b0.x) - Math.PI / 2; }
      else if (G.mode === 'tendu') { corde.renderOrder = G.tour * dir > 1.6 || G.tour * dir < -1.6 ? 4.6 : 6; bout = ancre; const h1 = md.y > mg.y ? md : mg, h2 = h1 === md ? mg : md, m = G.mou || 0; L = [ancre];
        for (let i = 1; i < 10; i++) { const s = i / 10, v = ancre.clone().lerp(h1, s); v.x += Math.sin(s * 9 + t * 30) * hp * .05 * m * Math.sin(Math.PI * s); v.y -= Math.sin(Math.PI * s) * hp * .35 * m; L.push(v); } L.push(h1, h2, ...queue(h2, hp * (G.pieds === undefined ? .75 : .55))); ang = Math.atan2(ancre.y - h1.y, ancre.x - h1.x) - Math.PI / 2; ang = ang * .3; }
      else if (G.mode === 'lache') { bout = ancre.clone().lerp(md, .12); L = [bout]; for (let i = 1; i <= 10; i++) { const s = i / 10, v = bout.clone().lerp(md, s); v.x += Math.sin(s * 10 + t * 22) * hp * .10 * Math.sin(Math.PI * s); L.push(v); } }
      else if (G.mode === 'retour') { const de = A.monte ? ancre : ancre, k = G.k; bout = de.clone().lerp(md, k); bout.y += Math.sin(Math.PI * k) * hp * .35; L = []; for (let i = 0; i <= 12; i++) { const s = i / 12, v = bout.clone().lerp(md, s); v.x += Math.sin(s * 12 + t * 24) * hp * .10 * Math.sin(Math.PI * s) * (1 - k * .5); v.y -= Math.sin(Math.PI * s) * hp * .22; L.push(v); } ang = A.t * 14; }
      if (L) tracerCorde(L, ep); else corde.visible = false;
      crochet.visible = !!bout; crochet.renderOrder = 7; if (bout) { crochet.position.set(bout.x, bout.y, 0); crochet.scale.set(ch, ch, 1); crochet.rotation.z = ang; }
      if (A.eclat) { A.eclat = 0; anneau(ancre, hp * .6, 0xffe6a0); for (let i = 0; i < 14; i++) { const a = rnd(0, 6.28), v = rnd(60, 170); etincelle(ancre, Math.cos(a) * v, Math.sin(a) * v, i % 2 ? 0xffd27a : 0xffffff, rnd(4, 9), .55); } }
      if (A.nuage) { const c = versPx(ec.x, ec.y), neige = /noel|fox-bg$/.test(((D.src() || '').split('/').pop() || '').split(/[.?]/)[0]); for (let i = 0; i < A.nuage.n; i++) etincelle(c, rnd(-90, 90) * A.nuage.f, rnd(10, 110) * A.nuage.f, neige ? 0xe8f2ff : 0xd8b98a, rnd(.05, .13) * hp, rnd(.45, .8)); A.nuage = null; } }
    /* évolution, étincelles, anneaux */
    const cPx = versPx(ec.x, ec.y + lev + h * .5), hPx = h * innerHeight / 2;
    if (evo) majEvo(d, cPx, hPx);
    for (let i = etincelles.length - 1; i >= 0; i--) { const e = etincelles[i]; e.t += d;
      if (e.spirale) { const s = e.spirale, k = Math.min(1, e.t / e.vie); s.a += d * 5; const r = s.r * (1 - k); e.sp.position.set(s.c.x + Math.cos(s.a) * r, s.c.y + Math.sin(s.a) * r, 0); e.sp.material.opacity = Math.sin(k * Math.PI); }
      else { e.vy -= d * 260; e.sp.position.x += e.vx * d; e.sp.position.y += e.vy * d; e.sp.material.opacity = Math.max(0, 1 - e.t / e.vie); }
      if (e.t > e.vie) { px.remove(e.sp); etincelles.splice(i, 1); } }
    for (let i = anneaux.length - 1; i >= 0; i--) { const a = anneaux[i]; a.t += d; const k = a.t / .9; a.m.scale.setScalar(a.taille * (.2 + k * 1.2)); a.m.material.opacity = Math.max(0, 1 - k);
      if (k >= 1) { px.remove(a.m); anneaux.splice(i, 1); } }
    /* zone cliquable */
    const zx = (ec.x + 1) / 2 * innerWidth, zy = (1 - (ec.y + saut * 2 + lev + 1) / 2) * innerHeight, pw = w / 2 * innerWidth, phh = h / 2 * innerHeight;
    if (indice) indice.style.visibility = h > .22 ? '' : 'hidden';
    zone.style.left = (zx - pw / 2) + 'px'; zone.style.top = (zy - phh) + 'px'; zone.style.width = pw + 'px'; zone.style.height = phh + 'px';
  });
  window.kitsune3d = { palier: () => palier, forme: () => NOMS[palier - 1], parler: s => { humeur.parle = s || 2; }, humeur, pos,
    etat: () => ({ action: action && { t: action.t, monte: action.monte }, cible, file: file.length, evo: !!evo }),
    aller: (u, v) => { file = []; cible = P([u, v]); }, descendre: () => { const c = chemin(); if (c.pied) { voyage(); while (cible && cible.grappin !== 'descend') cible = file.shift(); pos.u = cible.u; pos.v = cible.v + .002; } }, chateau: () => voyage(), grimper: () => { voyage(); while (cible && !cible.grappin) cible = file.shift(); if (cible) { pos.u = cible.u; pos.v = cible.v + .002; } }, forcer: p => { if (evo) return; palier = p; poser(p); } };
  if (location.hash === '#grappin') { let n = 0; const id = setInterval(() => { if (!evo && !action && (ok3(palier) || ++n > 40)) { clearInterval(id); window.kitsune3d.grimper(); } }, 400); }   // essai : part grimper tout de suite
}

/* ════════════════════════════ KITSUNE EN 3D ════════════════════════════ */
/* Les 10 formes (mêmes paliers que les images du Fox 2D : niv 1-5, 6-10, …, 46-50) */
const FORMES = [
  { nom: 'Kitsune Apprenti',             tenue: 'costume' },
  { nom: 'Kitsune Érudit',               tenue: 'armure', metal: 0xd9a53a, cape: 0x2b4fa8, gemme: 0x49b8ff, accessoires: ['livre', 'baton'], particules: 0x6ac8ff },
  { nom: 'Kitsune Flamboyant',           tenue: 'armure', metal: 0xd9a53a, cape: 0x2b4fa8, gemme: 0x49b8ff, accessoires: ['epee'], lame: 0xff7a1a, particules: 0xff8a2a },
  { nom: 'Kitsune Guerrier des flammes', tenue: 'armure', metal: 0xd29a2e, cape: 0x1f3a8a, gemme: 0x49b8ff, accessoires: ['epee', 'epee2'], lame: 0xff6a10, particules: 0xff7a20, couronne: true },
  { nom: 'Kitsune Phénix',               tenue: 'armure', metal: 0xe0aa38, cape: 0x1f3a8a, gemme: 0x49b8ff, accessoires: ['ailes'], ailes: 0xff6a10, particules: 0xff8a2a, couronne: true },
  { nom: 'Kitsune Chevalier d\'argent',  tenue: 'armure', metal: 0xc9cdd8, cape: 0x1c2540, gemme: 0x7fd0ff, accessoires: [], particules: 0xdfe8ff, couronne: true },
  { nom: 'Kitsune Lames de givre',       tenue: 'armure', metal: 0xc9cdd8, cape: 0x1f3a8a, gemme: 0x7fd0ff, accessoires: ['epee', 'epee2'], lame: 0x9fe4ff, glace: true, particules: 0xbfeaff, couronne: true },
  { nom: 'Kitsune Émeraude',             tenue: 'armure', metal: 0x2f9d52, liseré: 0xd9a53a, cape: 0x1f6a34, gemme: 0x6dff8a, accessoires: ['epee', 'epee2'], lame: 0x5dff6a, particules: 0x7dff8a, couronne: true },
  { nom: 'Kitsune Gardien d\'or',        tenue: 'armure', metal: 0xd9b23e, liseré: 0x2f9d52, cape: 0x1f6a34, gemme: 0x6dff8a, accessoires: ['epee', 'epee2'], lame: 0x5dff6a, particules: 0xb8ff7d, couronne: true },
  { nom: 'Kitsune Légendaire',           tenue: 'armure', metal: 0xc8892a, liseré: 0xd62a2a, cape: 0x8a1a12, gemme: 0xff4a3a, accessoires: ['ailes'], ailes: 0xff5010, particules: 0xff6a20, couronne: true },
];

function renard3D(img, centre){
  /* canvas au même endroit que l'image (dans #kitsune-center : il flotte et se clique comme avant) */
  const cv = document.createElement('canvas'); cv.id = 'kitsune-3d';
  cv.style.cssText = 'position:absolute;left:50%;bottom:-30px;transform:translateX(-50%);width:250px;height:250px;pointer-events:none;';
  centre.style.position = centre.style.position || ''; centre.appendChild(cv);
  img.style.opacity = '0';                         // l'image reste là (le code de Fox s'en sert) mais invisible
  const obsStyle = new MutationObserver(() => { if (img.style.opacity !== '0') img.style.opacity = '0'; });
  obsStyle.observe(img, { attributes: true, attributeFilter: ['style'] });

  const r = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: true, powerPreference: 'high-performance' });
  r.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2)); r.setClearColor(0x000000, 0);
  r.outputColorSpace = THREE.SRGBColorSpace; r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 0.95;
  const scene = new THREE.Scene();
  const pm = new THREE.PMREMGenerator(r); scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture; scene.environmentIntensity = 0.6;
  const cam = new THREE.PerspectiveCamera(30, 1, 0.1, 50); cam.position.set(0, 1.4, 6.6); cam.lookAt(0, 1.22, 0);
  const taille = () => { const w = cv.clientWidth || 270, h = cv.clientHeight || 300; r.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); };
  taille(); addEventListener('resize', taille);
  /* lumières « studio » : clé chaude, contre-jour froid, débouchage */
  const cle = new THREE.DirectionalLight(0xfff1dc, 2.2); cle.position.set(2.5, 4, 4); scene.add(cle);
  const contre = new THREE.DirectionalLight(0x9ec8ff, 2.4); contre.position.set(-3, 3, -4); scene.add(contre);
  scene.add(new THREE.HemisphereLight(0xffffff, 0x6a4a3a, 0.6));

  /* matières */
  const fourrure = (c, s = 0xffb070) => new THREE.MeshPhysicalMaterial({ color: c, roughness: .8, sheen: .35, sheenColor: new THREE.Color(s), sheenRoughness: .6, envMapIntensity: .45 });
  const ORANGE = fourrure(0xe8621a), CREME = fourrure(0xf6e6d2, 0xffffff), BRUN = new THREE.MeshStandardMaterial({ color: 0x3a1f12, roughness: .5 });
  const TRUFFE = new THREE.MeshPhysicalMaterial({ color: 0x1c120c, roughness: .18, clearcoat: 1 });
  const BLANC_OEIL = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: .12, clearcoat: 1 });
  const IRIS = new THREE.MeshPhysicalMaterial({ color: 0x7a4214, roughness: .2, clearcoat: 1 });
  const NOIR = new THREE.MeshPhysicalMaterial({ color: 0x0a0605, roughness: .1, clearcoat: 1 });
  const REFLET = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const BOUCHE = new THREE.MeshStandardMaterial({ color: 0x5a1218, roughness: .6, side: THREE.DoubleSide });
  const LANGUE = new THREE.MeshStandardMaterial({ color: 0xff7a8a, roughness: .5 });
  const S = (r, w = 32, h = 24) => new THREE.SphereGeometry(r, w, h);

  /* squelette simple */
  const kit = new THREE.Group(); scene.add(kit);
  const hanches = new THREE.Group(); hanches.position.y = .62; kit.add(hanches);
  const torse = new THREE.Group(); hanches.add(torse);
  const tete = new THREE.Group(); tete.position.y = .98; torse.add(tete);
  const brasG = new THREE.Group(), brasD = new THREE.Group(); brasG.position.set(.36, .62, 0); brasD.position.set(-.36, .62, 0); torse.add(brasG, brasD);
  const jambeG = new THREE.Group(), jambeD = new THREE.Group(); jambeG.position.set(.17, 0, 0); jambeD.position.set(-.17, 0, 0); hanches.add(jambeG, jambeD);
  const queue = new THREE.Group(); queue.position.set(0, .12, -.32); hanches.add(queue);

  /* corps */
  const ventre = new THREE.Mesh(S(.42), ORANGE); ventre.scale.set(1, 1.18, .9); ventre.position.y = .3; torse.add(ventre);
  const plastron = new THREE.Mesh(S(.3), CREME); plastron.scale.set(1, 1.25, .6); plastron.position.set(0, .38, .2); torse.add(plastron);
  for (const [j, s] of [[jambeG, 1], [jambeD, -1]]) {
    const cuisse = new THREE.Mesh(new THREE.CapsuleGeometry(.13, .3, 8, 16), ORANGE); cuisse.position.y = -.25; j.add(cuisse);
    const pied = new THREE.Mesh(S(.16), BRUN); pied.scale.set(1, .65, 1.45); pied.position.set(0, -.52, .08); j.add(pied); j.userData.pied = pied;
  }
  for (const [b, s] of [[brasG, 1], [brasD, -1]]) {
    const haut = new THREE.Mesh(new THREE.CapsuleGeometry(.1, .3, 8, 16), ORANGE); haut.position.set(.05 * s, -.2, 0); haut.rotation.z = .25 * s; b.add(haut);
    const main = new THREE.Mesh(S(.12), BRUN); main.position.set(.12 * s, -.45, .02); b.add(main); b.userData.main = main;
    b.rotation.z = .12 * s;
  }
  /* tête : grosse, ronde, joues en touffes, museau crème */
  const crane = new THREE.Mesh(S(.52, 48, 36), ORANGE); crane.scale.set(1.08, .96, .98); tete.add(crane);
  
  for (const s of [-1, 1]) {
    const joue = new THREE.Mesh(S(.2), CREME); joue.scale.set(1.15, .8, .8); joue.position.set(.3 * s, -.2, .3); tete.add(joue);
    const touffe = new THREE.Mesh(new THREE.ConeGeometry(.09, .2, 16), CREME); touffe.position.set(.5 * s, -.26, .12); touffe.rotation.z = (Math.PI / 2 + .7) * s; tete.add(touffe);
  }
  const museau = new THREE.Mesh(S(.19), CREME); museau.scale.set(1.1, .78, 1.1); museau.position.set(0, -.15, .44); tete.add(museau);
  const truffe = new THREE.Mesh(S(.075), TRUFFE); truffe.scale.set(1.25, .85, 1); truffe.position.set(0, -.04, .64); tete.add(truffe);
  /* bouche : un sourire au repos, s'ouvre quand il parle */
  const bouche = new THREE.Group(); bouche.position.set(0, -.21, .58); tete.add(bouche);
  const sourire = new THREE.Mesh(new THREE.TorusGeometry(.07, .012, 8, 20, Math.PI), NOIR); sourire.rotation.z = Math.PI; bouche.add(sourire);
  const gueule = new THREE.Mesh(S(.085, 24, 16), BOUCHE); gueule.scale.set(1.1, .05, .5); gueule.position.set(0, -.03, -.01); bouche.add(gueule);
  const langue = new THREE.Mesh(S(.05, 16, 12), LANGUE); langue.scale.set(1.2, .4, .8); langue.position.set(0, -.05, .01); bouche.add(langue); langue.visible = false;
  /* yeux expressifs */
  const yeux = [];
  for (const s of [-1, 1]) {
    const oeil = new THREE.Group(); oeil.position.set(.21 * s, .04, .43); oeil.rotation.y = .22 * s; tete.add(oeil);
    const blanc = new THREE.Mesh(S(.15), BLANC_OEIL); blanc.scale.set(.95, 1.15, .55); oeil.add(blanc);
    const iris = new THREE.Mesh(S(.105), IRIS); iris.scale.set(1, 1.12, .45); iris.position.z = .06; oeil.add(iris);
    const pupille = new THREE.Mesh(S(.062), NOIR); pupille.scale.set(1, 1.12, .4); pupille.position.z = .095; oeil.add(pupille);
    const r1 = new THREE.Mesh(S(.03, 12, 8), REFLET); r1.position.set(-.035, .05, .115); oeil.add(r1);
    const r2 = new THREE.Mesh(S(.011, 8, 6), REFLET); r2.position.set(.03, -.03, .1); oeil.add(r2);
    const sourcil = new THREE.Mesh(new THREE.CapsuleGeometry(.018, .09, 4, 8), BRUN); sourcil.rotation.z = Math.PI / 2 + .15 * s; sourcil.position.set(.0, .2, .05); oeil.add(sourcil);
    oeil.userData = { sourcil, s }; yeux.push(oeil);
  }
  /* oreilles */
  const oreilles = [];
  for (const s of [-1, 1]) {
    const o = new THREE.Group(); o.position.set(.3 * s, .38, -.02); o.rotation.z = -.32 * s; tete.add(o);
    const ext = new THREE.Mesh(new THREE.ConeGeometry(.2, .52, 24), ORANGE); ext.scale.z = .55; ext.position.y = .24; o.add(ext);
    const inte = new THREE.Mesh(new THREE.ConeGeometry(.12, .36, 24), CREME); inte.scale.z = .3; inte.position.set(0, .2, .06); o.add(inte);
    const bout = new THREE.Mesh(new THREE.ConeGeometry(.085, .17, 24), BRUN); bout.scale.z = .6; bout.position.y = .45; o.add(bout);
    o.userData.s = s; oreilles.push(o);
  }
  /* grande queue touffue */
  const segQ = [];
  { let parent = queue; const tailles = [.17, .22, .25, .24, .2, .16];
    tailles.forEach((rr, i) => { const g = new THREE.Group(); g.position.set(0, i ? .2 : 0, i ? -.08 : 0); g.rotation.x = i ? -.28 : -.9; parent.add(g);
      const m = new THREE.Mesh(S(rr), i >= 4 ? CREME : ORANGE); m.scale.set(1, 1.25, 1); g.add(m); segQ.push(g); parent = g; }); }

  /* ── Tenues (une par palier) ── */
  let tenueObjets = [];       // objets ajoutés pour la tenue courante
  const effets = [];          // particules de la tenue
  function metal(c, o = {}){ return new THREE.MeshPhysicalMaterial(Object.assign({ color: c, metalness: .95, roughness: .28, clearcoat: .6 }, o)); }
  function gemme(c){ return new THREE.MeshPhysicalMaterial({ color: c, emissive: c, emissiveIntensity: 1.2, roughness: .1, transmission: .3, thickness: .3, clearcoat: 1 }); }
  function ajouterA(parent, obj, liste){ parent.add(obj); liste.push(obj); return obj; }
  function fabriquerTenue(p){
    const f = FORMES[p - 1], L = [];
    if (GLB[p]) { const g = rigGlb(GLB[p]); kit.add(g.racine); return { L: [g.racine], f, glb: g }; }
    if (f.tenue === 'costume') {
      const veste = new THREE.MeshPhysicalMaterial({ color: 0x4a2a1a, roughness: .7, sheen: .6, sheenColor: new THREE.Color(0x8a5a3a) });
      const v = ajouterA(torse, new THREE.Mesh(S(.44), veste), L); v.scale.set(1.03, 1.2, .93); v.position.y = .3;
      const chemise = ajouterA(torse, new THREE.Mesh(new THREE.ConeGeometry(.2, .5, 3), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .6 })), L); chemise.rotation.x = Math.PI; chemise.position.set(0, .5, .36); chemise.scale.z = .3;
      const cravate = ajouterA(torse, new THREE.Mesh(new THREE.ConeGeometry(.06, .34, 4), new THREE.MeshPhysicalMaterial({ color: 0xc41e2a, roughness: .4, clearcoat: .5 })), L); cravate.rotation.x = Math.PI; cravate.position.set(0, .45, .42);
      const noeud = ajouterA(torse, new THREE.Mesh(S(.045), cravate.material), L); noeud.position.set(0, .64, .4);
      for (const b of [brasG, brasD]) { const m = ajouterA(b, new THREE.Mesh(new THREE.CapsuleGeometry(.115, .28, 8, 16), veste), L); m.position.copy(b.children[0].position); m.rotation.copy(b.children[0].rotation); }
      /* pile de documents dans un bras */
      const doc = new THREE.Group(); for (let k = 0; k < 5; k++) { const d = new THREE.Mesh(new THREE.BoxGeometry(.36, .04, .27), new THREE.MeshStandardMaterial({ color: k % 2 ? 0xfff8ea : 0xf2e8d2, roughness: .9 })); d.position.y = k * .045; d.rotation.y = rnd(-.15, .15); doc.add(d); }
      doc.position.set(.08, -.42, .22); doc.rotation.z = -.2; ajouterA(brasD, doc, L);
      return { L, f };
    }
    const MET = metal(f.metal), LIS = metal(f.liseré || 0xf0c050), GEM = gemme(f.gemme);
    const plastr = ajouterA(torse, new THREE.Mesh(new THREE.SphereGeometry(.45, 32, 24, 0, Math.PI * 2, 0, Math.PI * .72), MET), L); plastr.scale.set(1.02, 1.12, .95); plastr.position.y = .32;
    const ceinture = ajouterA(torse, new THREE.Mesh(new THREE.TorusGeometry(.41, .045, 12, 32), LIS), L); ceinture.rotation.x = Math.PI / 2; ceinture.position.y = .06; ceinture.scale.set(1, .92, 1);
    const g1 = ajouterA(torse, new THREE.Mesh(new THREE.OctahedronGeometry(.08), GEM), L); g1.position.set(0, .45, .42); g1.scale.set(1, 1.3, .6);
    for (const [b, s] of [[brasG, 1], [brasD, -1]]) {
      const ep = ajouterA(b, new THREE.Mesh(new THREE.SphereGeometry(.2, 24, 16, 0, Math.PI * 2, 0, Math.PI / 2), MET), L); ep.position.set(.02 * s, .02, 0); ep.rotation.z = -.4 * s; ep.scale.set(1.1, .8, 1);
      const bord = ajouterA(b, new THREE.Mesh(new THREE.TorusGeometry(.18, .025, 8, 24), LIS), L); bord.position.set(.02 * s, .02, 0); bord.rotation.set(Math.PI / 2, 0, -.4 * s); bord.scale.set(1.1, 1, 1);
      const gant = ajouterA(b, new THREE.Mesh(new THREE.CylinderGeometry(.12, .1, .16, 16), MET), L); gant.position.set(.11 * s, -.36, .02);
    }
    for (const j of [jambeG, jambeD]) { const bo = ajouterA(j, new THREE.Mesh(new THREE.CylinderGeometry(.15, .17, .26, 16), MET), L); bo.position.y = -.4; }
    /* cape */
    const cape = ajouterA(torse, new THREE.Mesh(new THREE.CylinderGeometry(.42, .7, 1.25, 24, 1, true, Math.PI * .62, Math.PI * .76),
      new THREE.MeshPhysicalMaterial({ color: f.cape, roughness: .6, sheen: .8, sheenColor: new THREE.Color(0xffffff), side: THREE.DoubleSide })), L);
    cape.position.set(0, .05, -.06); cape.userData.cape = true;
    if (f.couronne) {
      const co = new THREE.Group(); co.position.set(0, .44, 0); co.rotation.x = -.12;
      const anneau = new THREE.Mesh(new THREE.TorusGeometry(.2, .03, 10, 24), LIS); anneau.rotation.x = Math.PI / 2; co.add(anneau);
      for (let k = 0; k < 5; k++) { const a = k / 5 * Math.PI * 2, pi = new THREE.Mesh(new THREE.ConeGeometry(.04, .15, 8), LIS); pi.position.set(Math.cos(a) * .2, .07, Math.sin(a) * .2); co.add(pi); }
      const gc = new THREE.Mesh(new THREE.OctahedronGeometry(.045), GEM); gc.position.set(0, .06, .2); co.add(gc);
      ajouterA(tete, co, L);
    }
    for (const a of f.accessoires) {
      if (a === 'livre') { const li = new THREE.Group(); const c1 = new THREE.Mesh(new THREE.BoxGeometry(.3, .04, .38), new THREE.MeshStandardMaterial({ color: 0x2b4fa8 })); c1.rotation.z = .25; c1.position.x = -.14; li.add(c1);
        const c2 = c1.clone(); c2.rotation.z = -.25; c2.position.x = .14; li.add(c2); const pa = new THREE.Mesh(new THREE.BoxGeometry(.52, .05, .34), new THREE.MeshStandardMaterial({ color: 0xfff6e0 })); pa.position.y = .03; li.add(pa);
        li.position.set(-.1, -.44, .28); li.rotation.x = .9; ajouterA(brasD, li, L); }
      if (a === 'baton') { const ba = new THREE.Group(); const m = new THREE.Mesh(new THREE.CylinderGeometry(.025, .03, 1.3, 10), LIS); ba.add(m);
        const fl = new THREE.Mesh(new THREE.OctahedronGeometry(.1), GEM); fl.position.y = .72; ba.add(fl); const ha = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex(), color: 0x6ac8ff, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); ha.scale.set(.7, .9, 1); ha.position.y = .76; ba.add(ha);
        ba.position.set(.12, -.45, .1); ba.rotation.z = -.15; ajouterA(brasG, ba, L); }
      if (a === 'epee' || a === 'epee2') {
        const s = a === 'epee' ? 1 : -1, b = s > 0 ? brasG : brasD, ep = new THREE.Group();
        const lameM = new THREE.MeshPhysicalMaterial({ color: f.lame, emissive: f.lame, emissiveIntensity: f.glace ? .8 : 1.6, roughness: .1, transmission: f.glace ? .5 : 0, thickness: .2, clearcoat: 1 });
        const lame = new THREE.Mesh(new THREE.BoxGeometry(.09, .95, .025), lameM); lame.position.y = .55; ep.add(lame);
        const pointe = new THREE.Mesh(new THREE.ConeGeometry(.064, .18, 4), lameM); pointe.position.y = 1.11; pointe.rotation.y = Math.PI / 4; pointe.scale.z = .3; ep.add(pointe);
        const garde = new THREE.Mesh(new THREE.BoxGeometry(.3, .05, .06), LIS); garde.position.y = .06; ep.add(garde);
        const poignee = new THREE.Mesh(new THREE.CylinderGeometry(.025, .025, .16, 8), BRUN); poignee.position.y = -.04; ep.add(poignee);
        const ha = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex(), color: f.lame, transparent: true, opacity: .55, blending: THREE.AdditiveBlending, depthWrite: false })); ha.scale.set(.55, 1.5, 1); ha.position.y = .6; ep.add(ha);
        ep.position.set(.12 * s, -.47, .06); ep.rotation.set(.15, 0, -.35 * s); ajouterA(b, ep, L);
      }
      if (a === 'ailes') {
        for (const s of [-1, 1]) { const aile = new THREE.Group(); aile.position.set(.2 * s, .62, -.3);
          for (let k = 0; k < 9; k++) { const pl = new THREE.Mesh(new THREE.ConeGeometry(.11, 1.05 + k * .1, 12), new THREE.MeshPhysicalMaterial({ color: f.ailes, emissive: k % 2 ? 0xffb020 : f.ailes, emissiveIntensity: 1.5, roughness: .3, transparent: true, opacity: .93 }));
            pl.scale.z = .35; pl.position.set(s * (.2 + k * .11), .25 + k * .06, -k * .015); pl.rotation.z = -s * (.15 + k * .17); aile.add(pl); }
          const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex(), color: f.ailes, transparent: true, opacity: .45, blending: THREE.AdditiveBlending, depthWrite: false })); halo.scale.set(1.8, 1.6, 1); halo.position.set(s * .7, .7, -.1); aile.add(halo);
          aile.userData.aile = s; ajouterA(torse, aile, L); }
      }
    }
    return { L, f };
  }
  /* particules autour de Kitsune (braises, givre, étincelles) */
  const partMat = new THREE.SpriteMaterial({ map: haloTex(), color: 0xffffff, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false });
  function particulesTenue(f){ effets.forEach(e => kit.remove(e.s)); effets.length = 0; if (!f.particules) return;
    for (let i = 0; i < 18; i++) { const s = new THREE.Sprite(partMat.clone()); s.material.color.set(f.particules); s.scale.setScalar(rnd(.06, .14)); kit.add(s); effets.push({ s, a: rnd(0, 6.28), r: rnd(.5, 1), y: rnd(0, 2.2), v: rnd(.2, .6) }); } }
  /* bonnet de fête (sans couronne) */
  let bonnet = null;
  function majBonnet(f){ if (bonnet) { tete.remove(bonnet); bonnet = null; } if (!FETES || f.couronne) return;
    bonnet = new THREE.Group(); const rouge = new THREE.MeshPhysicalMaterial({ color: 0xd41f2a, roughness: .7, sheen: 1, sheenColor: new THREE.Color(0xff8080) });
    const c = new THREE.Mesh(new THREE.ConeGeometry(.3, .55, 24), rouge); c.position.set(0, .27, -.02); c.rotation.x = -.35; c.rotation.z = .25; bonnet.add(c);
    const bord = new THREE.Mesh(new THREE.TorusGeometry(.3, .07, 12, 28), CREME); bord.rotation.x = Math.PI / 2; bonnet.add(bord);
    const po = new THREE.Mesh(S(.08), CREME); po.position.set(.13, .48, -.18); bonnet.add(po);
    bonnet.position.set(0, .4, -.02); bonnet.rotation.x = -.1; tete.add(bonnet); }

  /* ── Modèles .glb : models/kitsune-N.glb (N = palier 1 à 10) remplacent le Kitsune construit en code
     pour ce palier. La liste des fichiers présents est dans models/kitsune-glb.json, ex. [4].
     Le modèle est découpé par noms de pièces (head, ear_, eye_, mouth, upper_arm_, hand_, tail_…)
     pour garder les animations : respiration, tête, oreilles, clignements, bouche qui parle, queues. ── */
  const GLB = {}, rigs = new Set();
  const dossierGlb = new URL('../models/', import.meta.url);
  fetch(new URL('kitsune-glb.json', dossierGlb), { cache: 'no-cache' }).then(r => r.ok ? r.json() : []).then(liste => {
    const ld = new GLTFLoader();
    (Array.isArray(liste) ? liste : []).forEach(p => ld.load(new URL(`kitsune-${p}.glb`, dossierGlb).href,
      g => { GLB[p] = g.scene; if (p === palier && !evo && !tenue.glb) changerTenue(p); },
      undefined, e => console.warn('[Kitsune 3D] modèle', p, e)));
  }).catch(() => {});
  function rigGlb(src){
    src.updateMatrixWorld(true);
    const items = [];
    src.traverse(o => { if (!o.isMesh) return;
      let g = o.geometry.clone(); g.applyMatrix4(o.matrixWorld);
      const zUp = true; if (zUp) g.rotateX(-Math.PI / 2);                 // modèle en Z vers le haut → Y vers le haut, face vers nous
      g.deleteAttribute('normal'); g = mergeVertices(g); g.computeVertexNormals();
      items.push({ nom: o.name || '', g, m: o.material }); });
    const box = new THREE.Box3(); items.forEach(i => { i.g.computeBoundingBox(); box.union(i.g.boundingBox); });
    const k = 2.45 / (box.max.y - box.min.y), cx = (box.min.x + box.max.x) / 2, cz = (box.min.z + box.max.z) / 2;
    items.forEach(i => { i.g.translate(-cx, -box.min.y, -cz); i.g.scale(k, k, k); i.g.computeBoundingBox(); });
    /* matières : fourrure douce, métal brillant, flammes lumineuses */
    const furO = (items.find(i => i.nom === 'head') || {}).m, furC = (items.find(i => i.nom === 'muzzle') || {}).m;
    const mats = new Map();
    const matDe = (m, nom) => { const cle = m.uuid + (/flame|glint|gem|jewel/.test(nom) ? 'L' : ''); if (mats.has(cle)) return mats.get(cle);
      let n;
      if (m === furO) n = new THREE.MeshPhysicalMaterial({ color: 0xe8621a, roughness: .78, sheen: .35, sheenRoughness: .6, sheenColor: new THREE.Color(0xffc49a) });
      else if (m === furC) n = new THREE.MeshPhysicalMaterial({ color: 0xf6e6d2, roughness: .8, sheen: .35, sheenColor: new THREE.Color(0xffffff) });
      else { n = new THREE.MeshPhysicalMaterial({ color: m.color, metalness: m.metalness, roughness: m.roughness, clearcoat: m.metalness > .4 ? .6 : 0 });
        if (/flame/.test(nom)) { n.emissive = m.color.clone(); n.emissiveIntensity = 1.5; n.metalness = 0; }
        else if (/gem|jewel/.test(nom)) { n.emissive = m.color.clone(); n.emissiveIntensity = .6; n.clearcoat = 1; }
        else if (/glint/.test(nom)) { n.emissive = new THREE.Color(0xffffff); n.emissiveIntensity = 1; } }
      n.envMapIntensity = .5; mats.set(cle, n); return n; };
    /* squelette : racine → torse (pivot hanches) → tête, bras, queues ; jambes fixes */
    const cote = nom => { const m = nom.match(/_(-?1)(?:_|$)/); return m ? +m[1] : 0; };
    const piece = nom => /^(head|ear|cheek|muzzle|nose|mouth|tongue|eye|brow|crown|forehead|blue_flame|hat|horn)/.test(nom) ? 'tete'
      : /^(upper_arm|forearm|elbow|vambrace|hand|arm_|flame_outer|flame_core|sword|blade|staff|book)/.test(nom) ? 'bras'
      : /^tail/.test(nom) ? 'queue' : /^(leg|boot|greave|foot)/.test(nom) ? 'jambe' : 'torse';
    const bb = re => { const b = new THREE.Box3(); items.filter(i => re.test(i.nom)).forEach(i => b.union(i.g.boundingBox)); return b; };
    const piv = (parent, x, y, z) => { const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g); g.userData.p = new THREE.Vector3(x, y, z); return g; };
    const absolu = g => { const v = new THREE.Vector3(); let o = g; while (o && o.userData.p) { v.add(o.userData.p); o = o.parent; } return v; };
    const racine = new THREE.Group();
    const bTorse = bb(/^torso/), bTete = bb(/^head$/);
    const torse = piv(racine, 0, isFinite(bTorse.min.y) ? bTorse.min.y : 1, 0);
    const tete = piv(torse, 0, (isFinite(bTete.min.y) ? bTete.min.y : 1.8) - torse.position.y, 0);
    const bras = {}, oreilles = {}, yeux = {}, queues = {};
    let bouche = null, langue = null;
    for (const s of [-1, 1]) { const b = bb(new RegExp(`^upper_arm_${s}$`)); if (isFinite(b.min.x)) {
      const x = s > 0 ? b.min.x : b.max.x, y = (b.min.y + b.max.y) / 2; bras[s] = piv(torse, x, y - torse.position.y, (b.min.z + b.max.z) / 2); } }
    const ajouter = (i, parent) => { const ab = absolu(parent), m = new THREE.Mesh(i.g, matDe(i.m, i.nom)); m.position.copy(ab).negate(); parent.add(m); return m; };
    items.forEach(i => { const p = piece(i.nom), s = cote(i.nom);
      if (p === 'jambe') return ajouter(i, racine);
      if (p === 'bras' && bras[s]) return ajouter(i, bras[s]);
      if (p === 'queue') { const n = (i.nom.match(/(\d+)$/) || [0, 0])[1];
        if (!queues[n]) { const b = i.g.boundingBox; queues[n] = piv(torse, (b.min.x + b.max.x) / 2, b.min.y - torse.position.y, (b.min.z + b.max.z) / 2); queues[n].userData.i = +n; }
        return ajouter(i, queues[n]); }
      if (p === 'tete') {
        if (/^ear/.test(i.nom) && s) { if (!oreilles[s]) { const b = bb(new RegExp(`^ear_${s}$`)); oreilles[s] = piv(tete, (b.min.x + b.max.x) / 2, b.min.y - absolu(tete).y, (b.min.z + b.max.z) / 2); oreilles[s].userData.s = s; } return ajouter(i, oreilles[s]); }
        if (/^eye/.test(i.nom) && s) { if (!yeux[s]) { const b = bb(new RegExp(`^eye_white_${s}$`)), c = b.getCenter(new THREE.Vector3()), a = absolu(tete); yeux[s] = piv(tete, c.x - a.x, c.y - a.y, c.z - a.z); } return ajouter(i, yeux[s]); }
        if (i.nom === 'mouth') { const c = i.g.boundingBox.getCenter(new THREE.Vector3()), a = absolu(tete); bouche = piv(tete, c.x - a.x, c.y - a.y, c.z - a.z); return ajouter(i, bouche); }
        const m = ajouter(i, tete); if (i.nom === 'tongue') langue = m; return m; }
      return ajouter(i, torse); });
    const qs = Object.values(queues);
    const rig = { racine, anim(t, v){
      torse.scale.set(1 + v.resp, 1 - v.resp * .5, 1 + v.resp); torse.rotation.y = v.torseY; torse.rotation.x = v.fat * .1;
      tete.rotation.set(v.tete[0], v.tete[1], v.tete[2]);
      if (bras[1]) bras[1].rotation.z = (v.brasG - .12) * .7;
      if (bras[-1]) bras[-1].rotation.z = (v.brasD + .12) * .7;
      qs.forEach(q => { const i = q.userData.i; q.rotation.z = Math.sin(t * (v.fat ? 1.2 : 2.4) - i * .7) * .1 * (1 - v.fat * .6); q.rotation.x = Math.sin(t * 1.3 + i) * .04; });
      for (const s of [-1, 1]) { if (oreilles[s]) oreilles[s].rotation.z = -v.fat * .7 * s + (s > 0 ? v.fr : 0); if (yeux[s]) yeux[s].scale.y = Math.max(.08, v.ouv); }
      if (bouche) bouche.scale.set(1 + v.ouvB * .2, 1 + v.ouvB * 3, 1);
      if (langue) langue.position.y = -absolu(tete).y - v.ouvB * .03;
    } };
    rigs.add(rig); racine.userData.rig = rig; return rig;
  }

  /* palier courant (lu sur l'image du Fox 2D, que Fox continue de mettre à jour) */
  const palierImg = () => { const t = parseInt(img.getAttribute('data-tier') || '0', 10); if (t >= 1) return Math.min(10, t);
    const m = (img.getAttribute('src') || '').match(/foxplayer-(\d+)/); if (m) return +m[1];
    try { const l = (window._fox_pre && window._fox_pre.lvl) || parseInt(LS.get('rpg_level') || '1', 10); return Math.min(10, Math.ceil(Math.min(l, 50) / 5)) || 1; } catch(e){ return 1; } };
  let palier = palierImg(), tenue = fabriquerTenue(palier);
  particulesTenue(tenue.f); majBonnet(tenue.f);
  const montrerCorps = () => { hanches.visible = !tenue.glb; };

  /* ── Évolution (comme un Pokémon) ── */
  let evo = null;
  const evoTxt = document.createElement('div');
  evoTxt.style.cssText = 'position:fixed;left:50%;bottom:calc(env(safe-area-inset-bottom,0px) + 16px);transform:translateX(-50%);z-index:9000;background:rgba(255,255,255,.96);color:#1d1d2b;border:3px solid #2b3a78;border-radius:14px;padding:12px 16px;font-weight:800;font-size:15px;text-align:center;max-width:86%;display:none;box-shadow:0 10px 30px rgba(0,0,0,.45)';
  const voile = document.createElement('div');
  voile.style.cssText = 'position:fixed;inset:0;z-index:8999;pointer-events:none;background:radial-gradient(ellipse at 50% 70%,rgba(255,255,255,0) 0,rgba(6,8,24,.7) 70%);opacity:0;transition:opacity .6s';
  document.body.append(voile, evoTxt);
  const meshesDe = objs => { const out = []; objs.forEach(o => o.traverse(m => { if (m.isMesh && m.material && 'emissive' in m.material) out.push(m); })); return out; };
  const corpsMeshes = meshesDe([kit]);
  function blanchir(liste, k){ liste.forEach(m => { const mt = m.material; if (!mt.userData.em0) mt.userData.em0 = { c: mt.emissive.clone(), i: mt.emissiveIntensity };
    mt.emissive.copy(mt.userData.em0.c).lerp(new THREE.Color(0xffffff), k); mt.emissiveIntensity = mt.userData.em0.i * (1 - k) + 2.2 * k; }); }
  function evoluer(de, a){
    const ancienne = tenue, nouvelle = fabriquerTenue(a); nouvelle.L.forEach(o => o.visible = false);
    evo = { t: 0, de, a, ancienne, nouvelle };
    voile.style.opacity = '1'; evoTxt.style.display = 'block'; evoTxt.innerHTML = 'Quoi ? <b>Kitsune</b> évolue\u00a0!';
  }
  function majEvo(dt){
    if (!evo) return; evo.t += dt; const t = evo.t;
    const tous = meshesDe([kit]);
    if (t < 1.2) blanchir(tous, t / 1.2);
    else if (t < 5.4) { blanchir(tous, 1); const f = 1.2 + Math.pow((t - 1.2) / 4.2, 2) * 14, nouv = Math.sin((t - 1.2) * f * Math.PI) > 0;
      evo.ancienne.L.forEach(o => o.visible = !nouv); evo.nouvelle.L.forEach(o => o.visible = nouv); hanches.visible = !(nouv ? evo.nouvelle.glb : evo.ancienne.glb); kit.scale.setScalar(1 + Math.sin(t * 10) * .03); }
    else if (!evo.fini) { evo.fini = true; evo.ancienne.L.forEach(o => o.parent && o.parent.remove(o)); evo.nouvelle.L.forEach(o => o.visible = true);
      tenue = evo.nouvelle; particulesTenue(tenue.f); majBonnet(tenue.f); montrerCorps(); rigs.forEach(g => { if (!g.racine.parent) rigs.delete(g); }); kit.scale.setScalar(1); eclat();
      evoTxt.innerHTML = `Félicitations ! Kitsune est devenu<br><b style="color:#e8601c">${tenue.f.nom}</b> !`; }
    else if (t < 6.8) blanchir(meshesDe([kit]), Math.max(0, 1 - (t - 5.4) / 1.2));
    else if (t > 9) { blanchir(meshesDe([kit]), 0); voile.style.opacity = '0'; evoTxt.style.display = 'none'; evo = null; humeur.joie = 1.5; }
  }
  const eclats = [];
  function eclat(){ for (let i = 0; i < 60; i++) { const s = new THREE.Sprite(partMat.clone()); s.material.color.set(i % 2 ? 0xffe08a : 0xffffff); s.scale.setScalar(rnd(.08, .2)); s.position.set(0, 1.3, 0); kit.add(s);
    const a = rnd(0, 6.28), b = rnd(-1, 1); eclats.push({ s, v: new THREE.Vector3(Math.cos(a) * 3, b * 3 + 1, Math.sin(a) * 3), t: 0 }); } }
  window.kitsune3dEvoluer = (de, a) => { if (!evo) evoluer(de || Math.max(1, palier - 1), a || palier); };
  /* Palier : Fox le pose sur l'image (updatePNJLevel, au chargement puis à chaque niveau).
     On compare au dernier palier VU en 3D (FOX_3D_PALIER) : s'il a monté, même pendant ton
     absence, Kitsune évolue sous tes yeux ; sinon on applique simplement la bonne tenue. */
  const changerTenue = p => { tenue.L.forEach(o => o.parent && o.parent.remove(o)); rigs.forEach(g => { if (!g.racine.parent) rigs.delete(g); }); tenue = fabriquerTenue(p); particulesTenue(tenue.f); majBonnet(tenue.f); montrerCorps(); };
  function verifierPalier(){
    if (evo || !img.hasAttribute('data-tier')) return;
    const p = palierImg(), vu = parseInt(LS.get('FOX_3D_PALIER') || '0', 10) || 0;
    if (vu && p > vu) { if (p !== palier) { palier = vu; changerTenue(vu); } const de = palier; palier = p; LS.set('FOX_3D_PALIER', String(p)); setTimeout(() => evoluer(de, p), 900); return; }
    if (p !== palier) { palier = p; changerTenue(p); }
    if (p !== vu) LS.set('FOX_3D_PALIER', String(p));
  }
  new MutationObserver(verifierPalier).observe(img, { attributes: true, attributeFilter: ['data-tier', 'src'] });
  verifierPalier();

  /* ── Parole : la bouche bouge le temps de la bulle ── */
  const bulle = document.getElementById('kitsune-bubble-text');
  let parole = 0;
  if (bulle) new MutationObserver(() => { const n = (bulle.textContent || '').trim().length; parole = Math.min(6, Math.max(1.2, n * .045)); humeur.regard = 1; })
    .observe(bulle, { childList: true, characterData: true, subtree: true });
  /* ── Humeur : pénalité (burnout), XP gagnée, toucher ── */
  const humeur = { fatigue: 0, joie: 0, saut: 0, regard: 0 };
  const hudXp = document.getElementById('hud-xp');
  if (hudXp) new MutationObserver(() => { humeur.joie = 1; humeur.saut = 1; }).observe(hudXp, { childList: true, characterData: true, subtree: true });
  centre.addEventListener('pointerdown', () => { humeur.saut = 1; humeur.joie = 1; humeur.tour = true; });
  setInterval(() => { try { const b = (window.gameState && gameState.burnout) || 0; humeur.fatigue = Math.min(1, Math.max(0, (b - 40) / 50)); } catch(e){} }, 2000);

  /* ── Animation ── */
  let last = performance.now(), t = 0, cligne = 2.5, cligneT = 0, oreilleT = 4;
  function boucle(now){
    requestAnimationFrame(boucle);
    const dt = Math.min(.05, (now - last) / 1000); last = now; t += dt;
    if (document.hidden) return;
    const fat = humeur.fatigue, joie = humeur.joie;
    humeur.joie = Math.max(0, joie - dt * .5);
    /* respiration, balancement */
    const resp = Math.sin(t * 2.2) * (fat ? .012 : .02);
    torse.scale.set(1 + resp, 1 - resp * .5 + .0, 1 + resp);
    hanches.rotation.z = Math.sin(t * 1.1) * .03; torse.rotation.y = Math.sin(t * .7) * .12;
    torse.rotation.x = fat * .12;
    /* saut de joie */
    if (humeur.saut > 0) { humeur.saut = Math.max(0, humeur.saut - dt * 1.6); const s = Math.sin((1 - humeur.saut) * Math.PI); kit.position.y = s * .45; kit.rotation.y = humeur.tour ? (1 - humeur.saut) * Math.PI * 2 : kit.rotation.y; if (humeur.saut === 0) { humeur.tour = false; kit.rotation.y = 0; } }
    else { kit.position.y = 0; kit.rotation.y += (Math.sin(t * .4) * .2 - kit.rotation.y) * .05; }
    /* tête : regarde autour, penche quand il parle */
    tete.rotation.y = Math.sin(t * .5) * .25 + Math.sin(t * 1.7) * .05;
    tete.rotation.x = Math.sin(t * .9) * .05 + fat * .18 - (parole > 0 ? Math.sin(t * 6) * .04 : 0);
    tete.rotation.z = Math.sin(t * .6) * .06 + (parole > 0 ? Math.sin(t * 3) * .05 : 0);
    /* bras : saluent quand il parle ou est content */
    brasG.rotation.z = .12 + Math.sin(t * 1.4) * .05 + (joie > .3 ? Math.sin(t * 12) * .25 + .6 : 0);
    brasD.rotation.z = -.12 - Math.sin(t * 1.4) * .05 - (parole > 0 ? .25 + Math.sin(t * 5) * .15 : 0);
    brasG.rotation.x = brasD.rotation.x = Math.sin(t * 1.1) * .06;
    /* queue qui fouette */
    segQ.forEach((g, i) => { g.rotation.z = Math.sin(t * (fat ? 1.2 : 2.6) - i * .6) * (.12 + i * .03) * (1 - fat * .6); });
    /* oreilles : basses si fatigué, frémissent parfois */
    oreilleT -= dt; const fr = oreilleT < 0 ? Math.sin(-oreilleT * 30) * .2 : 0; if (oreilleT < -.35) oreilleT = rnd(3, 7);
    oreilles.forEach(o => { o.rotation.z = (-.32 - fat * .7) * o.userData.s + (o.userData.s > 0 ? fr : 0); o.rotation.x = -fat * .4; });
    /* yeux : clignements, fatigue, regard */
    cligne -= dt; if (cligne < 0) { cligneT = .14; cligne = rnd(2.2, 5); }
    let ouv = 1; if (cligneT > 0) { cligneT -= dt; ouv = Math.abs(cligneT - .07) / .07; }
    ouv = Math.min(ouv, 1 - fat * .45); if (joie > .6) ouv = Math.min(ouv, .55);   // yeux plissés de joie
    yeux.forEach(o => { o.scale.y = Math.max(.08, ouv); o.userData.sourcil.rotation.z = Math.PI / 2 + (.15 + fat * .35 - joie * .2) * o.userData.s; o.userData.sourcil.position.y = .2 + joie * .03 - fat * .02; });
    /* bouche : parle (syllabes), sourit, baille si fatigué */
    let ouvB = 0; if (parole > 0) { parole -= dt; ouvB = Math.max(0, Math.sin(t * 16) * .6 + Math.sin(t * 9.3) * .4) ; }
    else if (fat > .5 && Math.sin(t * .35) > .97) ouvB = .9;
    else if (joie > .4) ouvB = .35;
    if (rigs.size) { const v = { resp, torseY: torse.rotation.y, fat, tete: [tete.rotation.x, tete.rotation.y, tete.rotation.z], brasG: brasG.rotation.z, brasD: brasD.rotation.z, ouv, ouvB, fr }; rigs.forEach(g => g.anim(t, v)); }
    gueule.scale.y = .05 + ouvB * .8; gueule.position.y = -.03 - ouvB * .04; langue.visible = ouvB > .25; sourire.visible = ouvB < .2;
    /* cape et ailes */
    for (const o of tenue.L) { if (o.userData.cape) o.rotation.x = Math.sin(t * 1.6) * .04 - .05; if (o.userData.aile) o.rotation.y = o.userData.aile * (Math.sin(t * 3.2) * .25 + .15); }
    /* particules */
    effets.forEach(e => { e.y += dt * e.v; if (e.y > 2.6) e.y = 0; e.a += dt * .6; e.s.position.set(Math.cos(e.a) * e.r, e.y, Math.sin(e.a) * e.r * .6); e.s.material.opacity = Math.sin(e.y / 2.6 * Math.PI) * .9; });
    for (let i = eclats.length - 1; i >= 0; i--) { const e = eclats[i]; e.t += dt; e.v.y -= dt * 2; e.s.position.addScaledVector(e.v, dt); e.s.material.opacity = Math.max(0, 1 - e.t / 1.3); if (e.t > 1.3) { kit.remove(e.s); eclats.splice(i, 1); } }
    majEvo(dt);
    r.render(scene, cam);
  }
  requestAnimationFrame(boucle);
  window.kitsune3d = { palier: () => palier, forme: () => tenue.f.nom, parler: s => { parole = s || 2; }, humeur,
    forcer: p => { if (evo) return; palier = p; changerTenue(p); } };
}

/* démarrage (en fin de fichier : toutes les constantes sont pretMes) */
demarrer();
