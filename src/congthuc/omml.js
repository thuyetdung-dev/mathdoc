// Word Equation (OMML) <-> cây công thức
import {absorb,rowOf} from './ast.js';
const M='http://schemas.openxmlformats.org/officeDocument/2006/math',W='http://schemas.openxmlformats.org/wordprocessingml/2006/main';
const R=c=>({t:'row',c}), C=(v,s)=>({t:'ch',v,s});
const FNS=/^(arc)?(sin|cos|tan|cot|tg|cotg)h?$|^(log|ln|lg|lim|max|min|exp|sup|inf|det|dim|ker|gcd|deg|sec|csc)$/;
const kids=n=>Array.from(n.childNodes||[]).filter(x=>x.nodeType===1);
const kid=(n,k)=>kids(n).find(x=>x.localName===k&&x.namespaceURI===M);
const val=(n,...path)=>{for(const k of path){n=n&&kid(n,k);}if(!n)return undefined;return n.getAttributeNS(M,'val')||n.getAttribute('m:val')||'';};
const on=v=>v!==undefined&&!/^(0|off|false)$/.test(v);
function plainMath(cp){ // chữ toán Unicode (𝑥, ℝ…) -> chữ thường
  const ch=String.fromCodePoint(cp);
  if(cp===0x210E)return['h','var'];
  if(cp>=0x1D400&&cp<=0x1D7FF){const n=ch.normalize('NFKC');const s=cp<0x1D434?'bold':cp<0x1D468?'var':cp<0x1D49C?'boldit':cp<0x1D504?'cal':cp<0x1D538?'frak':cp<0x1D56C?'bb':cp>=0x1D7CE?'num':cp>=0x1D6E2&&cp<0x1D71C?'var':cp>=0x1D6A8&&cp<0x1D6E2?'bold':'up';return[n,/\d/.test(n)?'num':s];}
  return null;}
export function parseOMML(el){return seq(el);}
function seq(el){const out=[];if(!el)return R(out);for(const n of kids(el)){if(n.namespaceURI!==M){if(n.namespaceURI===W&&['ins','smartTag','sdt','sdtContent','hyperlink'].includes(n.localName))out.push(...seq(n).c);continue;}out.push(...node(n));}return R(out);}
function run(n){const p=kid(n,'rPr');const nor=on(p&&kid(p,'nor')?val(p,'nor'):undefined),sty=p&&kid(p,'sty')?val(p,'sty'):null,scr=p&&kid(p,'scr')?val(p,'scr'):null;
  let t='';for(const k of kids(n)){if(k.localName==='t')t+=k.textContent;}
  const o=[];const pl=sty==='p'||nor;
  if(!nor&&FNS.test(t.trim())&&(sty==='p'||t.trim().length>1))return[...t.trim()].map(c=>C(c,'func'));
  for(const c of t.normalize('NFC')){const cp=c.codePointAt(0);const q=plainMath(cp);if(q){for(const z of q[0])o.push(C(z,q[1]));continue;}
    if(c===' '||cp===0xA0){o.push(nor?C(' ','text'):{t:'sp',w:'space'});continue;}
    if(cp===0x2009){o.push({t:'sp',w:'thin'});continue;}if(cp===0x2005||cp===0x205F){o.push({t:'sp',w:'med'});continue;}if(cp===0x2003){o.push({t:'sp',w:'quad'});continue;}if(cp===0x2002||cp===0x2004){o.push({t:'sp',w:'thick'});continue;}
    if(cp===0x2061||cp===0x200B||cp===0x2062||cp===0x2063||cp===0x2064||cp===0xFEFF)continue;
    if(/\p{M}/u.test(c)){const l=o.pop();const a={0x20D7:'vec',0x302:'hat',0x305:'bar',0x304:'bar',0x303:'tilde',0x307:'dot',0x338:'not'}[cp];if(l&&a==='not')o.push({...l,not:true});else if(l)o.push({t:'acc',a:a||'bar',e:R([l])});continue;}
    if(/[A-Za-z]/.test(c)){o.push(C(c,scr==='double-struck'?'bb':scr==='script'?'cal':scr==='fraktur'?'frak':nor?'text':sty==='b'?'bold':sty==='bi'?'boldit':pl?'text':'var'));continue;}
    if(/[À-ÖØ-öø-ʯḀ-ỿ]/.test(c)){o.push(C(c,'text'));continue;}
    if(/\d/.test(c)){o.push(C(c,nor?'text':'num'));continue;} if(/[α-ωΑ-Ωϕϑϖϱϵ]/.test(c)){o.push(C(c,'var'));continue;}
    if(c==='-'){o.push(nor?C('-','text'):C('−','sym'));continue;} if(c==="'"||c==='′'){o.push({t:'prime',n:1});continue;}if(c==='″'){o.push({t:'prime',n:2});continue;}
    o.push(C({'·':'⋅','∖':'∖','⃗':'','∥':'∥','⟹':'⇒','⟺':'⇔','⟶':'→','|':'|'}[c]??c,nor&&/[.,;:!?()]/.test(c)?'text':'sym'));}
  return o;}
const ACC={'\u20D7':'vec','\u0302':'hat','^':'hat','\u0303':'tilde','~':'tilde','\u0305':'bar','\u0304':'bar','¯':'bar','\u0307':'dot','\u0308':'ddot','\u20DB':'dddot','\u20D6':'lvec','\u20E1':'lrvec','\u20D1':'rharp','→':'vec','←':'lvec','\u0306':'smile','⏜':'arc','\u0311':'arc','⌢':'arc'};
function node(n){const E=k=>seq(kid(n,k));switch(n.localName){
  case'r':return run(n);
  case'oMath':return seq(n).c;
  case'f':{const p=kid(n,'fPr'),ty=p&&val(p,'type');if(ty==='noBar')return[{t:'pile',h:2,rows:[E('num'),E('den')]}];return[{t:'frac',n:E('num'),d:E('den'),slash:ty==='lin'||ty==='skw'}];}
  case'rad':{const d=E('deg');return[{t:'sqrt',e:E('e'),i:d.c.length&&!on(val(n,'radPr','degHide'))?d:null}];}
  case'd':{const p=kid(n,'dPr');const g=(k,df)=>{const q=p&&kid(p,k);return q?val(p,k):df;};const l=g('begChr','('),r=g('endChr',')'),s=g('sepChr','|');const es=kids(n).filter(x=>x.localName==='e').map(seq);let e=[];es.forEach((x,i)=>{if(i)e.push(C(s,'sym'));e.push(...x.c);});
    const fx=x=>({'∥':'‖','〈':'⟨','〉':'⟩','<':'⟨','>':'⟩','∣':'|'}[x]??x);const L=fx(l),Rr=fx(r);const ok='()[]{}|‖⟨⟩⌊⌋⌈⌉⟦⟧';
    if((L&&!ok.includes(L))||(Rr&&!ok.includes(Rr)))return[...(L?[C(L,'sym')]:[]),...e,...(Rr?[C(Rr,'sym')]:[])];
    return[{t:'fence',l:L,r:Rr,e:R(e)}];}
  case'sSup':{const s=E('sup');if(s.c.length===1&&s.c[0].t==='ch'&&/^[∘°]$/.test(s.c[0].v))return[...E('e').c,C('°','sym')];return[...grp(E('e')),{t:'scr',sub:null,sup:s}];}
  case'sSub':return[...grp(E('e')),{t:'scr',sub:E('sub'),sup:null}];
  case'sSubSup':return[...grp(E('e')),{t:'scr',sub:E('sub'),sup:E('sup')}];
  case'sPre':return[{t:'scr',sub:E('sub'),sup:E('sup'),pre:true},...E('e').c];
  case'nary':{const p=kid(n,'naryPr');const c=p&&kid(p,'chr')?val(p,'chr'):'∫';const lo=E('sub'),hi=E('sup');return[{t:'big',op:c||'∫',e:E('e'),lo:lo.c.length?lo:null,hi:hi.c.length?hi:null,lim:p&&kid(p,'limLoc')?val(p,'limLoc')==='undOvr':!/[∫∬∭∮]/.test(c)}];}
  case'func':{const f=kid(n,'fName');let a=seq(f);return[...a.c.map(function up(x){if(x.t==='ch'&&/[A-Za-z]/.test(x.v))return{...x,s:'func'};if(x.t==='lim')return{...x,e:R(x.e.c.map(up))};return x;}),...E('e').c];}
  case'limLow':{const e=E('e');return[{t:'lim',e:fnl(e),lo:E('lim'),hi:null}];}
  case'limUpp':{const e=E('e'),l=E('lim');if(l.c.length===1&&l.c[0].v==='→')return[{t:'acc',a:'vec',e,wide:true}];return[{t:'lim',e:fnl(e),lo:null,hi:l}];}
  case'acc':{const c=kid(n,'accPr')&&kid(kid(n,'accPr'),'chr')?val(n,'accPr','chr'):'\u0302';return[{t:'acc',a:ACC[c]||'hat',e:E('e'),wide:true}];}
  case'bar':return[{t:'acc',a:val(n,'barPr','pos')==='top'?'bar':'ubar',e:E('e')}];
  case'groupChr':{const p=kid(n,'groupChrPr');const c=p&&kid(p,'chr')?val(p,'chr'):'⏟',pos=p&&kid(p,'pos')?val(p,'pos'):'bot';if(c==='→'||c==='←'||c==='↔'||c==='⇒')return pos==='top'?[{t:'acc',a:{'→':'vec','←':'lvec','↔':'lrvec'}[c]||'vec',e:E('e'),wide:true}]:[{t:'arrow',a:c,up:E('e'),dn:null}];if(c==='⏜'||c==='⌢')return[{t:'acc',a:'arc',e:E('e'),wide:true}];return[{t:'brace',top:pos==='top',e:E('e'),lab:R([])}];}
  case'm':{const rows=kids(n).filter(x=>x.localName==='mr').map(r=>kids(r).filter(x=>x.localName==='e').map(seq));let h=2;const mc=n.getElementsByTagNameNS(M,'mcJc')[0];if(mc){const j=mc.getAttributeNS(M,'val')||mc.getAttribute('m:val');h=j==='left'?1:j==='right'?3:2;}const k=Math.max(...rows.map(r=>r.length));return[{t:'mat',h,rows,rp:Array(rows.length+1).fill(0),cp:Array(k+1).fill(0)}];}
  case'eqArr':return[{t:'pile',h:1,rows:kids(n).filter(x=>x.localName==='e').map(e=>{const r=seq(e);r.c=r.c.filter(x=>!(x.t==='ch'&&x.v==='&'));return r;})}];
  case'box':case'phant':return E('e').c;
  case'borderBox':return[{t:'box',e:E('e')}];
  case'ctrlPr':case'rPr':case'argPr':return[];
 } if(/Pr$/.test(n.localName))return[]; throw Error('Equation có thành phần lạ: '+n.localName);}
const grp=r=>r.c;
const fnl=e=>{const w=e.c.map(x=>x.v||'').join('');return FNS.test(w)?R(e.c.map(x=>C(x.v,'func'))):e;};
// ---------- cây -> OMML (chuỗi XML) ----------
const esc=s=>s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
export function toOMML(ast,{sz}={}){
  const wr=b=>`<w:rPr><w:rFonts w:ascii="Cambria Math" w:hAnsi="Cambria Math"/>${b||''}${sz?`<w:sz w:val="${sz}"/><w:szCs w:val="${sz}"/>`:''}</w:rPr>`;
  const ctl=`<m:ctrlPr>${wr()}</m:ctrlPr>`;
  const run=(t,k)=>{if(!t)return'';let p='';if(k==='nor')p='<m:rPr><m:nor/></m:rPr>';else if(k==='p')p='<m:rPr><m:sty m:val="p"/></m:rPr>';else if(k==='b')p='<m:rPr><m:sty m:val="b"/></m:rPr>';else if(k==='bi')p='<m:rPr><m:sty m:val="bi"/></m:rPr>';else if(k==='bb')p='<m:rPr><m:scr m:val="double-struck"/><m:sty m:val="p"/></m:rPr>';else if(k==='cal')p='<m:rPr><m:scr m:val="script"/></m:rPr>';else if(k==='frak')p='<m:rPr><m:scr m:val="fraktur"/></m:rPr>';
    return`<m:r>${p}${wr(k==='b'||k==='bi'?'<w:b/>':'')}<m:t xml:space="preserve">${esc(t)}</m:t></m:r>`;};
  const kind=n=>n.s==='text'||n.s==='up'?'nor':n.s==='func'&&/[A-Za-z]/.test(n.v)?'p':n.s==='bold'?'b':n.s==='boldit'?'bi':n.s==='bb'||n.s==='cal'||n.s==='frak'?n.s:'i';
  const SP={thin:'\u2009',med:'\u205F',thick:'\u2004',quad:'\u2003',qquad:'\u2003\u2003',hair:'',neg:'',space:'\u00A0'};
  function E(k,r){return`<m:${k}>${row(r)}</m:${k}>`;}
  function row(r){const c=absorb(r).c;const it=[]; // {x:xml} hoặc {s:text,k}
    for(let i=0;i<c.length;i++){const n=c[i];
      if(n.t==='ch'){it.push({s:n.v+(n.not?'\u0338':''),k:kind(n),d:n.s==='num'||(/[.,]/.test(n.v)&&c[i-1]&&c[i-1].s==='num'&&c[i+1]&&c[i+1].s==='num')});continue;}
      if(n.t==='sp'){if(SP[n.w])it.push({s:SP[n.w],k:'i'});continue;}
      if(n.t==='prime'){it.push({s:['','′','″','‴'][n.n]||'′',k:'i'});continue;}
      if(n.t==='scr'){
        if(n.pre){const nx=c[i+1]?row({t:'row',c:[c[i+1]]}):'';it.push({x:`<m:sPre><m:sPrePr>${ctl}</m:sPrePr>${E('sub',n.sub)}${E('sup',n.sup)}<m:e>${nx}</m:e></m:sPre>`});i++;continue;}
        let b='';const l=it.pop();
        if(l){if(l.x)b=l.x;else{let s=l.s;if(l.d)while(it.length&&it[it.length-1].d)s=it.pop().s+s;else if(l.k==='p')while(it.length&&it[it.length-1].k==='p')s=it.pop().s+s;
          else if(l.s===')'){const st=[l];let dep=1;while(it.length&&dep){const q=it.pop();if(q.s===')')dep++;if(q.s==='(')dep--;st.unshift(q);}if(dep){it.push(...st.slice(0,-1));}else{b=flush(st);s='';}}
          if(s)b=run(s,l.k);}}
        const u=n.sub&&n.sub.c.length,v=n.sup&&n.sup.c.length;const tag=u&&v?'sSubSup':u?'sSub':'sSup';
        const sup=v&&n.sup.c.every(x=>x.t==='prime'||x.v==="'"||x.v==='′')?`<m:sup>${run('′'.repeat(n.sup.c.reduce((a,x)=>a+(x.n||1),0)),'i')}</m:sup>`:v?E('sup',n.sup):'';
        it.push({x:`<m:${tag}><m:${tag}Pr>${ctl}</m:${tag}Pr><m:e>${b}</m:e>${u?E('sub',n.sub):''}${sup}</m:${tag}>`});continue;}
      it.push({x:node(n)});}
    return flush(it);}
  function flush(it){let o='',s='',k=null;for(const q of it){if(q.x!=null){o+=run(s,k)+q.x;s='';k=null;}else if(q.k===k)s+=q.s;else{o+=run(s,k);s=q.s;k=q.k;}}return o+run(s,k);}
  const pile=rows=>`<m:eqArr><m:eqArrPr>${ctl}</m:eqArrPr>${rows.map(r=>`<m:e>${'<m:r>'+wr()+'<m:t>&amp;</m:t></m:r>'}${row(rowOf(r))}</m:e>`).join('')}</m:eqArr>`;
  function node(n){switch(n.t){
    case'row':return row(n);
    case'frac':return`<m:f><m:fPr>${n.slash?'<m:type m:val="lin"/>':''}${ctl}</m:fPr>${E('num',n.n)}${E('den',n.d)}</m:f>`;
    case'sqrt':{const h=!(n.i&&n.i.c.length);return`<m:rad><m:radPr>${h?'<m:degHide m:val="1"/>':''}${ctl}</m:radPr>${h?'<m:deg/>':E('deg',n.i)}${E('e',n.e)}</m:rad>`;}
    case'fence':return`<m:d><m:dPr><m:begChr m:val="${n.l}"/><m:endChr m:val="${n.r}"/>${ctl}</m:dPr>${E('e',n.e)}</m:d>`;
    case'big':{const h=x=>!(x&&x.c.length);return`<m:nary><m:naryPr><m:chr m:val="${n.op}"/><m:limLoc m:val="${n.lim?'undOvr':'subSup'}"/>${h(n.lo)?'<m:subHide m:val="1"/>':''}${h(n.hi)?'<m:supHide m:val="1"/>':''}${ctl}</m:naryPr>${E('sub',n.lo||rowOf())}${E('sup',n.hi||rowOf())}${E('e',n.e)}</m:nary>`;}
    case'lim':{let b=row(n.e);if(n.lo)b=`<m:limLow><m:limLowPr>${ctl}</m:limLowPr><m:e>${b}</m:e>${E('lim',n.lo)}</m:limLow>`;if(n.hi)b=`<m:limUpp><m:limUppPr>${ctl}</m:limUppPr><m:e>${b}</m:e>${E('lim',n.hi)}</m:limUpp>`;return b;}
    case'acc':{const a=n.a;if(a==='bar'||a==='ubar'||a==='dbar'||a==='uubar')return`<m:bar><m:barPr><m:pos m:val="${a[0]==='u'?'bot':'top'}"/>${ctl}</m:barPr>${E('e',n.e)}</m:bar>`;
      if(a==='arc')return`<m:groupChr><m:groupChrPr><m:chr m:val="⏜"/><m:pos m:val="top"/><m:vertJc m:val="bot"/>${ctl}</m:groupChrPr>${E('e',n.e)}</m:groupChr>`;
      const c={vec:'\u20D7',lvec:'\u20D6',lrvec:'\u20E1',hat:'\u0302',tilde:'\u0303',dot:'\u0307',ddot:'\u0308',dddot:'\u20DB',rharp:'\u20D1'}[a];
      if(!c)return`<m:borderBox><m:borderBoxPr><m:hideTop m:val="1"/><m:hideBot m:val="1"/><m:hideLeft m:val="1"/><m:hideRight m:val="1"/>${a==='sout'?'<m:strikeH m:val="1"/>':''}${a==='cancel'||a==='xcancel'?'<m:strikeBLTR m:val="1"/>':''}${a==='bcancel'||a==='xcancel'?'<m:strikeTLBR m:val="1"/>':''}${ctl}</m:borderBoxPr>${E('e',n.e)}</m:borderBox>`;
      return`<m:acc><m:accPr><m:chr m:val="${c}"/>${ctl}</m:accPr>${E('e',n.e)}</m:acc>`;}
    case'brace':{const g=`<m:groupChr><m:groupChrPr><m:chr m:val="${n.top?'⏞':'⏟'}"/><m:pos m:val="${n.top?'top':'bot'}"/><m:vertJc m:val="${n.top?'bot':'top'}"/>${ctl}</m:groupChrPr>${E('e',n.e)}</m:groupChr>`;if(!n.lab||!n.lab.c.length)return g;const t=n.top?'limUpp':'limLow';return`<m:${t}><m:${t}Pr>${ctl}</m:${t}Pr><m:e>${g}</m:e>${E('lim',n.lab)}</m:${t}>`;}
    case'arrow':{const g=`<m:groupChr><m:groupChrPr><m:chr m:val="${n.a}"/>${ctl}</m:groupChrPr>${E('e',n.up||rowOf())}</m:groupChr>`;return n.dn&&n.dn.c.length?`<m:limLow><m:limLowPr>${ctl}</m:limLowPr><m:e>${g}</m:e>${E('lim',n.dn)}</m:limLow>`:g;}
    case'box':return`<m:borderBox><m:borderBoxPr>${ctl}</m:borderBoxPr>${E('e',n.e)}</m:borderBox>`;
    case'pile':return pile(n.rows);
    case'mat':{const k=n.rows[0].length;return`<m:m><m:mPr><m:mcs><m:mc><m:mcPr><m:count m:val="${k}"/><m:mcJc m:val="${n.h===1?'left':n.h===3?'right':'center'}"/></m:mcPr></m:mc></m:mcs>${ctl}</m:mPr>${n.rows.map(r=>`<m:mr>${r.map(c=>E('e',rowOf(c))).join('')}</m:mr>`).join('')}</m:m>`;}
    case'dirac':return`<m:d><m:dPr><m:begChr m:val="⟨"/><m:endChr m:val="⟩"/>${ctl}</m:dPr>${E('e',{t:'row',c:[...rowOf(n.l).c,C('|','sym'),...rowOf(n.r).c]})}</m:d>`;
  }throw Error('Chưa viết được Equation cho: '+n.t);}
  return`<m:oMath xmlns:m="${M}" xmlns:w="${W}">${row(rowOf(ast))}</m:oMath>`;
}
