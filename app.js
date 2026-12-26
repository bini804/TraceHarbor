'use strict';
const $ = id => document.getElementById(id);
const esc = value => String(value).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
const percent = n => (100*n).toFixed(1)+'%';
let report;

function metrics(stats) {
  $('metrics').innerHTML = Object.entries(stats).map(([title,number]) =>
    '<div><small>'+esc(title)+'</small><strong>'+esc(number)+'</strong></div>').join('');
}
function run(action) {
  $('notice').textContent = '';
  try {
    report = action();
    $('save').disabled = false;
  } catch (error) {
    report = null;
    $('save').disabled = true;
    $('notice').textContent = error.message+' The last results remain on screen.';
  }
}
$('save').onclick = () => {
  if (!report) return;
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([JSON.stringify(report,null,2)],{type:'application/json'}));
  a.download = document.title+'.json';
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href),2000);
};
function pending() {
  $('notice').textContent = 'Inputs changed. Run again to refresh the results.';
  $('save').disabled = true;
}
const example = `1,-,Gateway,0,480
2,1,Auth,12,68
3,1,Catalog,78,320
4,3,Cache,90,124
5,3,Database,130,298
6,1,Pricing,82,240
7,6,Cache,92,144
8,1,Delivery,325,450`;
const colors=['#2656a4','#008c7c','#8561c1','#d48325','#c74c65','#4596cb','#577a3e'];
function selectSpan(result,index) {
  const s=result.ordered[index];
  for (const button of $('timeline').querySelectorAll('button'))
    button.setAttribute('aria-pressed',String(+button.dataset.index===index));
  $('detail').innerHTML='<div class="row"><b>'+esc(s.service)+' · '+esc(s.id)+'</b><small>'+
    s.start+'–'+s.end+' ms</small></div><p>'+s.duration+' ms total − '+s.covered+
    ' ms covered by children = <b>'+s.self+' ms self time</b></p>';
}
function refresh() {
  run(()=>{
    const r=analyze($('data').value,+$('budget').value);
    const root=r.ordered[0],delta=r.duration-r.budget;
    metrics({'Latency':r.duration+' ms','Spans':r.ordered.length,'Peak active':r.peak});
    $('verdict').textContent=delta===0?'On budget':Math.abs(delta)+' ms '+(delta>0?'over':'under')+' budget';
    const palette=new Map(r.services.map((s,i)=>[s.service,colors[i%colors.length]]));
    const marker=delta>=0?'<em style="left:'+percent(r.budget/r.duration)+'"></em>':'';
    $('timeline').innerHTML='<div class="row"><small>Service</small><small>'+root.start+' – '+root.end+' ms</small></div>'+
      r.ordered.map((s,i)=>'<button class="line" data-index="'+i+'" title="'+esc(s.duration)+' ms"><span style="padding-left:'+
        Math.min(4,s.depth)*8+'px">'+(s.depth?'↳ ':'')+esc(s.service)+'</span><span class="lane"><b style="left:'+
        (100*(s.start-root.start)/r.duration)+'%;width:'+(100*s.duration/r.duration)+'%;background:'+palette.get(s.service)+'"></b>'+
        marker+'</span></button>').join('');
    $('rank').innerHTML=r.services.map(s=>'<div class="row"><b>'+esc(s.service)+'</b><small>'+s.self+' ms</small></div>'+
      '<div class="track"><i style="width:'+percent(s.self/r.services[0].self)+';background:'+palette.get(s.service)+'"></i></div>').join('');
    $('events').innerHTML='<table><tr><th>Start</th><th>End</th><th>Active</th></tr>'+r.profile.map(x=>
      '<tr><td>'+x.start+'</td><td>'+x.end+'</td><td>'+x.active+'</td></tr>').join('')+'</table>';
    selectSpan(r,0);
    return r;
  });
}
$('timeline').onclick=e=>{
  const row=e.target.closest('button');
  if(row&&report) selectSpan(report,+row.dataset.index);
};
$('go').onclick=$('budget').onchange=refresh;
$('data').oninput=pending;
$('reset').onclick=()=>{ $('data').value=example; $('budget').value=400; refresh(); };
$('reset').click();
