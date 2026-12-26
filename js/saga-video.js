/* SimulHeures — La Saga : l'épisode en fichier .mp4, fabriqué sur le téléphone (24/12/2026)
   WebCodecs encode image par image : la vidéo est fluide même si le téléphone est lent. Assemblage : js/mp4-muxer.js (licence MIT). */
import{Muxer,ArrayBufferTarget}from'./mp4-muxer.js';
const SR=44100;
export async function enregistrer({canvas,largeur,hauteur,duree,image,son,avance,arret}){
 if(!window.VideoEncoder)throw Error('VideoEncoder absent');
 let V=null;for(const[co,m]of[['avc1.640028','avc'],['avc1.4d0028','avc'],['avc1.42e028','avc'],['hvc1.1.6.L120.90','hevc'],['vp09.00.40.08','vp9']]){const c={codec:co,width:largeur,height:hauteur,bitrate:5.5e6,framerate:30,...(m==='avc'?{avc:{format:'avc'}}:m==='hevc'?{hevc:{format:'hevc'}}:{})};try{if((await VideoEncoder.isConfigSupported(c)).supported){V=[c,m];break}}catch(e){}}
 if(!V)throw Error('aucun format vidéo');
 let A=null;if(window.AudioEncoder)for(const[co,m,sr]of[['mp4a.40.2','aac',SR],['mp4a.40.2','aac',48000],['opus','opus',48000]]){const c={codec:co,sampleRate:sr,numberOfChannels:2,bitrate:128e3};try{if((await AudioEncoder.isConfigSupported(c)).supported){A=[c,m];break}}catch(e){}}
 canvas.width=largeur;canvas.height=hauteur;
 const mux=new Muxer({target:new ArrayBufferTarget(),video:{codec:V[1],width:largeur,height:hauteur},...(A?{audio:{codec:A[1],sampleRate:A[0].sampleRate,numberOfChannels:2}}:{}),fastStart:'in-memory',firstTimestampBehavior:'offset'});
 let err=null;const ve=new VideoEncoder({output:(k,m)=>mux.addVideoChunk(k,m),error:e=>err=e});ve.configure(V[0]);
 if(A){const sr=A[0].sampleRate,c=new OfflineAudioContext(2,Math.ceil(sr*duree),sr),k=c.createDynamicsCompressor(),g=c.createGain();g.gain.value=.7;g.connect(k).connect(c.destination);son(c,g);const b=await c.startRendering(),ae=new AudioEncoder({output:(x,m)=>mux.addAudioChunk(x,m),error:e=>err=e});ae.configure(A[0]);const L=b.getChannelData(0),R=b.getChannelData(1),n=4096;
  for(let i=0;i<L.length&&!err;i+=n){const l=Math.min(n,L.length-i),d=new Float32Array(l*2);d.set(L.subarray(i,i+l));d.set(R.subarray(i,i+l),l);const a=new AudioData({format:'f32-planar',sampleRate:sr,numberOfFrames:l,numberOfChannels:2,timestamp:Math.round(i/sr*1e6),data:d});ae.encode(a);a.close();if(ae.encodeQueueSize>40)await new Promise(r=>setTimeout(r,4))}await ae.flush();ae.close()}
 const N=Math.floor(duree*30);for(let i=0;i<N;i++){if(err)throw err;if(arret()){ve.close();return null}image(i/30);const f=new VideoFrame(canvas,{timestamp:Math.round(i/30*1e6),duration:33333});ve.encode(f,{keyFrame:i%60===0});f.close();if(i%6===0){avance(i/N);await new Promise(r=>setTimeout(r,0))}while(ve.encodeQueueSize>3)await new Promise(r=>setTimeout(r,3))}
 await ve.flush();ve.close();if(err)throw err;mux.finalize();avance(1);return{blob:new Blob([mux.target.buffer],{type:'video/mp4'}),son:!!A}}
