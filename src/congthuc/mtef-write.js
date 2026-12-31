// cây công thức -> MTEF 5 (dữ liệu MathType sửa được) + vỏ OLE
import {writeCFB} from './ole.js';
import {absorb,rowOf} from './ast.js';
export const SYMPOS={'∀':0x22,'∃':0x24,'∋':0x27,'∗':0x2A,'+':0x2B,'−':0x2D,'<':0x3C,'=':0x3D,'>':0x3E,'≅':0x40,'∴':0x5C,'⊥':0x5E,'∼':0x7E,'≤':0xA3,'∞':0xA5,'↔':0xAB,'←':0xAC,'↑':0xAD,'→':0xAE,'↓':0xAF,'°':0xB0,'±':0xB1,'≥':0xB3,'×':0xB4,'∝':0xB5,'∂':0xB6,'∙':0xB7,'÷':0xB8,'≠':0xB9,'≡':0xBA,'≈':0xBB,'ℵ':0xC0,'ℑ':0xC1,'ℜ':0xC2,'⊗':0xC4,'⊕':0xC5,'∅':0xC6,'∩':0xC7,'∪':0xC8,'⊃':0xC9,'⊇':0xCA,'⊄':0xCB,'⊂':0xCC,'⊆':0xCD,'∈':0xCE,'∉':0xCF,'∠':0xD0,'∇':0xD1,'⋅':0xD7,'¬':0xD8,'∧':0xD9,'∨':0xDA,'⇔':0xDB,'⇐':0xDC,'⇑':0xDD,'⇒':0xDE,'⇓':0xDF};
export const GRPOS={};'ΑABΒBGΧC'; for(const [g,c] of Object.entries({Α:'A',Β:'B',Χ:'C',Δ:'D',Ε:'E',Φ:'F',Γ:'G',Η:'H',Ι:'I',ϑ:'J',Κ:'K',Λ:'L',Μ:'M',Ν:'N',Ο:'O',Π:'P',Θ:'Q',Ρ:'R',Σ:'S',Τ:'T',Υ:'U',ς:'V',Ω:'W',Ξ:'X',Ψ:'Y',Ζ:'Z',α:'a',β:'b',χ:'c',δ:'d',ε:'e',ϕ:'f',γ:'g',η:'h',ι:'i',φ:'j',κ:'k',λ:'l',μ:'m',ν:'n',ο:'o',π:'p',θ:'q',ρ:'r',σ:'s',τ:'t',υ:'u',ϖ:'v',ω:'w',ξ:'x',ψ:'y',ζ:'z'}))GRPOS[g]=c.charCodeAt(0);
const MTX={'ℝ':0xA1,'ℤ':0xA2,'ℂ':0xA3,'ℚ':0xA4,'ℕ':0xA5,'…':0x4B,'⋮':0x4D,'⋱':0x4F,'⋯':0x4C};
const SPC={thin:0xEF02,med:0xEF03,thick:0xEF04,quad:0xEF05,qquad:0xEF05,space:0xEF04};
const cs=s=>[...s].map(c=>c.charCodeAt(0)).concat(0);
function header(pt){
  const nib=['2'+'1'+num(pt)+'f'].join('');
  // cỡ chữ: chuẩn = pt; mũ 58%, mũ của mũ 42%, dấu tổng 150%, 100%, 75%, 150%, vi chỉnh 1pt (như thiết lập gốc của MathType)
  let h='2'+num(pt)+'f'+'458f442f4150f4100f475f4150f'+'21f'; if(h.length%2)h+='0';
  const sizes=h.match(/../g).map(x=>parseInt(x,16));
  const rest='1e4150f4150f4100f445f425f48f425f4100f4100f435f4100f48f45f42a5f48f48f4100f4100f40f48f417f48f4100f412a5f445f45f45f45f45f410f';
  return[5,1,0,7,8,...cs('DSMT7'),1,0x13,...cs('WinAllBasicCodePages'),0x11,5,...cs('Times New Roman'),0x11,3,...cs('Symbol'),0x11,5,...cs('Courier New'),0x11,4,...cs('MT Extra'),0x12,0,8,...sizes,...SPACES,0x0c,1,0,1,0,1,2,2,2,2,0,2,0,1,1,1,0,3,0,1,0,4,0,0];
}
const num=n=>String(n).replace('.','a');
// Bảng khoảng cách chuẩn của MathType
const SPACES='1e4150f4150f4100f445f425f48f425f4100f4100f'.length?[0x1e,0x41,0x50,0xf4,0x15,0x0f,0x41,0x00,0xf4,0x45,0xf4,0x25,0xf4,0x8f,0x42,0x5f,0x41,0x00,0xf4,0x10,0x0f,0x43,0x5f,0x41,0x00,0xf4,0x8f,0x45,0xf4,0x2a,0x5f,0x48,0xf4,0x8f,0x41,0x00,0xf4,0x10,0x0f,0x40,0xf4,0x8f,0x41,0x7f,0x48,0xf4,0x10,0x0f,0x41,0x2a,0x5f,0x44,0x5f,0x45,0xf4,0x5f,0x45,0xf4,0x5f,0x41,0x0f]:[];
export function toMTEF(ast,pt=12){
  const b=header(pt); let lvl=0,enc=5,nf=4,ns=0;const sf={};
  const w16=v=>[v&255,v>>8]; const SZ=[10,11,12];
  const sub=(k,f)=>{const o=lvl;lvl=Math.min(2,lvl+k);b.push(SZ[lvl]);f();lvl=o;};
  const back=()=>b.push(SZ[lvl]);
  const cp=(tf,c,fp,emb)=>{b.push(2,(fp!=null?4:0)|(emb?1:0),tf+128,...w16(c));if(fp!=null)b.push(fp);if(emb)b.push(6,0,emb,0);};
  function ch(n,emb){let v=n.v,s=n.s;if(n.not)emb=10;
    if(v===' '){cp(1,0x20,null,emb);return;}
    if(v.length>1&&v.codePointAt(0)<0x10000){for(const x of v)ch({...n,v:x});return;}
    const c=v.codePointAt(0);
    if(s==='bb'||s==='cal'||s==='frak'){const m={R:'ℝ',N:'ℕ',Z:'ℤ',Q:'ℚ',C:'ℂ'}[v];if(s==='bb'&&m)return ch({v:m,s:'sym'},emb);if(s==='bb')throw Error('Chữ \\mathbb{'+v+'} chưa có trong MathType');
      const up=v<='Z',F=s==='cal'?['EuclidMath1','Euclid Math One',0xF100]:['EuclidFraktur','Euclid Fraktur',0xF000];if(s==='cal'&&!up)throw Error('\\mathcal chữ thường không có trong MathType');
      if(!sf[s]){b.push(0x13,...cs(F[0]),0x11,++enc,...cs(F[1]),8,++nf,0);sf[s]=++ns;}cp(-sf[s],F[2]+(up?c-65:c-97+26),c,emb);return;}
    if(/[A-Za-z]/.test(v)){cp({var:3,func:2,text:1,up:1,bold:7,boldit:7,sym:2,num:2}[s]||3,c,null,emb);return;}
    if(/\d/.test(v)){cp(s==='text'||s==='up'?1:s==='bold'?7:s==='func'?2:8,c,null,emb);return;}
    if(v in GRPOS){cp(/[α-ωϕϑϖ]/.test(v)?4:5,c,GRPOS[v],emb);return;}
    if(v==='-'&&s!=='text'){v='−';} if(v==='ε'){} 
    if(v in SYMPOS&&!(s==='text'&&c<128)){cp(6,v==='∙'?0x2219:v.codePointAt(0),SYMPOS[v],emb);return;}
    if(v in MTX){cp(11,v==='⋯'?0x22EF:c,MTX[v],emb);return;}
    if(c<0x80){cp(s==='text'||s==='up'?1:2,c,null,emb);return;}
    if(/[À-ÖØ-öø-ʯḀ-ỿ’‘“”–]/.test(v)){cp(1,c,null,emb);return;}
    if(c>0xffff)throw Error('Kí tự không có trong MathType: '+v);
    if(!sf.u){b.push(0x11,2,...cs('Cambria Math'),8,++nf,0);sf.u=++ns;}
    cp(-sf.u,c,null,emb);}
  function line(r){b.push(1,0);body(r);b.push(0);}
  const nul=()=>b.push(1,1);
  const opt=r=>r&&r.c.length?line(r):nul();
  function body(r){for(const n of absorb(rowOf(r)).c)node(n);}
  function T(s,v,f,chs=[]){b.push(3,0,s,...(v>127?[(v&127)|128,v>>8]:[v]),0);f();for(const[c,tf,fp]of chs)cp(tf==null?22:tf,c,fp);b.push(0);}
  function pileRec(rows,h){b.push(4,0,h||1,1);rows.forEach(r=>line(rowOf(r)));b.push(0);}
  function node(n){switch(n.t){
    case'row':n.c.forEach(node);return;
    case'ch':ch(n);return;
    case'sp':if(n.w==='space'){cp(1,0x20,null);}else if(SPC[n.w]){cp(24,SPC[n.w],null);if(n.w==='qquad')cp(24,SPC.quad,null);}return;
    case'prime':{const L=[...Array(n.n)].map(()=>({t:'ch',v:"'",s:'func'}));node({t:'scr',sub:null,sup:{t:'row',c:L}});return;}
    case'frac':T(11,n.slash?2:n.small?1:0,()=>{if(n.small&&!n.slash)sub(1,()=>{line(n.n);line(n.d);});else{line(n.n);line(n.d);}});if(n.small)back();return;
    case'sqrt':{const h=n.i&&n.i.c.length;T(10,h?1:0,()=>{line(n.e);sub(2,()=>h?line(n.i):nul());});back();return;}
    case'scr':{const u=n.sub&&n.sub.c.length,v=n.sup&&n.sup.c.length;T(u&&v?29:u?27:28,n.pre?1:0,()=>sub(1,()=>{u?line(n.sub):nul();v?line(n.sup):nul();}));back();return;}
    case'fence':{const S={'(':1,')':1,'{':2,'}':2,'[':3,']':3,'|':4,'‖':5,'⟨':0,'⟩':0,'⌊':6,'⌋':6,'⌈':7,'⌉':7,'⟦':8,'⟧':8};
      const LC={'(':0x28,')':0x29,'{':0x7b,'}':0x7d,'[':0x5b,']':0x5d,'⟨':0x2329,'⟩':0x232a,'⌊':0xf8f0,'⌋':0xf8fb,'⌈':0xf8ee,'⌉':0xf8f9,'⟦':0x301a,'⟧':0x301b};
      const l=n.l,r=n.r,code=(x,left)=>x==='|'?(left?0xec07:0xec08):x==='‖'?(left?0xec09:0xec0a):LC[x];
      if(!l&&!r){body(n.e);return;}
      const natural=x=>'({[|‖⟨⌊⌈⟦'.includes(x),natR=x=>')}]|‖⟩⌋⌉⟧'.includes(x);
      const chs=[];if(l)chs.push([code(l,true)]);if(r)chs.push([code(r,false)]);
      if((!l||natural(l))&&(!r||natR(r))&&(!l||!r||S[l]===S[r]))T(S[l||r],(l?1:0)|(r?2:0),()=>line(n.e),chs);
      else{const I={'(':0,')':1,'[':2,']':3};if(l in I&&r in I)T(9,I[l]|I[r]<<4,()=>line(n.e),chs);
        else if(l&&r){ // hai ngoặc khác loại: ghép hai khuôn một phía
          T(S[l],1,()=>{b.push(1,0);node({t:'fence',l:'',r,e:n.e});b.push(0);},[chs[0]]);}
        else {ch({v:l||'',s:'sym'});body(n.e);if(r)ch({v:r,s:'sym'});}}
      return;}
    case'big':{const lo=n.lo&&n.lo.c.length,hi=n.hi&&n.hi.c.length;let v=(lo?0x10:0)|(hi?0x20:0)|(n.lim&&(lo||hi)?0x40:0);const it={'∫':1,'∬':2,'∭':3,'∮':5,'∯':6,'∰':7}[n.op];
      const D={'∑':[16,[0x2211,6,0xe5]],'∏':[17,[0x220f,6,0xd5]],'∐':[18,[0x2210,11,0x43]],'⋃':[19,[0x222a,11,0x55]],'⋂':[20,[0x2229,11,0x49]]}[n.op];
      if(!it&&!D)throw Error('Toán tử lớn chưa hỗ trợ: '+n.op);
      T(it?15:D[0],it?v|it:v,()=>{line(n.e);sub(1,()=>{opt(n.lo);opt(n.hi);});b.push(13);},it?[...(it>4?[[0xee0c+it,11,0xcc+it]]:[]),...Array(it>4?it-4:it).fill([0x222b,6,0xf2])]:[D[1]]);back();return;}
    case'lim':T(23,(n.lo?0x10:0)|(n.hi?0x20:0),()=>{line(n.e);sub(1,()=>{opt(n.lo);opt(n.hi);});});back();return;
    case'acc':{const e=n.e,a=n.a;const V={vec:[2,0x20d7],lvec:[1,0x20d6],lrvec:[3,0x20e1],uvec:[6,0x20d7],ulvec:[5,0x20d6],rharp:[10,0x20d1]}[a];
      if(V)return T(31,V[0],()=>line(e),[[V[1]]]);
      if(a==='bar'||a==='dbar')return T(13,a==='dbar'?1:0,()=>line(e)); if(a==='ubar'||a==='uubar')return T(12,a==='uubar'?1:0,()=>line(e));
      if(a==='hat')return T(33,0,()=>line(e),[[0x302]]); if(a==='tilde')return T(32,0,()=>line(e),[[0x303]]); if(a==='arc')return T(34,0,()=>line(e),[[0x2322]]);
      const S={cancel:2,bcancel:4,xcancel:6,sout:1}[a]; if(S)return T(36,S,()=>line(e));
      const em={dot:2,ddot:3,dddot:4,ddddot:24}[a];if(em&&e.c.length===1&&e.c[0].t==='ch')return ch(e.c[0],em);
      throw Error('Dấu trên đầu chưa hỗ trợ: '+a);}
    case'brace':T(24,n.top?1:0,()=>{line(n.e);sub(1,()=>opt(n.lab));},[[n.top?0xfe37:0xfe38]]);back();return;
    case'arrow':{const d={'→':0x20,'←':0x10,'↔':0x30,'⇌':2,'⇄':1}[n.a]||0x20;let u=n.up&&n.up.c.length,w=n.dn&&n.dn.c.length;if(!u&&!w)return ch({v:n.a,s:'sym'});T(14,d|(u?4:0)|(w?8:0),()=>sub(1,()=>{opt(n.up);opt(n.dn);}),n.a==='⇌'?[[0x21c0],[0x21bd]]:n.a==='⇄'?[[0x2192],[0x2190]]:[[n.a.codePointAt(0)]]);back();return;}
    case'box':return T(37,0x1e,()=>line(n.e));
    case'pile':pileRec(n.rows,n.h);return;
    case'mat':{const r=n.rows.length,k=n.rows[0].length;const part=(a,m)=>{const o=[];for(let i=0;i<Math.ceil((m+1)/4);i++){let x=0;for(let j=0;j<4;j++)x|=((a&&a[i*4+j])||0)<<(2*j);o.push(x);}return o;};
      b.push(5,0,1,n.h||2,1,r,k,...part(n.rp,r),...part(n.cp,k));for(const q of n.rows)for(const c of q)line(rowOf(c));b.push(0);return;}
  }throw Error('Chưa viết được MathType cho: '+n.t);}
  b.push(10); const r=rowOf(ast); if(r.c.length===1&&r.c[0].t==='pile')pileRec(r.c[0].rows,r.c[0].h);else line(r); b.push(0);
  return new Uint8Array(b);
}
const hex=s=>new Uint8Array(s.match(/../g).map(x=>parseInt(x,16)));
const COMP=hex('0100feff030a0000ffffffff03ce020000000000c00000000000004616000000'+[...'MathType 7.0 Equation\0'].map(c=>c.charCodeAt(0).toString(16).padStart(2,'0')).join('')+'0c000000'+[...'MathType EF\0'].map(c=>c.charCodeAt(0).toString(16).padStart(2,'0')).join('')+'0f000000'+[...'Equation.DSMT4\0'].map(c=>c.charCodeAt(0).toString(16).padStart(2,'0')).join('')+'f439b271000000000000000000000000');
const CLS=hex('03ce020000000000c000000000000046');
export function mathtypeOLE(ast,pt){const m=toMTEF(ast,pt),h=new Uint8Array(28+m.length),dv=new DataView(h.buffer);dv.setUint16(0,28,true);dv.setUint32(2,0x20000,true);dv.setUint16(6,0xC347,true);dv.setUint32(8,m.length,true);h.set(m,28);
  return writeCFB([['\x01Ole',hex('0100000208'+'00'.repeat(15))],['\x01CompObj',COMP],['\x03ObjInfo',hex('000003000400')],['Equation Native',h]],CLS);}
