(()=>{
 const palettes=[['紫色',265],['粉紅',330],['紅色',0],['橙色',28],['黃色',48],['綠色',140],['青色',180],['藍色',215],['灰色',0]];
 const valid=c=>/^#[0-9a-f]{6}$/i.test(c); const key='studentOS:recentColors';
 function recent(){try{const a=JSON.parse(localStorage.getItem(key)||'[]');return Array.isArray(a)?a.filter(x=>typeof x==='string'&&valid(x)).slice(0,8):[]}catch{return []}}
 function remember(c){try{localStorage.setItem(key,JSON.stringify([c,...recent().filter(x=>x!==c)].slice(0,8)))}catch{}}
 function hex(h,s,v){const f=n=>{const k=(n+h/60)%6;return Math.round(255*v/100*(1-s/100*Math.max(0,Math.min(k,4-k,1)))).toString(16).padStart(2,'0')};return '#'+f(5)+f(3)+f(1)}
 function ink(c){if(!valid(c))return '#202027';const a=[1,3,5].map(i=>parseInt(c.slice(i,i+2),16)/255).map(x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4);return a[0]*.2126+a[1]*.7152+a[2]*.0722>.179?'#202027':'#ffffff'}
 window.osColorInk=ink;
 const make=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text)e.textContent=text;return e};
 function mount(input){if(input.dataset.osColorReady)return;input.dataset.osColorReady='1';const wrap=make('div','os-color-widget');input.before(wrap);const preview=make('div','os-color-preview');const details=make('details','os-color-details');const summary=make('summary','','選擇色階與自訂顏色');details.append(summary);wrap.append(preview,details);const rec=make('div','os-color-row');details.append(make('div','os-color-heading','最近使用'),rec,make('div','os-color-heading','預設色階（深 → 淺）'));const buttons=[];
 function select(c){input.value=c;input.dispatchEvent(new Event('input',{bubbles:true}));input.dispatchEvent(new Event('change',{bubbles:true}));}
 function swatch(c,parent){const b=make('button','os-color-swatch');b.type='button';b.style.setProperty('--swatch',c);b.title=c;b.setAttribute('aria-label',c);b.dataset.color=c;b.onclick=()=>select(c);parent.append(b);return b}
 for(const [name,h] of palettes){const row=make('div','os-color-line');row.append(make('span','os-color-name',name));const grid=make('div','os-color-row');for(let j=0;j<9;j++)buttons.push(swatch(hex(h,name==='灰色'?0:65-j*7,30+j*8.5),grid));row.append(grid);details.append(row)}
 details.append(make('div','os-color-heading','自訂顏色'));const custom=make('div','os-color-custom');const code=make('input','os-color-hex');code.type='text';code.maxLength=7;code.setAttribute('aria-label','HEX 色碼');const apply=make('button','os-color-apply','套用');apply.type='button';apply.onclick=()=>{if(valid(code.value))select(code.value.toLowerCase());else{code.setCustomValidity('請輸入 #RRGGBB 色碼');code.reportValidity();code.setCustomValidity('')}};code.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();apply.click()}});custom.append(input,code,apply);details.append(custom);input.title='原生調色盤';
 function sync(){const c=input.value;preview.style.background=c;preview.style.color=ink(c);preview.textContent=c.toUpperCase();code.value=c;for(const b of [...buttons,...rec.children]){const yes=b.dataset.color===c;b.setAttribute('aria-pressed',String(yes));b.textContent=yes?'✓':'';b.style.color=ink(b.dataset.color)}}
 function renderRecent(){rec.replaceChildren();for(const c of recent())swatch(c,rec);if(!rec.children.length)rec.append(make('span','os-color-empty','尚無使用紀錄'));sync()}
 input.addEventListener('input',sync);input.addEventListener('change',()=>{remember(input.value);renderRecent()});details.addEventListener('toggle',()=>{if(details.open)renderRecent()});
 // 同步既有程式直接指定 input.value 的操作（編輯、取消、類型切換）。
 const descriptor=Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value');Object.defineProperty(input,'value',{configurable:true,get(){return descriptor.get.call(this)},set(v){descriptor.set.call(this,v);sync()}});renderRecent();
 }
 function scan(root){if(root.nodeType!==1&&root.nodeType!==9)return;if(root.matches?.('input[type=color]'))mount(root);root.querySelectorAll('input[type=color]').forEach(mount)}
 function start(){scan(document);new MutationObserver(records=>{for(const r of records)for(const n of r.addedNodes)scan(n)}).observe(document.body,{childList:true,subtree:true})}if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start);else start();
})();
