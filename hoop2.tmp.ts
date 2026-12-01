import { SCENE, project, blurAt, PAPER_WIDTH, PAPER_HEIGHT, hoopPoint } from './src/features/optics/model/physics'
const stone = SCENE.objects[0]
function hidden(theta:number, hoop:any){
 const psi=hoop.tilt*Math.PI/180, [cx,cy,cz]=hoop.centre, half=(hoop.bead/2)/hoop.radius
 for(const dt of [-half,0,half]){
  const th=theta+dt
  const S=[cx+hoop.radius*Math.cos(th),cy+hoop.radius*Math.cos(psi)*Math.sin(th),cz+hoop.radius*Math.sin(psi)*Math.sin(th)]
  const R=stone.radii, C=stone.centre
  const [dx,dy,dz]=S, [ox,oy,oz]=C
  const a=(dx/R[0])**2+(dy/R[1])**2+(dz/R[2])**2
  const b=-2*(ox*dx/R[0]**2+oy*dy/R[1]**2+oz*dz/R[2]**2)
  const c=(ox/R[0])**2+(oy/R[1])**2+(oz/R[2])**2-1
  const disc=b*b-4*a*c
  if(disc<=0)continue
  const t=(-b-Math.sqrt(disc))/(2*a)
  if(t>0&&t<1)return true
 }
 return false
}
const plate={aperture:0.30,distance:118,offsetX:6,offsetY:-4,tilt:5}
const cands:any[]=[]
for(const rad of [55,60,65,70,75,80,85,90,100,110])
for(const tilt of [15,20,25,30,35,40,45,50])
for(let cx=stone.centre[0]-90;cx<=stone.centre[0]+90;cx+=10)
for(let cy=stone.centre[1]-90;cy<=stone.centre[1]+90;cy+=10)
for(let cz=215;cz<=320;cz+=10){
 const hoop={centre:[cx,cy,cz] as [number,number,number],radius:rad,tilt,bead:2.6,radiance:0}
 // hidden run
 let runs:any[]=[]; let start=-1
 const mask:boolean[]=[]
 for(let i=0;i<720;i++)mask.push(hidden(i*2*Math.PI/720,hoop))
 for(let i=0;i<2*720;i++){const v=mask[i%720];if(v&&start<0)start=i;if(!v&&start>=0){if(i-start<=720)runs.push({start:start%720,length:i-start});start=-1}if(i>=720&&start>=720)break}
 const uniq=runs.filter((r,i)=>i===0||(r.start!==runs[i-1].start&&(runs[i-1].start+runs[i-1].length)%720!==r.start))
 if(uniq.length!==1)continue
 const len=uniq[0].length*360/720
 if(len<16||len>70)continue
 // ring on paper?
 let inPaper=0,total=0,minU=999,maxU=-999,minV=999,maxV=-999, minCl=99,maxCl=0
 for(let i=0;i<360;i++){
  const th=i*2*Math.PI/360
  const [X,Y,Z]=hoopPoint(th,hoop)
  const p=project(X,Y,Z,plate); if(!p)continue
  total++
  const half=Math.abs(hoop.bead*p.scale)/2
  if(p.u>-75+half&&p.u<75-half&&p.v>-100+half&&p.v<100-half)inPaper++
  minU=Math.min(minU,p.u);maxU=Math.max(maxU,p.u);minV=Math.min(minV,p.v);maxV=Math.max(maxV,p.v)
  const cl=Math.abs(hoop.bead*p.scale)/blurAt(Z,plate,p.cosIncidence).total
  minCl=Math.min(minCl,cl);maxCl=Math.max(maxCl,cl)
 }
 if(inPaper/total<0.92)continue
 if(maxU-minU<40||maxV-minV<40)continue
 if(minCl<1.2)continue
 cands.push({hoop,len,minU:Math.round(minU),maxU:Math.round(maxU),minV:Math.round(minV),maxV:Math.round(maxV),minCl,maxCl,inPaper})
}
console.log('cands',cands.length)
cands.sort((a,b)=>(Math.abs(a.len-34)-Math.abs(b.len-34))+(b.maxV-b.minV-(a.maxV-a.minV))*0.01)
for(const c of cands.slice(0,8))console.log(JSON.stringify(c))
