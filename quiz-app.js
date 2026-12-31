'use strict';
const $=id=>document.getElementById(id),G=QuizGrades;
let bank,current,packet,remote,canPublish=true;
const filename=d=>'day-'+String(d).padStart(3,'0')+'.json';
const storageKey=d=>'journey-quiz-v1-'+d;
function put(parent,tag,text,cls){const e=document.createElement(tag);e.textContent=String(text??'');if(cls)e.className=cls;parent.append(e);return e;}
function notice(text,error=false){$('notice').textContent=text;$('notice').className=error?'error':'';}
function readLocal(day){try{return JSON.parse(localStorage.getItem(storageKey(day))||'null')}catch(e){notice('Browser storage could not be read. Download your result before leaving this page.',true);return null}}
function saveLocal(draft){try{localStorage.setItem(storageKey(current.day),JSON.stringify({schema:1,draft,packet}));return true}catch(e){notice('Browser storage is unavailable or full. Download your result before leaving this page.',true);return false}}
function answers(){const result={};for(const q of current.questions){if(q.kind==='choice'){const checked=document.querySelector('input[name="'+q.id+'"]:checked');result[q.id]=checked?Number(checked.value):null}else result[q.id]=$('answer-'+q.id).value;}return result;}
function draft(){return {version:current.version,answers:answers(),support:$('support').value};}
function showForm(saved){$('quizForm').hidden=false;$('questions').replaceChildren();$('referenceText').textContent=current.reference;
 for(const [i,q] of current.questions.entries()){
  const f=put($('questions'),'fieldset','');put(f,'legend',(i+1)+'. '+q.prompt+' ('+q.points+' points)');
  if(q.kind==='choice')q.options.forEach((option,j)=>{const label=put(f,'label','','option'),input=document.createElement('input');input.type='radio';input.name=q.id;input.value=j;input.required=true;input.checked=saved?.answers?.[q.id]===j;label.append(input);put(label,'span',option)});
  else{const area=document.createElement('textarea');area.id='answer-'+q.id;area.required=true;area.setAttribute('aria-label','Answer question '+(i+1));area.value=saved?.answers?.[q.id]||'';f.append(area);put(f,'small','Include your work, expected result and explanation. “I don’t know yet” is a valid honest submission.','muted')}
 }
 $('support').value=saved?.support||'';
}
function showRecords(){
 $('results').hidden=packet.attempts.length===0;$('resultList').replaceChildren();
 const ordered=G.ordered(packet);
 for(const [i,a] of ordered.entries()){
  const block=put($('resultList'),'details','');block.open=i===ordered.length-1;
  put(block,'summary','Attempt '+(i+1)+' · '+G.label(a));
  put(block,'p',new Date(a.submitted_at).toLocaleString()+' · Support: '+a.support);
  put(block,'p','Review: '+[...new Set(a.items.map(x=>x.method))].join(', '),'badge');
  if(a.source)put(block,'p',a.source,'muted');
  for(const item of a.items){
   const row=put(block,'details','','question-result');put(row,'summary',item.id+' · '+(item.earned===null?'Pending':item.earned+'/'+item.points)+' · '+item.tag);
   put(row,'p',item.prompt);put(row,'h3','Your answer');
   const answer=typeof item.answer==='number'&&item.options?item.options[item.answer]:item.answer;
   put(row,'pre',answer??'No answer recovered.');put(row,'p',item.feedback,'feedback');
   if(item.rubric){put(row,'h3','Review rubric');const list=put(row,'ul','');for(const criterion of item.rubric)put(list,'li',criterion.points+' points: '+criterion.text+' '+criterion.guide)}
  }
  for(const c of a.corrections||[]){const box=put(block,'details','');put(box,'summary','Correction: Question '+c.question_id+' · '+c.earned+'/'+c.points+' · '+c.method);put(box,'pre',c.answer);put(box,'p',c.feedback);}
 }
 $('download').textContent='Download '+filename(current.day);$('download').disabled=!canPublish;
 $('saveState').textContent='Public grades update only after this result file is saved in quiz-results on GitHub. Written answers remain pending until reviewed.';
}
async function loadDay(day){
 current=bank.quizzes.find(q=>q.day===day)||bank.quizzes[0];$('day').value=current.day;document.title='Day '+current.day+' quiz · Arshdeep Dhaliwal';
 $('title').textContent='Day '+current.day+' · '+current.title;$('subtitle').textContent=current.assessment+' · '+current.questions.length+' questions · 100 points · About '+current.minutes+' minutes';
 $('quizForm').hidden=true;$('results').hidden=true;$('published').hidden=true;notice('Loading saved results…');canPublish=true;
 const local=readLocal(current.day);remote={schema:1,day:current.day,attempts:[]};
 try{const response=await fetch('quiz-results/'+filename(current.day)+'?v='+Date.now(),{cache:'no-store'});if(response.ok){remote=G.valid(await response.json());if(remote.day!==current.day)throw Error('Wrong day in published file.')}else if(response.status!==404)throw Error('Could not check published records.');}
 catch(e){canPublish=false;notice('Published results could not be checked. You can keep working, but reload successfully before exporting so earlier attempts are preserved.',true);}
 try{packet=G.merge(remote,local?.packet,current.day)}catch(e){packet=remote;notice('The local result file could not be read. Your published results are preserved.',true);}
 if(remote.attempts.length){$('published').hidden=false;$('legacyNote').hidden=current.day!==1;$('publishedSummary').replaceChildren();const o=G.ordered(remote);put($('publishedSummary'),'p','First attempt: '+G.label(o[0]));put($('publishedSummary'),'p','Latest attempt: '+G.label(o.at(-1)));}
 const saved=local?.draft?.version===current.version?local.draft:null;
 if(saved||!packet.attempts.length)showForm(saved);
 showRecords();if(canPublish)notice('Drafts save in this browser. Submitted answers unlock feedback.');
}
$('quizForm').addEventListener('input',()=>saveLocal(draft()));
$('quizForm').addEventListener('submit',event=>{
 event.preventDefault();if(!$('quizForm').reportValidity())return;
 const response=answers();if(current.questions.some(q=>q.kind==='written'&&!response[q.id].trim())){notice('Answer every question before submitting.',true);return;}
 const attempt=G.makeAttempt(current,response,$('support').value,crypto.randomUUID(),new Date().toISOString());packet.attempts.push(attempt);G.valid(packet);saveLocal(null);$('quizForm').hidden=true;showRecords();notice('Attempt saved locally. Your automatic score is ready; written work awaits review.');$('results').scrollIntoView({behavior:'smooth'});
});
$('retake').onclick=()=>{showForm(null);saveLocal(draft());$('quizForm').scrollIntoView({behavior:'smooth'});notice('New attempt. Earlier submitted answers and marks are preserved.');};
$('download').onclick=async()=>{
 $('download').disabled=true;
 try{const res=await fetch('quiz-results/'+filename(current.day)+'?v='+Date.now(),{cache:'no-store'});if(res.ok){const fresh=G.valid(await res.json());if(fresh.day!==current.day)throw Error('Wrong published day.');packet=G.merge(fresh,packet,current.day)}else if(res.status!==404)throw Error('Could not verify earlier published attempts.');
  G.valid(packet);saveLocal($('quizForm').hidden?null:draft());
  const blob=new Blob([JSON.stringify(packet,null,2)+'\n'],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=filename(current.day);a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);showRecords();notice('Downloaded '+filename(current.day)+'. Review it, then upload it to quiz-results on GitHub or give it to ChatGPT for rubric review.');
 }catch(e){notice('Export paused: '+e.message+' Reload and try again; your local attempt remains saved.',true)}finally{$('download').disabled=!canPublish;}
};
$('day').onchange=()=>{location.href='quizzes.html?day='+$('day').value};
(async()=>{const res=await fetch('quizzes.json');if(!res.ok)throw Error('Could not load quizzes.');bank=await res.json();for(const q of bank.quizzes){const option=put($('day'),'option','Day '+q.day+' · '+q.title);option.value=q.day;}await loadDay(Number(new URLSearchParams(location.search).get('day'))||1);})().catch(e=>notice(e.message,true));
