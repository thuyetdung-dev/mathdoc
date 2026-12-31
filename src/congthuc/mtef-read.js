// Giải mã MTEF 5 (dữ liệu MathType) thành cây công thức chung
import {readCFB} from './ole.js';
export class LoiCongThuc extends Error{}
const SPACE={0xEF00:null,0xEF01:null,0xEF02:'thin',0xEF03:'med',0xEF04:'thick',0xEF05:'quad',0xEF06:'qquad',0xEF07:null,0xEF08:'hair',0xEF22:'neg'};
const STY={1:'text',2:'func',3:'var',4:'var',5:'var',6:'sym',7:'bold',8:'num',9:'text',10:'text',11:'sym',12:'text',22:'exp',23:'mark',24:'sp'};
const EMB={2:'dot',3:'ddot',4:'dddot',5:"'",6:"''",18:"'''",7:'bprime',8:'tilde',9:'hat',10:'not',11:'vec',12:'lvec',13:'lrvec',14:'rharp',15:'lharp',16:'mbar',17:'bar',19:'arc',20:'smile',21:'xcancel',22:'cancel',23:'bcancel',24:'ddddot',29:'ubar',33:'uvec',34:'ulvec',30:'utilde',31:'uarc',32:'usmile',25:'udot'};
export function parseMTEF(b){
  let p=0; const dv=new DataView(b.buffer,b.byteOffset,b.byteLength);
  const u8=()=>{if(p>=b.length)throw new LoiCongThuc('Dữ liệu MathType bị cụt');return b[p++];};
  const u16=()=>{const v=u8();return v|(u8()<<8);};
  const uint=()=>{const v=u8();return v<255?v:u16();}, cstr=()=>{let s='';for(let c;(c=u8());)s+=String.fromCharCode(c);return s;};
  if(b[0]!==5) throw new LoiCongThuc('Công thức MathType/Equation đời cũ (MTEF '+b[0]+')');
  p=5; cstr(); u8();
  const fonts=[null], styles=[null];
  const nudge=o=>{if(o&8){const x=u8(),y=u8();if(x===128&&y===128)p+=4;}};
  const ruler=()=>{const n=u8();p+=3*n;};
  const nib=()=>{let n=u8(),hi=true,cur=0;while(n>0){const v=hi?(cur=u8())>>4:cur&15;hi=!hi;if(v===15)n--;}};
  function list(){const out=[];for(;;){ if(p>=b.length)return out; const r=rec();if(r===0)return out;if(r)out.push(r);}}
  function rec(){
    const t=u8(); let o;
    switch(t){
      case 0:return 0;
      case 1:{o=u8();nudge(o);if(o&4)u16();if(o&2){if(b[p]===7)p++;ruler();}return{k:'line',nul:!!(o&1),c:(o&1)?[]:list()};}
      case 2:{o=u8();nudge(o);const tf=u8()-128;let c=0,fp=null;if(!(o&32))c=u16();if(o&4)fp=u8();if(o&16)fp=u16();const e=(o&1)?list():[];
        return{k:'char',tf,c,fp,e:e.filter(x=>x.k==='emb').map(x=>x.v),fs:!!(o&2)};}
      case 3:{o=u8();nudge(o);const s=u8();let v=u8();if(v&128)v=(v&127)|(u8()<<8);const so=u8();return{k:'tmpl',s,v,so,c:list()};}
      case 4:{o=u8();nudge(o);const h=u8(),va=u8();if(o&2){if(b[p]===7)p++;ruler();}return{k:'pile',h,va,c:list()};}
      case 5:{o=u8();nudge(o);const va=u8(),h=u8(),vj=u8(),r=u8(),n=u8();const part=m=>{const a=[];for(let i=0;i<Math.ceil((m+1)/4);i++){const x=u8();for(let j=0;j<4;j++)a.push(x>>(2*j)&3);}return a.slice(0,m+1);};
        const rp=part(r),cp=part(n);return{k:'mat',va,h,vj,r,n,rp,cp,c:list()};}
      case 6:{o=u8();nudge(o);return{k:'emb',v:u8()};}
      case 7:ruler();return null;
      case 8:{const f=uint();styles.push({f,s:u8()});return null;}
      case 9:{const l=u8();if(l===101)u16();else if(l===100){u8();u16();}else u8();return null;}
      case 10:case 11:case 12:case 13:case 14:return null;
      case 15:uint();return null;
      case 16:{o=u8();p+=2*((o&1)?4:3);if(o&4)cstr();return null;}
      case 17:{uint();fonts.push(cstr());return null;}
      case 18:{u8();nib();nib();const n=u8();for(let i=0;i<n;i++)if(uint())u8();return null;}
      case 19:cstr();return null;
      default: if(t>=100){const n=uint();p+=n;return null;} throw new LoiCongThuc('Mã MathType lạ: '+t);
    }
  }
  const top=[];while(p<b.length){const r=rec();if(r===0)break;if(r)top.push(r);}
  const ctx={fonts,styles};
  if(top.length===1)return conv(top[0],ctx);
  return{t:'row',c:top.flatMap(x=>conv(x,ctx).c||[conv(x,ctx)])};
}
const row=c=>({t:'row',c});
function conv(n,x){
  if(!n)return row([]);
  if(n.k==='line')return row(n.c.flatMap(m=>{const r=conv(m,x);return r==null?[]:r.t==='row'?r.c:[r];}));
  if(n.k==='pile'){const ls=n.c.filter(c=>c.k==='line').map(c=>conv(c,x));return ls.length===1?ls[0]:{t:'pile',h:n.h,rows:ls};}
  if(n.k==='mat'){const cells=n.c.filter(c=>c.k==='line'||c.k==='pile').map(c=>conv(c,x)),rows=[];for(let i=0;i<n.r;i++)rows.push(cells.slice(i*n.n,(i+1)*n.n));return{t:'mat',h:n.h,rows,rp:n.rp,cp:n.cp};}
  if(n.k==='char')return ch(n,x);
  if(n.k==='tmpl')return tmpl(n,x);
  return null;
}
function ch(n,x){
  let {tf,c}=n; if(tf===23)return null;
  if(tf===24||(c>=0xEF00&&c<=0xEF2F)){const w=SPACE[c];return w?{t:'sp',w}:null;}
  let s=STY[tf], font=null;
  if(tf<=0){const d=x.styles[-tf];if(d){font=x.fonts[d.f]||'';const bi=d.s;s=(bi&2)?'var':(bi&1)?'bold':'up'; if((bi&3)===3)s='boldit';}else s='up';}
  let u=c>=0xE000&&c<=0xF8FF?pua(c,n.fp):String.fromCharCode(c);
  if(!u&&n.fp)u=String.fromCharCode(n.fp);
  if(!u)return null;
  if(typeof u==='object'){s=u.s;u=u.v;}
  if(u===' ')return s==='text'||s==='up'?{t:'ch',v:' ',s:'text'}:{t:'sp',w:'space'};
  let r={t:'ch',v:u,s};
  for(const e of n.e){const a=EMB[e];if(!a)continue; if(a[0]==="'")r={t:'row',c:[...(r.t==='row'?r.c:[r]),{t:'prime',n:a.length}]};else if(a==='not')r={...r,not:true};else r={t:'acc',a,e:row(r.t==='row'?r.c:[r])};}
  return r;
}
function pua(c){ // vùng mã riêng của MathType
  const A=(b,s)=>c>=b&&c<b+26?{v:String.fromCharCode(65+c-b),s}:c>=b+26&&c<b+52?{v:String.fromCharCode(97+c-b-26),s}:null;
  let r=A(0xF000,'frak')||A(0xF080,'bb')||A(0xF100,'cal'); if(r)return r;
  if(c>=0xF0C0&&c<=0xF0C9)return{v:String.fromCharCode(48+c-0xF0C0),s:'bb'};
  const M={0xEB05:'',0xE98F:'⩽',0xE990:'⩾',0xEB01:'\u23DF',0xEB02:'\u23DE',0xEC00:'',0xEC01:'',0xE922:'≨',0xE932:'⫋',0xE900:''};
  if(c in M)return M[c]; return '';
}
const L=['⟨','(','{','[','|','‖','⌊','⌈','⟦'],R=['⟩',')','}',']','|','‖','⌋','⌉','⟧'];
function tmpl(n,x){
  const sl=n.c.filter(c=>c.k==='line'||c.k==='pile'), chs=n.c.filter(c=>c.k==='char'), v=n.v;
  const S=i=>sl[i]?conv(sl[i],x):row([]), wrap=r=>r.t==='row'?r:row([r]), W=i=>wrap(S(i));
  const s=n.s;
  if(s<=8)return{t:'fence',l:v&1?L[s]:'',r:v&2?R[s]:'',e:W(0)};
  if(s===9){const f=['(',')','[',']'];return{t:'fence',l:f[v&3],r:f[v>>4&3],e:W(0)};}
  switch(s){
    case 10:return{t:'sqrt',e:W(0),i:v&1?W(1):null};
    case 11:return{t:'frac',n:W(0),d:W(1),slash:!!(v&2),small:!!(v&1)};
    case 12:return{t:'acc',a:v&1?'uubar':'ubar',e:W(0)};
    case 13:return{t:'acc',a:v&1?'dbar':'bar',e:W(0)};
    case 14:{const up=v&4?W(0):null,dn=v&8?W(sl.length>1?1:0):null;return{t:'arrow',a:(v&3)===1?'⇄':(v&3)===2?'⇌':(v&0x10)&&(v&0x20)?'↔':v&0x10?'←':'→',up,dn};}
    case 15:{const k=v&3||1,loop=!!(v&12);return big(loop?['∮','∯','∰'][k-1]:['∫','∬','∭'][k-1]);}
    case 16:return big('∑'); case 17:return big('∏'); case 18:return big('∐'); case 19:return big('⋃'); case 20:return big('⋂');
    case 21:case 22:{const c=chs[0]?ch(chs[0],x):null;return big(c&&c.v||(s===21?'∫':'∑'));}
    case 23:return{t:'lim',e:W(0),lo:v&0x10?W(1):null,hi:v&0x20?W(2):null};
    case 24:case 25:return{t:'brace',top:!!(v&1),sq:s===25,e:W(0),lab:W(1)};
    case 26:return{t:'ldiv',e:W(0),q:v&1?W(1):null};
    case 27:return{t:'scr',sub:W(0),sup:null,pre:!!(v&1)};
    case 28:return{t:'scr',sub:null,sup:sl.length>1?W(1):W(0),pre:!!(v&1)};
    case 29:return{t:'scr',sub:W(0),sup:W(1),pre:!!(v&1)};
    case 30:return{t:'dirac',l:v&1?W(0):null,r:v&2?W(v&1?1:0):null};
    case 31:{const a=(v&3)===3?'lrvec':v&1?'lvec':'vec';return{t:'acc',a:(v&4?'u':'')+((v&8)?(v&1?'lharp':'rharp'):a),e:W(0),wide:true};}
    case 32:return{t:'acc',a:'tilde',e:W(0),wide:true}; case 33:return{t:'acc',a:'hat',e:W(0),wide:true};
    case 34:return{t:'acc',a:'arc',e:W(0),wide:true}; case 35:return{t:'acc',a:'bar',e:W(0)};
    case 36:return{t:'acc',a:v&1?'sout':(v&6)===6?'xcancel':v&4?'bcancel':'cancel',e:W(0)};
    case 37:return{t:'box',e:W(0)};
  }
  throw new LoiCongThuc('Khuôn MathType chưa hỗ trợ: '+s);
  function big(op){return{t:'big',op,e:W(0),lo:v&0x10?W(1):null,hi:v&0x20?W(2):null,lim:!!(v&0x40)};}
}
// Đọc 1 đối tượng OLE bất kì trong Word → {ast} hoặc {latex}
export function readEquationOLE(bytes){
  const s=readCFB(bytes);
  if(s['Equation Native']){const b=s['Equation Native'];const h=b[0]|b[1]<<8;const dv=new DataView(b.buffer,b.byteOffset);const n=dv.getUint32(8,true);return{ast:parseMTEF(b.subarray(h,Math.min(b.length,h+n)))};}
  if(s.MathRenderer){const j=JSON.parse(new TextDecoder().decode(s.MathRenderer).replace(/\0+$/,''));return{latex:j.latex};}
  return null;
}
