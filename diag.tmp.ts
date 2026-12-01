import * as P from './src/features/optics/model/physics'
const base={plate:{aperture:0.30,distance:118,offsetX:6,offsetY:-4,tilt:5},shutter:{open:0,span:1,fillDelay:0,fillDuration:0,fillStrength:0}}
const n=P.measureLabel(P.SCENE.labels[0],base), f=P.measureLabel(P.SCENE.labels[1],base)
console.log('near',n.point.u.toFixed(1),n.point.v.toFixed(1),'cl',n.clarity.toFixed(2),'D',n.plaqueDensity.toFixed(2),'margin',n.margin.toFixed(1),n.corner)
console.log('far',f.point.u.toFixed(1),f.point.v.toFixed(1),'cl',f.clarity.toFixed(2),'D',f.plaqueDensity.toFixed(2),'margin',f.margin.toFixed(1),f.corner)
let ok=0,clar=0,corner=0,marg=0,blue=0
for(let A=0.22;A<=0.50;A+=0.01)for(let b=95;b<=150;b+=3)for(let ox=-30;ox<=30;ox+=6)for(let oy=-30;oy<=30;oy+=6)for(let tilt=-14;tilt<=14;tilt+=2){
 const plate={aperture:+A.toFixed(2),distance:b,offsetX:ox,offsetY:oy,tilt}
 const base={plate,shutter:{open:0,span:1,fillDelay:0,fillDuration:0,fillStrength:0}}
 const n=P.measureLabel(P.SCENE.labels[0],base), f=P.measureLabel(P.SCENE.labels[1],base)
 ok++
 if(n.clarity<1.5||f.clarity<1.15)continue; clar++
 if(n.corner!=='right-bottom'||f.corner!=='left-top')continue; corner++
 if(n.margin<1||f.margin<1)continue; marg++
 if(n.plaqueDensity<0.58||f.plaqueDensity<0.42)continue; blue++
}
console.log({ok,clar,corner,marg,blue})
