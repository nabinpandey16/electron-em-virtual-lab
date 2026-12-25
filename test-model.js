'use strict';
const assert=require('node:assert/strict'),M=require('./model');let checks=0;
function near(a,b,t=1e-10){checks++;assert.ok(Math.abs(a-b)<=t,`${a} vs ${b}, tol ${t}`)}
function ok(a){checks++;assert.ok(a)}
const p=M.defaults(),B=M.field(p),r=M.radius(p.V,B);
near(B,(4/5)**1.5*M.MU0*p.N*p.I/(p.R/100),1e-15);
near(M.estimate(p.V,B,r)/M.EM,1,1e-12);
near(M.speed(p.V)**2,2*M.EM*p.V,1);
near(M.radius(p.V,2*B),r/2,1e-14);
near(M.radius(4*p.V,B),2*r,1e-14);
near(M.field({...p,I:-p.I}),-B,1e-15);
near(M.field({...p,ambient:50}),B+50e-6,1e-15);
near(M.fieldFromCurrent({...p,ambient:50,correctAmbient:false},p.I),B,1e-15);
near(M.radial(0,p),B,1e-14);
near(M.axial(.02,p),M.axial(-.02,p),1e-15);
ok(Math.abs((M.axial(.001,p)+M.axial(-.001,p)-2*B)/B)<1e-7);
let a=M.exactPath(p),b=M.exactPath({...p,I:-p.I});
near(a.opposite,2*r,1e-14);near(a.opposite,-b.opposite,1e-14);ok(a.closed);ok(M.exactPath({...p,I:0}).clipped);
ok(M.exactPath({...p,I:.1}).opposite===null);
for(const pt of a.points)near(Math.hypot(pt[0],pt[1]-r),r,1e-13);
let numeric=M.numericPath(p,.0003,true),fine=M.numericPath(p,.00015,true);
near(numeric.opposite,a.opposite,1e-6);near(fine.opposite,a.opposite,1e-6);ok(numeric.closed);ok(fine.closed);
const fin=M.numericPath({...p,model:'finite'},.0003),finer=M.numericPath({...p,model:'finite'},.00015);
ok(fin.opposite!==null);ok(finer.opposite!==null);near(fin.opposite,finer.opposite,2e-6);
const finiteBias=100*(M.estimate(p.V,B,Math.abs(fin.opposite)/2)/M.EM-1);
let rand=M.rng(42),second=M.rng(42);for(let i=0;i<30;i++)near(rand(),second());
let clean={...p,radiusSigma:0,rResolution:.1,vSigma:0,iSigma:0,voltageStep:1,currentStep:.01};
near(M.readCaliper(clean,.03,rand),30);near(M.readCaliper({...clean,caliperBias:5},.03,rand)-M.readCaliper({...clean,caliperBias:5},0,rand),30);
near(M.readCaliper({...clean,caliperScale:5},.03,rand),31.5);
const expected=M.EM*Math.hypot(Math.hypot(p.vSigma,p.voltageStep/Math.sqrt(12))/p.V,2*Math.hypot(p.iSigma,p.currentStep/Math.sqrt(12))/p.I,Math.hypot(p.radiusSigma,p.rResolution/Math.sqrt(12))*Math.sqrt(2)/1000/r);
near(M.uncertainty(p,p.V,p.I,r)/expected,1,1e-10);
ok(!Number.isFinite(M.estimate(p.V,0,r)));ok(!Number.isFinite(M.estimate(p.V,B,0)));
let rand2=M.rng(8),maxError=0;
for(let i=0;i<3000;i++){let q={...p,V:50+300*rand2(),I:(rand2()-.5)*6,N:80+120*rand2(),R:12+8*rand2(),S:7+21*rand2(),ambient:(rand2()-.5)*240};let Bq=M.field(q),rq=M.radius(q.V,Bq);let err=Math.abs(M.estimate(q.V,Bq,rq)/M.EM-1);maxError=Math.max(maxError,err);ok(err<2e-12);
 let ep=M.exactPath(q);ok(ep.points.every(x=>Math.hypot(...x)<=M.TUBE+1e-9));if(ep.opposite!==null){near(Math.abs(ep.opposite)/2,rq,1e-12);ok(ep.closed)}else ok(ep.clipped);
}
const f=M.fit([[1,3],[2,5],[3,7]]);near(f.slope,2);near(f.intercept,1);near(f.r2,1);
console.log(`${checks} assertions passed. Default B=${(B*1000).toFixed(6)} mT; radius=${(r*100).toFixed(6)} cm. Uniform numerical intercept error=${Math.abs(numeric.opposite-a.opposite).toExponential(3)} m. Finite-coil intercept refinement difference=${Math.abs(fin.opposite-finer.opposite).toExponential(3)} m; default circular-estimator bias=${finiteBias.toFixed(5)}%. Randomized maximum relative analytic inversion error=${maxError.toExponential(3)}.`);
