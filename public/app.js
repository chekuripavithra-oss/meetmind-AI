const $=s=>document.querySelector(s),app=$('#app');
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>`&#${c.charCodeAt(0)};`);
let db={meetings:[],tasks:[]};let queue=Promise.resolve(),q='',pri='All',timer=null;
const put=()=>fetch('/api/data',{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify(db)}).then(r=>{if(!r.ok)throw 0});
const save=()=>{queue=queue.then(put).catch(()=>alert('Could not save. Check that the server is running.'))};
const hit=(...v)=>v.join(' ').toLowerCase().includes(q.toLowerCase());
const today=()=>new Date().toLocaleDateString('en-CA');
const overdue=t=>t.due&&t.due<today()&&t.status!=='Completed';
const search=label=>`<input id="q" type="search" placeholder="${label}" aria-label="${label}" value="${esc(q)}">`;
function download(name,text,type){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([text],{type}));a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)}
const report=m=>{const r=m.result,l=a=>(a||[]).map(x=>'- '+x).join('\n');return `# ${m.title}\n${m.date}${r.demo?'\nDEMO SAMPLE OUTPUT':''}\n\n## Overview\n${r.overview}\n\n## Summary\n${r.summary}\n\n## Discussion points\n${l(r.points)}\n\n## Decisions\n${l(r.decisions)}\n\n## Conclusions\n${l(r.conclusions)}\n\n## Tasks\n${l(db.tasks.filter(t=>t.meeting===m.id).map(t=>`${t.name} (${t.status}, ${t.priority}) Assigned: ${t.assignee||'Not mentioned'}, Deadline: ${t.deadline||'Not mentioned'}`))}\n\n## Transcript\n${m.text}\n`};
const csv=()=>[['Task','Description','Assignee','Priority','Deadline','Due date','Status'],...db.tasks.map(t=>[t.name,t.description,t.assignee,t.priority,t.deadline,t.due,t.status])].map(r=>r.map(v=>{v=String(v??'');if(/^[=+\-@]/.test(v))v="'"+v;return '"'+v.replace(/"/g,'""')+'"'}).join(',')).join('\n');
const id=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,7);
const STAT=['Pending','In Progress','Completed'],PRI=['High','Medium','Low'];
let demo=false,draft={title:'',text:''},current=null,filter='All',rec=null,editing=null,busy=false;
const SAMPLE='Priya: The demo is next week. Rahul, please finish the login-free dashboard by Friday, it is urgent. Anita will prepare the slides. We decided to use browser speech recognition. Someone should test on mobile.';
const DEMO={overview:'Sample meeting about preparing a project demo.',summary:'The team assigned demo preparation work and chose browser speech recognition.',points:['Demo is next week','Mobile testing is needed'],decisions:['Use browser speech recognition'],conclusions:['Work is split before the demo'],tasks:[{name:'Finish dashboard',description:'Complete the login-free dashboard',assignee:'Rahul',priority:'High',deadline:'Friday'},{name:'Prepare slides',description:'Slides for the demo',assignee:'Anita',priority:'Medium',deadline:''},{name:'Test on mobile',description:'Check the app on a phone',assignee:'',priority:'Medium',deadline:''}]};
const opts=(a,v)=>a.map(x=>`<option ${x===v?'selected':''}>${x}</option>`).join('');
const btn=(label,act,arg='',cls='')=>`<button class="${cls}" data-a="${act}" data-id="${arg}">${label}</button>`;
const taskCard=t=>`<div class="card"><b>${esc(t.name)}</b> <span class="tag ${t.status.replace(' ','')}">${t.status}</span><div>${esc(t.description)}</div>
<small>Assigned: ${esc(t.assignee)||'Not mentioned'}, Priority: ${t.priority}, Deadline: ${esc(t.deadline)||'Not mentioned'}${t.due?`, Due: ${esc(t.due)}`:''}</small>${overdue(t)?' <span class="tag late">Overdue</span>':''}
<div class="row"><select data-status="${t.id}" aria-label="Status">${opts(STAT,t.status)}</select>${btn('Edit','edit',t.id)}${btn('Delete','del',t.id)}</div></div>`;
const taskList=a=>a.map(taskCard).join('')||'<p>No tasks here yet.</p>';
const views={
dashboard(){const t=db.tasks,c=s=>t.filter(x=>x.status===s).length,n=t.length||1,done=c('Completed'),prog=c('In Progress');
 const d1=done/n*100,d2=d1+prog/n*100,d3=d2+c('Pending')/n*100;
 const panel=(h,body)=>`<section class="panel"><h3>${h}</h3>${body}</section>`;
 const empty=(i,msg)=>`<div class="empty"><span>${i}</span>${msg}</div>`;
 const due=t.filter(x=>x.due&&x.status!=='Completed').sort((a,b)=>a.due.localeCompare(b.due)).slice(0,4);
 return `<header class="banner"><div><h1>Dashboard</h1><p>Turn every meeting into clear actions.</p></div>${btn('🎤 Start New Meeting','new')}</header>
 <div class="stats">${[['📅','Total meetings',db.meetings.length,'#2f6bed'],['📝','Total summaries',db.meetings.filter(m=>m.result).length,'#7c3aed'],['📋','Total tasks',t.length,'#c026d3'],['⏳','Pending tasks',c('Pending'),'#d97706'],['🚀','In progress',prog,'#0891b2'],['✅','Completed tasks',done,'#16a34a']].map(([i,l,v,col])=>`<div class="stat" style="--c:${col}"><span>${i}</span><div><b>${v}</b>${l}</div></div>`).join('')}</div>
 <div class="two">${panel('Task progress',`<div class="chart"><div class="donut" style="background:conic-gradient(#16a34a 0 ${d1}%,#0891b2 0 ${d2}%,#f59e0b 0 ${d3}%,#e8e6f6 0)"><b>${Math.round(d1)}%<small>done</small></b></div><ul><li style="--c:#16a34a">Completed: ${done}</li><li style="--c:#0891b2">In progress: ${prog}</li><li style="--c:#f59e0b">Pending: ${c('Pending')}</li></ul></div>`)}
 ${panel('Open tasks by priority',PRI.map((p,i)=>{const v=t.filter(x=>x.priority===p&&x.status!=='Completed').length;return `<div class="bar">${p} <b>${v}</b><i><em style="width:${v/n*100}%;background:${['#ef4444','#f59e0b','#22c55e'][i]}"></em></i></div>`}).join(''))}
 ${panel('Upcoming and overdue',due.length?taskList(due):empty('🗓️','No due dates yet. Add one to a task to see it here.'))}
 ${panel('Recent meetings',db.meetings.length?db.meetings.slice(0,4).map(m=>`<div class="recent"><div><b>${esc(m.title)}</b><small>${esc(m.date)}</small></div>${btn('Open','open',m.id)}</div>`).join(''):empty('🎙️','No meetings yet. Start one to see it here.'))}</div>`},
new(){return `<h1>New Meeting</h1><input id="title" placeholder="Meeting title" value="${esc(draft.title)}">
 <div class="row">${btn('🎤 Start Recording','start','','main')}${btn('⏹ Stop Recording','stop')}<select id="lang" aria-label="Speech language"><option value="en-IN">English (India)</option><option value="en-US">English (US)</option><option value="hi-IN">Hindi</option><option value="te-IN">Telugu</option></select></div>
 <p id="state" role="status">Not recording</p><p id="live"></p><label>Or upload a .txt transcript<input type="file" id="file" accept=".txt,text/plain"></label>
 <textarea id="text" rows="12" placeholder="Speak, or type / paste the meeting text here">${esc(draft.text)}</textarea>
 <div class="row">${btn('Generate AI Summary','gen','','main')}${btn('Load sample text','sample')}</div>`},
summary(){const m=db.meetings.find(m=>m.id===current)||db.meetings[0];if(!m)return '<h1>AI Summary</h1><p>Record a meeting to see its summary.</p>';current=m.id;const r=m.result;
 const area=(k,l,v)=>`<h3>${l}</h3><textarea id="${k}" rows="3">${esc(v)}</textarea>`;
 return `<h1>${esc(m.title)}</h1><p>${esc(m.date)}</p>${r.demo?'<div class="demo">Demo mode: this is sample output, not an analysis of your transcript.</div>':''}
 ${area('overview','Meeting overview',r.overview)}${area('summary','Short summary',r.summary)}${area('points','Important discussion points (one per line)',(r.points||[]).join('\n'))}${area('decisions','Key decisions',(r.decisions||[]).join('\n'))}${area('conclusions','Important conclusions',(r.conclusions||[]).join('\n'))}
 <div class="row">${btn('Save changes','savesum','','main')}${btn('Regenerate','regen')}${btn('Download report','report')}${btn('Print / Save PDF','print')}${btn('Rename','rename')}${btn('Delete meeting','delm')}</div><h3>Transcript</h3><pre class="card">${esc(m.text)}</pre><h3>Extracted tasks</h3>${taskList(db.tasks.filter(t=>t.meeting===m.id))}`},
tasks(){const e=editing==='new'?{priority:'Medium',status:'Pending'}:db.tasks.find(t=>t.id===editing);
 return `<h1>Task Tracking</h1><div class="row">${['All',...STAT].map(s=>btn(s,'filter',s,s===filter?'main':'')).join('')}${btn('Add task','edit','new')}${btn('Export CSV','csv')}<select id="pri" aria-label="Priority filter">${opts(['All',...PRI],pri)}</select></div>${search('Search tasks or people')}
 ${e?`<div class="card">${[['name','Task name'],['description','Description'],['assignee','Assigned person'],['deadline','Deadline']].map(([k,l])=>`<label>${l}<input id="f_${k}" value="${esc(e[k])}"></label>`).join('')}<label>Due date (optional)<input type="date" id="f_due" value="${esc(e.due)}"></label><label>Priority<select id="f_priority">${opts(PRI,e.priority)}</select></label><label>Status<select id="f_status">${opts(STAT,e.status)}</select></label>${btn('Save task','savetask','','main')} ${btn('Cancel','cancel')}</div>`:''}
 ${taskList(db.tasks.filter(t=>(filter==='All'||t.status===filter)&&(pri==='All'||t.priority===pri)&&hit(t.name,t.description,t.assignee)))}`},
history(){return `<h1>Meeting History</h1>${search('Search title, summary or transcript')}${db.meetings.filter(m=>hit(m.title,m.text,m.result.summary)).map(m=>`<div class="card"><b>${esc(m.title)}</b><div>${esc(m.date)}, ${db.tasks.filter(t=>t.meeting===m.id).length} tasks</div><p>${esc(m.result.summary)}</p>${btn('Open','open',m.id)}</div>`).join('')||'<p>No saved meetings yet.</p>'}`}
};
function render(){
 const p=location.hash.slice(1);
 if(!views[p]){stop();app.innerHTML=`<div class="hero"><b>MeetMind AI</b><h1>Turn Every Meeting into Clear Actions.</h1><p>Convert meeting conversations into text, generate AI summaries and automatically track important tasks.</p>${btn('Get Started','go','dashboard','main')}</div>`;return}
 if(p!=='new')stop();
 app.innerHTML=`<div class="shell"><nav>${[['dashboard','🏠 Dashboard'],['new','🎤 New Meeting'],['summary','✨ AI Summary'],['tasks','✅ Task Tracking'],['history','🕘 Meeting History']].map(([k,l])=>`<a href="#${k}" class="${k===p?'on':''}">${l}</a>`).join('')}</nav><main>${demo?'<div class="demo">Demo mode: no AI key set. Summaries show sample data.</div>':''}${views[p]()}</main></div>`;
}
const go=p=>{if(location.hash==='#'+p)render();else location.hash=p};
const state=(s,on)=>{const e=$('#state');if(e){e.textContent=s;e.className=on?'rec':''}};
function start(){
 const SR=window.SpeechRecognition||window.webkitSpeechRecognition;
 if(!SR)return state('Speech recognition is not supported here. Use Chrome or Edge, or type the text.');
 if(rec)return;
 const r=new SR();rec=r;r.lang=$('#lang').value;r.continuous=true;r.interimResults=true;
 r.onresult=e=>{let live='';for(let i=e.resultIndex;i<e.results.length;i++){const s=e.results[i][0].transcript;if(e.results[i].isFinal){draft.text+=(draft.text?' ':'')+s.trim();if($('#text'))$('#text').value=draft.text}else live+=s}if($('#live'))$('#live').textContent=live};
 r.onerror=e=>{if(e.error==='no-speech')return;if(rec===r)rec=null;state('Recording stopped: '+e.error+'. Check microphone permission and internet.')};
 r.onend=()=>{if(rec===r)try{r.start()}catch{rec=null;state('Recording stopped')}};
 r.start();state('● Recording… speak now',true);
 let n=0;clearInterval(timer);timer=setInterval(()=>{if(rec)state(`● Recording ${Math.floor(++n/60)}:${String(n%60).padStart(2,'0')}, ${draft.text.split(/\s+/).filter(Boolean).length} words`,true);else clearInterval(timer)},1000);
}
function stop(){if(rec){const r=rec;rec=null;r.stop();state('Recording stopped')}}
async function analyse(text,date){
 if(demo)return {...DEMO,demo:true};
 const r=await fetch('/api/summarize',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({transcript:text,date})});
 const d=await r.json();if(!r.ok)throw new Error(d.error);return d;
}
async function generate(old,b){
 const text=old?old.text:draft.text.trim();
 if(!text)return alert('Record or type the meeting text first.');
 if(old&&!confirm('Regenerate? This replaces the summary and this meeting\'s AI tasks, including their edits and status.'))return;
 if(busy)return;busy=true;b.disabled=true;b.textContent='Generating…';
 try{
  const date=old?old.date:new Date().toLocaleString();
  const {tasks=[],...result}=await analyse(text,date);
  const m=old||{id:id(),title:draft.title.trim()||'Meeting '+(db.meetings.length+1),date,text};
  m.result=result;
  if(!old){db.meetings.unshift(m);draft={title:'',text:''}}
  db.tasks=db.tasks.filter(t=>!(t.ai&&t.meeting===m.id));
  db.tasks.push(...tasks.map(t=>({...t,priority:PRI.includes(t.priority)?t.priority:'Medium',id:id(),meeting:m.id,ai:true,status:'Pending'})));
  current=m.id;save();go('summary');
 }catch(e){alert('Could not generate: '+e.message);render()}
 finally{busy=false}
}
app.addEventListener('input',e=>{if(e.target.id==='title')draft.title=e.target.value;if(e.target.id==='text')draft.text=e.target.value});
app.addEventListener('input',e=>{if(e.target.id==='q'){q=e.target.value;const p=e.target.selectionStart;render();const n=$('#q');n.focus();try{n.setSelectionRange(p,p)}catch{}}});
app.addEventListener('change',async e=>{
 if(e.target.id==='pri'){pri=e.target.value;return render()}
 if(e.target.id==='file'){const f=e.target.files[0];if(f){if(f.size>150000)return alert('File is too large (150 KB maximum).');draft.text=await f.text();render()}return}
const i=e.target.dataset.status;if(i){db.tasks.find(t=>t.id===i).status=e.target.value;save();render()}});
app.addEventListener('click',e=>{
 const b=e.target.closest('[data-a]');if(!b)return;const {a,id:x}=b.dataset;
 const m=db.meetings.find(m=>m.id===current);
 if(a==='go')go(x);
 if(a==='new'){draft={title:'',text:''};go('new')}
 if(a==='start')start();
 if(a==='stop')stop();
 if(a==='sample'){draft.text=SAMPLE;$('#text').value=SAMPLE}
 if(a==='gen'){stop();generate(null,b)}
 if(a==='regen')generate(m,b);
 if(a==='savesum'){for(const k of ['overview','summary'])m.result[k]=$('#'+k).value;for(const k of ['points','decisions','conclusions'])m.result[k]=$('#'+k).value.split('\n').filter(Boolean);save();b.textContent='Saved'}
 if(a==='report')download(m.title.replace(/[^\w-]+/g,'_')+'.md',report(m),'text/markdown');
 if(a==='print')print();
 if(a==='csv')download('tasks.csv','\ufeff'+csv(),'text/csv');
 if(a==='rename'){const n=prompt('Meeting title',m.title)?.trim();if(n){m.title=n;save();render()}}
 if(a==='delm'&&confirm('Delete this meeting and its tasks?')){db.meetings=db.meetings.filter(y=>y!==m);db.tasks=db.tasks.filter(t=>t.meeting!==m.id);current=null;save();go('history')}
 if(a==='open'){current=x;go('summary')}
 if(a==='filter'){filter=x;render()}
 if(a==='edit'){editing=x;go('tasks');scrollTo(0,0)}
 if(a==='cancel'){editing=null;render()}
 if(a==='del'&&confirm('Delete this task?')){db.tasks=db.tasks.filter(t=>t.id!==x);save();render()}
 if(a==='savetask'){const v={};for(const k of ['name','description','assignee','deadline','due','priority','status'])v[k]=$('#f_'+k).value.trim();
  if(!v.name)return alert('Enter a task name.');
  if(editing==='new')db.tasks.push({...v,id:id()});else Object.assign(db.tasks.find(t=>t.id===editing),v);
  editing=null;save();render()}
});
addEventListener('hashchange',()=>{q='';render()});
Promise.all(['/api/status','/api/data'].map(u=>fetch(u).then(r=>{if(!r.ok)throw 0;return r.json()}))).then(([s,d])=>{demo=s.demo;db=d;render()}).catch(()=>app.textContent='Cannot reach the server. Run npm start and reload.');
