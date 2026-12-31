// Xử lí tệp Word: tìm công thức LaTeX / Equation / MathType và đổi sang dạng cần
import {readEquationOLE} from './mtef-read.js';
import {parseLatex,toLatex} from './latex.js';
import {parseOMML,toOMML} from './omml.js';
import {mathtypeOLE} from './mtef-write.js';
import {layout,toWMF} from './layout.js';
const W='http://schemas.openxmlformats.org/wordprocessingml/2006/main',M='http://schemas.openxmlformats.org/officeDocument/2006/math',R='http://schemas.openxmlformats.org/officeDocument/2006/relationships',O='urn:schemas-microsoft-com:office:office',V='urn:schemas-microsoft-com:vml',PR='http://schemas.openxmlformats.org/package/2006/relationships',CT='http://schemas.openxmlformats.org/package/2006/content-types',XML='http://www.w3.org/XML/1998/namespace';
const T_OLE=R+'/oleObject',T_IMG=R+'/image';
const els=n=>{const o=[];for(let c=n.firstChild;c;c=c.nextSibling)if(c.nodeType===1)o.push(c);return o;};
const isW=(n,k)=>n&&n.nodeType===1&&n.namespaceURI===W&&n.localName===k;
const up=(n,ns,k)=>{for(n=n.parentNode;n&&n.nodeType===1;n=n.parentNode)if(n.namespaceURI===ns&&n.localName===k)return n;return null;};
const wv=n=>n&&(n.getAttributeNS(W,'val')||n.getAttribute('w:val'));
const c1=(n,k)=>n&&els(n).find(x=>isW(x,k));
export async function convertDocx(zip,opt,env){
  // opt: {to:'mathtype'|'equation'|'latex', from:{latex,equation,mathtype}, heva, pt:0|số, onProgress}
  const {DOMParser,XMLSerializer}=env,parse=s=>new DOMParser().parseFromString(s,'text/xml');
  const rep={total:0,done:0,by:{latex:0,equation:0,mathtype:0},skip:[],samples:[],kept:0};
  const parts=Object.keys(zip.files).filter(f=>/^word\/(document|header\d*|footer\d*|footnotes|endnotes)\d*\.xml$/.test(f));
  const ctDoc=parse(await zip.file('[Content_Types].xml').async('string'));
  const need=(ext,type)=>{for(const d of Array.from(ctDoc.getElementsByTagNameNS(CT,'Default')))if((d.getAttribute('Extension')||'').toLowerCase()===ext)return;const d=ctDoc.createElementNS(CT,'Default');d.setAttribute('Extension',ext);d.setAttribute('ContentType',type);ctDoc.documentElement.insertBefore(d,ctDoc.documentElement.firstChild);};
  // cỡ chữ theo kiểu (style)
  const styles={};let defSz=20,defP=null;const sf=zip.file('word/styles.xml');
  if(sf){const sd=parse(await sf.async('string'));for(const d of Array.from(sd.getElementsByTagNameNS(W,'docDefaults'))){const z=d.getElementsByTagNameNS(W,'sz')[0];if(z)defSz=+wv(z);}
    for(const s of Array.from(sd.getElementsByTagNameNS(W,'style'))){const id=s.getAttributeNS(W,'styleId')||s.getAttribute('w:styleId');styles[id]={sz:+wv(c1(c1(s,'rPr'),'sz'))||0,b:wv(c1(s,'basedOn'))};if((s.getAttribute('w:default')==='1')&&s.getAttribute('w:type')==='paragraph')defP=id;}}
  const stSz=id=>{let n=0;while(id&&styles[id]&&n++<20){if(styles[id].sz)return styles[id].sz;id=styles[id].b;}return 0;};
  const sizeOf=(rPr,p)=>{if(opt.pt)return opt.pt;const a=+wv(c1(rPr,'sz'))||stSz(wv(c1(rPr,'rStyle')))||stSz(wv(c1(c1(p,'pPr'),'pStyle'))||defP)||defSz;return a/2;};
  let seq=1;const taken=new Set(Object.keys(zip.files));const fresh=(d,b,e)=>{let f;do f=`${d}/${b}${seq++}.${e}`;while(taken.has(f));taken.add(f);return f;};
  const cache=new Map();let shp=20000,tick=0,last=Date.now();
  const count=[];
  const docs=[];
  for(const f of parts){const src=await zip.file(f).async('string');
    if(!/<m:oMath|<w:object|\$|\\\(|\\\[/.test(src)&&!/oleObject/.test(src))continue;
    const rf=f.replace(/([^/]+)$/,'_rels/$1.rels');const rd=zip.file(rf)?parse(await zip.file(rf).async('string')):parse(`<Relationships xmlns="${PR}"/>`);docs.push({f,rf,d:parse(src),rd});}
  // 1) thu thập
  const jobs=[];
  for(const D of docs){const rel={};for(const r of els(D.rd.documentElement))rel[r.getAttribute('Id')]=r;D.rel=rel;D.nid=1+Math.max(0,...Object.keys(rel).map(k=>+(k.match(/\d+$/)||[0])[0]));
    if(opt.from.mathtype)for(const o of Array.from(D.d.getElementsByTagNameNS(W,'object'))){const ole=o.getElementsByTagNameNS(O,'OLEObject')[0];if(!ole)continue;const pid=ole.getAttribute('ProgID')||'';if(!/Equation|MathType|MathRenderer|AxMath/i.test(pid)||(opt.to==='mathtype'&&!/MathRenderer/i.test(pid)))continue;jobs.push({k:'mathtype',D,o,ole});}
    if(opt.from.equation&&opt.to!=='equation')for(const o of Array.from(D.d.getElementsByTagNameNS(M,'oMath'))){if(up(o,M,'oMath'))continue;jobs.push({k:'equation',D,o});}
    if(opt.from.latex&&opt.to!=='latex')for(const p of Array.from(D.d.getElementsByTagNameNS(W,'p')))for(const j of findLatex(p))jobs.push({k:'latex',D,...j});}
  rep.total=jobs.length;
  // 2) đổi (LaTeX trong cùng đoạn xử lí từ cuối lên để vị trí không lệch)
  for(const j of jobs){ let label='';
    try{let ast;
      if(j.k==='mathtype'){const r=j.D.rel[j.ole.getAttributeNS(R,'id')||j.ole.getAttribute('r:id')];if(!r)throw Error('Thiếu dữ liệu công thức');const path='word/'+r.getAttribute('Target').replace(/^\/?(word\/)?/,'');const fl=zip.file(path);if(!fl)throw Error('Công thức liên kết ngoài');const q=readEquationOLE(await fl.async('uint8array'));if(!q)throw Error('Không phải công thức MathType');ast=q.ast||parseLatex(q.latex);}
      else if(j.k==='equation')ast=parseOMML(j.o);
      else{label=j.tex;ast=cache.get('L'+j.tex);if(!ast){ast=parseLatex(j.tex);cache.set('L'+j.tex,ast);}}
      if(!ast.c||!ast.c.length){rep.total--;continue;}
      const tex=label||safe(()=>toLatex(ast,{heva:opt.heva}));label=tex;
      emit(j,ast,tex);
      rep.done++;rep.by[j.k]++;if(rep.samples.length<400)rep.samples.push({k:j.k,tex});
    }catch(e){rep.skip.push({k:j.k,tex:label||'(không đọc được)',why:e.message});}
    if(++tick%50===0&&Date.now()-last>60){last=Date.now();if(opt.onProgress){opt.onProgress(tick,jobs.length);await new Promise(r=>setTimeout(r,0));}}
  }
  // 3) dọn tệp thừa, ghi lại
  if(rep.done){
    for(const D of docs){fixShape(D.d);const s=new XMLSerializer().serializeToString(D.d);const used=new Set((s.match(/r:(?:id|embed|link|pict)="([^"]+)"/g)||[]).map(x=>x.slice(x.indexOf('"')+1,-1)));
      for(const r of els(D.rd.documentElement)){const t=r.getAttribute('Type');if((t===T_OLE||t===T_IMG)&&!used.has(r.getAttribute('Id')))D.rd.documentElement.removeChild(r);}
      zip.file(D.f,/^<\?xml/.test(s)?s:'<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n'+s);
      if(els(D.rd.documentElement).length)zip.file(D.rf,'<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n'+new XMLSerializer().serializeToString(D.rd).replace(/^<\?xml[^>]*>\s*/,''));}
    const live=new Set();for(const f of Object.keys(zip.files))if(f.endsWith('.rels'))for(const m of (await zip.file(f).async('string')).matchAll(/Target="([^"]+)"/g))live.add(m[1].split('/').pop());
    for(const f of Object.keys(zip.files))if(/^word\/(embeddings|media)\/[^/]+$/.test(f)&&!live.has(f.split('/').pop()))zip.remove(f);
    zip.file('[Content_Types].xml','<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n'+new XMLSerializer().serializeToString(ctDoc).replace(/^<\?xml[^>]*>\s*/,''));
  }
  return rep;
  function fixShape(d){ // mỗi phần tài liệu cần đúng một khai báo khung hình t75
    if(Array.from(d.getElementsByTagNameNS(V,'shapetype')).some(x=>x.getAttribute('id')==='_x0000_t75'))return;
    const sh=Array.from(d.getElementsByTagNameNS(V,'shape')).find(x=>x.getAttribute('type')==='#_x0000_t75');if(!sh)return;
    const f=['if lineDrawn pixelLineWidth 0','sum @0 1 0','sum 0 0 @1','prod @2 1 2','prod @3 21600 pixelWidth','prod @3 21600 pixelHeight','sum @0 0 1','prod @6 1 2','prod @7 21600 pixelWidth','sum @8 21600 0','prod @7 21600 pixelHeight','sum @10 21600 0'].map(x=>`<v:f eqn="${x}"/>`).join('');
    const x=parse(`<v:shapetype xmlns:v="${V}" xmlns:o="${O}" id="_x0000_t75" coordsize="21600,21600" o:spt="75" o:preferrelative="t" path="m@4@5l@4@11@9@11@9@5xe" filled="f" stroked="f"><v:stroke joinstyle="miter"/><v:formulas>${f}</v:formulas><v:path o:extrusionok="f" gradientshapeok="t" o:connecttype="rect"/><o:lock v:ext="edit" aspectratio="t"/></v:shapetype>`);
    sh.parentNode.insertBefore(d.importNode(x.documentElement,true),sh);}
  function safe(f){try{return f();}catch(e){return'';}}
  function addRel(D,type,file){const id='rId'+(D.nid++);const r=D.rd.createElementNS(PR,'Relationship');r.setAttribute('Id',id);r.setAttribute('Type',type);r.setAttribute('Target',file.replace(/^word\//,''));D.rd.documentElement.appendChild(r);return id;}
  function emit(j,ast,tex){const d=j.D.d;
    // rPr và vị trí đặt
    let rPr=null,at,para;
    if(j.k==='mathtype'){const r=up(j.o,W,'r');if(!r)throw Error('Vị trí công thức lạ');rPr=c1(r,'rPr');para=up(r,W,'p');at=r;}
    else if(j.k==='equation'){const pp=j.o.parentNode;const w=j.o.getElementsByTagNameNS(W,'rPr')[0];rPr=w?w.cloneNode(true):null;if(rPr)for(const x of els(rPr))if(!['sz','szCs','color','highlight'].includes(x.localName))rPr.removeChild(x);para=up(j.o,W,'p');at=j.o;if(pp.namespaceURI===M&&pp.localName==='oMathPara'){j.para=pp;}}
    else{rPr=c1(j.runs[0].r,'rPr');para=j.p;}
    const pt=sizeOf(rPr,para);
    const mk=(k)=>{const r=d.createElementNS(W,'w:r');if(rPr){const q=rPr.cloneNode(true);for(const x of els(q))if(x.localName==='position'||(k==='obj'&&['i','iCs'].includes(x.localName)))q.removeChild(x);if(els(q).length)r.appendChild(q);}return r;};
    let node;
    if(opt.to==='latex'){const s=tex||toLatex(ast,{heva:opt.heva});node=mk();const t=d.createElementNS(W,'w:t');t.setAttributeNS(XML,'xml:space','preserve');t.appendChild(d.createTextNode('$'+s+'$'));node.appendChild(t);}
    else if(opt.to==='equation'){const x=parse(toOMML(ast,{sz:Math.round(pt*2)}));node=d.importNode(x.documentElement,true);}
    else{ // MathType
      const key='M'+pt+'|'+tex;let c=tex&&cache.get(key);if(!c){const g=toWMF(layout(ast,pt));const bin=fresh('word/embeddings','oleObjectMT','bin'),img=fresh('word/media','imageMT','wmf');c={g,ole:mathtypeOLE(ast,pt),bin,img,ids:new Map()};if(tex)cache.set(key,c);zip.file(img,g.bytes);need('wmf','image/x-wmf');need('bin','application/vnd.openxmlformats-officedocument.oleObject');}
      const bin=c.used?fresh('word/embeddings','oleObjectMT','bin'):c.bin;c.used=true;zip.file(bin,c.ole);
      let ri=c.ids.get(j.D);if(!ri){ri=addRel(j.D,T_IMG,c.img);c.ids.set(j.D,ri);}const ro=addRel(j.D,T_OLE,bin);
      const id='_x0000_i'+(shp++),g=c.g,w=g.w.toFixed(2),h=g.h.toFixed(2);
      const x=parse(`<w:r xmlns:w="${W}" xmlns:v="${V}" xmlns:o="${O}" xmlns:r="${R}"><w:object w:dxaOrig="${Math.round(g.w*20)}" w:dyaOrig="${Math.round(g.h*20)}"><v:shape id="${id}" style="width:${w}pt;height:${h}pt" type="#_x0000_t75" o:ole=""><v:imagedata r:id="${ri}" o:title=""/></v:shape><o:OLEObject Type="Embed" ProgID="Equation.DSMT4" ShapeID="${id}" DrawAspect="Content" ObjectID="_${1700000000+shp}" r:id="${ro}"/></w:object></w:r>`);
      node=mk('obj');let q=c1(node,'rPr');if(!q){q=d.createElementNS(W,'w:rPr');node.appendChild(q);}
      const ps=d.createElementNS(W,'w:position');ps.setAttributeNS(W,'w:val',String(-Math.round(g.depth*2)));
      // đúng thứ tự phần tử theo chuẩn: position đứng trước sz
      const after=els(q).find(e=>['sz','szCs','highlight','u','effect','bdr','shd','fitText','vertAlign','rtl','cs','em','lang','eastAsianLayout','specVanish','oMath'].includes(e.localName));q.insertBefore(ps,after||null);
      node.appendChild(d.importNode(c1(x.documentElement,'object'),true));}
    // đặt vào chỗ cũ
    if(j.k==='mathtype'){const kids=els(at).filter(x=>!isW(x,'rPr'));if(kids.length===1){at.parentNode.replaceChild(node,at);}else{ // tách run
        const before=mk0(at),aft=mk0(at);let hit=false;for(const x of kids){if(x===j.o){hit=true;continue;}(hit?aft:before).appendChild(x);}const pr=at.parentNode;if(els(before).some(x=>!isW(x,'rPr')))pr.insertBefore(before,at);pr.insertBefore(node,at);if(els(aft).some(x=>!isW(x,'rPr')))pr.insertBefore(aft,at);pr.removeChild(at);
        for(const o of jobs)if(o.k==='mathtype'&&o!==j&&!o.gone){}}}
    else if(j.k==='equation'){if(j.para){const pr=j.para.parentNode;pr.insertBefore(node,j.para);j.para.removeChild(j.o);const left=els(j.para).some(x=>x.namespaceURI===M&&x.localName==='oMath');if(!left){const jc=j.para.getElementsByTagNameNS(M,'jc')[0];const v=jc?(jc.getAttribute('m:val')||''):'center';pr.removeChild(j.para);if(pr.localName==='p'&&!els(pr).some(x=>isW(x,'r')&&x!==node&&x.textContent.trim())){let pp=c1(pr,'pPr');if(!pp){pp=d.createElementNS(W,'w:pPr');pr.insertBefore(pp,pr.firstChild);}if(!c1(pp,'jc')){const q=d.createElementNS(W,'w:jc');q.setAttributeNS(W,'w:val',v==='left'?'left':v==='right'?'right':'center');const aft=els(pp).find(e=>['textDirection','textAlignment','textboxTightWrap','outlineLvl','divId','cnfStyle','rPr','sectPr','pPrChange'].includes(e.localName));pp.insertBefore(q,aft||null);}}}}
      else at.parentNode.replaceChild(node,at);}
    else replaceText(j,node);
  }
  function mk0(r){const n=r.cloneNode(false);const p=c1(r,'rPr');if(p)n.appendChild(p.cloneNode(true));return n;}
}
// ----- LaTeX nằm trong chữ thường của đoạn -----
function findLatex(p){
  const jobs=[];let grp=[];const flush=()=>{if(grp.length)jobs.push(...scan(grp,p));grp=[];};
  const walk=n=>{for(const c of els(n)){if(isW(c,'r')){const ks=els(c).filter(x=>!isW(x,'rPr')&&!isW(x,'lastRenderedPageBreak'));if(!ks.length)continue;if(ks.every(x=>isW(x,'t')))grp.push({r:c,s:ks.map(x=>x.textContent).join('')});else if(ks.some(x=>isW(x,'t'))&&ks.every(x=>['t','tab','br','noBreakHyphen'].includes(x.localName))){ // tách run có tab / xuống dòng
          const pr=c.parentNode;let cur=null;const rp=c1(c,'rPr');const mk=()=>{const q=c.cloneNode(false);if(rp)q.appendChild(rp.cloneNode(true));pr.insertBefore(q,c);return q;};for(const x of ks){if(isW(x,'t')){if(!cur){cur=mk();grp.push({r:cur,s:''});}cur.appendChild(x);grp[grp.length-1].s+=x.textContent;}else{flush();cur=null;mk().appendChild(x);}}pr.removeChild(c);}
        else flush();}
      else if(['proofErr','bookmarkStart','bookmarkEnd','pPr'].includes(c.localName)){}
      else if(['hyperlink','ins','smartTag'].includes(c.localName)&&c.namespaceURI===W){flush();walk(c);flush();}
      else flush();}};
  walk(p);flush();return jobs;}
function scan(g,p){const s=g.map(x=>x.s).join('');if(!/\$|\\\(|\\\[/.test(s))return[];const re=/\$\$([\s\S]+?)\$\$|\\\(([\s\S]+?)\\\)|\\\[([\s\S]+?)\\\]|(?<!\\)\$((?:\\\$|\\text\{(?:[^{}$]|\$[^$]*\$)*\}|[^$])+?)(?<!\\)\$/g;const out=[];let m;
  while((m=re.exec(s))){const tex=(m[1]||m[2]||m[3]||m[4]).replace(/[\u200b\ufeff]/g,'').replace(/\u00a0/g,' ').trim();if(!tex)continue;if(m[4]&&/[À-ÖØ-öø-ʯḀ-ỿ]/.test(tex.replace(/\\(text|mbox|textbf|textit|textrm)\s*\{[^{}]*\}/g,''))&&!/[\\^_=]/.test(tex)){re.lastIndex--;continue;}out.push({runs:g,p,a:m.index,b:re.lastIndex,tex});}
  return out.reverse();}
function replaceText(j,node){ // cắt các run theo vị trí a..b
  let pos=0;const g=j.runs;let anchor=null;
  for(let i=0;i<g.length;i++){const q=g[i],s0=pos,s1=pos+q.s.length;pos=s1;if(s1<=j.a||s0>=j.b)continue;
    const L=q.s.slice(0,Math.max(0,j.a-s0)),Rr=q.s.slice(Math.min(q.s.length,j.b-s0));
    if(!anchor){ // đặt công thức ngay sau phần chữ bên trái
      const pr=q.r.parentNode;pr.insertBefore(node,q.r.nextSibling);anchor=node;
      if(Rr){const t=q.r.cloneNode(true);setText(t,Rr);pr.insertBefore(t,node.nextSibling);}}
    else if(Rr&&Rr!==q.s){setText(q.r,Rr);q.s=' '.repeat(j.b-s0-0)&&q.s;continue;}
    if(anchor===node&&(s0<=j.a)){if(L)setText(q.r,L);else q.r.parentNode.removeChild(q.r);continue;}
    q.r.parentNode.removeChild(q.r);}
  // các công thức còn lại trong đoạn đều nằm bên trái vị trí a nên giữ nguyên toạ độ:
  let acc=0;const keep=[];for(const q of g){if(acc>=j.a)break;const s=q.s.slice(0,j.a-acc);keep.push({r:q.r,s});acc+=q.s.length;}g.length=0;g.push(...keep);
}
function setText(r,s){for(const t of els(r).filter(x=>isW(x,'t')))r.removeChild(t);const t=r.ownerDocument.createElementNS(W,'w:t');t.setAttributeNS(XML,'xml:space','preserve');t.appendChild(r.ownerDocument.createTextNode(s));r.appendChild(t);}
