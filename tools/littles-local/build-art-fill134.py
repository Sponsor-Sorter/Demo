from PIL import Image,ImageFilter
import numpy as np,json,os,hashlib,time
from collections import deque,Counter
import base64
# Engineering masks only; original line/preview/thumb artwork and draft revisions are preserved.
# Requires Pillow and NumPy. Pass a reviewed art catalogue JSON and a separate output directory.
import argparse
from pathlib import Path
parser=argparse.ArgumentParser()
parser.add_argument('--catalogue',required=True)
parser.add_argument('--output',required=True)
args=parser.parse_args()
ROOT=str(Path(__file__).resolve().parents[2]/'meadow-market-littles/assets/generated')
OUT=args.output
os.makedirs(OUT,exist_ok=True)
catalogue=json.load(open(args.catalogue))
rows=[];sheets={}
for scene in catalogue:
 if scene.get('drawingOnly'):continue
 name=scene['id'];folder='art-scenes' if scene.get('detailed') else 'art-simple';p=f'{ROOT}/{folder}/{name}'
 data=json.load(open(p+'.json'));palette=np.array(data['palette'],dtype=np.int32)
 line=Image.open(p+'-line.webp').convert('RGB').resize((512,512),Image.Resampling.LANCZOS)
 preview=np.array(Image.open(p+'-preview.webp').convert('RGB').resize((512,512),Image.Resampling.LANCZOS)).astype(np.int32)
 wall=np.array(Image.fromarray(((np.min(np.array(line),axis=2)<170)*255).astype('uint8')).filter(ImageFilter.MaxFilter(3)))>0
 core=np.array(Image.fromarray(((~wall)*255).astype('uint8')).filter(ImageFilter.MinFilter(13)))>0
 # Pillow extends edge pixels during erosion; the canvas edge is a real boundary.
 core[:8,:]=False;core[-8:,:]=False;core[:,:8]=False;core[:,-8:]=False
 labels=np.zeros((512,512),dtype=np.int32);areas=[];n=0
 for y in range(512):
  for x in range(512):
   if wall[y,x] or labels[y,x]:continue
   n+=1;q=deque([(x,y)]);labels[y,x]=n;pixels=[]
   while q:
    xx,yy=q.popleft();pixels.append((xx,yy))
    for nx,ny in ((xx-1,yy),(xx+1,yy),(xx,yy-1),(xx,yy+1)):
     if 0<=nx<512 and 0<=ny<512 and not wall[ny,nx] and not labels[ny,nx]:labels[ny,nx]=n;q.append((nx,ny))
   xx=np.array([a[0] for a in pixels]);yy=np.array([a[1] for a in pixels]);nearest=np.argmin(np.sum((preview[yy,xx,None,:]-palette[None,:,:])**2,axis=2),axis=1)
   areas.append({'old':n,'pixels':pixels,'paint':Counter(nearest.tolist()).most_common(1)[0][0],'large':bool(core[yy,xx].any()),'x':float(xx.mean()),'y':float(yy.mean())})
 large=[a for a in areas if a['large']]
 if not large:raise ValueError('No reachable large area '+name)
 for i,a in enumerate(large,1):a['id']=i
 for a in areas:
  if a['large']:continue
  matches=[b for b in large if b['paint']==a['paint']]
  target=min(matches or large,key=lambda b:((0 if matches else float(np.sum((palette[a['paint']]-palette[b['paint']])**2)))*1000000+(a['x']-b['x'])**2+(a['y']-b['y'])**2))
  a['id']=target['id']
 mapped=np.zeros_like(labels,dtype=np.uint16)
 for a in areas:
  for x,y in a['pixels']:mapped[y,x]=a['id']
 regions=[]
 for a in large:
  y,x=a['pixels'][0][1],a['pixels'][0][0]
  regions.append({'id':a['id'],'x':x,'y':y,'radius':1,'paint':a['paint'],'area':int(np.count_nonzero(mapped==a['id']))})
 result={**data,'packedMask':True,'regions':regions,'fillGeometry':134}
 dest=OUT;os.makedirs(dest,exist_ok=True)
 rgb=np.zeros((512,512,3),dtype=np.uint8);rgb[:,:,0]=mapped%256;rgb[:,:,1]=mapped//256
 Image.fromarray(rgb).save(f'{dest}/{name}-mask.png',optimize=True)
 json.dump(result,open(f'{dest}/{name}.json','w'),separators=(',',':'))
 sheets[name]={'data':result,'mask':'data:image/png;base64,'+base64.b64encode(open(f'{dest}/{name}-mask.png','rb').read()).decode('ascii')}
 rows.append({'id':name,'folder':folder,'oldRegions':len(data['regions']),'regions':len(regions),'inkComponents':len(areas),'groupedSmallComponents':len(areas)-len(large),'maskPixels':int(np.count_nonzero(mapped))})
 print(name,len(regions),flush=True)
json.dump(rows,open(OUT+'/manifest.json','w'),indent=2)
json.dump({'contract':'littles-art-fill-v134','sheets':dict(sorted(sheets.items()))},open(OUT+'/bundle.json','w',encoding='utf-8'),separators=(',',':'),ensure_ascii=False)
