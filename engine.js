'use strict';
function unionLength(intervals) {
  let total=0, edge=-Infinity;
  for (const [a,b] of intervals.slice().sort((x,y)=>x[0]-y[0])) {
    total+=Math.max(0,b-Math.max(edge,a));
    edge=Math.max(edge,b);
  }
  return total;
}

function analyze(source,budget) {
  if (!Number.isInteger(budget)||budget<1||budget>1e7) throw Error('Use a budget of 1–10,000,000 ms.');
  const lines=source.trim().split(/\r?\n/).filter(s=>s.trim());
  if (!lines.length||lines.length>150) throw Error('Enter 1–150 spans.');
  const spans=new Map();
  for (const [i,line] of lines.entries()) {
    const parts=line.split(',').map(x=>x.trim());
    const [id,parent,service,a,b]=parts;
    if (parts.length!==5||!id||id==='-'||!parent||!service||service.length>40||
      !/^\d+$/.test(a)||!/^\d+$/.test(b)||+b<=+a||+b>1e7)
      throw Error('Check row '+(i+1)+'. Use five fields and positive duration within 10,000,000 ms.');
    if (spans.has(id)) throw Error('Duplicate span ID '+id+'.');
    spans.set(id,{id,parent,service,start:+a,end:+b,duration:b-a,children:[]});
  }
  const list=Array.from(spans.values());
  const roots=list.filter(s=>s.parent==='-');
  if (roots.length!==1) throw Error('Use exactly one root.');
  const root=roots[0];
  for (const s of list) {
    if (s===root) continue;
    const p=spans.get(s.parent);
    if (!p) throw Error('Unknown parent for '+s.id+'.');
    if (p.start>s.start||p.end<s.end) throw Error('Span '+s.id+' extends outside its parent.');
    p.children.push(s.id);
  }
  const ordered=[],loads=new Map(),changes=new Map();
  function visit(s,depth) {
    s.depth=depth;
    ordered.push(s);
    const children=s.children.map(id=>spans.get(id)).sort((a,b)=>a.start-b.start);
    // Overlapping child requests cover the parent only once.
    s.covered=unionLength(children.map(c=>[c.start,c.end]));
    s.self=s.duration-s.covered;
    loads.set(s.service,(loads.get(s.service)||0)+s.self);
    changes.set(s.start,(changes.get(s.start)||0)+1);
    changes.set(s.end,(changes.get(s.end)||0)-1);
    for (const c of children) visit(c,depth+1);
  }
  visit(root,0);
  if (ordered.length!==list.length) throw Error('Parent links form a cycle.');
  const profile=[];
  let active=0,peak=0,previous=root.start;
  for (const [time,delta] of Array.from(changes).sort((a,b)=>a[0]-b[0])) {
    if (time>previous) profile.push({start:previous,end:time,active});
    active+=delta;
    peak=Math.max(peak,active);
    previous=time;
  }
  const services=Array.from(loads,([service,self])=>({service,self})).sort((a,b)=>b.self-a.self);
  return {ordered,services,profile,peak,budget,duration:root.duration};
}
if(typeof module!=='undefined') module.exports={unionLength,analyze};
