/* Shared scoring rules. Public practice records are self-reported, not proctored credentials. */
(function(root){
'use strict';
const METHODS=new Set(['automatic','AI-reviewed','self-reviewed','human-reviewed','unreviewed']);
function valid(packet){
 if(!packet||packet.schema!==1||!Number.isInteger(packet.day)||packet.day<1||packet.day>156||!Array.isArray(packet.attempts))throw Error('Invalid quiz result file.');
 const ids=new Set();
 for(const a of packet.attempts){
  if(!a||typeof a.id!=='string'||ids.has(a.id)||typeof a.quiz_version!=='string'||!Number.isFinite(Date.parse(a.submitted_at))||a.total_points!==100||!Array.isArray(a.items)||!a.items.length)throw Error('Invalid attempt.');
  ids.add(a.id);const qids=new Set();let possible=0;
  for(const i of a.items){
   if(typeof i.id!=='string'||qids.has(i.id)||!Number.isFinite(i.points)||i.points<=0||i.points>100||!METHODS.has(i.method)||!(i.earned===null||(Number.isFinite(i.earned)&&i.earned>=0&&i.earned<=i.points)))throw Error('Invalid question score.');
   if(i.earned!==null&&i.method==='unreviewed')throw Error('A scored answer requires a review method.');
   qids.add(i.id);possible+=i.points;
  }
  if(possible!==100)throw Error('Question points must total 100.');
  for(const c of a.corrections||[]){const q=a.items.find(i=>i.id===c.question_id);if(!q||c.points!==q.points||!Number.isFinite(c.earned)||c.earned<0||c.earned>c.points||!METHODS.has(c.method))throw Error('Invalid correction.');}
 }
 return packet;
}
function score(a){
 const reviewed=a.items.filter(i=>i.earned!==null),earned=reviewed.reduce((s,i)=>s+i.earned,0),possible=reviewed.reduce((s,i)=>s+i.points,0);
 return {earned,possible,pending:100-possible,complete:possible===100,percent:possible===100?earned:null};
}
function label(a){if(!a)return 'Not taken';const s=score(a);return s.complete?s.earned+'/100':s.earned+'/'+s.possible+' reviewed · '+s.pending+' points pending';}
function ordered(packet){return [...packet.attempts].sort((a,b)=>Date.parse(a.submitted_at)-Date.parse(b.submitted_at));}
function summarize(packets){
 const first=[],latest=[],weak=[],rows=[];
 for(const p of packets){valid(p);const all=ordered(p);if(!all.length)continue;const f=all[0],l=all.at(-1),fs=score(f),ls=score(l);
  if(fs.complete)first.push(fs.earned);if(ls.complete)latest.push(ls.earned);
  for(const i of l.items)if(i.earned!==null&&i.earned/i.points<0.7)weak.push({day:p.day,tag:i.tag||i.id,earned:i.earned,points:i.points});
  rows.push({day:p.day,first:f,latest:l,attempts:all.length});
 }
 const avg=a=>a.length?a.reduce((s,x)=>s+x,0)/a.length:null;
 return {first:avg(first),latest:avg(latest),firstCount:first.length,latestCount:latest.length,pending:rows.filter(r=>!score(r.latest).complete).length,rows,weak};
}
function makeAttempt(quiz,answers,support,id,date){
 return {id,quiz_version:quiz.version,submitted_at:date,support,total_points:100,items:quiz.questions.map(q=>({id:q.id,points:q.points,earned:q.kind==='choice'?(answers[q.id]===q.correct?q.points:0):null,answer:answers[q.id],prompt:q.prompt,options:q.options||null,feedback:q.kind==='choice'?q.explanation:'Awaiting rubric-based review.',method:q.kind==='choice'?'automatic':'unreviewed',tag:q.tag,rubric:q.rubric||null})),corrections:[]};
}
function merge(remote,local,day){
 const map=new Map();for(const a of local?.attempts||[])map.set(a.id,a);for(const a of remote?.attempts||[])map.set(a.id,a); // Published reviews override old local versions of that attempt.
 return valid({schema:1,day,attempts:[...map.values()]});
}
const api={valid,score,label,ordered,summarize,makeAttempt,merge};root.QuizGrades=api;if(typeof module!=='undefined')module.exports=api;
})(typeof window==='undefined'?globalThis:window);
