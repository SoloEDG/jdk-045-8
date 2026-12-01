import * as P from './src/features/optics/model/physics'
const hidden=P.hiddenIntervals()
console.log('hidden',hidden)
const cands:any[]=[]
for(const A of [0.26,0.32,0.36,0.42,0.48])for(const b of [108,118,128,140])for(const ox of [-20,0,20])for(const oy of [-20,0,20])for(const tilt of [-8,-4,0,4,8]){
 const plate={aperture:A,distance:b,offsetX:ox,offsetY:oy,tilt}
 for(const pad of [14,22,30]){
  const open=hidden[0].start-pad,span=2*pad+hidden[0].length
  for(const fillStrength of [0.3,0.7])for(const fillDelay of [0.4,0.9])for(const fillDuration of [0.25,0.5]){
   const shutter={open,span,fillDelay,fillDuration,fillStrength}
   const ev=P.evaluate({plate,shutter})
   if(!ev.segments.innerGap) continue
   const fails=ev.checks.filter(c=>!c.ok)
   if(fails.length<=1) cands.push({plate,shutter,ev,fails:fails.map(f=>f.id+'='+f.value.toFixed(2))})
  }
 }
}
// dedupe by plate+shutter but keep all, sort by fail count then score
cands.sort((a,b)=> a.fails.length-b.fails.length || (b.ev.near.clarity+b.ev.far.clarity)-(a.ev.near.clarity+a.ev.far.clarity))
console.log('total cands',cands.length)
for(const c of cands.slice(0,8)){const e=c.ev;console.log(JSON.stringify(c.plate),JSON.stringify(c.shutter),'fails',c.fails.join(' '),'| n',e.near.clarity.toFixed(2),e.near.plaqueDensity.toFixed(2),`(${e.near.point.u.toFixed(0)},${e.near.point.v.toFixed(0)})`,'f',e.far.clarity.toFixed(2),e.far.plaqueDensity.toFixed(2),`(${e.far.point.u.toFixed(0)},${e.far.point.v.toFixed(0)})`,'|',e.segments.segments.map((s:any)=>(s.visible?'V':'H')+s.angle.toFixed(0)).join(' '),'sep',e.trail.minSeparation.toFixed(2),'foc',e.trail.focusRatio.toFixed(2))}
