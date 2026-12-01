import * as P from './src/features/optics/model/physics'
const hidden = P.hiddenIntervals()
console.log('hidden', hidden)
const best:any[]=[]
let pass={clarity:0,corner:0,margin:0,blue:0,segs:0,sep:0,paper:0,all:0}
for(let A=0.26;A<=0.46;A+=0.04)for(let b=100;b<=145;b+=8)for(let ox=-20;ox<=20;ox+=10)for(let oy=-20;oy<=20;oy+=10)for(let tilt=-9;tilt<=9;tilt+=4){
 const plate={aperture:+A.toFixed(2),distance:b,offsetX:ox,offsetY:oy,tilt}
 const base={plate,shutter:{open:0,span:1,fillDelay:0,fillDuration:0,fillStrength:0}}
 const n0=P.measureLabel(P.SCENE.labels[0],base), f0=P.measureLabel(P.SCENE.labels[1],base)
 if(!(n0.clarity>=1.55&&f0.clarity>=1.2))continue; pass.clarity++
 if(!(n0.corner==='right-bottom'&&f0.corner==='left-top'))continue; pass.corner++
 if(!(n0.margin>=2&&f0.margin>=2))continue; pass.margin++
 for(const g of hidden){ if(g.length<10)continue
  for(const before of [16,28])for(const after of [16,28]){
   const open=g.start-before,span=before+g.length+after
   for(const fillStrength of [0,0.6,1.2])for(const fillDelay of [0,1.0,2.0])for(const fillDuration of [0.2,0.6]){
    const shutter={open,span,fillDelay,fillDuration,fillStrength}
    const cfg={plate,shutter}
    const so=P.shutterSegments(shutter)
    if(!(so.visible.length===2&&so.innerGap))continue; pass.segs++
    const n=P.measureLabel(P.SCENE.labels[0],cfg), f=P.measureLabel(P.SCENE.labels[1],cfg)
    if(!(n.plaqueDensity>=0.6&&f.plaqueDensity>=0.45))continue; pass.blue++
    const tr=P.measureTrail(cfg)
    const gapW=so.hidden[0].angle
    const summary={plate,shutter,nClarity:n.clarity,fClarity:f.clarity,nBlue:n.plaqueDensity,fBlue:f.plaqueDensity,minSep:tr.minSeparation,paper:tr.onPaperFraction,focus:tr.focusRatio,gapW}
    if(gapW<6)continue
    if(tr.minSeparation<0.05)continue; pass.sep++
    if(tr.onPaperFraction<0.55)continue; pass.paper++
    pass.all++
    best.push(summary)
   }
  }
 }
}
console.log(pass)
best.sort((a,b)=>(b.nClarity+b.fClarity+b.minSep*6+Math.min(2,b.gapW/18)+b.focus)-(a.nClarity+a.fClarity+a.minSep*6+Math.min(2,a.gapW/18)+a.focus))
for(const r of best.slice(0,10))console.log(JSON.stringify(r))
