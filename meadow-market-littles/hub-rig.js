/* Two-layer 2D character skin: approved eight-pose Jade leg motion, tan cloth
   material, and each twin's detailed painted upper body. No mesh clipping or
   mirrored half-strides; original art files remain unchanged. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.meadowHubRig=api;})(typeof window==='undefined'?globalThis:window,function(){
 'use strict';
 function pose(direction,phase,moving=true){if(!Number.isInteger(direction)||direction<0||direction>7||!Number.isFinite(phase))return null;return {direction,index:moving?Math.floor(((phase%1+1)%1)*8)%8:2};}
 function tanMaterial(pixels){if(!pixels||pixels.length%4)throw Error('Invalid cloth pixels');let changed=0;for(let i=0;i<pixels.length;i+=4){if(pixels[i+3]>12){const light=.299*pixels[i]+.587*pixels[i+1]+.114*pixels[i+2];pixels[i]=Math.min(255,light*1.29);pixels[i+1]=Math.min(255,light*.99);pixels[i+2]=Math.min(255,light*.64);changed++;}}return changed;}
 function upperFrame(f,width,direction,index){if(!f||!Number.isSafeInteger(width)||width<8||!pose(direction,index/8)||!Number.isInteger(index)||index<0||index>7)return null;if(direction!==0&&direction!==4)return {...f};const sx=Math.round(index*width/8),sw=Math.round((index+1)*width/8)-sx;return {...f,sx,sw,flip:false};}
 function draw(ctx,upper,f,legs,lf,direction,index){if(!upper||!legs||!f||!lf)return false;const source=upperFrame(f,upper.width,direction,index);if(!source)return false;const ratio=1/f.scale,top=Math.max(0,lf.footY-34),height=lf.sh-top;
  ctx.drawImage(legs,lf.sx,lf.sy+top,lf.sw,height,f.originX-lf.originX*ratio,f.footY-(lf.footY-top)*ratio,lf.sw*ratio,height*ratio);
  ctx.save();if(source.flip){ctx.translate(f.originX*2,0);ctx.scale(-1,1);}const body=f.sh*150/198;ctx.drawImage(upper,source.sx,source.sy,source.sw,body,0,0,f.sw,body);ctx.restore();return true;
 }
 return {pose,tanMaterial,upperFrame,draw,materialVersion:2};
});
