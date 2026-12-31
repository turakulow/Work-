'use strict';
// Хранение и расчёты. Формат и ключ прежние: {students, days, cfg}
const KEY='sklad-v1';
const DEF={low:1200,high:1600,red:'#d9463b',orange:'#e88a12',green:'#259a5c'};
const fresh=()=>({students:Array.from({length:10},(_,i)=>({id:'s'+i,name:'Ученик '+(i+1)})),days:{}});
const valid=x=>x&&Array.isArray(x.students)&&x.days&&typeof x.days==='object';
let db, broken=false;
function load(){
  let raw=null;
  try{raw=localStorage.getItem(KEY);const x=raw?JSON.parse(raw):fresh();if(!valid(x))throw 0;db=x}
  catch(e){broken=true;db=fresh();try{if(raw)localStorage.setItem(KEY+'-broken',raw)}catch(_){}}
  db.cfg={...DEF,...db.cfg};
}
function save(){
  if(broken)return false;
  try{localStorage.setItem(KEY,JSON.stringify(db));return true}catch(e){return false}
}
function restore(x){
  if(!valid(x))throw new Error('format');
  try{localStorage.setItem(KEY+'-before-restore',JSON.stringify(db))}catch(e){}
  db={...x,cfg:{...DEF,...x.cfg}};broken=false;return save();
}
function setField(date,id,f,val){
  const d=db.days[date]||={}, r=d[id]||={};
  if(val==='')delete r[f];else r[f]=val;
  if(!Object.keys(r).length)delete d[id];
  return save();
}
// Смена одна на весь день; старые отметки у учеников учитываются, пока смену не выбрали заново
function dayShift(date){
  if(db.shifts?.[date])return db.shifts[date];
  const old=[...new Set(Object.values(db.days[date]||{}).map(r=>r.s).filter(Boolean))];
  return old.length===1?old[0]:'';
}
function setDayShift(date,val){
  db.shifts||={};
  if(val)db.shifts[date]=val;else delete db.shifts[date];
  for(const [id,r] of Object.entries(db.days[date]||{})){delete r.s;if(!Object.keys(r).length)delete db.days[date][id]}
  return save();
}
const iso=d=>new Date(d-d.getTimezoneOffset()*60000).toISOString().slice(0,10);
const shift=(date,n)=>{const d=new Date(date+'T12:00');d.setDate(d.getDate()+n);return iso(d)};
function datesFor(period,date){
  return Object.keys(db.days).filter(d=>period==='day'?d===date:period==='week'?d>shift(date,-7)&&d<=date:d.startsWith(date.slice(0,7))).sort();
}
const has=r=>r&&r.n!==undefined&&r.n!=='';
function stats(id,dates){
  const recs=dates.filter(d=>db.days[d][id]).map(d=>({date:d,...db.days[d][id]})).map(r=>({...r,s:db.shifts?.[r.date]||r.s}));
  const work=recs.filter(has), v=work.map(r=>+r.n);
  const total=v.reduce((a,b)=>a+b,0), errors=recs.reduce((a,r)=>a+(+r.e||0),0);
  const mean=a=>a.reduce((x,y)=>x+y,0)/a.length, h=Math.floor(v.length/2);
  const trend=v.length>=4&&mean(v.slice(0,h))?Math.round((mean(v.slice(-h))/mean(v.slice(0,h))-1)*100):null;
  return {recs,work,total,errors,shifts:v.length,avg:v.length?total/v.length:0,trend};
}
