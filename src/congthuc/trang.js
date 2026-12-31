import JSZip from 'jszip';import {convertDocx} from './doi-docx.js';import {setFont} from './layout.js';import font from './font.json';
setFont(font);const $=s=>document.querySelector(s);let files=[],urls=[];
const TEN={latex:'LaTeX',equation:'Equation',mathtype:'MathType/AxMath'};const HAU={latex:'LaTeX',equation:'Equation',mathtype:'MathType'};
const to=()=>$('input[name=to]:checked').value;
function show(){const l=$('#ds');l.textContent='';files.forEach((f,i)=>{const li=document.createElement('li');const b=document.createElement('button');b.type='button';b.textContent='Bỏ';b.setAttribute('aria-label','Bỏ tệp '+f.name);b.onclick=()=>{files.splice(i,1);show();};const s=document.createElement('span');s.textContent=f.name;li.append(s,b);l.append(li);});$('#chay').disabled=!files.length;$('#chay').textContent=files.length?`Chuyển ${files.length} tệp sang ${HAU[to()]}`:'Chọn tệp Word trước';}
function add(fs){let doc=false;for(const f of fs){if(/\.docx$/i.test(f.name)&&!f.name.startsWith('~$'))files.push(f);else doc=true;}$('#bao').textContent=doc?'Chỉ nhận tệp .docx. Tệp .doc cũ thầy mở bằng Word rồi lưu lại thành .docx.':'';show();}
$('#chon').onchange=e=>{add(e.target.files);e.target.value='';};
const drop=$('#tha');for(const ev of['dragover','dragenter'])document.addEventListener(ev,e=>{e.preventDefault();drop.classList.add('on');});for(const ev of['dragleave','drop'])document.addEventListener(ev,e=>{e.preventDefault();drop.classList.remove('on');});document.addEventListener('drop',e=>add(e.dataTransfer.files));
document.querySelectorAll('input[name=to]').forEach(x=>x.onchange=()=>{$('#ohv').hidden=to()!=='latex';show();});
const row=(a,b,c)=>{const tr=document.createElement('tr');for(const[t,code]of[[a],[b,1],[c]]){if(t==null)continue;const td=document.createElement('td');if(code){const k=document.createElement('code');k.textContent=t;td.append(k);}else td.textContent=t;tr.append(td);}return tr;};
$('#chay').onclick=async()=>{const k=to(),out=$('#kq');out.textContent='';urls.forEach(u=>URL.revokeObjectURL(u));urls=[];$('#chay').disabled=true;const bar=$('#tien');bar.hidden=false;
  for(const f of files){const box=document.createElement('section');box.className='kq';const h=document.createElement('h3');h.textContent=f.name;const p=document.createElement('p');p.textContent='Đang chuyển…';box.append(h,p);out.append(box);
    try{const t=performance.now();const zip=await JSZip.loadAsync(await f.arrayBuffer());
      const r=await convertDocx(zip,{to:k,from:{latex:true,equation:true,mathtype:true},heva:$('#heva').checked,pt:+$('#co').value||0,onProgress:(a,b)=>{bar.max=b;bar.value=a;p.textContent=`Đang chuyển ${a}/${b} công thức…`;}},{DOMParser,XMLSerializer});
      if(!r.total){p.textContent=`Không có công thức nào cần đổi sang ${HAU[k]} trong tệp này.`;continue;}
      const blob=r.done?await zip.generateAsync({type:'blob',compression:'DEFLATE',mimeType:'application/vnd.openxmlformats-officedocument.wordprocessingml.document'}):null;
      const s=((performance.now()-t)/1000).toFixed(1).replace('.',',');const src=Object.entries(r.by).filter(x=>x[1]).map(x=>`${x[1]} ${TEN[x[0]]}`).join(', ');
      p.textContent=`Đã đổi ${r.done}/${r.total} công thức (${src||'0'}) sang ${HAU[k]} trong ${s} giây.`;
      if(blob){const u=URL.createObjectURL(blob);urls.push(u);const a=document.createElement('a');a.href=u;a.download=f.name.replace(/\.docx$/i,'')+'_'+HAU[k]+'.docx';a.className='tai';a.textContent='Tải tệp đã chuyển';box.append(a);}
      if(r.skip.length){const w=document.createElement('div');w.className='loi';const b=document.createElement('strong');b.textContent=`${r.skip.length} công thức giữ nguyên như cũ, thầy cần xem lại:`;const tb=document.createElement('table');r.skip.slice(0,100).forEach(x=>tb.append(row(TEN[x.k],x.tex,x.why)));w.append(b,tb);box.append(w);}
      if(r.samples.length){const d=document.createElement('details');const sm=document.createElement('summary');sm.textContent='Xem danh sách công thức đã đổi (dạng LaTeX)';const tb=document.createElement('table');r.samples.forEach((x,i)=>tb.append(row(String(i+1),x.tex)));d.append(sm,tb);box.append(d);}
    }catch(e){p.textContent='Không đọc được tệp này: '+(e.message||e)+'. Thầy thử mở bằng Word rồi lưu lại.';}
  }bar.hidden=true;show();};
show();
