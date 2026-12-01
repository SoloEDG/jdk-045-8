import * as P from './src/features/optics/model/physics'
const hidden = P.hiddenIntervals()
console.log('hidden', hidden)
const TH={nearClarity:1.5,farClarity:1.15,nearBlue:0.58,farBlue:0.42,margin:1.0,minSep:0.05,paper:0.8}
const results:any[]=[]
for(let A=0.22;A<=0.50;A+=0.01)for(let b=95;b<=150;b+=3)for(let ox=-30;ox<=30;ox+=6)for(let oy=-30;oy<=30;oy+=6)for(let tilt=-14;tilt<=14;tilt+=2){
 const plate={aperture:+A.toFixed(2),distance:b,offsetX:ox,offsetY:oy,tilt}
 const base={plate,shutter:{open:0,span:1,fillDelay:0,fillDuration:0,fillStrength:0}}
 const n=P.measureLabel(P.SCENE.labels[0],base), f=P.measureLabel(P.SCENE.labels[1],base)
 if(n.clarity<TH.nearClarity||f.clarity<TH.farClarity)continue
 if(n.corner!=='right-bottom'||f.corner!=='left-top')continue
 if(n.margin<TH.margin||f.margin<TH.margin)continue
 if(n.plaqueDensity<TH.nearBlue||f.plaqueDensity<TH.farBlue)continue
 for(const g of hidden){
  if(g.length<10||g.length>90)continue
  for(const before of [15,25,35,45,55])for(const after of [15,25,35,45,55]){
   const open=g.start-before, span=before+g.length+after
   if(span>300)continue
   for(const fillStrength of [0,0.25,0.6,1,1.5])for(const fillDelay of [0,0.8,1.6,2.4])for(const fillDuration of [0.2,0.5,0.9]){
    const cfg={plate,shutter:{open,span,fillDelay,fillDuration,fillStrength}}
    const so=P.shutterSegments(cfg.shutter)
    if(so.visible.length!==2||!so.innerGap)continue
    const tr=P.measureTrail(cfg)
    if(tr.minSeparation<TH.minSep)continue
    if(tr.onPaperFraction<TH.paper)continue
    const score=n.clarity+f.clarity+Math.min(1,n.plaqueDensity)+Math.min(1,f.plaqueDensity)+tr.minSeparation*5+tr.focusRatio*0.5
    results.push({plate,shutter:cfg.shutter,score,n,f,tr,so})
   }
  }
 }
}
console.log('hits',results.length)
results.sort((a,b)=>b.score-a.score)
for(const r of results.slice(0,10)) console.log(JSON.stringify(r.plate),JSON.stringify(r.shutter),'|score',r.score.toFixed(2),'|near',r.n.clarity.toFixed(2),r.n.plaqueDensity.toFixed(2),r.n.margin.toFixed(0),`(${r.n.point.u.toFixed(0)},${r.n.point.v.toFixed(0)})`,'|far',r.f.clarity.toFixed(2),r.f.plaqueDensity.toFixed(2),r.f.margin.toFixed(0),`(${r.f.point.u.toFixed(0)},${r.f.point.v.toFixed(0)})`,'|segs',r.so.segments.map((s:any)=>(s.visible?'V':'H')+s.angle.toFixed(0)).join(' '),'sep',r.tr.minSeparation.toFixed(2),'paper',r.tr.onPaperFraction.toFixed(2),'focus',r.tr.focusRatio.toFixed(2))
