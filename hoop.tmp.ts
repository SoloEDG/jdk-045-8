import { hoopPoint, SCENE, markerHidden } from './src/features/optics/model/physics'
// search hoop geometry: one hidden run, ring on paper
const stone = SCENE.objects[0]
function run(ctx:any){ return 0 }
let out:any[]=[]
const H={centre:[0,0,0],radius:0,tilt:0}
for(const rad of [60,70,80,90,100,110,120])
for(const tilt of [20,30,40,50,60,70])
for(let cx=stone.centre[0]-90;cx<=stone.centre[0]+90;cx+=15)
for(let cy=stone.centre[1]-90;cy<=stone.centre[1]+90;cy+=15)
for(let cz=220;cz<=320;cz+=20){
 const hoop={centre:[cx,cy,cz] as [number,number,number],radius:rad,tilt,bead:2.6,radiance:9}
 const grid:boolean[]=[]
 for(let i=0;i<720;i++){ grid.push(markerHiddenWithHoop(i*2*Math.PI/720, hoop)) }
 // count runs
 const n=720; let runs=[] as any[]; let start=-1
 for(let i=0;i<2*n;i++){ const v=grid[i%n]; if(v&&start<0)start=i; if(!v&&start>=0){ if(i-start<=n)runs.push({start:start%n,length:i-start}); start=-1 } if(i>=n&&start>=n)break }
 const uniq=runs.filter((r:any,i:number)=>i===0||r.start!==runs[i-1].start)
 if(uniq.length!==1)continue
 const len=uniq[0].length*360/n
 if(len<12||len>85)continue
 // ring extent on paper at reference plate
 out.push({hoop,len})
}
console.log('out',out.length)
console.log(out.slice(0,6))
function markerHiddenWithHoop(theta:number, hoop:any){
 const psi=hoop.tilt*Math.PI/180
 const [cx,cy,cz]=hoop.centre
 const half=(hoop.bead/2)/hoop.radius
 for(const dt of [-half,0,half]){
   const th=theta+dt
   const S=[cx+hoop.radius*Math.cos(th), cy+hoop.radius*Math.cos(psi)*Math.sin(th), cz+hoop.radius*Math.sin(psi)*Math.sin(th)]
   const C=stone.centre, R=stone.radii
   const [dx,dy,dz]=S; const [ox,oy,oz]=C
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
