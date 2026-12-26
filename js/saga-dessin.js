/* SimulHeures — La Saga de Kitsune : les modèles 3D rendus comme les illustrations (24/12/2026)
   Les couleurs peintes du modèle sont gardées telles quelles, avec une lumière douce. */
import * as T from './vendor/three.module.min.js';import{atelier}from'./kitsune-3d.js';
const MENT=.20;   /* bouche presque fermée : en dessous, le menton du modèle 1 se tord */
/* Kitsune de face : l'illustration elle-même (images/saga3d/dessin), animée comme une marionnette. En px du dessin :
   t taille, h hauteur dans la scène, g et d les yeux [x,y,rayons], l lèvre du haut, b lèvre du bas, m menton */
const TRAITS={1:{t:[1683,1840],h:1,g:[552,435,51,53],d:[834,477,77,66],l:[552,591,576,595,624,595,650,609,704,619,757,612,802,595],b:[552,591,570,646,586,710,613,755,650,771,698,753,736,705,768,646,802,595],m:815},
 2:{t:[1827,1842],h:1,g:[633,375,50,52],d:[889,402,70,55],l:[638,519,688,519,723,527,769,535,819,527,864,505],b:[638,519,658,588,678,643,713,663,748,670,789,650,824,598,844,553,864,505],m:710},
 3:{t:[1817,1842],h:1,g:[615,366,53,53],d:[875,390,75,59],l:[615,509,669,513,717,526,759,532,813,524,855,500],b:[615,509,637,588,658,643,695,662,733,666,770,646,807,593,834,545,855,500],m:703},
 4:{t:[1842,1764],h:0.891,g:[715,448,39,36],d:[897,448,50,39],l:[723,536,755,545,789,545,820,551,858,543,886,525],b:[723,536,740,574,755,608,774,631,801,638,827,627,850,596,869,562,886,525],m:665},
 5:{t:[1842,1768],h:0.908,g:[826,567,29,26],d:[970,567,34,28],l:[821,619,830,635,850,642,876,636,886,629,899,639,925,643,956,636,976,621],b:[821,619,841,649,853,675,863,701,884,717,902,719,922,709,936,681,954,649,976,621],m:741},
 6:{t:[1339,1833],h:1,g:[519,323,32,28],d:[683,323,34,28],l:[521,383,534,398,558,403,578,400,592,388,609,400,632,405,659,398,678,384],b:[521,383,548,411,561,444,571,471,588,486,605,489,626,483,642,454,653,420,678,384],m:511},
 7:{t:[1646,1817],h:1,g:[734,306,32,26],d:[896,306,37,26],l:[729,364,743,380,766,386,788,380,802,369,819,378,840,389,874,382,896,366],b:[729,364,760,397,769,427,779,455,794,469,816,474,837,466,854,434,866,397,896,366],m:497},
 8:{t:[1681,1836],h:1,g:[745,348,33,29],d:[915,348,35,29],l:[740,408,754,424,780,433,803,426,817,410,834,424,865,434,897,426,916,408],b:[740,408,775,445,787,479,796,504,810,514,830,518,851,509,867,479,879,445,916,408],m:549},
 9:{t:[1659,1843],h:0.993,g:[727,341,32,27],d:[889,341,34,27],l:[725,397,738,411,760,419,785,411,798,398,811,411,839,420,871,412,890,397],b:[725,397,757,427,766,459,776,487,788,499,808,501,827,497,842,468,854,433,890,397],m:527},
 10:{t:[1495,1841],h:1,g:[667,528,26,23],d:[812,528,30,24],l:[665,576,677,592,697,597,719,592,732,578,746,592,769,600,795,593,810,578],b:[665,576,692,609,703,638,709,661,720,672,738,676,755,670,769,640,780,609,810,578],m:699}};
const PAU={1:[245,104,22],2:[249,131,18],3:[250,131,11],4:[250,145,11],5:[251,157,8],6:[246,156,63],7:[250,195,112],8:[248,183,21],9:[248,193,64],10:[248,161,61]};
const cb=(L,x)=>{if(x<=L[0])return L[1];for(let i=2;i<L.length;i+=2)if(x<=L[i]){const k=(x-L[i-2])/(L[i]-L[i-2]);return L[i-1]+(L[i+1]-L[i-1])*k}return L[L.length-1]},dx=(a,b,x)=>{x=Math.max(0,Math.min(1,(x-a)/(b-a)));return x*x*(3-2*x)};
export async function dessin(taille=1000,base='../'){
 const r=new T.WebGLRenderer({antialias:false,alpha:true,preserveDrawingBuffer:true,powerPreference:'high-performance'});r.setSize(taille,taille,false);r.setClearColor(0,0);r.toneMapping=T.NoToneMapping;const A=atelier(r);
 const rt=new T.WebGLRenderTarget(taille,taille,{samples:4,type:T.HalfFloatType,depthTexture:new T.DepthTexture(taille,taille)});
 const u={s:{value:rt.texture},d:{value:rt.depthTexture},px:{value:1/taille},trait:{value:2.2*taille/1200},near:{value:.1},far:{value:20},expo:{value:1}};
 const q=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({uniforms:u,transparent:true,depthTest:false,depthWrite:false,vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:`varying vec2 v;uniform sampler2D s,d;uniform float px,trait,near,far,expo;
 vec4 px4(vec2 p){vec4 c=texture2D(s,p);return c.a>.01?vec4(c.rgb/c.a,c.a):vec4(0.);}
 void main(){vec4 c=px4(v);vec3 b=c.rgb*expo;b=mix(b*12.92,1.055*pow(max(b,vec3(0.)),vec3(1./2.4))-.055,step(.0031308,b));gl_FragColor=vec4(clamp(b,0.,1.)*c.a,c.a);}`,premultipliedAlpha:true,blending:T.NoBlending}));
 /* ── les couleurs sont celles des illustrations ── */
 const TO={omb:{value:new T.Color('#8a5a9a')},lux:{value:new T.Color('#fff4e2')},con:{value:new T.Color('#ffc080')}};
 /* Les 10 Kitsune, Zenji, Mizuki et Mimizuku : l'illustration 2D d'origine (images/saga3d/peint) est projetée de face sur le modèle, qui a la même pose.
    De côté et de dos, on garde la matière du modèle. La lumière reste légère : les ombres sont déjà dans le dessin. */
 const PEINTS=/^(kitsune-\d+|ami-(zenji|mizuki|mimizuku))$/,PR=1024;
 function profondeur(M,U){const s=new T.Scene(),d=new T.WebGLRenderTarget(PR,PR,{type:T.HalfFloatType,minFilter:T.LinearFilter,magFilter:T.LinearFilter}),m=new T.ShaderMaterial({side:T.DoubleSide,uniforms:{Ca:U},vertexShader:'uniform vec3 Ca;varying float z;void main(){z=position.z;gl_Position=vec4((position.xy-Ca.xy)/Ca.z,-position.z*.4,1.);}',fragmentShader:'varying float z;void main(){gl_FragColor=vec4(z,0.,0.,1.);}'});
  for(const o of M){const x=new T.Mesh(o.geometry,m);x.frustumCulled=false;s.add(x)}r.setRenderTarget(d);r.setClearColor(0,0);r.clear();r.render(s,oc);r.setRenderTarget(null);m.dispose();return d}
 async function anime(K,n){const M=[],R=[];let P0=null;K.rac.traverse(o=>{if(o.isMesh)(o.name==='cou'?R:M).push(o)});
  if(PEINTS.test(n)){try{const t=await new T.TextureLoader().loadAsync(`${base}images/saga3d/peint/${n}.webp`);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;const B=new T.Box3();for(const o of M){o.geometry.computeBoundingBox();B.union(o.geometry.boundingBox)}const c=B.getCenter(new T.Vector3()),z=B.getSize(new T.Vector3()),U={value:new T.Vector3(c.x,c.y,Math.max(z.x,z.y)*.52)},d=profondeur(M,U);P0={Ca:U,De:{value:t},Pz:{value:d.texture}};K.jette=()=>{t.dispose();d.dispose()}}catch(e){console.warn('[Saga] dessin',n,e)}}
  /* R : le morceau de tête ajouté à la forme 1, qui a ses propres couleurs */
  for(const o of M.concat(R)){const P=R.includes(o)?null:P0,m=o.material;if(!P&&P0&&R.includes(o))m.color.setRGB(1.30,1.66,1.56);   /* plus clair, comme les joues du dessin */
   const old=m.onBeforeCompile;if(m.map){m.map.anisotropy=8;m.map.needsUpdate=true}m.normalMap=null;m.metalnessMap=m.roughnessMap=null;
  m.onBeforeCompile=(h,g)=>{old&&old.call(m,h,g);Object.assign(h.uniforms,TO,P||{});
   h.vertexShader='varying vec3 vPo,vNo;\n'+h.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n vPo=position;vNo=normal;');
   h.fragmentShader='uniform vec3 omb,lux,con;varying vec3 vPo,vNo;\n'+(P?'uniform vec3 Ca;uniform sampler2D De,Pz;\n':'')+h.fragmentShader.replace('#include <map_fragment>','#include <map_fragment>\n'+(P?`{vec2 q=(vPo.xy-Ca.xy)/Ca.z*.5+.5;float vis=smoothstep(-.035,-.018,vPo.z-texture2D(Pz,q).r)*smoothstep(.12,.42,normalize(vNo).z);diffuseColor.rgb=mix(diffuseColor.rgb,texture2D(De,q).rgb,vis);}`:!m.map?'':`{vec2 tp=1.3/vec2(textureSize(map,0));vec3 fl=(texture2D(map,vMapUv+vec2(tp.x,0.)).rgb+texture2D(map,vMapUv-vec2(tp.x,0.)).rgb+texture2D(map,vMapUv+vec2(0.,tp.y)).rgb+texture2D(map,vMapUv-vec2(0.,tp.y)).rgb)*.25;diffuseColor.rgb=max(vec3(0.),diffuseColor.rgb+(diffuseColor.rgb-fl)*.6);}`)).replace('#include <opaque_fragment>',`
   {vec3 n=normalize(vNormal);if(!gl_FrontFacing)n=-n;vec3 vv=normalize(vViewPosition),al=diffuseColor.rgb;
    float d=dot(n,directionalLights[0].direction),s=smoothstep(-.8,.35,d);
    vec3 cl=al*mix(mix(omb,vec3(1.),.42),mix(vec3(1.),lux,.55)*1.03,s);
    float fr=1.-max(0.,dot(n,vv)),rim=fr*fr*fr*fr*smoothstep(0.,.7,dot(n,directionalLights[1].direction));cl+=(al*.7+.08)*con*rim*.55;outgoingLight=cl;}
   #include <opaque_fragment>`)};m.customProgramCacheKey=()=>'peint'+K.id+o.name;m.needsUpdate=true}}
 /* la marionnette : une grille fine posée sur le dessin ; chaque point sait s'il suit la tête, la mâchoire ou le souffle */
 async function carte(n){const F=TRAITS[n],[w,h]=F.t,N=230,e=Math.hypot(F.d[0]-F.g[0],F.d[1]-F.g[1]),cx=(F.g[0]+F.d[0])/2,cy=(F.g[1]+F.d[1])/2,z=F.h/h,t=await new T.TextureLoader().loadAsync(`${base}images/saga3d/dessin/kitsune-${n}.webp`);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;
  const G=new T.PlaneGeometry(1,1,N,N),p=G.attributes.position,A=new Float32Array(p.count*4),x0=F.l[0],x1=F.l[F.l.length-2],la=(x1-x0)/18,ou=X=>X<x0||X>x1?0:Math.max(0,cb(F.b,X)-cb(F.l,X)),mou=X=>{let q=0,m=0;for(let k=-4;k<=4;k++){const c=5-Math.abs(k);q+=c*ou(X+k*la);m+=c}return q/m};
  for(let i=0;i<p.count;i++){const X=(p.getX(i)+.5)*w,Y=(.5-p.getY(i))*h,ax=Math.abs(X-cx)/e,hb=dx(cy,cy+.5*e,Y);p.setXYZ(i,X,Y,0);
   A[i*4]=(1-dx(F.m-.05*e,F.m+.42*e,Y))*(1-dx(1.9-.72*hb,2.7-1.0*hb,ax));                      /* tête */
   const hx=cb(F.l,X),b=Math.max(hx+1,cb(F.b,X)),g=ou(X),fo=Math.max(g,mou(X));let d=0,cr=0;if(Y>hx){if(Y<b&&g>0){d=(Y-hx);cr=1}else{const k=Math.max(0,Y-b);d=fo*(1-.5*dx(0,Math.max(8,F.m-b),k))*(1-dx(F.m-.02*e,F.m+.50*e,Y));if(X<x0||X>x1)d*=dx(hx,hx+.45*e,Y)}}
   A[i*4+1]=d;A[i*4+2]=cr;A[i*4+3]=dx(1.3,3.2,ax)}                                              /* mâchoire, intérieur de la bouche, ce qui flotte */
  /* lisse la mâchoire d'un point à l'autre, en largeur : pas de pli sur la joue */
  {const L=N+1;for(let k=0;k<2;k++)for(let j=0;j<L;j++){const l=[];for(let i=0;i<L;i++)l.push(A[(j*L+i)*4+1]);for(let i=0;i<L;i++){let q=0,m=0;for(let d=-6;d<=6;d++){const u=i+d;if(u>=0&&u<L){q+=l[u];m++}}A[(j*L+i)*4+1]=q/m}}}
  G.setAttribute('aW',new T.BufferAttribute(A,4));const c3=v=>new T.Color().setRGB(v[0]/255,v[1]/255,v[2]/255,T.SRGBColorSpace);
  const U={m:{value:t},ta:{value:new T.Vector2(w,h)},pi:{value:new T.Vector2((x0+x1)/2,F.m+.10*e)},ce:{value:new T.Vector3(cx,cy,e)},te:{value:new T.Vector3()},fe:{value:0},Cl:{value:0},tp:{value:0},ve:{value:0},to:{value:0},ac:{value:0},Og:{value:new T.Vector4(...F.g)},Od:{value:new T.Vector4(...F.d)},Pa:{value:c3(PAU[n])},te2:{value:new T.Color()},z:{value:z}};
  const M=new T.Mesh(G,new T.ShaderMaterial({uniforms:U,transparent:true,depthWrite:false,vertexShader:`attribute vec4 aW;uniform vec2 ta,pi;uniform vec3 ce,te;uniform float fe,tp,ve,to,ac,z;varying vec2 q;varying float cr;
   void main(){vec2 p=position.xy;q=p;cr=aW.z;float e=ce.z;p.y-=aW.y*fe;
    /* tête : penche, hoche et tourne un peu (le nez avance plus que les oreilles) */
    vec2 r=p-pi;float a=te.z*aW.x,c=cos(a),s=sin(a);p=pi+vec2(c*r.x-s*r.y,s*r.x+c*r.y);vec2 n=(position.xy-ce.xy-vec2(0.,.35*e))/(1.35*e);float bo=max(0.,1.-dot(n,n));p.x+=aW.x*te.y*e*(.10+.42*bo);p.y+=aW.x*te.x*e*(.10+.40*bo);
    /* souffle, flottement des flammes, de la cape et de la queue */
    float bas=smoothstep(ta.y,ta.y*.55,p.y);p.y-=(sin(tp*2.1)*.5+.5)*.018*e*bas;p.x+=sin(tp*1.5)*.012*e*bas;p.x+=aW.w*(1.+ve*1.6)*.030*e*sin(tp*(3.+ve*2.)+position.y/e*2.2);p.y+=aW.w*(1.+ve)*.018*e*cos(tp*2.6+position.x/e*2.);
    p.y=mix(p.y,ta.y-(ta.y-p.y)*(1.-.14*ac),1.);float X=(p.x-ta.x*.5)*z*(1.+.05*ac);gl_Position=projectionMatrix*viewMatrix*vec4(X*cos(to*.45),(ta.y-p.y)*z,X*sin(to*.45),1.);}`,
   fragmentShader:`uniform sampler2D m;uniform vec2 ta;uniform vec4 Og,Od;uniform vec3 Pa,te2;uniform float Cl,fe;varying vec2 q;varying float cr;
   void main(){vec2 u=vec2(q.x/ta.x,1.-q.y/ta.y);vec4 c=texture2D(m,u);if(c.a<.004)discard;vec2 k1=1.2/ta;vec3 fl=(texture2D(m,u+vec2(k1.x,0.)).rgb+texture2D(m,u-vec2(k1.x,0.)).rgb+texture2D(m,u+vec2(0.,k1.y)).rgb+texture2D(m,u-vec2(0.,k1.y)).rgb)*.25;
    c.rgb=max(vec3(0.),c.rgb+(c.rgb-fl)*.35*step(.98,c.a));c.rgb=mix(c.rgb,c.rgb*vec3(.35,.25,.25),cr*smoothstep(.45,.95,fe));
    if(Cl>.03)for(int i=0;i<2;i++){vec4 O=i==0?Og:Od;vec2 v=vec2(q.x-O.x,O.y-q.y)/O.zw;float d=dot(v,v);if(d<1.3){float bo=mix(1.55,-.62,Cl)+.30*v.x*v.x,ci=1.-smoothstep(.06,.17,abs(v.y-bo)),k=max(smoothstep(-.05,.05,v.y-bo),smoothstep(.8,1.,Cl))*(1.-smoothstep(1.02,1.28,d));vec3 p=Pa*(1.02-.16*smoothstep(.2,1.,v.y)-.10*v.x*v.x);c.rgb=mix(c.rgb,mix(p,vec3(.02,.009,.006),ci),max(k,ci*(1.-smoothstep(.95,1.15,d))));}}
    gl_FragColor=vec4(c.rgb*te2,c.a);}`}));M.frustumCulled=false;M.visible=false;A3.add(M);
  return{M,U,oeil:[(cx-w/2)*z,(h-cy)*z,e*z],jette(){A3.remove(M);G.dispose();M.material.dispose();t.dispose()}}}
 const A3=new T.Scene();let nid=0;
 const sq=new T.Scene();sq.add(q);const oc=new T.OrthographicCamera(-1,1,1,-1,0,1),cam=new T.PerspectiveCamera(24,1,.1,20),blanc=new T.Color('#ffffff');
 const D=[],K1={},att={};A.scene.traverse(o=>{if(o.isDirectionalLight)D.push(o)});
 const cle=n=>/^kitsune-/.test(n)?+n.slice(8):n;
 async function charger(n){const c=cle(n),m=typeof c==='number';if(K1[c])return K1[c];if(att[c])return att[c];return att[c]=(async()=>{const f=`${base}images/saga3d/${n}.glb`,K=m?await A.charger(c,f):await A.monstre(n,f);K.id=nid++;await anime(K,n);if(m){const g=K.pli.G.value,d=K.pli.D.value;K.oeil=[(g.x+d.x)/2-K.cx,(g.y+d.y)/2,Math.abs(d.x-g.x)];K.o0=K.pli.O;try{K.carte=await carte(c);K.oeil=K.carte.oeil}catch(e){console.warn('[Saga] illustration',c,e)}}delete att[c];return K1[c]=K})().catch(x=>{delete att[c];throw x})}
 /* o : cam{x,y,z,vx,vy,vz,fov,r}, lum{…}, ombA (teinte des ombres), expo */
 const cadre=c=>{cam.fov=c.fov;cam.position.set(c.x,c.y,c.z);cam.up.set(Math.sin(c.r),Math.cos(c.r),0);cam.lookAt(c.vx,c.vy,c.vz);cam.updateProjectionMatrix()},clin=t=>{const k=(t+1.3)%3.7;return k<.16?1-Math.abs(k-.08)/.08:0};
 function rendre(n,p,o={}){const f=cle(n);if(!K1[f])return null;const c=Object.assign({x:0,y:.6,z:4.4,vx:0,vy:.55,vz:0,fov:20,r:0},o.cam),l=Object.assign({x:1.6,y:1.6,z:1.2,i:3,cx:-1.8,cy:1.2,cz:-1.4,j:2.2,e:.10},o.lum),K=K1[f];
  /* de face et sans grand geste : l'illustration. Sinon : le modèle */
  const face=K.carte&&!p.v3d&&!p.marche&&!p.course&&!p.corde&&!p.lasso&&!p.salut&&(!p.att||p.fixe)&&(p.accroupi||0)<.75&&Math.abs(p.tour||0)<=.8;
  if(face){const C=K.carte,U=C.U,h=p.tete||[0,0,0],bo=p.dort?0:p.ferme?Math.max(p.bouche||0,p.ferme===1?.3:p.ferme):1;U.tp.value=p.t||0;U.fe.value=.82*(1-Math.min(1,bo));U.Cl.value=p.dort?1:p.oeil!==undefined?p.oeil:clin(p.t||0);U.ve.value=p.vent||0;U.to.value=p.tour||0;U.ac.value=p.accroupi||0;U.te.value.set((h[0]||0)*.7,Math.sin((p.t||0)*.9)*.10+(h[1]||0)*.8+(p.tour||0)*.5,(h[2]||0)*.9+Math.sin((p.t||0)*1.3)*.022);U.te2.value.set(l.c||'#fff4e2').lerp(blanc,.62);
   for(const k in K1)if(K1[k].carte)K1[k].carte.M.visible=K1[k]===K;cadre(c);u.expo.value=o.expo||1;r.setRenderTarget(rt);r.clear();r.render(A3,cam);r.setRenderTarget(null);r.clear();r.render(sq,oc);return r.domElement}
  if(K.pli)K.pli.O=p.ferme?(p.ferme===1?MENT:p.ferme):K.o0;A.preparer(f,p);if(p.oeil!==undefined&&K.pli)K.pli.C.value=p.oeil;if(p.tete&&K.b){const h=K.b.tete.rotation;h.x+=p.tete[0];h.y+=p.tete[1];h.z+=p.tete[2]||0}
  TO.omb.value.set(o.ombA||'#bd96b0');TO.lux.value.set(l.c||'#fff4e2').lerp(blanc,.55);TO.con.value.set(l.k||'#ffc080');D[0].color.set(l.c||0xffffff);D[1].color.set(l.k||0xffffff);D[0].position.set(l.x,l.y,l.z);D[0].intensity=l.i;D[1].position.set(l.cx,l.cy,l.cz);D[1].intensity=l.j;A.scene.environmentIntensity=l.e;
  cadre(c);u.expo.value=o.expo||1;
  r.setRenderTarget(rt);r.clear();r.render(A.scene,cam);r.setRenderTarget(null);r.clear();r.render(sq,oc);return r.domElement}
 function liberer(garde){for(const f in K1)if(!garde.includes(isNaN(f)?f:+f)){K1[f].jette&&K1[f].jette();K1[f].carte&&K1[f].carte.jette();delete K1[f]};A.liberer(garde)}
 const hex=n=>'#'+(n>>>0).toString(16).padStart(6,'0');
 return{toile:r.domElement,taille,charger,rendre,liberer,pret:n=>!!K1[cle(n)],oeil:n=>K1[cle(n)]&&K1[cle(n)].oeil,
  /* même interface que scene3d (js/kitsune-3d.js), pour l'évolution et la fin de l'épisode */
  scene:{toile:r.domElement,V:A.V,pied:1-A.PIED,taille(){},pret:f=>!!K1[f],charger:f=>charger('kitsune-'+f),monstre:n=>charger(n),liberer(){},async chauffer(){},
   rendre(f,p,l={}){return!!rendre('kitsune-'+f,{...p,v3d:Math.abs(p.tour||0)>.8},{cam:{y:.62,vy:.58,z:A.V/2/Math.tan(12*Math.PI/180),fov:24},lum:{c:hex(l.c||0xffffff),k:hex(l.k||0xffffff)},expo:.72+.15*Math.min(2,l.i||1.9)})}}}}
