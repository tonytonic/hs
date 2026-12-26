/* SimulHeures — Kitsune en 3D (22/12/2026), partagé par Fox (js/kitsune3d.js) et la Saga (fox/saga.html)
   Charge une forme (images/saga3d/kitsune-N.glb : maillage léger, texture, squelette de 25 os) et l'anime par le code.
   Si la 3D n'est pas possible, on garde le dessin. Three.js r170 en local (js/vendor). */
import * as T from './vendor/three.module.min.js';import {GLTFLoader} from './vendor/GLTFLoader.js';import {RoomEnvironment} from './vendor/RoomEnvironment.js';
export const FORMES3D=[1,2,3,4,5,6,7,8,9,10],HAUTEUR={4:.89,5:.91};
const AXE=new T.Vector3(-.057,.087,1).normalize();   /* axe des ailes du moulin */
/* visages relevés de face, en px (900 px = 0,30 unité autour du cou) : h lèvre du haut, b lèvre du bas, m menton, g et d les yeux [x,y,rayons], c couleur des paupières */
/* r, x, y : tête redressée et écartée de ce qu'il porte (forme 1 : la pile de livres) ; o : ouverture de la bouche au repos (ces modèles sont sculptés en plein rire : fermés à fond, le menton se tord) */
const VISAGE={1:{o:.42,r:.045,x:-.014,y:.010,n:[100,790,200,870,300,905,400,928,500,925,600,905,700,890,800,870],h:[293,563,333,568,402,571,476,574,540,591,608,608,654,608],b:[310,677,333,758,379,815,436,844,505,838,562,792,608,712,643,643],m:940,g:[259,313,112,88],d:[746,392,110,86],c:[250,165,47]},
2:{o:.34,n:[100,705,200,750,300,815,350,850,400,866,470,872,530,862,600,820,700,785,800,765],h:[288,522,311,551,363,559,409,563,478,563,546,580,615,588,644,583],b:[305,626,340,712,374,758,420,783,466,792,518,781,564,735,604,666,638,603],m:872,g:[268,334,102,72],d:[716,378,96,75],c:[251,162,31]},
3:{o:.30,n:[100,715,200,790,300,830,350,850,430,858,500,845,600,795,700,720,800,690],h:[276,541,304,558,379,564,459,567,522,575,591,584,631,575],b:[293,615,321,696,356,747,402,782,459,791,517,778,557,730,591,661,626,592],m:857,g:[256,332,106,76],d:[713,363,109,82],c:[244,136,17]},
4:{h:[334,633,351,644,397,650,443,641,489,652,529,652,541,650],b:[346,679,369,730,397,761,437,773,478,765,506,730,529,679],m:826,g:[296,477,72,55],d:[600,487,72,55],c:[243,143,13]},
5:{h:[367,714,385,720,425,726,454,722,494,722,522,720,528,716],b:[379,749,396,789,419,817,448,827,476,817,499,783,519,743],m:898,g:[332,589,48,48],d:[561,589,48,48],c:[246,135,4]},
6:{h:[357,657,386,657,420,654,452,645,483,657,524,659,541,654],b:[369,685,380,714,386,749,409,772,437,780,466,777,495,754,512,714,529,680],m:829,g:[310,498,52,40],d:[580,498,54,40],c:[236,137,47]},
7:{n:[140,695,200,770,300,812,330,845,400,872,470,887,520,872,560,838,620,805,700,760,740,700],h:[360,690,390,700,430,700,470,682,500,698,540,708,556,700],b:[375,725,395,760,405,795,430,820,465,830,500,822,525,790,540,745,552,715],m:868,g:[327,545,56,44],d:[594,545,55,44],c:[242,180,99]},
8:{n:[100,640,180,690,250,745,300,790,340,835,400,872,460,888,520,870,570,830,620,795,700,740,780,680],h:[350,690,380,700,410,695,455,678,500,695,540,700,553,690],b:[365,725,385,760,402,800,425,822,460,830,492,822,512,790,530,745,546,710],m:885,g:[320,533,59,46],d:[593,533,59,47],c:[242,151,3]},
9:{h:[360,600,375,608,410,605,440,590,480,605,520,607,530,600],b:[370,630,380,670,400,700,425,715,450,718,480,710,500,680,515,645,526,615],m:780,g:[305,448,58,45],d:[588,448,54,45],c:[245,175,55]},
10:{h:[392,635,420,638,450,625,475,615,500,628,530,635,545,632],b:[405,665,420,705,440,735,465,743,490,738,515,710,530,675,542,645],m:795,g:[355,493,48,38],d:[590,493,51,39],c:[240,145,46]}};
const courbe=(L,x)=>{if(x<=L[0])return L[1];for(let i=2;i<L.length;i+=2)if(x<=L[i]){const k=(x-L[i-2])/(L[i]-L[i-2]);return L[i-1]+(L[i+1]-L[i-1])*k}return L[L.length-1]};
const doux=(a,b,x)=>{x=Math.max(0,Math.min(1,(x-a)/(b-a)));return x*x*(3-2*x)};
/* de combien chaque point monte quand la bouche se ferme : les modèles sont faits la bouche grande ouverte */
function levres(G,F,o){const p=G.attributes.position,si=G.attributes.skinIndex,sw=G.attributes.skinWeight,n=p.count,A=new Float32Array(n),e=.3/900,x0=o.x-.15,y0=o.y+.25,a=F.h[0],z=F.h[F.h.length-2],bas=[a,F.h[1],...F.b,z,F.h[F.h.length-1]],ec=X=>X<a||X>z?0:Math.max(0,courbe(bas,X)-courbe(F.h,X)),la=(z-a)/22,large=X=>{let m=0;for(let k=-2;k<=2;k++)m=Math.max(m,ec(X+k*la));return m},mou=X=>{let q=0,m=0;for(let k=-5;k<=5;k++){const c=6-Math.abs(k);q+=c*large(X+k*la);m+=c}return 1.03*q/m};
 for(let i=0;i<n;i++){let w=0;for(let k=0;k<4;k++){const j=si.getComponent(i,k);if(j===3||j===24)w+=sw.getComponent(i,k)}
  const X=(p.getX(i)-x0)/e,Y=(y0-p.getY(i))/e;const zf=doux(o.z-.02,o.z+.05,p.getZ(i));if(zf<=0||Y>F.m+130||X<a-90||X>z+90)continue;const h=courbe(F.h,X),b=Math.max(h+1,courbe(bas,X)),g=X<a||X>z?0:b-h;
  /* le bas du visage suit la tête, pas le torse */
  const nx=F.n?courbe(F.n,X):F.m,col=F.n?1-doux(nx-2,nx+14,Y):1-doux(F.m-95,F.m-50,Y)*(1-doux(.01,.09,w));   /* n : contour du menton ; dessous, l'armure et le cou ne bougent pas */
  const vis=col*zf*doux(a-90,a-10,X)*(1-doux(z+10,z+90,X))*(F.n?1:1-doux(b+.8*(F.m-b),F.m+45,Y))*(Y>F.g[1]?1:0);
  if(vis>w){const al=(vis-w)/(1-w+1e-6);let s3=-1,mi=0;for(let k=0;k<4;k++){if(si.getComponent(i,k)===3)s3=k;if(sw.getComponent(i,k)<sw.getComponent(i,mi))mi=k}
   const v=[0,1,2,3].map(k=>sw.getComponent(i,k)*(1-al));if(s3<0){s3=mi;v[mi]=0;si.setComponent(i,mi,3)}v[s3]+=al;const so=v[0]+v[1]+v[2]+v[3];for(let k=0;k<4;k++)sw.setComponent(i,k,v[k]/so);w=vis}
  if(Y<=h)continue;
  /* la mâchoire remonte d'un bloc (mou : même hauteur pour les points voisins), l'intérieur se replie dessous */
  let d=mou(X)*(g?(Y<b?(Y-h)/g:1):doux(h,h+70,Y))*(1-(F.n?.42:.12)*doux(b,nx,Y))*(1-doux(F.m+25,F.m+130,Y));A[i]=d*e*Math.min(1,w*1.5)*zf*col}
 si.needsUpdate=sw.needsUpdate=true;G.setAttribute('aB',new T.BufferAttribute(A,1))}
/* 25/12/2026 : la cape repose sur la queue. Là où le tissu la touche, il suit les os de la queue ; plus il s'en éloigne, plus il flotte. Avant, chacun bougeait de son côté et la queue passait à travers */
function draper(G,pres=.05,loin=.20){const p=G.attributes.position,si=G.attributes.skinIndex,sw=G.attributes.skinWeight,n=p.count,Q=[],C=[],part=(i,a,b)=>{let w=0;for(let k=0;k<4;k++){const j=si.getComponent(i,k);if(j>=a&&j<=b)w+=sw.getComponent(i,k)}return w};
 for(let i=0;i<n;i++){const c=part(i,16,18);if(c>.02)C.push(i);else if(part(i,19,21)>.6)Q.push(i)}
 const pas=Math.max(1,Math.floor(Q.length/900)),q=[];for(let i=0;i<Q.length;i+=pas){const j=Q[i],w=[0,0,0];for(let k=0;k<4;k++){const o=si.getComponent(j,k)-19;if(o>=0&&o<3)w[o]+=sw.getComponent(j,k)}q.push([p.getX(j),p.getY(j),p.getZ(j),...w])}
 if(q.length<20)return;const colle=new Map(),tissu=new Map(C.map(i=>[i,part(i,16,18)])),libre=i=>tissu.get(i),EP=.004;
 for(const i of C){const x=p.getX(i),y=p.getY(i),z=p.getZ(i);let d2=9;for(const a of q){const d=(a[0]-x)**2+(a[1]-y)**2+(a[2]-z)**2;if(d<d2)d2=d}
  const di=Math.sqrt(d2);if(di>.42)continue;const r2=(di+.03)**2;let t=0,zq=0;const v=[0,0,0];for(const a of q){const d=(a[0]-x)**2+(a[1]-y)**2+(a[2]-z)**2;if(d>r2*2.2)continue;const g=Math.exp(-(d-d2)/.0016);t+=g;zq+=g*a[2];for(let k=0;k<3;k++)v[k]+=g*a[3+k]}
  /* pan devant la queue : le vent le pousse dedans, il la suit donc de bien plus loin que le tissu qui la recouvre */
  const dv=doux(-.02,.03,z-zq/t),col=1-doux(pres+(.20-pres)*dv,loin+(.42-loin)*dv,di);if(col<=0)continue;
   const so=v[0]+v[1]+v[2]||1;colle.set(i,[col,v[0]/so,v[1]/so,v[2]/so])}
 /* les deux épaisseurs du tissu (dessus et doublure) prennent la moyenne de leur voisinage : elles bougent pareil et ne se percent plus */
 const N=25,R=.02,cle=(a,b,c)=>(a+99)*40000+(b+99)*200+c+99,cases=new Map(),W=new Float32Array(C.length*N);
 C.forEach((i,u)=>{const o=u*N,c=colle.get(i);for(let k=0;k<4;k++){const j=si.getComponent(i,k),w=sw.getComponent(i,k);if(c&&j>=16&&j<=18){W[o+j]+=w*(1-c[0]);for(let h=0;h<3;h++)W[o+19+h]+=w*c[0]*c[1+h]}else W[o+j]+=w}
  const z=cle(Math.floor(p.getX(i)/R),Math.floor(p.getY(i)/R),Math.floor(p.getZ(i)/R));(cases.get(z)||cases.set(z,[]).get(z)).push(u)});
 const m=new Float32Array(N);C.forEach(i=>{const x=p.getX(i),y=p.getY(i),z=p.getZ(i),a=Math.floor(x/R),b=Math.floor(y/R),c=Math.floor(z/R);m.fill(0);
  for(let e=-1;e<2;e++)for(let f=-1;f<2;f++)for(let g=-1;g<2;g++){const L=cases.get(cle(a+e,b+f,c+g));if(L)for(const u of L){const j=C[u],d=(p.getX(j)-x)**2+(p.getY(j)-y)**2+(p.getZ(j)-z)**2;if(d>R*R)continue;const w=(1-d/(R*R))**2;for(let k=0;k<N;k++)m[k]+=w*W[u*N+k]}}
  const L=[...m.keys()].sort((q,r)=>m[r]-m[q]).slice(0,4);let t=0;for(const k of L)t+=m[k];for(let k=0;k<4;k++){si.setComponent(i,k,L[k]);sw.setComponent(i,k,m[L[k]]/t)}});
 /* et on les écarte d'un cheveu : elles étaient collées. Les points confondus (coutures) partagent la même direction, sinon le tissu s'ouvrirait */
 const no=G.attributes.normal,dir=new Map(),ici=i=>p.getX(i).toFixed(4)+','+p.getY(i).toFixed(4)+','+p.getZ(i).toFixed(4);for(const i of C){const c=ici(i),d=dir.get(c)||[0,0,0];d[0]+=no.getX(i);d[1]+=no.getY(i);d[2]+=no.getZ(i);dir.set(c,d)}
 const depl=C.map(i=>{const d=dir.get(ici(i)),l=Math.hypot(...d)||1,g=EP*doux(.1,.6,libre(i));return[p.getX(i)+d[0]/l*g,p.getY(i)+d[1]/l*g,p.getZ(i)+d[2]/l*g]});C.forEach((i,u)=>p.setXYZ(i,...depl[u]));p.needsUpdate=true;const aT=new Float32Array(n);for(const i of C)aT[i]=doux(.1,.6,libre(i));G.setAttribute('aT',new T.BufferAttribute(aT,1));   /* aT : est-ce du tissu ? */
 si.needsUpdate=sw.needsUpdate=true}
/* 26/12/2026 : les couleurs du modèle sont rangées dans le .glb. Par défaut elles sont lues par fetch('blob:…'), que la sécurité
   de la prod (_headers, connect-src) interdit : Kitsune sortait tout blanc. On les lit comme de simples images, ce qui est autorisé */
const lecteur=()=>new GLTFLoader().register(p=>{p.textureLoader=new T.TextureLoader(p.options.manager);return{name:'couleurs_en_images'}});
export function atelier(r){
 const sc=new T.Scene(),pm=new T.PMREMGenerator(r);sc.environment=pm.fromScene(new RoomEnvironment(),.04).texture;pm.dispose();
 const cle=new T.DirectionalLight(0xfff0d8,1.9);cle.position.set(.8,1.6,2);const contre=new T.DirectionalLight(0x9fb8ff,1.3);contre.position.set(-1.4,1.5,-1.6);sc.add(cle,contre);
 const cam=new T.PerspectiveCamera(24,1,.1,20),V=1.9,cache={};cam.position.set(0,.62,V/2/Math.tan(12*Math.PI/180));cam.lookAt(0,.58,0);let act=null;
 async function monstre(f,url){if(cache[f])return cache[f];const g=await lecteur().loadAsync(url),rac=new T.Group(),mo={T:{value:0},A:{value:0},R:{value:/^objet/.test(f)?0:1},P:{value:/monstre-[01]$|fantome|mizuki|baleine/.test(f)?1:.22},Q:{value:/zenji/.test(f)?1:0}},e=g.scene.userData;
  g.scene.traverse(o=>{if(!o.isMesh)return;o.frustumCulled=false;o.material.onBeforeCompile=h=>{h.uniforms.T=mo.T;h.uniforms.A=mo.A;h.uniforms.Ri=mo.R;h.uniforms.Pi=mo.P;h.uniforms.Qu=mo.Q;h.vertexShader='uniform float T,A,Ri,Pi,Qu;\n'+h.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
   float bas=Ri*Pi*(1.-smoothstep(0.,.45,transformed.y)),br=Ri*(1.-Qu)*smoothstep(.20,.46,abs(transformed.x));
   transformed.x+=sin(T*2.4+transformed.y*9.)*.030*bas;transformed.z+=cos(T*2.1+transformed.y*8.)*.024*bas;
   transformed.y+=br*(sin(T*2.6+sign(transformed.x)*.8)*.045+A*.16);transformed.z+=br*A*.20;
   {float qu=Qu*(1.-smoothstep(-.10,-.02,position.z))*smoothstep(.10,.45,abs(position.x));float on=sin(T*2.3-abs(position.x)*7.+position.y*5.+sign(position.x)*.7);transformed.y+=qu*on*(.035+A*.04);transformed.x+=qu*cos(T*1.9-position.y*6.)*(.018+A*.03);transformed.z+=qu*on*.05;}`)}});
  rac.add(g.scene);rac.visible=false;sc.add(rac);return cache[f]={rac,mo,ailesM:g.scene.getObjectByName('ailes'),cx:e.cx||0,cz:e.cz||0}}
 async function charger(f,url){if(cache[f])return cache[f];const g=await lecteur().loadAsync(url),b={},rac=new T.Group(),pli={T:{value:0},V:{value:1},B:{value:0},C:{value:0}},F=VISAGE[f],e3=.3/900;let mail=null;g.scene.traverse(o=>{if(o.isBone)b[o.name]=o;if(o.isMesh){mail=o;o.frustumCulled=false;o.material.envMapIntensity=1;o.material.onBeforeCompile=h=>{h.uniforms.T=pli.T;h.uniforms.Vt=pli.V;h.uniforms.Bo=pli.B;h.uniforms.Cl=pli.C;h.uniforms.Og=pli.G;h.uniforms.Od=pli.D;h.uniforms.Pa=pli.P;h.uniforms.Oz=pli.Z;
   h.fragmentShader='uniform float Cl,Oz;uniform vec4 Og,Od;uniform vec3 Pa;varying vec3 vB,vP;float pau=0.;\n'+h.fragmentShader.replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\n normal=normalize(mix(normal,vP,pau));').replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\n roughnessFactor=mix(roughnessFactor,1.,pau);').replace('#include <metalnessmap_fragment>','#include <metalnessmap_fragment>\n metalnessFactor*=1.-pau;').replace('#include <map_fragment>',`#include <map_fragment>
   if(Cl>.01&&vB.z>Oz){for(int i=0;i<2;i++){vec4 O=i==0?Og:Od;vec2 q=(vB.xy-O.xy)/O.zw;float d=dot(q,q);if(d<1.12){float bord=mix(1.1,-.80,Cl)+.30*q.x*q.x-(1.-Cl)*.3*q.x*q.x,k=smoothstep(-.05,.05,q.y-bord)*(1.-smoothstep(.96,1.12,d)),cil=1.-smoothstep(.05,.17,abs(q.y-bord));
    vec3 p=Pa*vec3(.60,.38,.30)*(1.05-.30*smoothstep(.1,.95,q.y)-.10*q.x*q.x);diffuseColor.rgb=mix(diffuseColor.rgb,mix(p,vec3(.018,.008,.006),cil),max(k,cil*(1.-smoothstep(.9,1.05,d))));pau=max(pau,k);}}}`);
   h.uniforms.Ax=pli.A;h.vertexShader='uniform float T,Vt,Bo;uniform vec2 Ax;attribute float aB,aT;varying vec3 vB,vP;\n'+h.vertexShader.replace('#include <skinnormal_vertex>','#include <skinnormal_vertex>\n vP=normalize(normalMatrix*(skinMatrix*vec4(0.,.12,1.,0.)).xyz);').replace('#include <begin_vertex>',`#include <begin_vertex>
   vB=transformed;transformed.y+=aB*Bo*Ax.y;transformed.x+=aB*Bo*Ax.x;transformed.z-=aB*Bo*.12;
   vec4 cp=step(15.5,skinIndex)*(1.-step(18.5,skinIndex));float wc=dot(cp*(skinIndex-15.),skinWeight)*.34;
   float o1=sin(T*5.2-transformed.y*17.+transformed.x*9.),o2=sin(T*3.7+transformed.x*21.-transformed.y*7.);
   transformed.z+=wc*Vt*(o1*.017+o2*.012);transformed.x+=wc*Vt*o2*.007;`).replace('#include <project_vertex>',`#include <project_vertex>
   /* la face cachée du tissu passe toujours derrière la face visible (doublure qui perçait la cape) */
   {float dv=dot(normalize(vNormal),normalize(-mvPosition.xyz));vec4 q=projectionMatrix*vec4(mvPosition.xy,mvPosition.z-.03*aT*smoothstep(.15,-.2,dv),1.);gl_Position.z=q.z/q.w*gl_Position.w;}`)}}});const x=g.scene.userData;g.scene.updateWorldMatrix(true,true);const o3=new T.Vector3().setFromMatrixPosition(b.tete.matrixWorld),oeil=a=>({value:new T.Vector4(o3.x-.15+a[0]*e3,o3.y+.25-a[1]*e3,a[2]*e3,a[3]*e3)});levres(mail.geometry,F,o3);draper(mail.geometry);pli.G=oeil(F.g);pli.D=oeil(F.d);pli.P={value:new T.Color().setRGB(F.c[0]/255,F.c[1]/255,F.c[2]/255,T.SRGBColorSpace)};pli.Z={value:o3.z};{const t=Math.atan2(F.d[1]-F.g[1],F.d[0]-F.g[0]);pli.A={value:new T.Vector2(Math.sin(t),Math.cos(t))};pli.R=t+(F.r||0)}   /* R : inclinaison de la tête dans le modèle, redressée à l'affichage */
  pli.O=F.o||0;if(F.x){b.tete.position.x+=F.x;b.tete.position.y+=F.y;mail.material.side=T.DoubleSide}if(+f===1){const m=await import('./kitsune-cou.js');m.sansCloisons(mail.geometry);b.tete.add(m.cou())}   /* 25/12/2026 : le bas de la tête, qui manquait au modèle */
  rac.add(g.scene);rac.visible=false;sc.add(rac);return cache[f]={rac,b,pli,p0:b.bassin.position.clone(),ad:x.ad||0,ailes:!!x.ailes,cx:b.bassin.position.x,cz:b.bassin.position.z}}
 function liberer(garde){for(const f in cache)if(!garde.includes(isNaN(f)?f:+f)){const k=cache[f];k.rac.traverse(o=>{if(o.isMesh){o.geometry.dispose();o.material.map&&o.material.map.dispose();o.material.dispose()}});sc.remove(k.rac);delete cache[f]}}
 const S=k=>{k=Math.max(0,Math.min(1,k));return k*k*(3-2*k)},mel=(a,c,k)=>a+(c-a)*k;
 /* q : t, marche, ph, vent, tour, accroupi, att{k,cote}, salut, course, parle, dort (yeux fermés), bouche (0 fermée à 1 ouverte) */
 function pose(K,q){if(K.mo){const u=K.mo;u.T.value=q.t;u.A.value=q.atk||0;if(K.ailesM)K.ailesM.quaternion.setFromAxisAngle(AXE,q.ailes||0);const z=1+Math.sin(q.t*2)*.012*u.R.value;K.rac.scale.set(1/z,z,1/z);const a=q.tour||0;K.rac.rotation.set((q.atk||0)*.18,a,Math.sin(q.t*1.3)*.03);K.rac.position.set(-K.cx*Math.cos(a),0,K.cx*Math.sin(a));return}const b=K.b,eul=(o,x=0,y=0,z=0)=>b[o].rotation.set(x,y,z),t=q.t,w=q.marche||0,ph=q.ph||0,s=Math.sin(ph),c=Math.cos(ph),r=Math.sin(t*2.1),ac=q.accroupi||0,ad=K.ad*(1-ac*.6),cr=q.course||0;
  b.bassin.position.set(K.p0.x+w*.012*s,K.p0.y+w*(Math.abs(c)*.022-.012)+r*.003*(1-w)-ac*.06,K.p0.z);
  eul('bassin',ac*.10+w*(.03+cr*.12),w*.10*s,w*.03*s);eul('dos',w*.05+r*.012,-w*.08*s,0);
  for(const[d,sg]of[['G',-1],['D',1]]){const u=ph+(sg>0?0:Math.PI),f=Math.sin(u),lv=Math.max(0,Math.cos(u)),A=w*(.46+cr*.22);eul('cuisse'+d,-A*f-ac*.55,0,-sg*ad);eul('tibia'+d,w*(.12+(.72+cr*.4)*lv)+ac*.95,0,-sg*ad*.25);eul('pied'+d,w*(.38*f-.25*lv)-ac*.40,0,sg*ad*1.05)}
  let tx=0,ty=-w*.10*s,hx=-w*.02+r*.02,hy=w*.05*s+Math.sin(t*.9)*.12*(1-w);const bras={G:[w*.32*s,0,-.05+r*.02,0,0],D:[-w*.32*s,0,.05-r*.02,0,0]};
  if(q.att){const k=q.att.k,arm=S(k/.38),fr=S((k-.38)/.16),rt=S((k-.72)/.28),v=(a,h)=>mel(mel(mel(0,a,arm),h,fr),0,rt);for(const[d,sg]of[['G',-1],['D',1]]){if(q.att.cote!=='X'&&q.att.cote!==d)continue;const o=bras[d];o[0]+=v(-1.75,-.55);o[1]+=v(0,-sg*.45);o[2]+=v(sg*.35,-sg*.15);o[3]+=v(-.30,-.15);o[4]+=v(1.0,1.65)}const sg=q.att.cote==='D'?1:q.att.cote==='G'?-1:0;ty+=v(-sg*.45,sg*.65);tx+=v(-.16,.28);hy-=ty*.55;hx-=tx*.5}
  if(q.salut){const k=S(q.salut);for(const[d,sg]of[['G',-1],['D',1]]){bras[d][0]-=1.35*k;bras[d][2]+=sg*.55*k;bras[d][3]-=.25*k;bras[d][4]+=1.25*k}hx-=.18*k;tx-=.10*k}
  /* grappin. corde{g,ph} : pendu à la corde, une main après l'autre ; lasso : le bras droit fait tourner la corde au-dessus de la tête ; elan : jambes en avant (balancier, rappel) */
  let hx2=0;
  if(q.corde&&q.corde.g>0){const g=q.corde.g,u=q.corde.ph||0,el=q.elan||0;for(const[d,sg]of[['G',-1],['D',1]]){const m=Math.sin(u+(sg>0?0:Math.PI)),o=bras[d],c=[-2.95-.55*m,sg*.10,-sg*.15,.10-.9*Math.max(0,-m),0];for(let i=0;i<5;i++)o[i]=mel(o[i],c[i],g);
     const z=Math.sin(u+(sg>0?Math.PI:0)),cu=mel(-.62-.50*z,-1.05-sg*.18,el),ti=mel(1.0+.45*z,.55+sg*.2,el);b['cuisse'+d].rotation.x=mel(b['cuisse'+d].rotation.x,cu,g);b['tibia'+d].rotation.x=mel(b['tibia'+d].rotation.x,ti,g)}
    tx=mel(tx,.06,g);ty=mel(ty,Math.sin(u)*.16,g);hx2=-.42*g}
  if(q.lasso){const g=q.lasso.g,a=q.lasso.a,o=bras.D,c=[-3.0+.28*Math.sin(a),.2*Math.cos(a),.05+.25*Math.cos(a),0,0];for(let i=0;i<5;i++)o[i]=mel(o[i],c[i],g);ty+=.14*Math.sin(a)*g;hx2-=.30*g}
  for(const d of['G','D']){const o=bras[d];eul('bras'+d,o[0],o[1],o[2]);eul('avant'+d,o[3],0,0);eul('main'+d,o[4],0,0)}
  eul('torse',tx,ty,0);
  /* la tête : elle regarde autour, s'arrête, repart ; elle hoche quand il parle */
  const al=(n,g)=>{const v=Math.sin(n*127.1+g*311.7)*43758.5453;return v-Math.floor(v)},vg=(g,d)=>{const p=t/d+g*.37,n=Math.floor(p),k=S((p-n)/.28);return mel(al(n-1,g),al(n,g),k)*2-1},lib=(1-w*.55)*(q.att||q.corde||q.lasso?.25:1),pa=q.parle||0;
  hx+=hx2;hy+=vg(1,1.9)*.34*lib;hx+=vg(2,2.3)*.13*lib+pa*Math.sin(t*7.3)*.07;const hz=vg(3,2.7)*.06*lib+pa*Math.sin(t*3.9)*.06;eul('machoire');eul('tete',hx,hy,hz+(K.pli?K.pli.R:0));
  /* la bouche : fermée au repos ; elle s'ouvre quand il parle, rit, attaque ou court */
  if(K.pli&&K.pli.B){const sy=Math.pow(.5+.5*Math.sin(t*15+Math.sin(t*4.7)*2.2),.8)*(.55+.45*Math.sin(t*6.1+1)*Math.sin(t*2.3));let ou=.04+.04*Math.sin(t*1.7)*Math.sin(t*.6);ou=Math.max(ou,pa*(.10+.85*Math.max(0,sy)));if(q.salut)ou=Math.max(ou,q.salut*(1-pa*.75)*(.78+.2*Math.sin(t*9)));if(q.att){const k=q.att.k;ou=Math.max(ou,.95*S((k-.2)/.2)*(1-S((k-.7)/.25)))}ou=Math.max(ou,cr*(.30+.12*Math.sin(t*8)));if(q.bouche!==undefined)ou=q.bouche;ou=K.pli.O+(1-K.pli.O)*Math.min(1,ou);K.pli.B.value=.97*(1-Math.min(1,ou));
   const n=Math.floor(t/2.6),u=t-n*2.6-al(n,7)*1.4,cli=v=>v>0&&v<.24?Math.sin(v/.24*Math.PI):0;K.pli.C.value=q.dort?1:Math.min(1,1.25*Math.max(cli(u),al(n,8)>.65?cli(u-.32):0))}
  const v=q.vent===undefined?w*.5:q.vent;
  /* la cape : une vague descend le long du tissu, plus ample quand il marche ou qu'il y a du vent ; les plis fins sont dans le shader */
  const cv=Math.min(1.3,.35+v),ca=t*(3+1.6*Math.min(1,v)),cs=Math.sin(t*1.3)*.5+Math.sin(t*2.17+1)*.3;
  eul('cape1',.10+.16*cv+Math.sin(ca)*(.05+.05*cv),cs*.05,Math.sin(ca*.5)*.05*cv+w*.05*s);eul('cape2',.06+.20*cv+Math.sin(ca-1.1)*(.09+.11*cv),cs*.10,Math.sin(ca*.5-.6)*.09*cv+w*.06*s);eul('cape3',.04+.18*cv+Math.sin(ca-2.2)*(.14+.18*cv),Math.sin(t*1.7-.8)*.12,Math.sin(ca*.5-1.2)*.13*cv);
  if(K.pli){K.pli.T.value=t;K.pli.V.value=.6+.7*cv}
  eul('queue1',0,Math.sin(t*2.6)*.14,0);eul('queue2',0,Math.sin(t*2.6-.7)*.20,Math.sin(t*2)*.05);eul('queue3',Math.sin(t*2.2)*.08,Math.sin(t*2.6-1.4)*.26,0);
  if(K.ailes){const f=Math.sin(t*(q.salut?7:3.2))*(.16+.22*(q.salut||0)+.12*v);eul('ailG',0,-.22+f,f*.25);eul('ailD',0,.22-f,-f*.25)}
  const a=q.tour||0;if(q.roule||q.salto){const y0=q.pivot===undefined?.5:q.pivot;K.rac.quaternion.setFromAxisAngle(ZZ,q.roule||0).multiply(QT.setFromAxisAngle(YY,a)).multiply(QT.setFromAxisAngle(XX,q.salto||0));VT.set(K.cx,y0,K.cz-.12).applyQuaternion(K.rac.quaternion);K.rac.position.set(-VT.x,y0-VT.y,-VT.z)}
  else{K.rac.rotation.set(0,a,0);K.rac.position.set(-K.cx*Math.cos(a)-(K.cz-.12)*Math.sin(a),0,K.cx*Math.sin(a)-(K.cz-.12)*Math.cos(a))}}
 const XX=new T.Vector3(1,0,0),YY=new T.Vector3(0,1,0),ZZ=new T.Vector3(0,0,1),QT=new T.Quaternion(),VT=new T.Vector3();
 /* où est la main à l'image (-1..1), pour y accrocher la corde */
 function main(f,d){const K=cache[f];if(!K||!K.b)return null;K.rac.updateMatrixWorld(true);K.b['main'+d].getWorldPosition(VT).project(cam);return[VT.x,VT.y]}
 const PIED=.5-.58/V;
 function eclairer(l){cle.color.setHex(l.c);cle.intensity=l.i;contre.color.setHex(l.k);contre.intensity=l.j;sc.environmentIntensity=l.e}
 return{V,PIED,scene:sc,cam,main,charger,monstre,liberer,pret:f=>!!cache[f],eclairer,
  preparer(f,q){const K=cache[f];if(!K)return false;for(const g in cache)cache[g].rac.visible=g===String(f);pose(K,q);return true},
  async chauffer(f){const K=cache[f];if(!K)return;K.rac.visible=true;try{await r.compileAsync(sc,cam)}catch(e){}}}}
/* La Saga : Kitsune dans son propre canevas transparent */
export async function scene3d(taille=900){
 const r=new T.WebGLRenderer({antialias:true,alpha:true,powerPreference:'high-performance'});r.setPixelRatio(1);r.setSize(taille,taille,false);r.setClearColor(0,0);r.toneMapping=T.NeutralToneMapping;const A=atelier(r);
 return{toile:r.domElement,V:A.V,pied:1-A.PIED,charger:A.charger,monstre:A.monstre,liberer:A.liberer,pret:A.pret,taille(n){r.setSize(n,n,false)},
  async chauffer(f){await A.chauffer(f);A.preparer(f,{t:0});r.render(A.scene,A.cam)},
  rendre(f,q,l){if(!A.preparer(f,q))return false;if(l)A.eclairer(l);r.render(A.scene,A.cam);return true}}}
