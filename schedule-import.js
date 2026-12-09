/* Regular blue-grid timetable recognition, performed locally in the browser. */
window.osGridImport = (() => {
  function grid({data,width:w,height:h}) {
    const xs=new Uint32Array(w),ys=new Uint32Array(h);
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){
      const i=(y*w+x)*4,r=data[i],g=data[i+1],b=data[i+2];
      if(b-r>25&&b-g>10&&r<120&&b<220){xs[x]++;ys[y]++;}
    }
    function peaks(a,n){const out=[];let start=-1;for(let i=0;i<=a.length;i++){if(i<a.length&&a[i]/n>.45){if(start<0)start=i;}else if(start>=0){out.push(Math.round((start+i-1)/2));start=-1;}}return out;}
    const x=peaks(xs,h), y=peaks(ys,w);
    if(x.length!==10)throw Error('未找到完整的七天課表格線，請裁切或改用 CSV。');
    const widths=x.slice(3).map((v,i)=>v-x[i+2]);
    if(Math.max(...widths)/Math.min(...widths)>1.25)throw Error('星期欄位寬度不規則。');
    // Header begins where internal vertical lines first appear together.
    const blue=(xx,yy)=>{const i=(yy*w+xx)*4;return data[i+2]-data[i]>25&&data[i+2]-data[i+1]>10&&data[i]<120&&data[i+2]<220;};
    const header=y.findIndex((v,i)=>i+1<y.length&&x.slice(1,-1).every(xx=>[-1,0,1].some(dx=>blue(xx+dx,Math.round((v+y[i+1])/2)))));
    if(header<0)throw Error('找不到課表標題列。');
    const lines=y.slice(header+1).filter((v,i,a)=>i===0||v-a[i-1]>15);
    const bottom=lines.findIndex((v,i)=>i>0&&i+1<lines.length&&!x.slice(1,-1).every(xx=>[-1,0,1].some(dx=>blue(xx+dx,Math.round((v+lines[i+1])/2)))));
    const rows=bottom>=0?lines.slice(0,bottom+1):lines;
    if(rows.length<3||rows.length>31)throw Error('節次格線不完整。');
    return {x,y:rows};
  }
  function merge(cells){const out=[];for(const c of cells){const last=out[out.length-1];if(last&&last.day===c.day&&last.end+1===c.period&&((last.code&&c.code&&last.code===c.code)||(!last.code&&!c.code&&last.name===c.name&&c.name))){last.end=c.period;if(c.name.length>last.name.length)last.name=c.name;}else out.push({...c,start:c.period,end:c.period});}return out.map(c=>[c.name,c.day,c.start,c.end,'','']);}
  async function read(file,worker,progress){
    const bitmap=await createImageBitmap(file);const canvas=document.createElement('canvas');const scale=Math.min(1,2400/Math.max(bitmap.width,bitmap.height));canvas.width=Math.round(bitmap.width*scale);canvas.height=Math.round(bitmap.height*scale);const ctx=canvas.getContext('2d',{willReadFrequently:true});ctx.drawImage(bitmap,0,0,canvas.width,canvas.height);bitmap.close();const pixels=ctx.getImageData(0,0,canvas.width,canvas.height);const {x,y}=grid(pixels);
    function crop(l,t,r,b){const c=document.createElement('canvas');c.width=(r-l-6)*3+24;c.height=(b-t-6)*3+24;const g=c.getContext('2d');g.fillStyle='white';g.fillRect(0,0,c.width,c.height);g.drawImage(canvas,l+3,t+3,r-l-6,b-t-6,12,12,c.width-24,c.height-24);return c;}
    function occupied(l,t,r,b){let dark=0,n=0;for(let yy=t+5;yy<b-5;yy+=2)for(let xx=l+5;xx<r-5;xx+=2){const i=(yy*pixels.width+xx)*4;const a=pixels.data; n++;if((a[i]+a[i+1]+a[i+2])/3<160)dark++;}return n&&dark/n>.008;}
    const cells=[],times=[];let done=0;const jobs=[];for(let d=1;d<=7;d++)for(let p=1;p<y.length;p++)if(occupied(x[d+1],y[p-1],x[d+2],y[p]))jobs.push([d,p]);
    await worker.setParameters({tessedit_pageseg_mode:'6'});
    for(const [d,p] of jobs){progress(`正在辨識課程 ${++done}/${jobs.length}…`);const raw=(await worker.recognize(crop(x[d+1],y[p-1],x[d+2],y[p]))).data.text.normalize('NFKC').replace(/\s+/g,'');const code=raw.match(/^\d{4}/)?.[0]||'';const name=code?raw.slice(4):raw;cells.push({day:d,period:p,code,name});}
    await worker.setParameters({tessedit_pageseg_mode:'7',tessedit_char_whitelist:'0123456789:~-'});
    for(let p=1;p<y.length;p++){progress(`正在辨識節次 ${p}/${y.length-1}…`);const raw=(await worker.recognize(crop(x[1],y[p-1],x[2],y[p]))).data.text;const m=raw.match(/(\d{1,2}):(\d{2})\D+(\d{1,2}):(\d{2})/);times.push(m?{start:m[1].padStart(2,'0')+':'+m[2],end:m[3].padStart(2,'0')+':'+m[4]}:{start:'',end:''});}
    return {rows:merge(cells),times};
  }
  return {grid,merge,read};
})();
