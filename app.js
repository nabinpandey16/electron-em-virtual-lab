'use strict';
const M=EMLab,$=id=>document.getElementById(id),fmt=(x,d=3)=>Number.isFinite(x)?Number(x.toFixed(d)).toString():'—';
const cfg={
 power:[['V','Accelerating voltage','V',50,350,1],['I','Coil current','A',-3,3,.01]],
 geometry:[['N','Turns per coil','',80,200,1],['R','Coil radius','cm',12,20,.1],['S','Coil separation','cm',7,28,.1]],
 ambient:[['ambient','Axial ambient field','µT',-120,120,1]],
 noise:[['radiusSigma','Cursor reading noise σ','mm',0,2,.05],['vSigma','Voltage reading noise σ','V',0,2,.1],['iSigma','Current reading noise σ','A',0,.03,.001],['rResolution','Caliper graduation','mm',.1,2,.1],['voltageStep','Voltage display step','V',.1,2,.1],['currentStep','Current display step','A',.001,.05,.001],['caliperBias','Caliper zero offset','mm',-5,5,.1],['caliperScale','Caliper scale error','%',-5,5,.1]]
};
const views={
 measure:{label:'CLASSICAL ELECTRON DYNAMICS',title:'Measure the electron specific charge',desc:'Change the accelerating voltage and coil current; measure a visible orbit diameter and infer the magnitude of e/m.',steps:['Switch on the beam and adjust the coil current for a fully visible orbit.','Read voltage and current. Set cursor A at the beam launch; cursor B at the opposite crossing of the vertical ruler, or use the virtual diameter measurement.','Record several observations while varying voltage or current.','Compare the mean and linearized slope with the reference only after collecting data.'],question:'What happens to the orbit radius if the current doubles while the voltage stays fixed?',answers:['Radius doubles','Radius halves','Radius is unchanged'],correct:1,feedback:'For negligible ambient field, B ∝ I and r ∝ 1/|B|.'},
 field:{label:'MAGNETIC FIELD GEOMETRY',title:'Explore the Helmholtz coil field',desc:'Change coil separation and radius, compare field uniformity on-axis and across the midplane, and switch between ideal and finite-coil beam models.',steps:['Set the separation equal to the coil radius. Inspect the axial field profile.','Change the separation and compare the midpoint and off-axis fields.','Switch to finite coils. Observe changes in the electron trajectory and its inferred specific charge.','Why is the midpoint formula useful but not always exact across a large orbit?'],question:'Which coil separation makes the midpoint axial field second derivative vanish for ideal thin equal coils?',answers:['Half of coil radius','Equal to coil radius','Twice coil radius'],correct:1,feedback:'The standard Helmholtz separation is one coil radius.'},
 errors:{label:'MEASUREMENT & SYSTEMATIC ERROR',title:'Investigate uncertainty and bias',desc:'Add a known axial ambient field, change caliper scale and resolution, or compare ideal and finite-coil measurements. See what changes the inferred value.',steps:['Record a baseline with both cursors on the beam and negligible ambient field.','Add an ambient field; compare ignoring versus including it in the calculation.','Change the caliper scale error or reading noise and repeat.','Compare random spread and bias; do not discard measurements just because they differ from CODATA.'],question:'If the radius is overestimated by 2%, approximately how does e/m change?',answers:['Increases by 2%','Decreases by 4%','Unchanged'],correct:1,feedback:'The estimate scales as r⁻², so the first-order relative error is −2 Δr/r.'}
};
let p=M.defaults(),meters={V:p.V,I:p.I},orbit=M.trajectory(p),records=[],view='measure',cursor={A:0,B:0},selection='A',source='manual',random=M.rng(42),activeSeed=42,draw=0,session=1,enabled=true,animation=true,trace=0,frame=0;
const all=[...cfg.power,...cfg.geometry,...cfg.ambient,...cfg.noise];
function controls(list,target){
 const box=$(target);box.replaceChildren();
 list.forEach(([key,name,unit,min,max,step])=>{let field=document.createElement('div');field.className='field';field.innerHTML='<div class="range-label"><label for="r-'+key+'">'+name+'</label><output id="o-'+key+'"></output></div><input id="r-'+key+'" aria-label="'+name+' slider" type="range" min="'+min+'" max="'+max+'" step="'+step+'"><input id="n-'+key+'" aria-label="'+name+' numeric value" type="number" min="'+min+'" max="'+max+'" step="'+step+'">';box.append(field);
 $('r-'+key).oninput=e=>change(key,+e.target.value);$('n-'+key).onchange=e=>{if(e.target.value.trim()===''){sync();return}change(key,+e.target.value)}});
}
function sync(){for(const [key,,unit] of all){$('r-'+key).value=p[key];$('n-'+key).value=p[key];$('o-'+key).textContent=fmt(p[key],4)+(unit?' '+unit:'')}
 $('model').value=p.model;$('correct-ambient').checked=p.correctAmbient;for(const label of ['A','B']){$('c-'+label).value=cursor[label];$('cr-'+label).value=cursor[label];$('co-'+label).textContent=fmt(cursor[label],2)+' mm'}}
function newReading(){meters=M.meter(p,random);draw+=2}
function change(key,val){let c=all.find(a=>a[0]===key);if(!c||!Number.isFinite(val))return;let [,,,min,max,step]=c,v=M.clamp(val,min,max);v=Number((min+Math.round((v-min)/step)*step).toFixed(6));if(v===p[key]){sync();return}p[key]=v;
 if(key!=='V'&&key!=='I')session++;
 if(['V','I','N','R','S','ambient'].includes(key)){orbit=M.trajectory(p);cursor={A:0,B:0};source='manual';trace=0} else if(['radiusSigma','rResolution','caliperBias','caliperScale'].includes(key)){cursor={A:0,B:0};source='manual';$('measure-msg').textContent='Caliper settings changed. Take a new diameter reading.'}
 if(['V','I','voltageStep','currentStep','iSigma','vSigma'].includes(key))newReading();
 sync();render();table();
}
function setView(v){view=v;const obj=views[v];document.querySelectorAll('[data-view]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.view===v)));
 $('eyebrow').textContent=obj.label;$('title').textContent=obj.title;$('description').textContent=obj.desc;$('steps').replaceChildren(...obj.steps.map(s=>{let li=document.createElement('li');li.textContent=s;return li}));$('question').textContent=obj.question;$('choices').replaceChildren(...obj.answers.map((s,i)=>{let b=document.createElement('button');b.className='secondary';b.textContent=s;b.onclick=()=>{$('feedback').textContent=(i===obj.correct?'Correct! ':'Not quite. ')+obj.feedback};return b}));$('feedback').textContent='';
 if(v==='field')$('plot-kind').value='axial';if(v==='errors')$('uncertainty-controls').open=true;render()
}
function cursorControls(){const box=$('cursor-controls');box.replaceChildren();for(const label of ['A','B']){let field=document.createElement('div');field.className='field';field.innerHTML='<div class="range-label"><label for="cr-'+label+'">Cursor '+label+'</label><output id="co-'+label+'">0 mm</output></div><input type="range" id="cr-'+label+'" aria-label="Cursor '+label+' slider" min="-130" max="130" step=".1"><input type="number" id="c-'+label+'" aria-label="Cursor '+label+' position" min="-130" max="130" step=".1">';box.append(field);$('cr-'+label).oninput=e=>setCursor(label,+e.target.value);$('c-'+label).onchange=e=>{if(e.target.value.trim()===''){sync();return}setCursor(label,+e.target.value)}}}
function setCursor(label,num){if(!Number.isFinite(num))return;cursor[label]=Number(M.clamp(num,-130,130).toFixed(2));source='manual';$('measure-msg').textContent='Manual cursor reading. Check both crossings on the vertical ruler.';sync();render()}
const measuredRadius=()=>Math.abs(cursor.B-cursor.A)/2000;
function snap(){
 if(!enabled||orbit.opposite===null){$('measure-msg').textContent='No usable opposite-axis crossing. Increase |current| or decrease voltage to contain the beam.';return}
 cursor.A=M.readCaliper(p,0,random);cursor.B=M.readCaliper(p,orbit.opposite,random);draw+=2;source='virtual caliper';$('measure-msg').textContent='Virtual caliper read both ruler crossings. The readings include selected synthetic instrument errors.';sync();render()
}
function setSelection(l){selection=l;$('pickA').classList.toggle('active',l==='A');$('pickB').classList.toggle('active',l==='B')}
const cx=310,cy=295,scale=210/M.TUBE;
function screenPoint(x,y){return [cx+x*scale,cy-y*scale]}
function drawTube(){
 const c=$('tube'),ct=c.getContext('2d'),w=c.width,h=c.height;
 ct.fillStyle='#0d222b';ct.fillRect(0,0,w,h);const R=210,B=M.field(p);
 // stylized coil arcs and glass tube
 const grad=ct.createRadialGradient(cx-55,cy-60,14,cx,cy,R);
 grad.addColorStop(0,'#173c40');grad.addColorStop(.7,'#112c34');grad.addColorStop(1,'#0a1d27');
 ct.fillStyle=grad;ct.beginPath();ct.arc(cx,cy,R,0,Math.PI*2);ct.fill();
 ct.strokeStyle='#4d777a';ct.lineWidth=9;ct.beginPath();ct.arc(cx,cy,R+11,0,Math.PI*2);ct.stroke();
 ct.strokeStyle='#6f9da1';ct.lineWidth=2;ct.beginPath();ct.arc(cx,cy,R,0,Math.PI*2);ct.stroke();
 ct.save();ct.beginPath();ct.arc(cx,cy,R,0,Math.PI*2);ct.clip();
 ct.strokeStyle='#315257';ct.lineWidth=.7;
 for(let i=-12;i<=12;i++){let x=cx+i*.01*scale,y=cy+i*.01*scale;ct.beginPath();ct.moveTo(x,cy-R);ct.lineTo(x,cy+R);ct.moveTo(cx-R,y);ct.lineTo(cx+R,y);ct.stroke()}
 // signed magnetic-field glyphs, reduced contrast.
 const fieldSign=Math.sign(B);ct.strokeStyle='#799ea0';ct.fillStyle='#799ea0';ct.globalAlpha=.38;ct.lineWidth=1;
 if(fieldSign&&Math.abs(B)>1e-8)for(let iy=-8;iy<=8;iy+=4)for(let ix=-8;ix<=8;ix+=4){let [x,y]=screenPoint(ix/100,iy/100);if(ix*ix+iy*iy>100)continue;ct.beginPath();ct.arc(x,y,5,0,Math.PI*2);ct.stroke();if(fieldSign>0){ct.beginPath();ct.arc(x,y,1.5,0,Math.PI*2);ct.fill()}else{ct.beginPath();ct.moveTo(x-2.8,y-2.8);ct.lineTo(x+2.8,y+2.8);ct.moveTo(x+2.8,y-2.8);ct.lineTo(x-2.8,y+2.8);ct.stroke()}}
 ct.globalAlpha=1;
 ct.strokeStyle='#a8bdb9';ct.lineWidth=1.4;ct.beginPath();ct.moveTo(cx,cy-R);ct.lineTo(cx,cy+R);ct.stroke();
 ct.fillStyle='#c9dfda';ct.font='11px system-ui';ct.textAlign='right';
 for(let i=-12;i<=12;i++){let y=cy-i*.01*scale;ct.beginPath();ct.moveTo(cx-6,y);ct.lineTo(cx+6,y);ct.stroke();if(i%2===0)ct.fillText(String(i),cx-10,y+4)}
 // beam (thin trail and bright core).
 if(enabled&&orbit.points.length){
 ct.lineJoin='round';ct.lineCap='round';ct.shadowColor='#7af9b1';ct.shadowBlur=18;ct.strokeStyle='#40e89c';ct.lineWidth=4;ct.beginPath();orbit.points.forEach((pt,i)=>{let [x,y]=screenPoint(...pt);i?ct.lineTo(x,y):ct.moveTo(x,y)});ct.stroke();ct.shadowBlur=3;ct.strokeStyle='#bdffd3';ct.lineWidth=1.3;ct.stroke();ct.shadowBlur=0;
 const pt=orbit.points[Math.min(orbit.points.length-1,Math.floor(trace*orbit.points.length))];let [tx,ty]=screenPoint(...pt);ct.fillStyle='#efffe8';ct.beginPath();ct.arc(tx,ty,4,0,Math.PI*2);ct.fill();
 }
 ct.restore();
 // cathode/anode visual, not an actual circuit.
 ct.fillStyle='#9eafa9';ct.fillRect(cx-37,cy-12,25,24);ct.fillStyle='#dce8d7';ct.fillRect(cx-14,cy-13,8,26);ct.strokeStyle='#a9fdd0';ct.lineWidth=2;ct.beginPath();ct.moveTo(cx-6,cy);ct.lineTo(cx,cy);ct.stroke();
 ct.font='12px system-ui';ct.fillStyle='#c6e5dc';ct.textAlign='right';ct.fillText('Electron gun',cx-43,cy-13);
 for(const l of ['A','B']){const y=cy-cursor[l]/1000*scale;ct.strokeStyle=l===selection?'#ffc375':'#d8a86b';ct.lineWidth=l===selection?2:1;ct.setLineDash([6,5]);ct.beginPath();ct.moveTo(cx-105,y);ct.lineTo(cx+115,y);ct.stroke();ct.setLineDash([]);ct.fillStyle='#f9c480';ct.textAlign='left';ct.fillText(l+' '+fmt(cursor[l],1)+' mm',cx+121,y+4)}
 ct.textAlign='left';ct.fillStyle='#a9c9c4';ct.font='600 12px system-ui';ct.fillText('HELMHOLTZ COIL PAIR',20,25);ct.fillText('MIDPLANE · 12 cm TUBE RADIUS',20,h-20);ct.textAlign='right';ct.fillText('⊙ out of page · ⊗ into page',w-18,25);ct.textAlign='left';
}
function animate(t){if(!frame)frame=t;if(animation&&enabled){trace=(trace+(t-frame)/2800)%1;drawTube()}frame=t;requestAnimationFrame(animate)}
function chart(c,points,options={}){
 const ctx=c.getContext('2d'),w=c.width,h=c.height,l=57,r=17,t=14,b=34,wide=w-l-r,high=h-t-b;
 const xs=points.map(a=>a[0]),ys=points.map(a=>a[1]);let xmin=options.xmin??Math.min(...xs),xmax=options.xmax??Math.max(...xs),ymin=options.ymin??Math.min(0,...ys),ymax=options.ymax??Math.max(0,...ys);
 if(xmin===xmax){xmin-=1;xmax+=1}if(ymin===ymax){ymin-=1;ymax+=1}
 const X=x=>l+wide*(x-xmin)/(xmax-xmin),Y=y=>t+high*(1-(y-ymin)/(ymax-ymin));
 ctx.fillStyle='#102831';ctx.fillRect(0,0,w,h);ctx.font='12px system-ui';ctx.lineWidth=1;
 for(let i=0;i<=4;i++){let yy=t+high*i/4,xx=l+wide*i/4;ctx.strokeStyle='#31505b';ctx.beginPath();ctx.moveTo(l,yy);ctx.lineTo(w-r,yy);ctx.moveTo(xx,t);ctx.lineTo(xx,h-b);ctx.stroke();ctx.fillStyle='#b3cace';ctx.textAlign='right';ctx.fillText(fmt(ymax-(ymax-ymin)*i/4,3),l-7,yy+4);ctx.textAlign='center';ctx.fillText(fmt(xmin+(xmax-xmin)*i/4,3),xx,h-10)}
 ctx.save();ctx.beginPath();ctx.rect(l,t,wide,high);ctx.clip();ctx.strokeStyle='#86e4bf';ctx.fillStyle='#86e4bf';ctx.lineWidth=2;
 if(options.scatter){for(const a of points){ctx.beginPath();ctx.arc(X(a[0]),Y(a[1]),4,0,Math.PI*2);ctx.fill()}if(options.slope){ctx.strokeStyle='#edb76e';ctx.beginPath();ctx.moveTo(X(0),Y(0));ctx.lineTo(X(xmax),Y(options.slope*xmax));ctx.stroke()}}
 else{ctx.beginPath();points.forEach((a,i)=>i?ctx.lineTo(X(a[0]),Y(a[1])):ctx.moveTo(X(a[0]),Y(a[1])));ctx.stroke();if(options.marker!==undefined){ctx.strokeStyle='#edb76e';ctx.setLineDash([4,4]);ctx.beginPath();ctx.moveTo(X(options.marker),t);ctx.lineTo(X(options.marker),h-b);ctx.stroke();ctx.setLineDash([])}}
 ctx.restore()
}
function plot(){
 const axial=$('plot-kind').value==='axial',points=[];const max=axial?30:12;
 for(let i=0;i<=160;i++){let z=axial?-max+2*max*i/160:max*i/160;let B=axial?M.axial(z/100,p)+p.ambient*1e-6:M.radial(z/100,p);points.push([z,B*1e3])}
 chart($('profile'),points,{marker:axial?0:orbit.opposite===null?0:Math.abs(orbit.opposite)*100});
 const center=M.field(p),variation=Math.abs(center)>1e-10?(Math.max(...points.map(a=>Math.abs(a[1]/(center*1e3)-1)))*100):NaN;
 $('plot-title').textContent=axial?'Field along coil axis · mT vs cm':'Field across midplane · mT vs cm';
 $('profile-note').textContent=(axial?'Thin-coil axial solution. Dashed line is coil midpoint.':'Biot–Savart midplane solution. Dashed line is the model opposite-axis crossing (if available).')+' Largest relative change in plotted range: '+fmt(variation,1)+'%.'
}
function render(){
 drawTube();plot();const B=M.field(p),Bcalc=M.fieldFromCurrent(p,meters.I),r=measuredRadius(),est=M.estimate(meters.V,Bcalc,r),u=M.uncertainty(p,meters.V,meters.I,r),blind=$('blind').checked;
 $('volt-meter').textContent=fmt(meters.V,2);$('amp-meter').textContent=fmt(meters.I,3);$('field-direction').textContent=Math.abs(B)<1e-10?'No net field':B>0?'⊙ B out of page':'⊗ B into page';$('beam').textContent=enabled?'Beam ON':'Beam OFF';$('beam').setAttribute('aria-pressed',String(enabled));$('animate').textContent=animation?'Pause tracer':'Resume tracer';
 $('diameter').textContent=fmt(r*2000,2)+' mm';$('radius').textContent=fmt(r*100,3)+' cm';$('orbit-status').textContent=!enabled?'Beam is switched off.':orbit.reason+(p.model==='finite'?' · Nonuniform midplane field; crossing diameter is not necessarily a true circle.':'');
 $('field-read').textContent=fmt(Bcalc*1000,4)+' mT';$('speed').textContent=blind?'Hidden':fmt(M.speed(p.V)/1e6,2)+' Mm/s';$('estimate').textContent=Number.isFinite(est)?fmt(est/1e11,4)+' × 10¹¹ C/kg':'—';$('sigma').textContent=Number.isFinite(u)?'Illustrative random σ: '+fmt(u/1e11,4)+' × 10¹¹ C/kg':'Measure nonzero radius and field.';
 $('reference').textContent=blind?'Reference hidden':('CODATA |e/m| = '+fmt(M.EM/1e11,8)+' × 10¹¹ C/kg'+(Number.isFinite(est)?' · deviation '+fmt(100*(est/M.EM-1),2)+'%':''));
 $('assumption').textContent=p.model==='finite'?'Circular estimator may be systematically biased by field variation.':'Uniform-field approximation; use the field map to check its limitations.';
 $('guided').hidden=!$('guide').checked;$('record').disabled=!enabled||orbit.opposite===null||!Number.isFinite(est);$('snap').disabled=!enabled||orbit.opposite===null;
}
function record(){
 const r=measuredRadius(),B=M.fieldFromCurrent(p,meters.I),est=M.estimate(meters.V,B,r);
 if(!enabled||orbit.opposite===null||!Number.isFinite(est)){ $('measure-msg').textContent='Record only a contained beam with valid meter and cursor readings.';return}
 records.push({id:records.length+1,setup:session,model:p.model,voltage_V:meters.V,current_A:meters.I,B_calc_T:B,cursorA_mm:cursor.A,cursorB_mm:cursor.B,radius_m:r,em_Ckg:est,sigma_Ckg:M.uncertainty(p,meters.V,meters.I,r),source,true_V:p.V,true_I:p.I,turns:p.N,coil_radius_cm:p.R,separation_cm:p.S,ambient_uT:p.ambient,ambient_corrected:p.correctAmbient,true_midplane_B_T:M.field(p),true_crossing_mm:orbit.opposite*1000,noise_cursor_mm:p.radiusSigma,noise_voltage_V:p.vSigma,noise_current_A:p.iSigma,cursor_resolution_mm:p.rResolution,voltage_resolution_V:p.voltageStep,current_resolution_A:p.currentStep,caliper_zero_offset_mm:p.caliperBias,caliper_scale_error_pct:p.caliperScale,seed:activeSeed,normal_draw_index:draw});
 $('measure-msg').textContent='Recorded synthetic observation #'+records.length+'. Change voltage/current and measure again.';table()
}
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function table(){
 const rr=records.filter(a=>a.setup===session),ys=rr.map(a=>a.em_Ckg),n=ys.length,mean=n?ys.reduce((s,x)=>s+x,0)/n:NaN,sd=n>1?Math.sqrt(ys.reduce((s,x)=>s+(x-mean)**2,0)/(n-1)):NaN;
 const pts=rr.map(a=>[(a.B_calc_T*a.radius_m)**2*1e10,2*a.voltage_V]),sumXX=pts.reduce((s,a)=>s+a[0]**2,0),slope=sumXX>0?pts.reduce((s,a)=>s+a[0]*a[1],0)/sumXX:NaN,fit=M.fit(pts);
 $('count').textContent=records.length+' records';
 $('metrics').innerHTML=[['Current setup · n',n],['Mean |e/m| (10¹¹)',fmt(mean/1e11,4)],['Sample SD (10¹¹)',fmt(sd/1e11,4)],['Origin-fit |e/m| (10¹¹)',fmt(slope/10,4)],['Free-intercept R²',fit?fmt(fit.r2,4):'—']].map(([k,v])=>'<div><span>'+esc(k)+'</span><strong>'+esc(v)+'</strong></div>').join('');
 const cloud=pts.length?pts:[[0,0]];chart($('fit'),cloud,{scatter:true,slope:Number.isFinite(slope)?slope:null,xmin:0,xmax:Math.max(1,...pts.map(x=>x[0]))*1.12,ymin:0,ymax:Math.max(100,...pts.map(x=>x[1]))*1.12});
 const q=[['Sample provenance','All rows are simulated. Current setup analysis excludes rows from previous geometry/calibration configurations.'],['Axis convention','x-axis: (Br)² × 10¹⁰ (T² m²); y-axis: 2V (V). Multiply chart slope by 10¹⁰ for C/kg.'],['Random vs systematic','σ assumes independent meter and cursor Gaussian errors plus quantization. Ambient uncertainty, geometry uncertainty, scale bias and finite-coil error are not included.']];
 if(!$('blind').checked&&n)q.push(['Mean deviation vs reference',fmt((mean/M.EM-1)*100,2)+'% (descriptive, not a test of physical data).']);
 $('quality').innerHTML=q.map(([k,v])=>'<div class="quality-card"><strong>'+esc(k)+'</strong>'+esc(v)+'</div>').join('');
 $('rows').innerHTML=records.length?records.map(r=>'<tr>'+[r.id,r.model+' / '+r.setup,fmt(r.voltage_V,2),fmt(r.current_A,3),fmt(r.B_calc_T*1000,4),fmt(r.cursorA_mm,2),fmt(r.cursorB_mm,2),fmt(r.radius_m*100,3),fmt(r.em_Ckg/1e11,4),fmt(r.sigma_Ckg/1e11,4),r.source].map(x=>'<td>'+esc(x)+'</td>').join('')+'</tr>').join(''):'<tr><td colspan="11" class="empty">No observations yet. Measure the diameter and record your first virtual reading.</td></tr>';
}
function download(name,contents,type){let url=URL.createObjectURL(new Blob([contents],{type})),a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)}
function exportData(report){if(!records.length){$('measure-msg').textContent='Record an observation before exporting.';return}
 if($('blind').checked){$('measure-msg').textContent='Turn off blind mode before exporting full model settings.';return}
 const keys=Object.keys(records[0]),csv=[keys.join(','),...records.map(r=>keys.map(k=>r[k]??'').join(','))].join('\n');
 if(report)download('electron-em-lab-notes.txt','Electron e/m virtual lab — synthetic data\nNabin Pandey\n\n'+$('metrics').innerText+'\n\n'+$('quality').innerText+'\n\n'+csv,'text/plain');else download('electron-em-observations.csv',csv,'text/csv')
}
controls(cfg.power,'power-controls');controls(cfg.geometry,'geometry-controls');controls(cfg.ambient,'ambient-controls');controls(cfg.noise,'noise-controls');cursorControls();newReading();sync();
document.querySelectorAll('[data-view]').forEach(b=>b.onclick=()=>setView(b.dataset.view));
$('beam').onclick=()=>{enabled=!enabled;render()};
$('reverse').onclick=()=>change('I',-p.I);
$('helmholtz').onclick=()=>change('S',p.R);
$('meters').onclick=()=>{newReading();render();$('measure-msg').textContent='New synthetic meter readings acquired.'};
$('model').onchange=e=>{p.model=e.target.value;session++;orbit=M.trajectory(p);cursor={A:0,B:0};source='manual';trace=0;sync();render();table()};
$('correct-ambient').onchange=e=>{p.correctAmbient=e.target.checked;session++;render();table()};
$('seed').onchange=()=>{};$('reseed').onclick=()=>{activeSeed=Math.floor(M.clamp(Number($('seed').value)||0,0,4294967295));$('seed').value=activeSeed;random=M.rng(activeSeed);draw=0;newReading();render();$('measure-msg').textContent='Seeded measurement sequence restarted.'};
$('blind').onchange=()=>{render();table()};$('guide').onchange=render;
$('pickA').onclick=()=>setSelection('A');$('pickB').onclick=()=>setSelection('B');
$('tube').onclick=e=>{const box=$('tube').getBoundingClientRect(),yy=(e.clientY-box.top)*$('tube').height/box.height;setCursor(selection,(cy-yy)/scale*1000)};
$('tube').onkeydown=e=>{if(e.key==='ArrowUp'||e.key==='ArrowDown'){e.preventDefault();setCursor(selection,cursor[selection]+(e.key==='ArrowUp'?.5:-.5))}};
$('snap').onclick=snap;$('record').onclick=record;$('animate').onclick=()=>{animation=!animation;render()};
$('plot-kind').onchange=plot;
$('reset').onclick=()=>{p=M.defaults();cursor={A:0,B:0};source='manual';session++;orbit=M.trajectory(p);enabled=true;trace=0;newReading();sync();render();table();$('measure-msg').textContent='Apparatus reset; earlier records retained.'};
$('csv').onclick=()=>exportData(false);$('report').onclick=()=>exportData(true);$('clear').onclick=()=>{if(confirm('Clear all recorded synthetic observations?')){records=[];table()}};
setView('measure');table();requestAnimationFrame(animate);
