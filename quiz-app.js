'use strict';
const $=id=>document.getElementById(id),G=QuizGrades;
let bank,current,packet,remote,busy=false;
const filename=d=>'day-'+String(d).padStart(3,'0')+'.json';
const storageKey=d=>'journey-quiz-v1-'+d;
function put(parent,tag,text,cls){const e=document.createElement(tag);e.textContent=String(text??'');if(cls)e.className=cls;parent.append(e);return e;}
function notice(text,error=false){$('notice').textContent=text;$('notice').className=error?'error':'';}
function readLocal(day){try{return JSON.parse(localStorage.getItem(storageKey(day))||'null')}catch(e){notice('Browser storage could not be read. Keep this page open until your answers are saved to GitHub.',true);return null}}
function saveLocal(draft){try{localStorage.setItem(storageKey(current.day),JSON.stringify({schema:1,draft,packet}));return true}catch(e){notice('Browser storage is unavailable or full. Keep this page open until your answers are saved to GitHub.',true);return false}}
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
  if(!remote.attempts.some(x=>x.id===a.id)){
   const save=put(block,'button',QuizSync.ready()?'Publish this attempt to GitHub':'Connect to publish this attempt');
   save.type='button';save.disabled=busy;save.onclick=()=>{if(QuizSync.ready())publish(a);else{$('setup').open=true;$('access').focus()}};
  }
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

}
async function loadDay(day){
 current=bank.quizzes.find(q=>q.day===day)||bank.quizzes[0];$('day').value=current.day;document.title='Day '+current.day+' quiz · Arshdeep Dhaliwal';
 $('title').textContent='Day '+current.day+' · '+current.title;$('subtitle').textContent=current.assessment+' · '+current.questions.length+' questions · 100 points · About '+current.minutes+' minutes';
 $('quizForm').hidden=true;$('results').hidden=true;$('published').hidden=true;notice('Loading saved results…');
 const local=readLocal(current.day);remote={schema:1,day:current.day,attempts:[]};
 try{const response=await fetch('quiz-results/'+filename(current.day)+'?v='+Date.now(),{cache:'no-store'});if(response.ok){remote=G.valid(await response.json());if(remote.day!==current.day)throw Error('Wrong day in published file.')}else if(response.status!==404)throw Error('Could not check published records.');}
 catch(e){notice('Published history is unavailable. GitHub saves will recheck the latest record.',true);}
 try{packet=G.merge(remote,local?.packet,current.day)}catch(e){packet=remote;notice('The local result file could not be read. Your published results are preserved.',true);}
 if(remote.attempts.length){$('published').hidden=false;$('legacyNote').hidden=current.day!==1;$('publishedSummary').replaceChildren();const o=G.ordered(remote);put($('publishedSummary'),'p','First attempt: '+G.label(o[0]));put($('publishedSummary'),'p','Latest attempt: '+G.label(o.at(-1)));}
 const saved=local?.draft?.version===current.version?local.draft:null;
 if(saved||!packet.attempts.length)showForm(saved);
 showRecords();updateMode();if(!$('notice').classList.contains("error"))notice('Drafts save in this browser. Submitted answers unlock feedback.');
}
$('quizForm').addEventListener('input',()=>saveLocal(draft()));
$('quizForm').addEventListener('submit',event=>{
 event.preventDefault();if(busy||$('quizForm').hidden)return;if(!$('quizForm').reportValidity())return;
 const response=answers();if(current.questions.some(q=>q.kind==='written'&&!response[q.id].trim())){notice('Answer every question before submitting.',true);return;}
 const attempt=G.makeAttempt(current,response,$('support').value,crypto.randomUUID(),new Date().toISOString());packet.attempts.push(attempt);G.valid(packet);const stored=saveLocal(null);$('quizForm').hidden=true;showRecords();$('syncStatus').textContent=stored?'Saved on this device. Connect to publish this attempt.':'Keep this page open. Browser storage failed.';if(QuizSync.ready())publish(attempt);$('results').scrollIntoView({behavior:'smooth'});
});
$('retake').onclick=()=>{showForm(null);saveLocal(draft());$('quizForm').scrollIntoView({behavior:'smooth'});notice('New attempt. Earlier submitted answers and marks are preserved.');};
function updateMode(){
 const on=QuizSync.ready();
 $('connection').textContent=on?'Connected as arshddha · Automatic publishing on':'Practice mode · Saved on this device';
 $('setup').hidden=on;$('disconnect').hidden=!on;
 $('sendQuiz').textContent=on?'Submit & publish to GitHub':'Submit practice locally';
 $('mode').textContent=on?'Submitting makes these answers and grades public. Check for private information first.':'Connect GitHub above before submitting to publish automatically.';
 for(const id of ['connect','disconnect','day','retake','sendQuiz'])$(id).disabled=busy;
}
$('connect').onclick=async()=>{
 if(busy)return;
 const value=$('access').value.trim();$('access').value='';busy=true;updateMode();
 $('connection').textContent='Checking your GitHub account…';
 try{await QuizSync.connect(value);busy=false;updateMode();showRecords();$('syncStatus').textContent='Connected. You can publish any local attempt using its own button.'}
 catch(e){busy=false;updateMode();$('connection').textContent='Unable to connect. '+e.message}
};
$('disconnect').onclick=()=>{QuizSync.disconnect();updateMode();showRecords();$('syncStatus').textContent='Disconnected.'};
window.addEventListener('pagehide',()=>{QuizSync.disconnect();$('access').value=''});
window.addEventListener('pageshow',()=>{if(current&&!QuizSync.ready()){updateMode();showRecords()}});
async function publish(attempt){
 if(busy)return;
 busy=true;updateMode();showRecords();$('syncStatus').textContent='Saving to GitHub… Keep this page open.';
 try{
  remote=await QuizSync.save(current.day,attempt);
  packet=G.merge(remote,packet,current.day);
  saveLocal($('quizForm').hidden?null:draft());
  const ordered=G.ordered(remote);
  $('published').hidden=false;$('legacyNote').hidden=current.day!==1;
  $('publishedSummary').textContent='Latest attempt · '+G.label(ordered.at(-1));
  $('syncStatus').textContent='Saved to GitHub. The gradebook updates when GitHub Pages finishes publishing. Written work awaits review.';
 }catch(e){$('syncStatus').textContent='GitHub save unconfirmed. '+e.message+' Keep this tab open and retry this same attempt.'}
 finally{busy=false;updateMode();showRecords()}
}
$('day').onchange=async()=>{const day=Number($('day').value);$('day').disabled=true;$('syncStatus').textContent='';history.replaceState(null,'','?day='+day);try{await loadDay(day)}finally{$('day').disabled=false}};
(async()=>{const res=await fetch('quizzes.json');if(!res.ok)throw Error('Could not load quizzes.');bank=await res.json();for(const q of bank.quizzes){const option=put($('day'),'option','Day '+q.day+' · '+q.title);option.value=q.day;}await loadDay(Number(new URLSearchParams(location.search).get('day'))||1);})().catch(e=>notice(e.message,true));
