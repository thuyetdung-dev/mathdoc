// Dàn trang công thức -> hình WMF (nét chữ Times New Roman / Symbol, đúng kiểu MathType)
import {absorb,rowOf} from './ast.js';
import {SYMPOS,GRPOS} from './mtef-write.js';
let F=null; export const setFont=f=>{F=f;};
// bề rộng font Symbol (chuẩn AFM)
const SW={0x22:713,0x24:549,0x27:439,0x2A:500,0x2B:549,0x2D:549,0x3C:549,0x3D:549,0x3E:549,0x40:549,0x5C:863,0x5E:658,0x7E:549,0xA3:549,0xA5:713,0xAB:1042,0xAC:987,0xAD:603,0xAE:987,0xAF:603,0xB0:400,0xB1:549,0xB3:549,0xB4:549,0xB5:713,0xB6:494,0xB7:460,0xB8:549,0xB9:549,0xBA:549,0xBB:549,0xC0:823,0xC1:686,0xC2:795,0xC4:768,0xC5:768,0xC6:823,0xC7:768,0xC8:768,0xC9:713,0xCA:713,0xCB:713,0xCC:713,0xCD:713,0xCE:713,0xCF:713,0xD0:768,0xD1:713,0xD7:250,0xD8:713,0xD9:603,0xDA:603,0xDB:1042,0xDC:987,0xDD:603,0xDE:987,0xDF:603};
const GW={A:722,B:667,C:722,D:612,E:611,F:763,G:603,H:722,I:333,J:631,K:722,L:686,M:889,N:722,O:722,P:768,Q:741,R:556,S:592,T:611,U:690,V:439,W:768,X:645,Y:795,Z:611,a:631,b:549,c:549,d:494,e:439,f:521,g:411,h:603,i:329,j:603,k:549,l:549,m:576,n:521,o:549,p:549,q:521,r:549,s:603,t:439,u:576,v:713,w:686,x:493,y:686,z:494};
const REL=/[=<>≤≥≠≈≡∈∉∋⊂⊃⊆⊇⊄⊈∼≃≅∽∝⊥∥∦→←↔⇒⇐⇔↦∣∤≪≫⩽⩾⇌⇄∴∵]/,BIN=/[+−±∓×÷⋅∩∪∧∨∖⊕⊗∗⋆∙∘]/;
export function layout(ast,pt=12){
  const S=[pt,Math.max(5,pt*.58),Math.max(4.5,pt*.42)];
  const box=(w=0,h=0,d=0,it=[])=>({w,h,d,it});
  const put=(b,a,x,y)=>{for(const q of a.it)b.it.push(q.k==='p'?{...q,x:q.x+x,y:q.y+y}:{...q,x:q.x+x,y:q.y+y});b.h=Math.max(b.h,a.h+y);b.d=Math.max(b.d,a.d-y);};
  const rect=(x,y,w,h)=>({k:'r',x,y,w,h}), poly=(p)=>({k:'p',x:0,y:0,p:[p]});
  const glyph=(set,c,z)=>{const g=(F.p[set]||{})[c];if(!g)return null;return g.map(ct=>{const o=[];let x=0,y=0;for(let i=0;i<ct.length;i+=2){x+=ct[i];y+=ct[i+1];o.push([x*z/1000,y*z/1000]);}return o;});};
  function chr(n,l){const z=S[l],v=n.v,s=n.s;let b;
    if(l>0&&/^['’′]$/.test(v)&&s!=='text'){const q=S[l-1];return box(.247*q,.36*q,0,[{k:'t',x:0,y:-.38*q,f:'Symbol',c:0xA2,z:q,u:'′'}]);}
    const ital=(s==='var'||s==='boldit'),bold=(s==='bold'||s==='boldit');const key=bold?(ital?'z':'b'):ital?'i':'r';
    if(s==='bb'||s==='cal'||s==='frak'){const m=(F.m[s]||{})[v];if(m)return box(m[0]*z/1000,m[4]*z/1000,Math.max(0,-m[2]*z/1000),[{k:'p',g:1,x:0,y:0,p:glyph(s,v,z)}]);}
    if(v in GRPOS){const it=/[α-ωϕϑϖ]/.test(v),c=GRPOS[v],m=F.m.i[v]||F.m.r[v]||[500,0,0,0,660];b=box(GW[String.fromCharCode(c)]*z/1000,m[4]*z/1000,Math.max(0,-m[2]*z/1000));b.it.push({k:'t',x:0,y:0,f:'Symbol',c,z,i:it,b:bold,u:v});b.ic=it?.04*z:0;return b;}
    let vv=v==='-'&&s!=='text'?'−':v;
    if(vv in SYMPOS&&!(s==='text'&&vv.charCodeAt(0)<128)){const c=SYMPOS[vv],m=F.m.r[vv]||[549,0,0,0,506];b=box((SW[c]||549)*z/1000,m[4]*z/1000,Math.max(0,-m[2]*z/1000));b.it.push({k:'t',x:0,y:0,f:'Symbol',c,z,u:vv});}
    else if(vv.length===1&&vv.charCodeAt(0)<127&&F.m[key][vv]){const m=F.m[key][vv];b=box(m[0]*z/1000,m[4]*z/1000,Math.max(0,-m[2]*z/1000));if(vv!==' ')b.it.push({k:'t',x:0,y:0,f:'Times New Roman',c:vv.charCodeAt(0),z,i:ital,b:bold,u:vv});if(ital)b.ic=Math.max(0,(m[3]-m[0])*z/1000);}
    else{const st=(F.p[key]||{})[vv]?key:(F.p.r[vv]?'r':null);if(!st){throw Error('Chưa có nét vẽ cho kí tự '+vv);}const m=F.m[st][vv];b=box(m[0]*z/1000,m[4]*z/1000,Math.max(0,-m[2]*z/1000),[{k:'p',g:1,x:0,y:0,p:glyph(st,vv,z)}]);}
    if(n.not){b.it.push(poly([[b.w*.2,-.18*z],[b.w*.2+.05*z,-.18*z],[b.w*.8,.62*z],[b.w*.8-.05*z,.62*z]]));}
    return b;}
  // ngoặc co giãn
  function delim(c,h,d,z){const ax=.25*z,H=Math.max(h-ax,d+ax,.42*z)*1.02+.03*z,t=2*H,T=Math.max(.045*z,.55);
    if(t<=1.05*z&&'()[]{}|'.includes(c)){const m=F.m.r[c]; return box(m[0]*z/1000,m[4]*z/1000,-m[2]*z/1000,[{k:'t',x:0,y:0,f:'Times New Roman',c:c.charCodeAt(0),z,u:c}]);}
    const top=ax+H,bot=ax-H;
    if(c==='|'||c==='‖'){const b=box(c==='|'?.22*z:.4*z,top,-bot);b.it.push(rect(.09*z,bot,T,t));if(c==='‖')b.it.push(rect(.27*z,bot,T,t));return b;}
    if('[]⌊⌋⌈⌉⟦⟧'.includes(c)){const L='[⌊⌈⟦'.includes(c),w=.34*z,b=box(w,top,-bot),x=L?.09*z:w-.09*z-T,k=.2*z,hx=L?x:x-k+T;b.it.push(rect(x,bot,T,t));if(c==='⟦'||c==='⟧')b.it.push(rect(L?x+.08*z:x-.08*z,bot,T,t));if(!'⌊⌋'.includes(c))b.it.push(rect(hx,top-T,k,T));if(!'⌈⌉'.includes(c))b.it.push(rect(hx,bot,k,T));return b;}
    if('{}'.includes(c)){ // vẽ ngoặc nhọn bằng hai nửa cong, thân thẳng
      const w=.48*z,b=box(w,top,-bot),q=Math.min(.32*z,H/2),x0=.44*z,xm=.25*z,x1=.05*z,th=.085*z,tn=.03*z;const cv=(p0,p1,p2,p3)=>{const o=[];for(let i=0;i<=8;i++){const s=i/8,r=1-s;o.push([r*r*r*p0[0]+3*r*r*s*p1[0]+3*r*s*s*p2[0]+s*s*s*p3[0],r*r*r*p0[1]+3*r*r*s*p1[1]+3*r*s*s*p2[1]+s*s*s*p3[1]]);}return o;};
      const half=sg=>{const Y=y=>ax+sg*y;const out=[...cv([x0,Y(H)],[xm+.02*z,Y(H)],[xm-th/2,Y(H-q*.35)],[xm-th/2,Y(H-q)]),...cv([xm-th/2,Y(q)],[xm-th/2,Y(q*.3)],[x1+.1*z,Y(tn*.3)],[x1,Y(0)])];const inn=[...cv([x1,Y(-tn*0)],[x1+.12*z,Y(tn*.3)],[xm+th/2,Y(q*.3)],[xm+th/2,Y(q)]),...cv([xm+th/2,Y(H-q)],[xm+th/2,Y(H-q*.3)],[xm+.06*z,Y(H-tn)],[x0,Y(H-tn)])];return[...out,...inn];};
      for(const sg of[1,-1]){let p=half(sg);if(c==='}')p=p.map(([x,y])=>[w-x,y]);b.it.push(poly(p));}return b;}
    const m=F.m.one[c],g=glyph('one',c,1000);const gh=m[4]-m[2],sy=t/gh,sx=z/1000*Math.min(1.1,.75+.12*t/z);const b=box(m[0]*sx,top,-bot);b.it.push({k:'p',x:0,y:0,p:g.map(ct=>ct.map(([x,y])=>[x*sx,(y-m[2])*sy+bot]))});return b;}
  function hbox(bs){const b=box();for(const a of bs){put(b,a,b.w,0);b.w+=a.w;}return b;}
  function row(r,l){const c=absorb(rowOf(r)).c,b=box();const z=S[l];let prev='open';let last=null;
    for(let i=0;i<c.length;i++){const n=c[i];
      if(n.t==='sp'){b.w+=({thin:.17,med:.22,thick:.28,quad:1,qquad:2,neg:-.17,space:.25}[n.w]||0)*z;continue;}
      if(n.t==='prime'||n.t==='scr'){const q=n.t==='prime'?{sup:{t:'row',c:[...Array(n.n)].map(()=>({t:'ch',v:"'",s:'func'}))}}:n;scr(b,q,l,last);continue;}
      let a=node(n,l),k='ord';
      if(n.t==='ch'&&n.s!=='text'){if(REL.test(n.v))k='rel';else if(BIN.test(n.v))k=(prev==='open'||prev==='rel'||prev==='bin'||prev==='punct')?'open':'bin';else if(/[,;]/.test(n.v)||n.v===':'&&i)k='punct';else if(/[([{]/.test(n.v))k='open';}
      else if(n.t==='big')k='op';
      const fn=n.t==='ch'&&n.s==='func'&&/[a-z]/.test(n.v);
      let g=0;if(l===0||k==='rel'&&l===0){if(k==='rel'&&prev!=='open')g=.25;else if(k==='bin')g=.2;if(prev==='rel'&&k!=='rel')g=Math.max(g,.25);if(prev==='bin')g=Math.max(g,.2);}
      if(prev==='punct'&&!(/\d/.test(n.v)&&c[i-1]&&c[i-1].v===','&&c[i-2]&&/\d/.test(c[i-2].v)))g=Math.max(g,.12);
      if(fn&&prev==='ord'&&b.w)g=Math.max(g,.14);if(prev==='fn'&&!fn&&k==='ord'&&!(n.t==='ch'&&n.v==='(')&&n.t!=='fence')g=Math.max(g,.14);
      if(b.w)b.w+=g*z;if(k==='bin'||k==='rel'){}
      if(last&&last.ic&&n.t==='ch'&&!(n.s==='var'))b.w+=last.ic*.6;
      put(b,a,b.w,0);b.w+=a.w;last=a;prev=fn?'fn':k;}
    b.ic=last&&last.ic;return b;}
  function scr(b,n,l,last){const m=Math.min(2,l+1),z=S[l];const u=n.sub&&n.sub.c.length?row(n.sub,m):null,v=n.sup&&n.sup.c.length?row(n.sup,m):null;const h=last?last.h:.45*z,d=last?last.d:0;
    const yv=v?Math.max(.38*z,h-.32*z*(S[m]/S[1]),v.d+.2*z):0,yu=u?-Math.max(.16*z,d+.1*z,u.h-.42*z):0;let g=0;if(u&&v){const gap=(yv-v.d)-(yu+u.h);if(gap<.06*z)g=(.06*z-gap)/2;}
    const ic=last&&last.ic||0,x=b.w+.03*z;if(u)put(b,u,x,yu-g);if(v)put(b,v,x+ic,yv+g);b.w=x+Math.max(u?u.w:0,v?v.w+ic:0)+.02*z;}
  function stack(rows,l,align,gap){const z=S[l],bs=rows.map(r=>row(r,l)),w=Math.max(...bs.map(b=>b.w));const b=box(w);let y=0;const ys=[];bs.forEach((q,i)=>{if(i){y-=Math.max(1.25*z,bs[i-1].d+q.h+gap*z);}ys.push(y);});
    const H=bs[0].h,D=-ys[ys.length-1]+bs[bs.length-1].d,sh=.25*z-(H-D)/2;bs.forEach((q,i)=>put(b,q,align===2?(w-q.w)/2:align===3?w-q.w:0,ys[i]+sh));return b;}
  function arrow(w,z,dir,y){const t=Math.max(.04*z,.48),k=Math.min(.2*z,w*.55),h=.08*z,r=[{k:'r',x:dir&2?k*.6:0,y:y-t/2,w:w-(dir&1?k*.6:0)-(dir&2?k*.6:0),h:t}];if(dir&1)r.push(poly([[w,y],[w-k,y+h],[w-k*.75,y],[w-k,y-h]]));if(dir&2)r.push(poly([[0,y],[k,y+h],[k*.75,y],[k,y-h]]));return r;}
  function node(n,l){const z=S[l],T=Math.max(.045*z,.5);switch(n.t){
    case'row':return row(n,l);
    case'ch':return chr(n,l);
    case'frac':{const m=n.small?Math.min(2,l+1):l;const a=row(n.n,m),e=row(n.d,m);if(n.slash){const sl=chr({v:'/',s:'func'},l);return hbox([a,sl,e]);}
      const w=Math.max(a.w,e.w)+.16*z,b=box(w+.2*z),ax=.25*z;put(b,a,.1*z+(w-a.w)/2,ax+T/2+a.d+.13*z);put(b,e,.1*z+(w-e.w)/2,ax-T/2-e.h-.13*z);b.it.push(rect(.1*z,ax-T/2,w,T));return b;}
    case'sqrt':{const e=row(n.e,l),h=Math.max(e.h,.62*z)+.12*z,d=e.d+.06*z,b=box();let x0=0;if(n.i&&n.i.c.length){const i=row(n.i,2);x0=Math.max(0,i.w-.22*z);put(b,i,Math.max(0,.22*z-i.w),(h-d)/2+.12*z);}
      const s=.5*z,y=(h+T+d)*.5-d;b.it.push(poly([[x0+.02*z,y-.06*z],[x0+.15*z,y+.02*z],[x0+.29*z,-d+.16*z],[x0+s-T*.9,h+T],[x0+s,h+T],[x0+s,h],[x0+.3*z,-d],[x0+.27*z,-d],[x0+.12*z,y-.05*z],[x0+.03*z,y-.09*z]]));
      b.it.push(rect(x0+s-T*.6,h,e.w+.1*z,T));put(b,e,x0+s+.02*z,0);b.w=x0+s+e.w+.12*z;b.h=Math.max(b.h,h+T);b.d=Math.max(b.d,d);return b;}
    case'fence':{const e=row(n.e,l),L=n.l?delim(n.l,e.h,e.d,z):null,Rr=n.r?delim(n.r,e.h,e.d,z):null;return hbox([L,e,Rr].filter(Boolean));}
    case'big':{const e=row(n.e,l),m=Math.min(2,l+1);const int=/[∫∬∭∮∯∰]/.test(n.op);let o;const k={'∬':2,'∭':3}[n.op]||1;
      if(int){const q=1.35*z,mm=F.m.r['∫'],g0=glyph('r','∫',q),x0=mm[1]*q/1000,w1=(mm[3]-mm[1])*q/1000,dy=.25*z-(mm[4]+mm[2])/2*q/1000,st=.28*q;const g=box(w1+(k-1)*st+.03*z,dy+mm[4]*q/1000,-(dy+mm[2]*q/1000));for(let i=0;i<k;i++)g.it.push({k:'p',x:i*st-x0,y:dy,p:g0});if(n.op==='∮')g.it.push({k:'p',x:0,y:0,p:[ring(w1/2,.25*z,.2*z),ring(w1/2,.25*z,.2*z-T).reverse()]});o=g;}
      else{const q=(n.op==='∑'||n.op==='∏'||n.op==='∐'?.85:.8)*z,mm=F.m.one[n.op];o=box(mm[0]*q/1000,.25*z+(mm[4]-mm[2])/2*q/1000,-.25*z+(mm[4]-mm[2])/2*q/1000,[{k:'p',x:0,y:.25*z-(mm[4]+mm[2])/2*q/1000,p:glyph('one',n.op,q)}]);}
      const lo=n.lo&&n.lo.c.length?row(n.lo,m):null,hi=n.hi&&n.hi.c.length?row(n.hi,m):null;let b=box();
      if(n.lim){const w=Math.max(o.w,lo?lo.w:0,hi?hi.w:0);put(b,o,(w-o.w)/2,0);if(hi)put(b,hi,(w-hi.w)/2,o.h+hi.d+.08*z);if(lo)put(b,lo,(w-lo.w)/2,-o.d-lo.h-.08*z);b.w=w;}
      else{put(b,o,0,0);b.w=o.w;let w=0;if(hi){put(b,hi,o.w+.04*z,.88*o.h-hi.h*.35);w=Math.max(w,hi.w+.04*z);}if(lo){put(b,lo,o.w-(int?.22*z:0),-o.d*.85-lo.h*.3);w=Math.max(w,lo.w);}b.w+=w;}
      b.w+=.12*z;put(b,e,b.w,0);b.w+=e.w;return b;}
    case'lim':{const m=Math.min(2,l+1),e=row(n.e,l),lo=n.lo&&n.lo.c.length?row(n.lo,m):null,hi=n.hi&&n.hi.c.length?row(n.hi,m):null,w=Math.max(e.w,lo?lo.w:0,hi?hi.w:0),b=box(w+.1*z);put(b,e,(w-e.w)/2,0);if(lo)put(b,lo,(w-lo.w)/2,-e.d-lo.h-.06*z);if(hi)put(b,hi,(w-hi.w)/2,e.h+hi.d+.06*z);return b;}
    case'acc':{const e=row(n.e,l),a=n.a,b=box(Math.max(e.w,.38*z));const x=(b.w-e.w)/2;put(b,e,x,0);const sk=(e.ic||0)*.5+(rowOf(n.e).c.length===1&&rowOf(n.e).c[0].s==='var'?.05*z:0),W=b.w,h=Math.max(e.h,.45*z)+(/^[ij]$/.test(rowOf(n.e).c.length===1&&rowOf(n.e).c[0].v)?.05*z:0);
      const add=(it,y)=>{b.it.push(...it.map(q=>({...q,x:q.x+(W<.7*z?sk:0)})));b.h=Math.max(b.h,y);};
      const d={vec:1,lvec:2,lrvec:3,rharp:1,lharp:2}[a];
      if(d)add(arrow(W,z,d,h+.21*z),h+.33*z); else if(a==='uvec'||a==='ulvec'){b.it.push(...arrow(W,z,a==='uvec'?1:2,-e.d-.14*z));b.d=e.d+.25*z;}
      else if(a==='bar'||a==='dbar'||a==='mbar'){add([rect(.02*z,h+.08*z,W-.04*z,T)],h+.08*z+T);if(a==='dbar')add([rect(0,h+.17*z,W,T)],h+.17*z+T);}
      else if(a==='ubar'||a==='uubar'){b.it.push(rect(0,-e.d-.09*z-T,W,T));b.d=e.d+.09*z+T;if(a==='uubar'){b.it.push(rect(0,-e.d-.18*z-T,W,T));b.d+=.09*z;}}
      else if(a==='hat'){const w=Math.max(.3*z,W*.9),x0=(W-w)/2,y=h+.07*z,k=Math.min(.24*z,.12*z+w*.05);add([poly([[x0,y],[W/2,y+k],[x0+w,y],[x0+w,y+T*.5],[W/2,y+k+T*1.35],[x0,y+T*.5]])],y+k+T*1.35);}
      else if(a==='tilde'){const y=h+.12*z,o=[],q=[];for(let i=0;i<=12;i++){const t=i/12,yy=y+Math.sin(t*2*Math.PI)*.05*z;o.push([W*(.05+.9*t),yy+T*.7]);q.unshift([W*(.05+.9*t),yy-T*.5]);}add([poly([...o,...q])],y+.13*z);}
      else if(a==='arc'||a==='smile'){const y=h+.05*z,o=[],q=[],k=.18*z;for(let i=0;i<=12;i++){const t=i/12,yy=(a==='arc'?Math.sin(t*Math.PI):1-Math.sin(t*Math.PI))*k;o.push([W*t,y+yy+T*.8]);q.unshift([W*t,y+yy]);}add([poly([...o,...q])],y+k+T);}
      else if(/dot$/.test(a)&&a!=='udot'){const k={dot:1,ddot:2,dddot:3,ddddot:4}[a];add([...Array(k)].map((_,i)=>({k:'p',x:0,y:0,p:[ring(W/2+(i-(k-1)/2)*.16*z,h+.14*z,.05*z)]})),h+.2*z);}
      else{const pp=[];if(a==='sout')b.it.push(rect(0,.25*z,W,T));if(a==='cancel'||a==='xcancel')pp.push([[0,-e.d],[T,-e.d],[W,e.h],[W-T,e.h]]);if(a==='bcancel'||a==='xcancel')pp.push([[0,e.h],[T,e.h],[W,-e.d],[W-T,-e.d]]);if(!pp.length&&a!=='sout')throw Error('Dấu chưa vẽ được: '+a);b.it.push(...pp.map(poly));}
      return b;}
    case'brace':{const e=row(n.e,l),b=box(Math.max(e.w,.6*z));put(b,e,0,0);const g=glyph('one',n.top?'⏞':'⏟',1000),m=F.m.one[n.top?'⏞':'⏟'],k=.22*z,sx=b.w/(m[3]-m[1]),sy=k/(m[4]-m[2]),y=n.top?e.h+.06*z:-e.d-.06*z-k;b.it.push({k:'p',x:0,y:0,p:g.map(ct=>ct.map(([x,yy])=>[(x-m[1])*sx,(yy-m[2])*sy+y]))});if(n.top)b.h=y+k;else b.d=-y;
      if(n.lab&&n.lab.c.length){const q=row(n.lab,Math.min(2,l+1));const w=Math.max(b.w,q.w),r=box(w);put(r,b,(w-b.w)/2,0);put(r,q,(w-q.w)/2,n.top?b.h+q.d+.05*z:-b.d-q.h-.05*z);return r;}return b;}
    case'arrow':{const m=Math.min(2,l+1),u=n.up?row(n.up,m):box(),w=n.dn?row(n.dn,m):box(),W=Math.max(u.w,w.w,.7*z)+.4*z,b=box(W+.2*z),d={'→':1,'←':2,'↔':3}[n.a];if(d)b.it.push(...arrow(W,z,d,.25*z).map(q=>({...q,x:q.x+.1*z})));else for(const[dd,y]of[[1,.34*z],[2,.16*z]])b.it.push(...arrow(W,z,dd,y).map(q=>({...q,x:q.x+.1*z})));b.h=.45*z;b.d=0;put(b,u,.1*z+(W-u.w)/2,.45*z+u.d);if(n.dn)put(b,w,.1*z+(W-w.w)/2,.05*z-w.h);return b;}
    case'box':{const e=row(n.e,l),p=.2*z,b=box(e.w+2*p);put(b,e,p,0);const h=e.h+p,d=e.d+p;b.it.push(rect(0,-d,b.w,T),rect(0,h-T,b.w,T),rect(0,-d,T,h+d),rect(b.w-T,-d,T,h+d));b.h=h;b.d=d;return b;}
    case'pile':return stack(n.rows,l,n.h||1,.4);
    case'mat':{const bs=n.rows.map(r=>r.map(c=>row(rowOf(c),l))),k=bs[0].length,cw=[...Array(k)].map((_,j)=>Math.max(...bs.map(r=>r[j].w))),g=.8*z;const hs=bs.map(r=>Math.max(.7*z,...r.map(q=>q.h))),ds=bs.map(r=>Math.max(.2*z,...r.map(q=>q.d)));const tot=hs.reduce((a,x)=>a+x,0)+ds.reduce((a,x)=>a+x,0)+(bs.length-1)*.22*z;let y=.25*z+tot/2;const lines=n.cp&&n.cp.some(x=>x)||n.rp&&n.rp.some(x=>x),pd=lines?g/2:0;const b=box(cw.reduce((a,x)=>a+x,0)+(k-1)*g+2*pd,y,tot-y);const Y0=y;
      if(n.rp&&n.rp[0])b.it.push(rect(0,y,b.w,T));bs.forEach((r,i)=>{y-=hs[i];let x=pd;r.forEach((q,j)=>{put(b,q,x+(n.h===1?0:n.h===3?cw[j]-q.w:(cw[j]-q.w)/2),y);x+=cw[j]+g;});y-=ds[i];if(n.rp&&n.rp[i+1])b.it.push(rect(0,y-(i<bs.length-1?.11*z:0),b.w,T));y-=.22*z;});
      if(n.cp){let x=0;for(let j=0;j<=k;j++){if(n.cp[j])b.it.push(rect(j===k?b.w-T:x,Y0-tot,T,tot));x+=(j?g:pd-g/2+0)+(j<k?cw[j]:0)+(j===0?g/2:0);}}return b;}
    case'dirac':return node({t:'fence',l:'⟨',r:'⟩',e:{t:'row',c:[...rowOf(n.l).c,{t:'ch',v:'|',s:'sym'},...rowOf(n.r).c]}},l);
  }throw Error('Chưa vẽ được: '+n.t);}
  function ring(cx,cy,r){return[...Array(16)].map((_,i)=>[cx+r*Math.cos(i*Math.PI/8),cy+r*Math.sin(i*Math.PI/8)]);}
  const b=row(rowOf(ast),0);if(b.ic)b.w+=b.ic;return b;
}
export function toWMF(b,pad=1){ // đơn vị 1/32 pt như MathType
  const U=32,W=Math.ceil((b.w+2*pad)*U),H=Math.ceil((b.h+b.d+2*pad)*U);const X=x=>Math.round((x+pad)*U),Y=y=>Math.round((b.h+pad-y)*U);
  const recs=[];let mx=0;const rec=(fn,ws)=>{const a=[3+ws.length,0,fn,...ws];mx=Math.max(mx,a.length);recs.push(a);};
  const str=s=>{const o=[...s].map(c=>c.charCodeAt(0));if(o.length&1)o.push(0);const w=[];for(let i=0;i<o.length;i+=2)w.push(o[i]|o[i+1]<<8);return w;};
  rec(0x102,[1,0]);rec(0x12e,[0x18,0]);rec(0x106,[2]);rec(0x20b,[0,0]);rec(0x20c,[H,W]);
  rec(0x2fc,[0,0,0,0]);rec(0x2fa,[5,0,0,0,0]);rec(0x2fa,[0,4,0,0,0]);rec(0x12d,[0]);rec(0x12d,[1]);const fonts={},pens={};let nh=3,cur=null,pen=1;
  const usePen=h=>{if(pen!==h){rec(0x12d,[h]);pen=h;}};
  const items=[...b.it].sort((a,c)=>(a.k==='t'?0:1)-(c.k==='t'?0:1));
  for(const q of items){
    if(q.k==='t'){const k=[q.f,q.z.toFixed(2),!!q.i,!!q.b].join();if(!(k in fonts)){fonts[k]=nh++;rec(0x2fb,[(-Math.round(q.z*U))&0xffff,0,0,0,q.b?700:400,q.i?1:0,(q.f==='Symbol'?2:0)<<8|0,0,0,...str((q.f+'\0'.repeat(32)).slice(0,32))]);}
      if(cur!==k){rec(0x12d,[fonts[k]]);cur=k;}rec(0x521,[1,q.c,Y(q.y)&0xffff,X(q.x)&0xffff]);}
    else if(q.k==='r'){ // thước kẻ: đường thẳng qua tâm, bề dày = cạnh ngắn; thụt hai đầu nửa bề dày vì đầu bút tròn
      const hz=q.w>=q.h,t=Math.max(12,Math.round(Math.min(q.w,q.h)*U)),e=t>>1;if(!(t in pens)){pens[t]=nh++;rec(0x2fa,[0,t,0,0,0]);}usePen(pens[t]);
      let a,b2;if(hz){const y=Y(q.y+q.h/2);a=[X(q.x)+e,y];b2=[Math.max(X(q.x)+e+1,X(q.x+q.w)-e),y];}else{const x=X(q.x+q.w/2);a=[x,Y(q.y+q.h)+e];b2=[x,Math.max(Y(q.y+q.h)+e+1,Y(q.y)-e)];}
      rec(0x214,[a[1]&0xffff,a[0]&0xffff]);rec(0x213,[b2[1]&0xffff,b2[0]&0xffff]);}
    else{usePen(q.g?1:2);const ps=q.p.map(ct=>ct.map(([x,y])=>[X(x+q.x)&0xffff,Y(y+q.y)&0xffff]));if(ps.length===1)rec(0x324,[ps[0].length,...ps[0].flat()]);else rec(0x538,[ps.length,...ps.map(p=>p.length),...ps.flat(2)]);}
  }
  rec(0,[]);const n=recs.reduce((a,r)=>a+r.length,0)+9,o=new Uint8Array(22+n*2),dv=new DataView(o.buffer);
  const hd=[0xCDD7,0x9AC6,0,0,0,W,H,72*U,0,0];let ck=0;hd.forEach((v,i)=>{ck^=v;dv.setUint16(i*2,v,true);});dv.setUint16(20,ck,true);
  let p=22;for(const v of[1,9,0x300,n&0xffff,n>>>16,nh,mx&0xffff,mx>>>16,0]){dv.setUint16(p,v,true);p+=2;}
  for(const r of recs){dv.setUint32(p,r.length,true);dv.setUint16(p+4,r[2],true);p+=6;for(let i=3;i<r.length;i++){dv.setUint16(p,r[i]&0xffff,true);p+=2;}}
  return{bytes:o,w:W/U,h:H/U,depth:b.d+pad};
}
