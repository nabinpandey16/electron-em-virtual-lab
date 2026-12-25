/* Electron specific-charge virtual laboratory. SI internally. */
(function(root){
'use strict';
const EM=1.75882000838e11, QE=1.602176634e-19, MU0=4*Math.PI*1e-7, C=299792458, TUBE=.12;
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
const defaults=()=>({V:200,I:2,N:130,R:15,S:15,ambient:0,correctAmbient:true,model:'uniform',radiusSigma:.45,vSigma:.5,iSigma:.005,rResolution:.5,voltageStep:1,currentStep:.01,caliperBias:0,caliperScale:0,seed:42,beam:true});
const speed=(V,k=EM)=>Math.sqrt(2*k*V);
function axial(z,p){
 const R=p.R/100,S=p.S/100;return MU0*p.N*p.I*R*R/2*((R*R+(z-S/2)**2)**(-1.5)+(R*R+(z+S/2)**2)**(-1.5));
}
const coilCenter=p=>axial(0,p);
const field=p=>coilCenter(p)+p.ambient*1e-6;
const radius=(V,B,k=EM)=>Math.abs(B)>1e-14?speed(V,k)/(k*Math.abs(B)):Infinity;
const estimate=(V,B,r)=>V>0&&Math.abs(B)>1e-12&&r>0?2*V/(B*B*r*r):NaN;
const relativisticFraction=V=>QE*V/(QE/EM*C*C);
function fieldFromCurrent(p,I){return coilCenter({...p,I})+(p.correctAmbient?p.ambient*1e-6:0)}
const quant=(x,step)=>Math.round(x/step)*step;
function rng(seed){let x=seed>>>0;return ()=>{x=(x+0x6D2B79F5)>>>0;let t=x;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return ((t^t>>>14)>>>0)/4294967296}}
function normal(random){return Math.sqrt(-2*Math.log(Math.max(random(),Number.MIN_VALUE)))*Math.cos(2*Math.PI*random())}
function meter(p,random){return {V:quant(p.V+normal(random)*p.vSigma,p.voltageStep),I:quant(p.I+normal(random)*p.iSigma,p.currentStep)}}
function readCaliper(p,y,random){return quant(y*1000*(1+p.caliperScale/100)+p.caliperBias+normal(random)*p.radiusSigma,p.rResolution)}
function uncertainty(p,V,I,r){const B=fieldFromCurrent(p,I),k=estimate(V,B,r);if(!Number.isFinite(k))return NaN;
 const sV=Math.hypot(p.vSigma,p.voltageStep/Math.sqrt(12)),sI=Math.hypot(p.iSigma,p.currentStep/Math.sqrt(12));
 const sB=Math.abs(coilCenter({...p,I:1}))*sI,sR=Math.hypot(p.radiusSigma,p.rResolution/Math.sqrt(12))*Math.sqrt(2)/2000;
 return k*Math.hypot(sV/V,2*sB/B,2*sR/r);
}
// Bz per ampere from Biot–Savart integral at z=0 in the symmetric pair.
const cache=new Map();
function radialProfile(p,n=240,angles=192){
 const key=[p.R,p.S,p.N,n,angles].join('/');if(cache.has(key))return cache.get(key);
 const R=p.R/100,z=p.S/200,arr=new Float64Array(n+1),cos=Array.from({length:angles},(_,i)=>Math.cos(2*Math.PI*i/angles));
 for(let i=0;i<=n;i++){let rho=TUBE*i/n,sum=0;for(let c of cos)sum+=(R*R-R*rho*c)/Math.pow(R*R+rho*rho-2*R*rho*c+z*z,1.5);arr[i]=MU0*p.N*sum/angles}
 if(cache.size>24)cache.clear();let out={arr,n};cache.set(key,out);return out
}
function radial(rho,p,profile){const {arr,n}=profile||radialProfile(p),i=clamp(Math.abs(rho)/TUBE*n,0,n),j=Math.min(n-1,Math.floor(i)),t=i-j;return p.I*(arr[j]*(1-t)+arr[j+1]*t)+p.ambient*1e-6}
function exactPath(p){
 const B=field(p),r=radius(p.V,B),sgn=Math.sign(B)||1;
 if(!Number.isFinite(r)||r>1e5){return {points:[[0,0],[TUBE,0]],opposite:null,closed:false,clipped:true,r,reason:'Beam reaches the tube wall'}}
 const clipped=2*r>TUBE;const end=clipped?2*Math.asin(clamp(TUBE/(2*r),0,1)):2*Math.PI;
 const n=Math.max(30,Math.ceil(end*100)),points=[];
 for(let i=0;i<=n;i++){let a=end*i/n;points.push([r*Math.sin(a),sgn*2*r*Math.sin(a/2)**2])}
 return {points,opposite:clipped?null:sgn*2*r,closed:!clipped,clipped,r,reason:clipped?'Beam reaches the tube wall':'Full circular orbit'};
}
// Midpoint rotation / exact local circular arc, parameterized by arc length.
// Magnetic force preserves speed. Fields only evaluated within the midplane.
function numericPath(p,ds=.0003,forceUniform=false){
 const profile=forceUniform?null:radialProfile(p),B=forceUniform?()=>field(p):(x,y)=>radial(Math.hypot(x,y),p,profile);
 const v=speed(p.V),points=[[0,0]];let x=0,y=0,theta=0,opposite=null,clipped=false,closed=false,maxR=0;
 for(let length=0;length<2;length+=ds){
   const xm=x+ds*.5*Math.cos(theta),ym=y+ds*.5*Math.sin(theta),delta=EM*B(xm,ym)/v*ds,half=delta/2,sinc=Math.abs(half)<1e-7?1:Math.sin(half)/half;
   let xx=x+ds*sinc*Math.cos(theta+half),yy=y+ds*sinc*Math.sin(theta+half);
   maxR=Math.max(maxR,Math.hypot(xx,yy));theta+=delta;
   if(Math.hypot(xx,yy)>TUBE){let dx=xx-x,dy=yy-y,a=dx*dx+dy*dy,b=2*(x*dx+y*dy),c=x*x+y*y-TUBE*TUBE,t=(-b+Math.sqrt(Math.max(0,b*b-4*a*c)))/(2*a);t=clamp(t,0,1);points.push([x+t*dx,y+t*dy]);clipped=true;break}
   if(opposite===null&&x>0&&xx<=0){let t=x/(x-xx);opposite=y+t*(yy-y)}
   points.push([xx,yy]);x=xx;y=yy;
   if(length>.01&&opposite!==null&&Math.hypot(x,y)<1.5*ds){closed=true;break}
 }
 return {points,opposite:clipped?null:opposite,closed,clipped,r:radius(p.V,field(p)),maxR,reason:clipped?'Beam reaches the tube wall':closed?'Orbit returns near launch point':opposite!==null?'First opposite-axis intercept available':'No opposite-axis intercept'};
}
const trajectory=p=>p.model==='uniform'?exactPath(p):numericPath(p);
function fit(points){let n=points.length;if(n<2)return null;const mx=points.reduce((s,a)=>s+a[0],0)/n,my=points.reduce((s,a)=>s+a[1],0)/n,xx=points.reduce((s,a)=>s+(a[0]-mx)**2,0),xy=points.reduce((s,a)=>s+(a[0]-mx)*(a[1]-my),0);if(xx<=0)return null;const slope=xy/xx,intercept=my-slope*mx,sse=points.reduce((s,a)=>s+(a[1]-intercept-slope*a[0])**2,0),syy=points.reduce((s,a)=>s+(a[1]-my)**2,0);return {slope,intercept,r2:syy?1-sse/syy:NaN,se:n>2?Math.sqrt(sse/(n-2)/xx):NaN}}
const api={EM,QE,MU0,C,TUBE,defaults,speed,axial,coilCenter,field,radius,estimate,relativisticFraction,fieldFromCurrent,quant,rng,normal,meter,readCaliper,uncertainty,radialProfile,radial,exactPath,numericPath,trajectory,fit,clamp};
if(typeof module==='object')module.exports=api;else root.EMLab=api
})(typeof globalThis==='undefined'?this:globalThis);
