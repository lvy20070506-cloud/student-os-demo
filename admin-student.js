(async()=>{
  for(let i=0;!window.studentOSAuth&&i<300;i++)await new Promise(r=>setTimeout(r,100));
  if(!window.studentOSAuth)return;
  const {client,user}=window.studentOSAuth,db=client.schema('student_os');
  const $=id=>document.getElementById(id),t=(key,vars)=>window.osTranslate?.(key,vars)||key;
  try{const r=await db.from('admin_announcements').select('title,body').eq('published',true).order('created_at',{ascending:false}).limit(10);if(!r.error){$('adminAnnouncements').hidden=!r.data.length;for(const v of r.data){const h=document.createElement('h4'),p=document.createElement('p');h.textContent=v.title;p.textContent=v.body;$('adminAnnouncements').append(h,p)}}}catch{}
  const f=$('studentFeedback'),list=$('feedbackRows'),prev=$('feedbackPrev'),next=$('feedbackNext'),size=10;
  let records=[],page=0,sequence=0;
  function render(){
    const total=Math.max(1,Math.ceil(records.length/size));page=Math.max(0,Math.min(page,total-1));list.replaceChildren();
    for(const r of records.slice(page*size,(page+1)*size)){
      const a=document.createElement('article'),meta=document.createElement('div'),body=document.createElement('p'),stamp=document.createElement('time'),state=document.createElement('span');
      a.className='feedback-record';meta.className='feedback-meta';state.className='feedback-state';state.dataset.resolved=String(!!r.resolved);
      const dt=new Date(r.created_at);if(!Number.isNaN(dt.valueOf())){stamp.dateTime=dt.toISOString();stamp.textContent=new Intl.DateTimeFormat(window.osLanguage?.()||'zh-TW',{dateStyle:'medium',timeStyle:'short'}).format(dt)}
      state.textContent=t(r.resolved?'已處理':'待處理');body.textContent=r.body;meta.append(stamp,state);a.append(meta,body);list.append(a);
    }
    $('feedbackHistoryStatus').textContent=records.length?'':t('尚無回饋紀錄');$('feedbackPage').textContent=t('第 {page} / {total} 頁',{page:page+1,total});prev.disabled=page===0;next.disabled=page+1>=total;
  }
  async function load(reset=false){
    const token=++sequence;$('feedbackHistoryStatus').textContent=t('正在讀取回饋紀錄…');prev.disabled=next.disabled=true;
    try{const all=[];for(let offset=0;;offset+=100){const r=await db.from('admin_feedback').select('id,body,resolved,created_at').eq('user_id',user.id).order('created_at',{ascending:false}).order('id',{ascending:false}).range(offset,offset+99);if(r.error)throw r.error;all.push(...r.data);if(r.data.length<100)break;}if(token!==sequence)return;records=all;if(reset)page=0;render();}
    catch(err){if(token!==sequence)return;console.error(err);list.replaceChildren();$('feedbackPage').textContent='';$('feedbackHistoryStatus').textContent=t('無法讀取回饋紀錄');}
  }
  prev.onclick=()=>{page--;render()};next.onclick=()=>{page++;render()};
  f.onsubmit=async e=>{e.preventDefault();const b=f.querySelector('button');b.disabled=true;try{const body=f.elements.body.value.trim();if(!body){$('feedbackStatus').textContent=t('請輸入回饋內容');return;}const r=await db.from('admin_feedback').insert({body});if(r.error)throw r.error;f.reset();$('feedbackStatus').textContent=t('回饋已送出');await load(true);}catch(x){console.error(x);$('feedbackStatus').textContent=t('回饋送出失敗')}finally{b.disabled=false}};
  window.addEventListener('storage',e=>{if(e.key==='student-os-demo-v2')load()});window.addEventListener('pageshow',e=>{if(e.persisted)load()});await load();
})();
