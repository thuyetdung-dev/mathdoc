// LaTeX <-> cây công thức
export const GREEK={alpha:'α',beta:'β',gamma:'γ',delta:'δ',epsilon:'ϵ',varepsilon:'ε',zeta:'ζ',eta:'η',theta:'θ',vartheta:'ϑ',iota:'ι',kappa:'κ',lambda:'λ',mu:'μ',nu:'ν',xi:'ξ',pi:'π',varpi:'ϖ',rho:'ρ',varrho:'ϱ',sigma:'σ',varsigma:'ς',tau:'τ',upsilon:'υ',phi:'ϕ',varphi:'φ',chi:'χ',psi:'ψ',omega:'ω',Gamma:'Γ',Delta:'Δ',Theta:'Θ',Lambda:'Λ',Xi:'Ξ',Pi:'Π',Sigma:'Σ',Upsilon:'Υ',Phi:'Φ',Psi:'Ψ',Omega:'Ω'};
export const SYM={leqslant:'⩽',geqslant:'⩾',le:'≤',leq:'≤',ge:'≥',geq:'≥',ne:'≠',neq:'≠',pm:'±',mp:'∓',times:'×',div:'÷',cdot:'⋅',cdots:'⋯',ldots:'…',dots:'…',dotsc:'…',dotsb:'⋯',vdots:'⋮',ddots:'⋱',infty:'∞',in:'∈',notin:'∉',ni:'∋',subset:'⊂',supset:'⊃',subseteq:'⊆',supseteq:'⊇',nsubseteq:'⊈',cup:'∪',cap:'∩',setminus:'∖',emptyset:'∅',varnothing:'∅',forall:'∀',exists:'∃',nexists:'∄',neg:'¬',lnot:'¬',wedge:'∧',land:'∧',vee:'∨',lor:'∨',to:'→',rightarrow:'→',leftarrow:'←',gets:'←',leftrightarrow:'↔',Rightarrow:'⇒',implies:'⇒',Leftarrow:'⇐',Leftrightarrow:'⇔',iff:'⇔',Longrightarrow:'⇒',Longleftrightarrow:'⇔',longrightarrow:'→',mapsto:'↦',uparrow:'↑',downarrow:'↓',nearrow:'↗',searrow:'↘',Uparrow:'⇑',Downarrow:'⇓',approx:'≈',equiv:'≡',sim:'∼',simeq:'≃',cong:'≅',backsim:'∽',propto:'∝',perp:'⊥',bot:'⊥',parallel:'∥',nparallel:'∦',angle:'∠',measuredangle:'∡',triangle:'△',vartriangle:'△',square:'□',Box:'□',partial:'∂',nabla:'∇',circ:'∘',bullet:'∙',star:'⋆',ast:'∗',oplus:'⊕',otimes:'⊗',mid:'∣',nmid:'∤',ell:'ℓ',hbar:'ℏ',Re:'ℜ',Im:'ℑ',aleph:'ℵ',therefore:'∴',because:'∵',degree:'°',prime:'′',ll:'≪',gg:'≫',backslash:'\\',blacksquare:'■',lbrace:'{',rbrace:'}',lbrack:'[',rbrack:']',langle:'⟨',rangle:'⟩',lfloor:'⌊',rfloor:'⌋',lceil:'⌈',rceil:'⌉',vert:'|',lvert:'|',rvert:'|',Vert:'‖',lVert:'‖',rVert:'‖',colon:':',checkmark:'✓',dagger:'†',lt:'<',gt:'>',imath:'ı',jmath:'ȷ',llbracket:'⟦',rrbracket:'⟧',rightleftharpoons:'⇌',rightleftarrows:'⇄'};
export const FN=['arcsin','arccos','arctan','arccot','sinh','cosh','tanh','coth','sin','cos','tan','cot','sec','csc','log','ln','lg','exp','lim','max','min','sup','inf','det','dim','ker','gcd','deg','arg'];
const FNX={tg:'tan',cotg:'cot',arctg:'arctan'}; // chỉ để nhận vào
const BIG={sum:'∑',prod:'∏',coprod:'∐',int:'∫',iint:'∬',iiint:'∭',oint:'∮',bigcup:'⋃',bigcap:'⋂',smallint:'∫',oiint:'∯',oiiint:'∰'};
const ACC={vec:'vec',overrightarrow:'vec',overleftarrow:'lvec',overleftrightarrow:'lrvec',hat:'hat',widehat:'hat',bar:'bar',overline:'bar',tilde:'tilde',widetilde:'tilde',dot:'dot',ddot:'ddot',dddot:'dddot',ddddot:'ddddot',underline:'ubar',wideparen:'arc',overarc:'arc',arc:'arc',cancel:'cancel',bcancel:'bcancel',xcancel:'xcancel',underrightarrow:'uvec',underleftarrow:'ulvec',sout:'sout',overparen:'arc'};
const REV={}; for(const [k,v] of Object.entries(GREEK))REV[v]='\\'+k;
for(const [k,v] of Object.entries(SYM))if(v&&!(v in REV))REV[v]='\\'+k;
Object.assign(REV,{'≤':'\\le','≥':'\\ge','≠':'\\ne','…':'\\ldots','→':'\\to','←':'\\leftarrow','⇒':'\\Rightarrow','⇔':'\\Leftrightarrow','∅':'\\varnothing','°':'^\\circ','ℝ':'\\mathbb{R}','ℕ':'\\mathbb{N}','ℤ':'\\mathbb{Z}','ℚ':'\\mathbb{Q}','ℂ':'\\mathbb{C}','ℙ':'\\mathbb{P}','−':'-','–':'-','{':'\\{','}':'\\}','%':'\\%','#':'\\#','&':'\\&','$':'\\$','_':'\\_','\\':'\\backslash','|':'|','<':'<','>':'>','⊥':'\\perp','·':'\\cdot','•':'\\bullet','∆':'\\Delta','Ω':'\\Omega','µ':'\\mu','′':"'",'’':"'",'″':"''",'¬':'\\neg','∧':'\\wedge','∨':'\\vee','△':'\\triangle','[':'[',']':']',':':':','‖':'\\|','⫽':'\\parallel','∥':'\\parallel','⋅':'\\cdot','∘':'\\circ','~':'\\sim','⟺':'\\Leftrightarrow','⟹':'\\Rightarrow','⟶':'\\to','●':'\\bullet','*':'*','⃗':''});
const SPL={thin:'\\,',med:'\\:',thick:'\\;',quad:'\\quad ',qquad:'\\qquad ',hair:'',neg:'\\!',space:'\\ '};
const ACL={vec:['\\vec','\\overrightarrow'],lvec:['\\overleftarrow'],lrvec:['\\overleftrightarrow'],rharp:['\\overrightarrow'],lharp:['\\overleftarrow'],hat:['\\hat','\\widehat'],bar:['\\overline'],dbar:['\\overline{\\overline','}'],tilde:['\\tilde','\\widetilde'],dot:['\\dot'],ddot:['\\ddot'],dddot:['\\dddot'],ddddot:['\\ddddot'],ubar:['\\underline'],uubar:['\\underline{\\underline','}'],arc:['\\overset{\\frown}'],smile:['\\overset{\\smile}'],cancel:['\\cancel'],bcancel:['\\bcancel'],xcancel:['\\xcancel'],sout:['\\cancel'],uvec:['\\underrightarrow'],ulvec:['\\underleftarrow'],utilde:['\\underset{\\sim}'],uarc:['\\underset{\\frown}'],usmile:['\\underset{\\smile}'],udot:['\\underset{.}'],mbar:['\\cancel'],bprime:['{}^{\\prime}']};
const nz=r=>r&&r.c&&r.c.length;
const tall=r=>r&&r.c.some(n=>['frac','big','mat','pile','brace','lim','sqrt'].includes(n.t)||n.t==='fence'&&tall(n.e)||n.t==='acc'&&(tall(n.e))||n.t==='scr'&&((n.sup&&tall(n.sup))||(n.sub&&tall(n.sub))));
export function toLatex(ast,opt={}){
  const r0=ast.t==='row'?ast:{t:'row',c:[ast]};
  const o={dfrac:true,heva:false,...opt};
  let s=row(r0,0); return s.replace(/ +/g,' ').replace(/ ([\])^_,;.])/g,(m,c,i,all)=>all[i-1]==='\\'?m:c).trim();
  function j(a,b){ if(!b)return a; if(/\\[A-Za-z]+$/.test(a)&&/^[A-Za-z]/.test(b))return a+' '+b; return a+b;}
  function row(r,d){ if(!r)return''; const c=r.c; let out='';
    for(let i=0;i<c.length;i++){ const n=c[i];
      if(n.t==='ch'&&(n.s==='func'||n.s==='text'||n.s==='up')&&/[A-Za-zÀ-ÖØ-öø-ʯḀ-ỿ]/.test(n.v)){
        let k=i,w=''; while(k<c.length&&c[k].t==='ch'&&!c[k].not&&(n.s==='func'?c[k].s==='func'&&/[A-Za-z]/.test(c[k].v):(c[k].s===n.s||c[k].s==='text')&&/[A-Za-zÀ-ÖØ-öø-ʯḀ-ỿ .,;:!?()\-0-9]/.test(c[k].v))){w+=c[k].v;k++;}
        if(n.s==='func'){let q=w,t='';while(q){const f=FN.find(f=>q.startsWith(f));if(f&&!t.endsWith('~')){t=j(t,'\\'+f);q=q.slice(f.length);}else{t=j(t,'\\mathrm{'+q+'}');q='';}}out=j(out,t);}
        else{const tr=w.replace(/\s+$/,''),tail=w.length-tr.length; if(FN.includes(tr))out=j(out,'\\'+tr)+(tail?'\\ ':'');else if(/^[A-Za-z0-9]+$/.test(tr))out=j(out,'\\mathrm{'+tr+'}')+(tail?'\\ ':'');else out+='\\text{'+w+'}';}
        i=k-1;continue;}
      if(n.t==='ch'&&n.v===','&&i&&c[i-1].t==='ch'&&/\d/.test(c[i-1].v)&&c[i+1]&&c[i+1].t==='ch'&&/\d/.test(c[i+1].v)){out+='{,}';continue;}
      if(n.t==='ch'&&n.v===' '){if(!out.endsWith('\\ '))out+='\\ ';continue;}
      if(n.t==='scr'&&n.pre){out+='{}'+scr(n,d);continue;}
      if(n.t==='scr'&&!out)out='{}';
      if(n.t==='scr'&&n.sup&&/^\^/.test(row(n.sup,d))&&n.sup.c.length===1){out+=(n.sub?'_{'+row(n.sub,d+1)+'}':'')+'^{\\circ}';continue;}
      if(n.t==='ch'&&/^[=<>≤≥⩽⩾≠≈≡∈∉⊂⊃⊆⊇→⇒⇔∪∩]$/.test(n.v)&&!d&&0)out+=' ';
      out=j(out,node(n,d));
    } return out;}
  function scr(n,d){let s='';if(nz(n.sub))s+='_{'+row(n.sub,d+1)+'}';if(nz(n.sup)){const p=n.sup.c;if(p.every(x=>x.t==='prime'||x.t==='ch'&&/['′’]/.test(x.v)))s+=p.map(x=>x.t==='prime'?"'".repeat(x.n):"'").join('');else s+='^{'+row(n.sup,d+1)+'}';}
    return s.replace(/([_^])\{(\w)\}/g,(m,a,b,i)=>m.length===4&&s.length<=10?a+b:m);}
  function lines(rows,d){return rows.map(l=>{const c=(l.t==='row'?l:{t:'row',c:[l]});return '&'+row(c,d);}).join('\\\\');}
  function node(n,d){ switch(n.t){
    case'row':{const s=row(n,d);return s;}
    case'ch':{let v=n.v;const s=n.s;let r;
      if(s==='bb')r='\\mathbb{'+v+'}';else if(s==='cal')r='\\mathcal{'+v+'}';else if(s==='frak')r='\\mathfrak{'+v+'}';
      else{r=v in REV?REV[v]:v; if((s==='bold'||s==='boldit')&&/[A-Za-z0-9]/.test(v))r='\\mathbf{'+r+'}';else if(s==='boldit'||s==='bold'&&r[0]==='\\')r='\\boldsymbol{'+r+'}';
        else if((s==='up'||s==='text')&&/^[A-Za-zÀ-ÖØ-öø-ʯḀ-ỿ]$/.test(v))r='\\mathrm{'+v+'}';}
      if(n.not)r='\\not'+(r[0]==='\\'?r:' '+r);
      if(/[^\x00-\x7f]/.test(r)&&/^[À-ÖØ-öø-ʯḀ-ỿ]$/.test(v))r='\\text{'+v+'}';
      return r;}
    case'sp':return SPL[n.w]||'';
    case'prime':return"'".repeat(n.n);
    case'frac':if(n.slash)return row(n.n,d)+'/'+row(n.d,d);return(o.dfrac&&d===0&&!n.small?'\\dfrac{':'\\frac{')+row(n.n,d+1)+'}{'+row(n.d,d+1)+'}';
    case'sqrt':return'\\sqrt'+(nz(n.i)?'['+row(n.i,d+1)+']':'')+'{'+row(n.e,d)+'}';
    case'scr':return scr(n,d);
    case'fence':{const e=n.e,p=e.c.filter(x=>x.t!=='sp');
      if(p.length===1&&(p[0].t==='pile'||p[0].t==='mat')){const q=p[0],rows=q.t==='pile'?q.rows:q.rows.map(r=>r[0]),one=q.t==='pile'||q.rows.every(r=>r.length===1);
        if(one&&!n.r&&(n.l==='{'||n.l==='[')){if(o.heva)return(n.l==='{'?'\\heva{':'\\hoac{')+lines(rows,d)+'}';
          return'\\left'+(n.l==='{'?'\\{':'[')+'\\begin{aligned}'+lines(rows,d)+'\\end{aligned}\\right.';}
        if(q.t==='mat'&&n.l==='{'&&!n.r)return'\\begin{cases}'+mrows(q,d)+'\\end{cases}';
        const ev={'()':'pmatrix','[]':'bmatrix','||':'vmatrix','{}':'Bmatrix','‖‖':'Vmatrix'}[n.l+n.r];
        if(q.t==='mat'&&ev&&!bars(q))return'\\begin{'+ev+'}'+mrows(q,d)+'\\end{'+ev+'}';}
      const f=x=>x?(x==='‖'?'\\|':REV[x]||x):'.', b=row(e,d);
      if(n.l&&n.r&&!tall(e))return j(f(n.l),b)+(/\\[A-Za-z]+$/.test(b)&&/[A-Za-z]/.test(f(n.r)[0])?' ':'')+f(n.r);
      return j('\\left'+f(n.l),b)+'\\right'+f(n.r);}
    case'big':{const k={'∑':'\\sum','∏':'\\prod','∐':'\\coprod','∫':'\\int','∬':'\\iint','∭':'\\iiint','∮':'\\oint','∯':'\\oiint','∰':'\\oiiint','⋃':'\\bigcup','⋂':'\\bigcap'}[n.op]||REV[n.op]||n.op;
      const isI=/int$/.test(k);let s=k+((isI&&n.lim&&(nz(n.lo)||nz(n.hi)))?'\\limits':(!isI&&d&&n.lim&&(nz(n.lo)||nz(n.hi)))?'\\limits':'');
      if(nz(n.lo))s+='_{'+row(n.lo,d+1)+'}';if(nz(n.hi))s+='^{'+row(n.hi,d+1)+'}';return j(s,row(n.e,d));}
    case'lim':{let b=row(n.e,d);const fn=/^\\(lim|max|min|sup|inf)$/.test(b);if(fn){if(nz(n.lo))b+=(d?'\\limits':'')+'_{'+row(n.lo,d+1)+'}';if(nz(n.hi))b+='^{'+row(n.hi,d+1)+'}';return b;}
      if(nz(n.lo))b='\\underset{'+row(n.lo,d+1)+'}{'+b+'}';if(nz(n.hi))b='\\overset{'+row(n.hi,d+1)+'}{'+b+'}';return b;}
    case'acc':{const a=ACL[n.a]||(n.a[0]==='u'&&['\\underrightarrow'])||['\\overline'];const long=n.e.c.filter(x=>x.t!=='scr'||1).length>1;if(a[1]==='}')return a[0]+'{'+row(n.e,d)+'}}';const up1=n.a==='hat'&&n.e.c[0]&&/[A-Z]/.test(n.e.c[0].v||'');return((long||up1)&&a[1]?a[1]:a[0])+'{'+row(n.e,d)+'}';}
    case'brace':{const u=n.top?'^':'_',c=n.top?'\\overbrace{':'\\underbrace{';return c+row(n.e,d)+'}'+(nz(n.lab)?u+'{'+row(n.lab,d+1)+'}':'');}
    case'arrow':{const a={'→':'\\xrightarrow','←':'\\xleftarrow','↔':'\\xleftrightarrow','⇌':'\\xrightleftharpoons','⇄':'\\xrightleftarrows'}[n.a]||'\\xrightarrow';return a+(nz(n.dn)?'['+row(n.dn,d+1)+']':'')+'{'+row(n.up,d+1)+'}';}
    case'box':return'\\boxed{'+row(n.e,d)+'}';
    case'pile':return'\\begin{aligned}'+lines(n.rows,d)+'\\end{aligned}';
    case'mat':return bars(n)?'\\begin{array}{'+cols(n)+'}'+mrows(n,d)+'\\end{array}':'\\begin{matrix}'+mrows(n,d)+'\\end{matrix}';
    case'dirac':return'\\left\\langle '+row(n.l,d)+'\\middle|'+row(n.r,d)+'\\right\\rangle ';
    case'ldiv':return'\\overline{)'+row(n.e,d)+'}';
  } throw Error('Chưa viết được LaTeX cho: '+n.t);}
  function bars(q){return(q.cp||[]).some(x=>x)||(q.rp||[]).some(x=>x);}
  function cols(q){const k=q.rows[0].length;let s='';for(let i=0;i<=k;i++){if(q.cp&&q.cp[i])s+='|';if(i<k)s+='c';}return s;}
  function mrows(q,d){return q.rows.map((r,i)=>(q.rp&&q.rp[i]?'\\hline ':'')+r.map(c=>row(c.t==='row'?c:{t:'row',c:[c]},d+1)).join('&')).join('\\\\')+(q.rp&&q.rp[q.rows.length]?'\\\\ \\hline':'');}
}
// ---------- LaTeX -> cây ----------
export class LoiLatex extends Error{}
const R=c=>({t:'row',c}), C=(v,s)=>({t:'ch',v,s});
const VIET=/[À-ÖØ-öø-ʯḀ-ỿ]/;
export function parseLatex(src){
  const T=[];let m;const re=/\\([A-Za-z]+)\*?|\\(\s|[^A-Za-z])|(%[^\n]*\n?)|(\s+)|([\s\S])/gu; 
  while((m=re.exec(src))){ if(m[1])T.push({k:'cmd',v:m[1],p:m.index,e:re.lastIndex});else if(m[2]!=null)T.push({k:'cmd',v:m[2],p:m.index,e:re.lastIndex});else if(m[3])continue;else if(m[4])T.push({k:'ws',p:m.index,e:re.lastIndex});else T.push({k:'c',v:m[5],p:m.index,e:re.lastIndex});}
  let p=0; const ws=()=>{while(T[p]&&T[p].k==='ws')p++;}, pk=()=>{ws();return T[p];}, is=(v)=>{const t=pk();return t&&t.k==='c'&&t.v===v;}, isc=v=>{const t=pk();return t&&t.k==='cmd'&&t.v===v;};
  const err=x=>{throw new LoiLatex(x);};
  const raw=()=>{ws();if(!is('{')){const t=T[p++];return t?src.slice(t.p,t.e):err('Thiếu tham số');}let d=0;const a=T[p].e;for(;;){const t=T[p++];if(!t)err('Thiếu dấu }');if(t.k==='c'&&t.v==='{')d++;if(t.k==='c'&&t.v==='}'&&!--d)return src.slice(a,t.p);}};
  const arg=(st)=>{ws();if(is('{')){p++;const r=seq(t=>t.k==='c'&&t.v==='}',st);if(!T[p])err('Thiếu dấu }');p++;return R(r);}
    const t=T[p];if(!t)err('Thiếu tham số');if(t.k==='c'&&/\d/.test(t.v)){p++;return R([C(t.v,'num')]);}return R([].concat(atom(st)));};
  const optArg=()=>{if(!is('['))return null;p++;const r=seq(t=>t.k==='c'&&t.v===']');p++;return R(r);};
  const textRun=(s,st='text')=>{const o=[];const parts=s.split(/(\$[^$]*\$)/);for(const q of parts){if(/^\$.*\$$/.test(q)){o.push(...parseLatex(q.slice(1,-1)).c);continue;}for(const ch of q.replace(/\\([%&#_$ ])/g,'$1').replace(/\\[a-z]+\s?/g,'').replace(/[{}]/g,'').replace(/~/g,' '))o.push(C(ch,st));}return o;};
  function delim(){const t=pk();if(!t)err('Thiếu dấu ngoặc sau \\left');p++;if(t.k==='c'){if(t.v==='.')return'';if('()[]|/'.includes(t.v))return t.v;if(t.v==='<')return'⟨';if(t.v==='>')return'⟩';err('Dấu ngoặc lạ: '+t.v);}
    if(t.v==='{'||t.v==='}')return t.v;if(t.v==='|')return'‖';if(SYM[t.v])return SYM[t.v];err('Dấu ngoặc lạ: \\'+t.v);}
  function scripts(){let sub=null,sup=null,pr=0,any=false;for(;;){const t=pk();if(!t||t.k!=='c')break;if(t.v==='_'){if(sub)break;p++;sub=arg();any=true;}else if(t.v==='^'){if(sup)break;p++;sup=arg();any=true;}else if(t.v==="'"||t.v==='’'||t.v==='′'){p++;pr++;any=true;}else break;}
    if(!any)return null;if(pr)sup=R([...Array(pr).fill(0).map(()=>C("'",'func')),...(sup?sup.c:[])]);return{sub,sup};}
  const st0=()=>({s:null});
  function seq(stop,st=null){const out=[];for(;;){ws();const t=T[p];if(!t||stop&&stop(t))return out;
      if(t.k==='c'&&(t.v==='_'||t.v==='^'||t.v==="'"||t.v==='’'||t.v==='′')){const s=scripts();const l=out[out.length-1];
        if(s.sup&&s.sup.c.length===1&&s.sup.c[0].t==='ch'&&s.sup.c[0].v==='∘'&&!s.sub){s.sup=R([C('°','sym')]);out.push(C('°','sym'));continue;}
        if(l&&l.t==='lim_'){l.lo=s.sub;l.hi=s.sup;l.t='lim';continue;}
        if(l&&l.t==='brace'&&!l.lab.c.length){l.lab=(l.top?s.sup:s.sub)||R([]);continue;}
        const pre=!!(out.pre||(l&&l.t==='row'&&!l.c.length));if(pre)out.pop();
        out.push({t:'scr',sub:s.sub,sup:s.sup,pre});continue;}
      if(t.k==='c'&&t.v==='&'){err('Dấu & nằm ngoài bảng');}
      const a=atom(st);for(const x of [].concat(a))out.push(x);}}
  function rows(end){const rs=[[]],rp=[0];let cur=[];const stop=t=>t.k==='c'&&(t.v==='&'||(end==='}'&&t.v==='}'))||t.k==='cmd'&&(t.v==='\\'||t.v==='end'||t.v==='hline'||t.v==='cr'||t.v==='tabularnewline');
    for(;;){const c=seq(stop);const t=T[p];if(!t)err('Bảng/hệ chưa đóng');
      if(t.k==='cmd'&&t.v==='hline'){p++;rp[rs.length-1]=1;continue;}
      rs[rs.length-1].push(R(c));p++;
      if(t.k==='c'&&t.v==='&')continue; if(t.k==='cmd'&&t.v==='end'){raw();break;} if(t.k==='c')break;
      if(T[p]&&T[p].k==='c'&&T[p].v==='['){const sv=p;let q='';p++;while(T[p]&&!(T[p].k==='c'&&T[p].v===']'))q+=src.slice(T[p].p,T[p++].e);if(/^-?[\d.,]+\s*(pt|cm|mm|em|ex)$/.test(q.trim()))p++;else p=sv;}
      rs.push([]);}
    const l=rs[rs.length-1];if(rs.length>1&&l.every(c=>!c.c.length)){rs.pop();}
    return{rs,rp};}
  const pileOf=(rs)=>({t:'pile',h:1,rows:rs.map(r=>R(r.flatMap(c=>c.c)))});
  function env(n){n=n.replace('*','');
    if(['cases','dcases'].includes(n)){const{rs}=rows();return{t:'fence',l:'{',r:'',e:R([rs.every(r=>r.filter(c=>c.c.length).length<=1)?pileOf(rs):{t:'mat',h:1,rows:sq(rs)}])};}
    if(['aligned','align','gathered','gather','split','eqnarray','alignedat','multline','equation','array','matrix','smallmatrix','pmatrix','bmatrix','vmatrix','Bmatrix','Vmatrix','tabular'].includes(n)){
      let cp=null;if(n==='alignedat')raw();if(is('[')){p++;while(!is(']'))p++;p++;}
      if(n==='array'||n==='tabular'){const sp=raw();cp=[];let k=0;cp[0]=0;for(const ch of sp){if(ch==='|')cp[k]=1;else if('lcr'.includes(ch)){k++;cp[k]=0;}}}
      const{rs,rp}=rows();
      if(['aligned','align','gathered','gather','split','alignedat','multline','equation','eqnarray'].includes(n)){const q=pileOf(rs);if(/gather/.test(n))q.h=2;return rs.length===1?q.rows[0]:q;}
      const mx={t:'mat',h:n==='array'?(1):2,rows:sq(rs),rp:Array.from({length:rs.length+1},(_,i)=>rp[i]||0),cp};if(cp)mx.cp=Array.from({length:mx.rows[0].length+1},(_,i)=>cp[i]||0);
      if((n==='array')&&mx.rows[0].length===1&&!mx.cp.some(x=>x)&&!mx.rp.some(x=>x))return pileOf(rs);
      const f={pmatrix:'()',bmatrix:'[]',vmatrix:'||',Bmatrix:'{}',Vmatrix:'‖‖'}[n];return f?{t:'fence',l:f[0],r:f[1],e:R([mx])}:mx;}
    err('Môi trường chưa hỗ trợ: '+n);}
  const sq=rs=>{const w=Math.max(...rs.map(r=>r.length));return rs.map(r=>[...r,...Array(w-r.length).fill(0).map(()=>R([]))]);};
  const restyle=(r,s)=>{const f=n=>{if(Array.isArray(n))return n.forEach(f);if(!n||typeof n!=='object')return;if(n.t==='ch'){if(/[A-Za-z0-9]|[α-ωΑ-Ω]/.test(n.v))n.s=s;return;}for(const k in n)f(n[k]);};f(r);return r;};
  function atom(st){ws();const t=T[p++];if(!t)err('Công thức bị cụt');
    if(t.k==='c'){const c=t.v;
      if(c==='{'){const r=seq(t=>t.k==='c'&&t.v==='}',st);if(!T[p])err('Thiếu dấu }');p++;return r.length===1&&r[0].t!=='scr'?r[0]:R(r).c.length?r:R([]);}
      if(c==='}')err('Thừa dấu }'); if(c==='~')return{t:'sp',w:'space'}; if(c==='$')err('Thừa dấu $');
      if(/[0-9]/.test(c))return C(c,'num'); if(/[A-Za-z]/.test(c))return C(c,'var');
      if(VIET.test(c))err('Có chữ tiếng Việt nằm ngoài \\text{…}');
      if(c==='-')return C('−','sym'); if(/[Α-Ωα-ωϕϑϖϱϵ]/.test(c))return C(c,'var'); if(/\p{M}/u.test(c))err('Có dấu tiếng Việt nằm ngoài \\text{…}'); if(c==='·')return C('⋅','sym');
      return C(c,'sym');}
    const v=t.v;
    if(v in GREEK)return C(GREEK[v],'var');
    if(v in ACC){const e=arg();return{t:'acc',a:ACC[v],e,wide:true};}
    if(v in FNX)v2(FNX[v]);
    if(FN.includes(v)||v in FNX){const l=[...v].map(x=>C(x,'func'));return['lim','max','min','sup','inf'].includes(v)?limf(l):l;}
    if(v in BIG){let lim=!/int$/.test(v);if(isc('limits')){p++;lim=true;}else if(isc('nolimits')){p++;lim=false;}const s=scripts()||{};return{t:'big',op:BIG[v],e:R([]),lo:s.sub||null,hi:s.sup||null,lim};}
    if(v in SYM&&SYM[v])return C(SYM[v],'sym');
    switch(v){
      case'frac':case'dfrac':case'tfrac':case'cfrac':{const n=arg(),d=arg();return{t:'frac',n,d,small:v==='tfrac'};}
      case'sqrt':{const i=optArg();return{t:'sqrt',i,e:arg()};}
      case'binom':case'dbinom':case'tbinom':{const a=arg(),b=arg();return{t:'fence',l:'(',r:')',e:R([{t:'pile',h:2,rows:[a,b]}])};}
      case'left':{const l=delim();const e=seq(t=>t.k==='cmd'&&t.v==='right');if(!T[p])err('Có \\left mà thiếu \\right');p++;const r=delim();if(l==='/'||r==='/')return e;return{t:'fence',l,r,e:R(e)};}
      case'right':err('Có \\right mà thiếu \\left');
      case'middle':{const d=delim();return C(d,'sym');}
      case'big':case'Big':case'bigg':case'Bigg':case'bigl':case'bigr':case'Bigl':case'Bigr':case'biggl':case'biggr':case'Biggl':case'Biggr':case'bigm':case'Bigm':case'displaystyle':case'textstyle':case'scriptstyle':case'limits':case'nolimits':case'mathstrut':case'strut':case'nonumber':case'notag':case'allowbreak':case'break':case'centering':case'normalsize':case'small':case'/':case'relax':case'bf':case'rm':case'it':return R([]).c;
      case'text':case'textrm':case'mbox':case'hbox':case'textnormal':case'textup':return textRun(raw());
      case'textit':case'textsl':return textRun(raw(),'text'); case'textbf':return textRun(raw(),'bold');
      case'mathrm':case'mathop':case'operatorname':case'mathsf':case'mathtt':case'mathit':case'mathnormal':case'mathbin':case'mathrel':case'mathord':case'mathopen':case'mathclose':case'mathpunct':case'mathinner':{const e=arg();if(v==='operatorname'){restyle(e,'func');const w=e.c.map(x=>x.v||'').join('');return['lim','max','min'].includes(w)?limf(e.c):e.c;}if(v==='mathrm'||v==='mathsf'||v==='mathtt')restyle(e,'text');return e.c;}
      case'mathbf':case'boldsymbol':case'bm':case'pmb':return restyle(arg(),v==='mathbf'?'bold':'boldit').c;
      case'mathbb':return restyle2(arg(),'bb'); case'mathcal':case'mathscr':return restyle(arg(),'cal').c; case'mathfrak':return restyle(arg(),'frak').c;
      case'overset':case'stackrel':case'underset':{const a=arg(),b=arg();const w=a.c.length===1&&a.c[0].v;if(w==='→'&&v!=='underset')return{t:'acc',a:'vec',e:b,wide:true};if((w==='⌢'||w==='⏜')&&v!=='underset')return{t:'acc',a:'arc',e:b,wide:true};return{t:'lim',e:b,lo:v==='underset'?a:null,hi:v==='underset'?null:a};}
      case'frown':return C('⌢','sym'); case'smile':return C('⌣','sym');
      case'underbrace':case'overbrace':return{t:'brace',top:v==='overbrace',e:arg(),lab:R([])};
      case'xrightarrow':case'xleftarrow':case'xleftrightarrow':case'xRightarrow':case'xrightleftharpoons':case'xrightleftarrows':{const dn=optArg();return{t:'arrow',a:v==='xleftarrow'?'←':v==='xleftrightarrow'?'↔':v==='xrightleftharpoons'?'⇌':v==='xrightleftarrows'?'⇄':'→',up:arg(),dn};}
      case'boxed':case'fbox':return{t:'box',e:arg()};
      case'begin':return env(raw());
      case'heva':case'hoac':case'hoacheva':{ws();if(!is('{'))err('Thiếu { sau \\'+v);p++;const{rs}=rows('}');return{t:'fence',l:v==='hoac'?'[':'{',r:'',e:R([pileOf(rs)])};}
      case'color':case'hspace':case'vspace':case'label':case'phantom':case'vphantom':case'hphantom':case'kern':raw();return[];
      case'textcolor':case'colorbox':raw();return arg().c;
      case'not':{const a=[].concat(atom());if(a[0]&&a[0].t==='ch'){const q={'∈':'∉','=':'≠','⊂':'⊄'}[a[0].v];if(q)a[0]=C(q,'sym');else a[0].not=true;}return a;}
      case'limsup':case'liminf':return limf([...v].map(x=>C(x,'func')));
      case'mod':case'bmod':return[...'mod'].map(x=>C(x,'func')); case'pmod':{const e=arg();return[C('(','sym'),...[...'mod'].map(x=>C(x,'func')),{t:'sp',w:'thick'},...e.c,C(')','sym')];}
      case',':return{t:'sp',w:'thin'};case':':case'>':return{t:'sp',w:'med'};case';':return{t:'sp',w:'thick'};case'!':return{t:'sp',w:'neg'};case'quad':return{t:'sp',w:'quad'};case'qquad':return{t:'sp',w:'qquad'};case'enspace':return{t:'sp',w:'thick'};case' ':case'\n':return{t:'sp',w:'space'};
      case'{':return C('{','sym');case'}':return C('}','sym');case'|':return C('‖','sym');case'%':case'#':case'&':case'$':case'_':return C(v,'sym');case'-':return[];
      case'\\':err('Xuống dòng \\\\ nằm ngoài hệ/bảng');
      case'choose':case'over':case'atop':err('Lệnh cũ \\'+v+' chưa hỗ trợ');
    }
    err('Lệnh LaTeX chưa hỗ trợ: \\'+v);}
  function v2(){}
  function limf(l){let q=isc('limits');if(q)p++;const t=pk();if(t&&t.k==='c'&&(t.v==='_'||t.v==='^'))return{t:'lim_',e:R(l),lo:null,hi:null};return l;}
  const BB={R:'ℝ',N:'ℕ',Z:'ℤ',Q:'ℚ',C:'ℂ',P:'ℙ'};
  function restyle2(e){for(const n of e.c)if(n.t==='ch'){if(BB[n.v]){n.v=BB[n.v];n.s='sym';}else n.s='bb';}return e.c;}
  const r=R(seq(null)); (function fix(n){if(Array.isArray(n)){n.forEach(fix);return;}if(n&&typeof n==='object'){if(n.t==='lim_')n.t='lim';for(const k in n)fix(n[k]);}})(r); return r;
}
