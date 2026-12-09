'use strict';
window.art134QA={rows:[],done:false,error:null};
const picture=src=>new Promise((resolve,reject)=>{const image=new Image();image.onload=()=>resolve(image);image.onerror=()=>reject(Error('Image unavailable '+src));image.src=src;});
document.querySelector('#audit').onclick=async()=>{try{
 const core=window.meadowArtCore,N=core.size,bundle=await fetch('assets/generated/art-fill134/bundle.json?v=134').then(r=>r.json());if(bundle.contract!=='littles-art-fill-v134')throw Error('Wrong geometry bundle');
 for(const scene of window.meadowArtScenes.filter(s=>!s.drawingOnly)){
  const root='assets/generated/'+(scene.detailed?'art-scenes':'art-simple')+'/'+scene.id,[data,maskImage,line]=await Promise.all([Promise.resolve(bundle.sheets[scene.id].data),picture(bundle.sheets[scene.id].mask),picture(root+'-line.webp')]);
  const work=document.createElement('canvas');work.width=work.height=N;const c=work.getContext('2d',{willReadFrequently:true});c.drawImage(maskImage,0,0,N,N);const bytes=c.getImageData(0,0,N,N).data,mask=scene.packedMask?Uint16Array.from({length:N*N},(_,i)=>bytes[i*4]+bytes[i*4+1]*256):Uint16Array.from({length:N*N},(_,i)=>bytes[i*4]);
  const coverage=core.fillCoverage(mask),anchors=core.labelAnchors(mask),paint=new Uint8ClampedArray(N*N*4),run={mask,coverage,paint,mode:'matchpainting',tool:'bucket',data,color:0};if(!coverage)throw Error('No playable regions '+scene.id);
  for(const region of data.regions){const at=anchors[region.id];if(!at||mask[at.y*N+at.x]!==region.id||at.radius<4)throw Error('Missing reachable number guide '+scene.id+'/'+region.id);run.color=region.paint;core.stamp(run,at.x,at.y);}
  let empty=0,crossed=0,originalEmpty=0;for(let i=0;i<mask.length;i++){if(!mask[i])originalEmpty++;if(!paint[i*4+3])empty++;if(mask[i]){const expected=data.palette[data.regions[mask[i]-1].paint];if(expected.some((v,k)=>paint[i*4+k]!==v))crossed++;}}
  if(empty||crossed)throw Error('Incomplete or crossing fill '+scene.id);const figure=document.createElement('figure'),canvas=document.createElement('canvas');canvas.width=canvas.height=N;const ctx=canvas.getContext('2d');ctx.putImageData(new ImageData(paint,N,N),0,0);ctx.globalCompositeOperation='multiply';ctx.drawImage(line,0,0,N,N);ctx.globalCompositeOperation='source-over';figure.append(canvas);const caption=document.createElement('figcaption');caption.textContent=scene.title+' · '+data.regions.length+' areas';figure.append(caption);document.querySelector('#sheets').append(figure);
  art134QA.rows.push({id:scene.id,regions:data.regions.length,originalUnpaintedMaskPixels:originalEmpty,unpaintedAfterFill:empty,otherValidAreaPixelsChanged:crossed,numbersPreviouslyHidden:data.regions.filter(r=>r.radius<4).length,numbersNowVisible:Object.values(anchors).filter(r=>r.radius>=4).length});document.querySelector('#status').textContent=art134QA.rows.length+' of47 sheets checked';await new Promise(requestAnimationFrame);
 }
 art134QA.done=true;
}catch(e){art134QA.error=e.message;document.querySelector('#status').textContent=e.message;}};
