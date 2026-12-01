import * as P from './src/features/optics/model/physics'
const stone=P.SCENE.objects[0]
function hidden(theta:number,hoop:any){
 const psi=hoop.tilt*Math.PI/180,[cx,cy,cz]=hoop.centre, half=(hoop.bead/2)/hoop.radius
 for(const dt of [-half,0,half]){
  const th=theta+dt
  const S:[number,number,number]=[cx+hoop.radius*Math.cos(th),cy+hoop.radius*Math.cos(psi)*Math.sin(th),cz+hoop.radius*Math.sin(psi)*Math.sin(th)]
  const R=stone.radii,C=stone.centre
  const [dx,dy,dz]=S,[ox,oy,oz]=C
  const a=(dx/R[0])**2+(dy/R[1])**2+(dz/R[2])**2
  const b=-2*(ox*dx/R[0]**2+oy*dy/R[1]**2+oz*dz/R[2]**2)
  const c=(ox/R[0])**2+(oy/R[1])**2+(oz/R[2])**2-1
  const disc=b*b-4*a*c
  if(disc>0){const t=(-b-Math.sqrt(disc))/(2*a); if(t>0&&t<1)return true}
 }
 return false
}
const plate={aperture:0.44,distance:110,offsetX:0,offsetY:20,tilt:0}
const out:any[]=[]
for(const rad of [70,80,90,100,110,120])
for(const tilt of [45,50,55,60,65,70,75,80])
for(let cx=stone.centre[0]-100;cx<=stone.centre[0]+100;cx+=10)
for(let cy=stone.centre[1]-100;cy<=stone.centre[1]+100;cy+=10)
for(let cz=210;cz<=300;cz+=10){
 const hoop={centre:[cx,cy,cz] as [number,number,number],radius:rad,tilt,bead:3.2,radiance:12}
 // single run
 const mask:boolean[]=[]; for(let i=0;i<720;i++)mask.push(hidden(i*2*Math.PI/720,hoop))
 let runs:any[]=[];let s=-1
 for(let i=0;i<2*720;i++){const v=mask[i%720];if(v&&s<0)s=i;if(!v&&s>=0){if(i-s<=720)runs.push({start:s%720,len:i-s});s=-1}if(i>=720&&s>=720)break}
 const uniq=runs.filter((r,i)=>i===0||r.start!==runs[i-1].start)
 if(uniq.length!==1)continue
 const gapDeg=uniq[0].len*360/720
 if(gapDeg<20||gapDeg>70)continue
 // ring on paper + depth spread + clarity spread
 let onPaper=0,tot=0,zmin=999,zmax=-999,clMin=99,clMax=0
 for(let i=0;i<360;i++){
  const th=i*2*Math.PI/360
  const [X,Y,Z]=P.hoopPoint(th,hoop)
  const p=P.project(X,Y,Z,plate); if(!p)continue
  tot++
  const half=Math.abs(3.2*p.scale)/2
  if(p.u>-75+half&&p.u<75-half&&p.v>-100+half&&p.v<100-half)onPaper++
  zmin=Math.min(zmin,Z);zmax=Math.max(zmax,Z)
  const cl=Math.abs(3.2*p.scale)/P.blurAt(Z,plate,p.cosIncidence).total
  clMin=Math.min(clMin,cl);clMax=Math.max(clMax,cl)
 }
 if(onPaper/tot<0.95)continue
 if(zmax-zmin<120)continue
 if(clMax/clMin<1.25)continue
 out.push({rad,tilt,cx,cy,cz,gapDeg:Math.round(gapDeg),zSpread:Math.round(zmax-zmin),clRatio:+(clMax/clMin).toFixed(2),onPaper:+(onPaper/tot).toFixed(2)})
}
console.log('out',out.length)
out.sort((a,b)=>b.clRatio-a.clRatio)
for(const o of out.slice(0,10))console.log(JSON.stringify(o))
