'use strict';
const $=s=>document.querySelector(s);
const esc=t=>String(t??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const fmt=n=>Math.round(n).toLocaleString('ru-RU');
const color=n=>esc(+n<db.cfg.low?db.cfg.red:+n<=db.cfg.high?db.cfg.orange:db.cfg.green);
const active=()=>db.students.filter(s=>!s.hidden);
let view='day', period='month', date=iso(new Date()), query='', timer;
function toast(t){const el=$('#toast');el.textContent=t;el.className='show';clearTimeout(timer);timer=setTimeout(()=>el.className='',1600)}
const done=ok=>toast(ok?'Сохранено':'Не сохранено! Скачайте копию');
const stat=(v,l)=>`<div class="stat"><b>${v}</b><span>${l}</span></div>`;
const dm=d=>d.slice(8)+'.'+d.slice(5,7);
const bars=items=>{const max=Math.max(1,...items.map(i=>i.v)),w=600/Math.max(7,items.length);
  return `<svg viewBox="0 0 600 130" preserveAspectRatio="none">${items.map((i,k)=>`<rect x="${k*w+2}" y="${130-i.v/max*125}" width="${w-4}" height="${i.v/max*125}" rx="3" fill="${i.c}"><title>${dm(i.d)}: ${fmt(i.v)}</title></rect>`).join('')}</svg>`};
const dateRow=()=>`<div class="row"><button data-step="-1">Назад</button><input type="date" id="date" value="${date}"><button data-step="1">Вперёд</button></div>`;

function daySummary(){
  const list=active().map(s=>({s,...stats(s.id,datesFor('day',date))}));
  const worked=list.filter(x=>x.shifts), best=[...worked].sort((a,b)=>b.total-a.total)[0];
  const low=worked.filter(x=>x.total<db.cfg.low).length;
  return stat(fmt(list.reduce((a,x)=>a+x.total,0)),'товаров за день')+stat(`${worked.length} из ${list.length}`,'внесено')+stat(list.reduce((a,x)=>a+x.errors,0),'ошибок')+stat(low,'ниже нормы')+stat(best?esc(best.s.name):'нет данных',best?'лучший, '+fmt(best.total):'лучший');
}
function day(){
  const d=db.days[date]||{};
  return dateRow()+`<div class="stats" id="sum">${daySummary()}</div><div class="row"><input type="search" id="search" placeholder="Найти ученика" value="${esc(query)}"></div><div class="grid">${active().map(s=>{const r=d[s.id]||{};
  return `<div class="box" data-id="${esc(s.id)}" data-name="${esc(s.name.toLowerCase())}" style="${has(r)?'--c:'+color(r.n):''}"><button class="name" data-open>${esc(s.name)}</button><div class="fields"><label>Собрано<input type="number" inputmode="numeric" min="0" data-f="n" value="${esc(r.n)}"></label><label>Ошибок<input type="number" inputmode="numeric" min="0" data-f="e" value="${esc(r.e)}"></label></div><input class="note" data-f="note" placeholder="Что за ошибка" value="${esc(r.note)}"></div>`}).join('')}</div>`;
}
function progress(){
  const dates=datesFor(period,date);
  const rows=active().map(s=>({s,...stats(s.id,dates)})).sort((a,b)=>b.avg-a.avg);
  const total=rows.reduce((a,x)=>a+x.total,0), shifts=rows.reduce((a,x)=>a+x.shifts,0);
  const top=Math.max(1,db.cfg.high,...rows.map(r=>r.avg));
  const team=dates.map(d=>{const t=rows.map(r=>r.recs.find(x=>x.date===d)).filter(has);const v=t.reduce((a,r)=>a+ +r.n,0);return{d,v,c:'var(--acc)'}});
  return `<div class="row seg">${[['day','День'],['week','7 дней'],['month','Месяц']].map(([k,l])=>`<button data-period="${k}" class="${period===k?'on':''}">${l}</button>`).join('')}</div>`+dateRow()+
  `<div class="stats">${stat(fmt(total),'всего товаров')+stat(fmt(shifts?total/shifts:0),'в среднем за смену')+stat(shifts,'смен')+stat(rows.reduce((a,x)=>a+x.errors,0),'ошибок')}</div>
  <div class="box"><h2>Команда по дням</h2>${team.length?bars(team):'<p class="mute">За этот период записей нет. Внесите выработку в разделе «День».</p>'}</div>
  <div class="box"><h2>Рейтинг по среднему за смену</h2>${rows.map((r,i)=>`<button class="rank" data-id="${esc(r.s.id)}" data-open><span>${r.shifts?i+1+'. ':''}${esc(r.s.name)}</span><span>${r.shifts?fmt(r.avg):'нет смен'}</span><span class="mute">смен ${r.shifts}, ошибок ${r.errors}${r.trend===null?'':', динамика '+(r.trend>0?'+':'')+r.trend+'%'}</span><span></span><div class="track"><i style="width:${r.avg/top*100}%;background:${color(r.avg)}"></i></div></button>`).join('')}</div>`;
}
function openCard(id){
  const s=db.students.find(x=>x.id===id), x=stats(id,datesFor('month',date));
  const errs=stats(id,Object.keys(db.days).sort().reverse()).recs.filter(r=>+r.e||r.note);
  $('#card').innerHTML=`<h2>${esc(s.name)}</h2><div class="stats">${stat(fmt(x.total),'за месяц')+stat(fmt(x.avg),'за смену')+stat(x.shifts,'смен')+stat(x.errors,'ошибок')}</div>${bars(x.work.map(r=>({d:r.date,v:+r.n,c:color(r.n)})))}<h2>История ошибок</h2>${errs.map(r=>`<p><b>${dm(r.date)}.${r.date.slice(0,4)}</b> (${+r.e||0}) ${esc(r.note||'без описания')}</p>`).join('')||'<p class="mute">Ошибок нет.</p>'}<form method="dialog"><button class="main">Закрыть</button></form>`;
  $('#card').showModal();
}
function settings(){
  const c=db.cfg;
  return `<div class="box"><h2>Нормы за смену</h2><div class="row"><label>Оранжевый с<input type="number" data-c="low" value="${+c.low}"></label><label>Зелёный выше<input type="number" data-c="high" value="${+c.high}"></label></div><div class="row">${[['red','Ниже нормы'],['orange','Средне'],['green','Отлично']].map(([k,l])=>`<label>${l}<input type="color" data-c="${k}" value="${esc(c[k])}"></label>`).join('')}</div><button data-act="reset">Вернуть стандартные</button></div>
  <div class="box"><h2>Ученики</h2>${db.students.map(s=>`<div class="row" data-id="${esc(s.id)}"><input data-rename value="${esc(s.name)}" aria-label="Имя"><button data-act="hide" style="flex:0 0 120px">${s.hidden?'Вернуть':'Скрыть'}</button></div>`).join('')}<button data-act="add" class="main">Добавить ученика</button></div>
  <div class="box"><h2>Данные</h2><p class="mute">Данные хранятся только в этом браузере. Скачивайте копию раз в неделю.</p><div class="row"><button data-act="backup" class="main">Скачать копию</button><button data-act="restore">Восстановить из копии</button><button data-act="csv">Таблица CSV</button></div></div>`;
}
function render(animate){
  const app=$('#app');
  app.innerHTML=(broken?'<div class="box">Сохранённые данные не читаются. Они отложены и не перезаписаны. Восстановите копию в «Настройках».</div>':'')+{day,progress,settings}[view]();
  if(animate){app.className='';void app.offsetWidth;app.className='in'}
  document.querySelectorAll('nav button').forEach(b=>b.className=b.dataset.view===view?'on':'');
  filter();
}
function filter(){document.querySelectorAll('[data-name]').forEach(c=>c.hidden=!c.dataset.name.includes(query.toLowerCase()))}
function download(name,text,type){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([text],{type}));a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)}
const acts={
  reset(){if(confirm('Вернуть стандартные нормы и цвета?')){db.cfg={...DEF};done(save())}},
  add(){db.students.push({id:'s'+Date.now(),name:'Новый ученик'});done(save())},
  hide(id){const s=db.students.find(x=>x.id===id);if(s.hidden||confirm(`Скрыть «${s.name}»? Записи сохранятся.`)){s.hidden=!s.hidden;done(save())}},
  backup(){download(`sklad-${iso(new Date())}.json`,JSON.stringify(db),'application/json')},
  restore(){$('#file').click()},
  csv(){const q=v=>{let t=String(v??'');if(/^[=+\-@]/.test(t))t="'"+t;return '"'+t.replace(/"/g,'""')+'"'};
    const rows=[['Дата','Ученик','Собрано','Ошибок','Описание']];
    Object.keys(db.days).sort().forEach(d=>db.students.forEach(s=>{const r=db.days[d][s.id];if(r)rows.push([d,s.name,r.n,r.e,r.note])}));
    download('sklad.csv','\ufeff'+rows.map(r=>r.map(q).join(';')).join('\r\n'),'text/csv')}
};
document.addEventListener('click',ev=>{
  const b=ev.target.closest('button');if(!b)return;
  const d=b.dataset, id=b.closest('[data-id]')?.dataset.id;
  if(d.view){view=d.view;render(true)}
  else if(d.period){period=d.period;render(true)}
  else if(d.step){date=shift(date,+d.step);render(true)}
  else if('open' in d)openCard(id);
  else if(d.act){acts[d.act](id);render()}
});
document.addEventListener('input',ev=>{
  const t=ev.target;
  if(t.id==='search'){query=t.value;filter();return}
  if(!t.dataset.f)return;
  if(t.type==='number'&&+t.value<0)t.value='';
  const box=t.closest('[data-id]');
  const ok=setField(date,box.dataset.id,t.dataset.f,t.value);
  if(t.dataset.f==='n')box.style.setProperty('--c',t.value===''?'var(--line)':color(t.value));
  $('#sum').innerHTML=daySummary();done(ok);
});
document.addEventListener('change',async ev=>{
  const t=ev.target;
  if(t.id==='date'&&t.value){date=t.value;render()}
  else if(t.dataset.c){
    const next={...db.cfg,[t.dataset.c]:t.type==='number'?+t.value:t.value};
    if(next.low<next.high){db.cfg=next;done(save())}else{toast('Первое число должно быть меньше второго');render()}
  }else if('rename' in t.dataset){
    const s=db.students.find(x=>x.id===t.closest('[data-id]').dataset.id);
    if(t.value.trim()){s.name=t.value.trim();done(save())}else t.value=s.name;
  }else if(t.id==='file'&&t.files[0]){
    try{const x=JSON.parse(await t.files[0].text());
      if(confirm('Заменить все текущие данные данными из копии?')){done(restore(x));render()}
    }catch(e){alert('Это не файл копии приложения.')}
    t.value='';
  }
});
load();render();
