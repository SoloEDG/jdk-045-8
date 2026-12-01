import * as P from './src/features/optics/model/physics'
const hidden=P.hiddenIntervals()
console.log('hidden',hidden)
let best:any[]=[]; const stage={base:0,shape:0,seg:0,all:0}
for(let A=0.22;A<=0.52;A+=0.02)for(let b=100;b<=150;b+=5)for(let ox=-30;ox<=30;ox+=10)for(let oy=-30;oy<=30;oy+=10)for(let tilt=-12;tilt<=12;tilt+=4){
 const plate={aperture:+A.toFixed(2),distance:b,offsetX:ox,offsetY:oy,tilt}
 const probe=P.measureLabel(P.SCENE.labels[0],{plate,shutter:{open:0,span:1,fillDelay:0,fillDuration:0,fillStrength:0}})
 const probeF=P.measureLabel(P.SCENE.labels[1],{plate,shutter:{open:0,span:1,fillDelay:0,fillDuration:0,fillStrength:0}})
 if(probe.clarity<1.55||probeF.clarity<1.3)continue; stage.base++
 if(probe.corner!=='right-bottom'||probeF.corner!=='left-top')continue
 if(probe.margin<1.5||probeF.margin<1.5)continue; stage.shape++
 for(const g of hidden){
  for(const pad of [12,18,24,30])for(const extra of [0,10,20]){
   const open=g.start-pad,span=2*pad+g.length+extra
   for(const fillStrength of [0.2,0.5,0.8])for(const fillDelay of [0.3,0.8])for(const fillDuration of [0.2,0.5]){
    const shutter={open,span,fillDelay,fillDuration,fillStrength}
    const ev=P.evaluate({plate,shutter})
    if(!ev.segments.innerGap)continue; stage.seg++
    const fails=ev.checks.filter(c=>!c.ok)
    if(fails.length===0){stage.all++;best.push({plate,shutter,score:ev.near.clarity+ev.far.clarity+ev.near.plaqueDensity+ev.far.plaqueDensity+ev.trail.minSeparation+ev.trail.focusRatio})}
   }
  }
 }
}
console.log(stage)
best.sort((a,b)=>b.score-a.score)
for(const r of best.slice(0,10)) console.log(JSON.stringify(r))
