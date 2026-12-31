'use strict';
(async()=>{
 const el=id=>document.getElementById(id),G=QuizGrades;
 const put=(p,t,s,cls)=>{const e=document.createElement(t);e.textContent=String(s??'');if(cls)e.className=cls;p.append(e);return e};
 const paths=JSON.parse(el('gradesManifest').textContent).filter(p=>typeof p==='string'&&/^\/?quiz-results\/day-\d{3}\.json$/.test(p));
 const [catalog,settled]=await Promise.all([fetch('./quizzes.json').then(r=>{if(!r.ok)throw Error('Quiz catalog unavailable');return r.json()}),Promise.allSettled(paths.map(async p=>{const response=await fetch('./'+p.replace(/^\//,'')+'?v='+Date.now(),{cache:'no-store'});if(!response.ok)throw Error(p);const data=G.valid(await response.json());if(Number(p.match(/day-(\d+)/)[1])!==data.day)throw Error('Day/file mismatch');return data;}))]);
 const packets=settled.filter(x=>x.status==='fulfilled').map(x=>x.value),failed=settled.length-packets.length,s=G.summarize(packets),rows=new Map(s.rows.map(r=>[r.day,r]));
 const stats=[['First-attempt average',s.first===null?'Pending':s.first.toFixed(1)+'%',s.firstCount+' fully graded first attempts'],['Latest-attempt average',s.latest===null?'Pending':s.latest.toFixed(1)+'%',s.latestCount+' fully graded latest attempts'],['Fully graded quizzes',s.latestCount+' / 156','Based on the latest attempt per lesson'],['Awaiting review',s.pending,s.pending===1?'Quiz with ungraded points':'Quizzes with ungraded points']];
 for(const [title,value,note] of stats){const card=put(el('gradeStats'),'div','','card stat');put(card,'div',title,'tag');put(card,'strong',value);put(card,'small',note)}
 el('gradeNotice').textContent=failed?failed+' result file(s) could not be read; averages may be incomplete.':'Published results only. Pending points are excluded, not treated as zero. Missing first attempts are not replaced by retakes.';
 if(failed)el('gradeNotice').className='err';
 const groups=[...new Set(catalog.quizzes.map(q=>q.topic))];
 for(const topic of groups){const matching=catalog.quizzes.filter(q=>q.topic===topic).map(q=>rows.get(q.day)).filter(Boolean);const graded=matching.filter(r=>G.score(r.latest).complete);const item=put(el('gradeTopics'),'div','','grade-topic');put(item,'b',topic);put(item,'span',graded.length?(graded.reduce((n,r)=>n+G.score(r.latest).earned,0)/graded.length).toFixed(1)+'% · '+graded.length+' graded':'No full grades yet');}
 const weak=el('gradeReview');if(!s.weak.length)put(weak,'p','Topics needing review will appear as answers are graded.');else{const ul=put(weak,'ul','');for(const w of s.weak){const li=put(ul,'li','Day '+w.day+' · '+w.tag+' · '+w.earned+'/'+w.points+' — ');const a=put(li,'a','Review feedback');a.href='quizzes.html?day='+w.day;}}
 function render(){el('gradeRows').replaceChildren();const filter=el('gradeFilter').value,term=el('gradeSearch').value.toLowerCase();
 for(const q of catalog.quizzes){const r=rows.get(q.day);if(filter==='recorded'&&!r||filter==='pending'&&(!r||G.score(r.latest).complete)||filter==='graded'&&(!r||!G.score(r.latest).complete))continue;if(term&&!('day '+q.day+' '+q.title+' '+q.topic).toLowerCase().includes(term))continue;
 const card=put(el('gradeRows'),'article','','grade-row');const title=put(card,'div','');put(title,'b','Day '+q.day+' · '+q.title);put(title,'small',q.topic+' · '+q.assessment);
 const values=put(card,'div','','grade-values');put(values,'p','First: '+G.label(r?.first));put(values,'p','Latest: '+G.label(r?.latest));if(r){put(values,'small',r.attempts+' submitted attempt'+(r.attempts===1?'':'s')+' · '+[...new Set(r.latest.items.map(i=>i.method))].join(', '));if(r.first.quiz_version!==r.latest.quiz_version)put(values,'small','First and latest use different quiz versions.');for(const c of r.latest.corrections||[])put(values,'small','Correction Q'+c.question_id+': '+c.earned+'/'+c.points+' (does not replace the original mark)');}
 const a=put(card,'a',r?'Answers & feedback ↗':'Take quiz ↗');a.href='quizzes.html?day='+q.day;
 }
 if(!el('gradeRows').children.length)put(el('gradeRows'),'p','No quiz records match this view.');
 }
 el('gradeFilter').onchange=render;el('gradeSearch').oninput=render;render();
})().catch(e=>{document.getElementById('gradeNotice').textContent='Could not load the gradebook. Refresh or open quiz-results on GitHub.';document.getElementById('gradeNotice').className='err';});
