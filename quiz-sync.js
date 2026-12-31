'use strict';
// Only the current page holds the credential. Never serialize it with attempts.
const QuizSync=(()=>{
 const api='https://api.github.com/repos/arshddha/data-science-journey/contents/quiz-results/';
 let key='';
 const errors={401:'Reconnect with a valid token.',403:'Check repository access, Contents write permission and GitHub rate limits.',409:'Another edit arrived. Try saving again.',422:'GitHub rejected this change. Check branch rules and try again.'};
 async function request(url,options={}){
  if(!key)throw Error('Connect GitHub to publish.');
  const res=await fetch(url,{...options,signal:AbortSignal.timeout(25000),cache:'no-store',credentials:'omit',redirect:'error',referrerPolicy:'no-referrer',headers:{Accept:'application/vnd.github+json',Authorization:'Bearer '+key,...(options.body?{'Content-Type':'application/json'}:{})}});
  if(res.status===401)key='';
  return res;
 }
 function check(res){if(!res.ok)throw Error(errors[res.status]||'GitHub returned '+res.status+'. Check your connection and retry.')}
 async function connect(value){
  key='';
  if(!/^github_pat_[a-zA-Z0-9_]+$/.test(value))throw Error('Use a fine-grained GitHub token.');
  key=value;
  try{
   const res=await request('https://api.github.com/user');check(res);
   if((await res.json()).login.toLowerCase()!=='arshddha')throw Error('Only arshddha can publish portfolio grades.');
  }catch(e){key='';throw e}
 }
 function encode(data){
  const bytes=new TextEncoder().encode(JSON.stringify(data,null,2)+'\n');
  if(bytes.length>1000000)throw Error('Result history exceeds the safe file size. Keep the local attempt and request a review.');
  let text='';for(let i=0;i<bytes.length;i+=8192)text+=String.fromCharCode(...bytes.subarray(i,i+8192));
  return btoa(text);
 }
 async function save(day,attempt){
  if(!Number.isInteger(day)||day<1||day>156)throw Error('Invalid quiz day.');
  const url=api+'day-'+String(day).padStart(3,'0')+'.json';
  for(let retry=0;retry<3;retry++){
   const res=await request(url+'?ref=main');
   let data={schema:1,day,attempts:[]},sha;
   if(res.status!==404){
    check(res);const file=await res.json();
    if(!file.sha||file.encoding!=='base64'||!file.content)throw Error('Cannot read the existing record safely.');
    sha=file.sha;
    data=QuizGrades.valid(JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(Uint8Array.from(atob(file.content),c=>c.charCodeAt(0)))));
    if(data.day!==day)throw Error('Existing record has the wrong day.');
   }
   if(data.attempts.some(a=>a.id===attempt.id))return data;
   data.attempts.push(attempt);QuizGrades.valid(data);
   const write=await request(url,{method:'PUT',body:JSON.stringify({message:'Submit Day '+day+' quiz attempt',branch:'main',sha,content:encode(data)})});
   if(retry<2&&(write.status===409||write.status===422))continue;
   check(write);return data;
  }
 }
 return {connect,save,ready:()=>!!key,disconnect:()=>{key=''}};
})();