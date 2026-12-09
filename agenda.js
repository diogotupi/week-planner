const key = 'tupi-agenda-local-v1';
const get = (id) => document.getElementById(id);
const kinds = { trabalho:'Mafalda / trabalho', estudo:'Estudo', dharma:'Dharma', lazer:'Tempo livre', show:'Show / ensaio', opcional:'Se der', pessoal:'Pessoal' };
const zone = 'America/Sao_Paulo';
let plan, done = [], selected = 0;
const dateFmt = new Intl.DateTimeFormat('pt-BR',{weekday:'long',timeZone:'UTC'});
const nowFmt = new Intl.DateTimeFormat('sv-SE',{year:'numeric',month:'2-digit',day:'2-digit',timeZone:zone});

function validate(value) {
  const str = (s, n) => typeof s === 'string' && s.trim().length > 0 && s.length <= n;
  const dateOK = (s) => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s) && Number.isFinite(Date.parse(s)) && new Date(s).toISOString().slice(0,10) === s;
  if (!value || value.version !== 1 || !str(value.title,80) || !Array.isArray(value.weeks) || !value.weeks.length || value.weeks.length > 30) throw Error();
  const seen = new Set();
  const weeks = value.weeks.map((w) => {
    if (!str(w.label,40) || !Array.isArray(w.days) || !w.days.length || w.days.length > 7) throw Error();
    return {label:w.label,days:w.days.map((d) => {
      if (!dateOK(d.date) || seen.has(d.date) || !Array.isArray(d.items) || d.items.length > 24) throw Error();
      seen.add(d.date);
      return {date:d.date,items:d.items.map((row) => {
        if (!Array.isArray(row) || !Object.hasOwn(kinds,row[0]) || !str(row[1],75) || !str(row[2],200)) throw Error();
        return row.slice(0,3);
      })};
    })};
  });
  return {version:1,title:value.title,subtitle:str(value.subtitle,160)?value.subtitle:'',note:str(value.note,400)?value.note:'',weeks};
}

function node(tag,text,cls) {
  const n=document.createElement(tag);
  if (text) n.textContent=text;
  if (cls) n.className=cls;
  return n;
}
function save() {
  try { localStorage.setItem(key,JSON.stringify({plan,done})); return true; }
  catch { get('status').textContent='Não deu para salvar neste aparelho. Guarde o arquivo para reabrir o plano.'; return false; }
}
function initialWeek() {
  const today=nowFmt.format();
  const idx=plan.weeks.findIndex(w=>w.days.some(d=>d.date>=today));
  return idx<0?plan.weeks.length-1:idx;
}

function render() {
  get('empty').hidden=Boolean(plan);
  if (!plan) return;
  get('title').textContent=plan.title;
  get('subtitle').textContent=plan.subtitle;
  get('note').textContent=plan.note;
  const nav=get('weeks');
  nav.replaceChildren();
  plan.weeks.forEach((w,i)=>{
    const button=node('button',w.label);
    button.type='button';
    button.setAttribute('aria-pressed',String(i===selected));
    button.onclick=()=>{selected=i;render();get('weeks').children[i].focus();};
    nav.append(button);
  });
  const days=get('days');
  days.replaceChildren();
  for (const day of plan.weeks[selected].days) {
    const card=node('article',null,'day');
    if(day.date===nowFmt.format()) card.classList.add('today');
    const h=node('h2',dateFmt.format(new Date(day.date)));
    const t=node('time',day.date.slice(8)+'/'+day.date.slice(5,7),'date');
    t.dateTime=day.date;
    h.append(t);
    card.append(h);
    const ul=node('ul');
    day.items.forEach(([kind,time,title],i)=>{
      const id=day.date+':'+i;
      const li=node('li');
      li.dataset.kind=kind;
      const info=node('div');
      info.append(node('span',time+' · '+kinds[kind],'entry-meta'),node('span',title,'entry-title'));
      li.append(info);
      if(!['lazer','pessoal','show'].includes(kind)){
        const label=node('label',null,'check');
        const cb=node('input');
        cb.type='checkbox';
        cb.checked=done.includes(id);
        cb.setAttribute('aria-label','Concluir: '+title);
        const sync=()=>li.classList.toggle('is-done',cb.checked);
        sync();
        cb.onchange=()=>{done=cb.checked?[...new Set([...done,id])]:done.filter(x=>x!==id);sync();save();};
        label.append(cb);li.append(label);
      }
      ul.append(li);
    });
    card.append(day.items.length?ul:node('p','Sem blocos planejados.','date'));
    days.append(card);
  }
}

function importPlan(value){
  const next=validate(value);
  if (JSON.stringify(next)!==JSON.stringify(plan)) {
    if(plan && !window.confirm('Substituir o plano salvo e suas marcações neste aparelho?')) return;
    plan=next;
    done=[];
  }
  selected=initialWeek();
  if(save()) get('status').textContent='';
  render();
}

get('import').onclick=()=>get('file').click();
get('file').onchange=async ()=>{
  const input=get('file'), file=input.files[0];
  if(!file) return;
  try{
    if(file.size>160000) throw Error();
    importPlan(JSON.parse(await file.text()));
  }catch{get('status').textContent='Esse arquivo não abriu como plano. Escolha um arquivo de agenda .json válido.';}
  finally{input.value='';}
};

try {
  const saved=JSON.parse(localStorage.getItem(key));
  if(saved){
    plan=validate(saved.plan);
    done=Array.isArray(saved.done)?saved.done.filter(x=>typeof x==='string'):[];
    selected=initialWeek();
  }
} catch {}
render();

if(location.hash.startsWith('#plano=')){
  const fragment=location.hash.slice(7);
  history.replaceState(null,'',location.pathname+location.search);
  (async()=>{
    try{
      if(fragment.length>48000 || !/^[a-zA-Z0-9_-]+$/.test(fragment)) throw Error();
      const bytes=Uint8Array.from(atob(fragment.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0));
      const stream=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));
      const reader=stream.getReader();
      const chunks=[];
      let size=0;
      while(true){
        const {value,done:finished}=await reader.read();
        if(finished) break;
        size+=value.length;
        if(size>160000){void reader.cancel();throw Error();}
        chunks.push(value);
      }
      importPlan(JSON.parse(await new Blob(chunks).text()));
    }catch{get('status').textContent='Não consegui abrir esse link. Use o botão Importar plano com o arquivo .json.';}
  })();
}

if ('serviceWorker' in navigator) navigator.serviceWorker.register('./agenda-sw.js').catch(()=>{});
