import * as P from './src/features/optics/model/physics'
const hidden=P.hiddenIntervals()
const results:any[]=[]
let pass={base:0,g0:0,ev:0,all:0}
for(let A=0.18;A<=0.46;A+=0.02)for(let b=100;b<=150;b+=5)for(let ox=-30;ox<=30;ox+=10)for(let oy=-30;oy<=30;oy+=10)for(let tilt=-10;tilt<=10;tilt+=4){
 const plate={aperture:+A.toFixed(2),distance:b,offsetX:ox,offsetY:oy,tilt}
 const pre=P.evaluate({plate,shutter:{open:hidden[0].start-18,span:36+hidden[0].length,fillDelay:0.75,fillDuration:0.35,fillStrength:0.55}})
 if(!(pre.near.clarity>=1.45&&pre.far.clarity>=1.25))continue; pass.base++
 // near must be anchored bottom-right, far top-left
 if(!(pre.near.corner==='right-bottom'&&pre.far.corner==='left-top'))continue; pass.g0++
 if(pre.near.fieldMargin<0||pre.far.fieldMargin<0)continue
 if(pre.near.margin<1.5||pre.far.margin<1.5)continue
 for(const pad of [14,20,26,32]){
  const open=hidden[0].start-pad, span=2*pad+hidden[0].length
  for(const fillDelay of [0.2,0.5,0.8,1.2])for(const fillDuration of [0.15,0.35,0.6])for(const fillStrength of [0.2,0.4,0.6,0.8,1.0]){
   const shutter={open,span,fillDelay,fillDuration,fillStrength}
   const ev=P.evaluate({plate,shutter})
   if(!ev.segments.innerGap)continue
   const fails=ev.checks.filter(c=>!c.ok).map(c=>c.id)
   if(fails.length<=1){ pass.ev++; if(!fails.length){pass.all++; results.push({plate,shutter,score:ev.near.clarity+ev.far.clarity+ev.near.plaqueDensity+ev.far.plaqueDensity+ev.trail.minSeparation*4+ev.trail.focusRatio,ev})}
     else if(fails.length===1&&results.length<0){ /*skip*/ }
   }
   if(fails.length===1) console.log('ONE',JSON.stringify(plate),JSON.stringify(shutter),fails,ev.checks.filter(c=>!c.ok).map(c=>`${c.id}=${c.value.toFixed(2)}/${c.target}`).join(';'))
  }
 }
}
console.log('pass',pass)
results.sort((a,b)=>b.score-a.score)
for(const r of results.slice(0,6)){const e=r.ev;console.log(JSON.stringify(r.plate),JSON.stringify(r.shutter),'n',e.near.clarity.toFixed(2),e.near.plaqueDensity.toFixed(2),`(${e.near.point.u.toFixed(0)},${e.near.point.v.toFixed(0)})`,'f',e.far.clarity.toFixed(2),e.far.plaqueDensity.toFixed(2),`(${e.far.point.u.toFixed(0)},${e.far.point.v.toFixed(0)})`,'seg',e.segments.segments.map((s:any)=>(s.visible?'V':'H')+s.angle.toFixed(0)).join(' '),'sep',e.trail.minSeparation.toFixed(2),'foc',e.trail.focusRatio.toFixed(2),'field',e.fieldKept.toFixed(2))}
