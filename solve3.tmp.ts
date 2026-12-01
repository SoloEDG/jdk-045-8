import * as P from './src/features/optics/model/physics'
const hidden = P.hiddenIntervals()
console.log('hidden', hidden)
const best:any[]=[]
let pass={clarity:0,corner:0,margin:0,blue:0,segs:0,sep:0,paper:0,all:0}
for(let A=0.22;A<=0.50;A+=0.02)for(let b=95;b<=150;b+=5)for(let ox=-24;ox<=24;ox+=8)for(let oy=-24;oy<=24;oy+=8)for(let tilt=-12;tilt<=12;tilt+=3){
 const plate={aperture:+A.toFixed(2),distance:b,offsetX:ox,offsetY:oy,tilt}
 const base={plate,shutter:{open:0,span:1,fillDelay:0,fillDuration:0,fillStrength:0}}
 const n0=P.measureLabel(P.SCENE.labels[0],base), f0=P.measureLabel(P.SCENE.labels[1],base)
 if(!(n0.clarity>=1.55&&f0.clarity>=1.2))continue; pass.clarity++
 if(!(n0.corner==='right-bottom'&&f0.corner==='left-top'))continue; pass.corner++
 if(!(n0.margin>=2&&f0.margin>=2))continue; pass.margin++
 for(const g of hidden){ if(g.length<10)continue
  for(const before of [12,20,28,36])for(const after of [12,20,28,36]){
   const open=g.start-before,span=before+g.length+after
   for(const fillStrength of [0,0.3,0.7,1.1,1.5])for(const fillDelay of [0,0.7,1.4,2.1])for(const fillDuration of [0.15,0.45,0.8]){
    const shutter={open,span,fillDelay,fillDuration,fillStrength}
    const cfg={plate,shutter}
    const so=P.shutterSegments(shutter)
    if(!(so.visible.length===2&&so.innerGap))continue; pass.segs++
    const n=P.measureLabel(P.SCENE.labels[0],cfg), f=P.measureLabel(P.SCENE.labels[1],cfg)
    if(!(n.plaqueDensity>=0.6&&f.plaqueDensity>=0.45))continue; pass.blue++
    const tr=P.measureTrail(cfg)
    const gapW=so.hidden[0].angle
    if(!(gapW>=6))continue
    if(!(tr.minSeparation>=0.05))continue; pass.sep++
    if(!(tr.onPaperFraction>=0.55))continue; pass.paper++
    pass.all++
    best.push({plate,shutter,score:n.clarity+f.clarity+n.plaqueDensity+f.plaqueDensity+tr.minSeparation*6+Math.min(2,gapW/18)+tr.focusRatio, n,f,tr,so})
   }
  }
 }
}
console.log(pass)
best.sort((a,b)=>b.score-a.score)
for(const r of best.slice(0,10)) console.log(JSON.stringify(r.plate),JSON.stringify(r.shutter),'|s',r.score.toFixed(2),'n',r.n.clarity.toFixed(2),r.n.plaqueDensity.toFixed(2),r.n.margin.toFixed(0),`(${r.n.point.u.toFixed(0)},${r.n.point.v.toFixed(0)})`,'f',r.f.clarity.toFixed(2),r.f.plaqueDensity.toFixed(2),r.f.margin.toFixed(0),`(${r.f.point.u.toFixed(0)},${r.f.point.v.toFixed(0)})`,'|',r.so.segments.map((s:any)=>(s.visible?'V':'H')+s.angle.toFixed(0)).join(' '),'sep',r.tr.minSeparation.toFixed(2),'foc',r.tr.focusRatio.toFixed(2),'pap',r.tr.onPaperFraction.toFixed(2))
