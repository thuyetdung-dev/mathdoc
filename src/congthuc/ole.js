// Đọc / ghi tệp OLE (Compound File) – vỏ chứa công thức MathType trong Word
export function readCFB(u8){
  const dv=new DataView(u8.buffer,u8.byteOffset,u8.byteLength);
  if(u8.length<512||dv.getUint32(0,true)!==0xE011CFD0) throw Error('Không phải tệp OLE');
  const ss=1<<dv.getUint16(30,true), ms=1<<dv.getUint16(32,true), per=ss/4;
  const off=s=>(s+1)*ss, fatS=[];
  for(let i=0;i<109;i++){const s=dv.getInt32(76+4*i,true); if(s>=0)fatS.push(s);}
  let d=dv.getInt32(68,true),g=0;
  while(d>=0&&g++<1e4){for(let i=0;i<per-1;i++){const s=dv.getInt32(off(d)+4*i,true);if(s>=0)fatS.push(s);} d=dv.getInt32(off(d)+4*(per-1),true);}
  const fat=[]; for(const s of fatS) for(let i=0;i<per;i++){const p=off(s)+4*i; fat.push(p+4<=u8.length?dv.getInt32(p,true):-1);}
  const chain=st=>{const out=[];let s=st,n=0;while(s>=0&&n++<1e6){out.push(u8.subarray(off(s),off(s)+ss));s=fat[s];}
    const r=new Uint8Array(out.reduce((a,b)=>a+b.length,0));let p=0;for(const b of out){r.set(b,p);p+=b.length;}return r;};
  const dir=chain(dv.getInt32(48,true)), dd=new DataView(dir.buffer), ents=[];
  for(let p=0;p+128<=dir.length;p+=128){const nl=dd.getUint16(p+64,true); if(!nl)continue; let n='';
    for(let i=0;i<nl-2;i+=2)n+=String.fromCharCode(dd.getUint16(p+i,true));
    ents.push({n,t:dir[p+66],s:dd.getInt32(p+116,true),z:dd.getUint32(p+120,true)});}
  const root=ents.find(e=>e.t===5), mini=root&&root.s>=0?chain(root.s):new Uint8Array(0);
  const mfb=dv.getInt32(60,true)>=0?chain(dv.getInt32(60,true)):new Uint8Array(0), mf=new DataView(mfb.buffer), out={};
  for(const e of ents) if(e.t===2){
    if(e.z>=dv.getUint32(56,true)) out[e.n]=chain(e.s).slice(0,e.z);
    else{const r=new Uint8Array(e.z);let s=e.s,p=0,n=0;while(s>=0&&p<e.z&&n++<1e5){r.set(mini.subarray(s*ms,s*ms+Math.min(ms,e.z-p)),p);p+=ms;s=mf.getInt32(s*4,true);}out[e.n]=r;}
  }
  return out;
}
const enc16=s=>{const a=[];for(const c of s){a.push(c.charCodeAt(0)&255,c.charCodeAt(0)>>8);}return a;};
export function writeCFB(streams,clsid){ // streams: [[name,Uint8Array]]
  const SS=512,MS=64,mini=[],mfat=[],big=[];
  const ents=streams.map(([n,b])=>({n,b}));
  for(const e of ents){ if(e.b.length>=4096){big.push(e);continue;}
    const k=Math.ceil(e.b.length/MS)||0; e.s=k?mfat.length:-2;
    for(let i=0;i<k;i++)mfat.push(i<k-1?mfat.length+1:-2);
    const pad=new Uint8Array(k*MS);pad.set(e.b);mini.push(pad);}
  const miniLen=mfat.length*MS, secs=[],fat=[];
  const add=(bytes,mark)=>{const k=Math.ceil(bytes.length/SS);if(!k)return -2;const st=secs.length;
    for(let i=0;i<k;i++){const s=new Uint8Array(SS);s.set(bytes.subarray(i*SS,(i+1)*SS));secs.push(s);fat.push(i<k-1?secs.length:-2);}return st;};
  const cat=a=>{const r=new Uint8Array(a.reduce((x,y)=>x+y.length,0));let p=0;for(const b of a){r.set(b,p);p+=b.length;}return r;};
  for(const e of big)e.s=add(e.b);
  const ministart=add(cat(mini));
  const mfb=new Uint8Array(Math.ceil(mfat.length/128)*512).fill(255),mv=new DataView(mfb.buffer);mfat.forEach((v,i)=>mv.setInt32(i*4,v,true));
  const mfstart=add(mfb);
  // thư mục: cây nhị phân theo quy tắc so sánh tên (ngắn trước, rồi theo chữ hoa)
  const idx=ents.map((e,i)=>i).sort((a,b)=>ents[a].n.length-ents[b].n.length||(ents[a].n.toUpperCase()<ents[b].n.toUpperCase()?-1:1));
  const nd=ents.map(()=>({l:-1,r:-1}));
  const build=(lo,hi)=>{if(lo>hi)return -1;const m=(lo+hi)>>1,i=idx[m];nd[i].l=build(lo,m-1);nd[i].r=build(m+1,hi);return i+1;};
  const top=build(0,idx.length-1);
  const dn=Math.ceil((ents.length+1)/4)*4,dir=new Uint8Array(dn*128),dv=new DataView(dir.buffer);
  for(let i=0;i<dn;i++){const p=i*128; for(const o of [68,72,76])dv.setInt32(p+o,-1,true);
    const e=i?ents[i-1]:{n:'Root Entry'}; if(!e)continue;
    dir.set(enc16(e.n),p);dv.setUint16(p+64,(e.n.length+1)*2,true);dir[p+66]=i?2:5;dir[p+67]=1;
    if(i){dv.setInt32(p+68,nd[i-1].l,true);dv.setInt32(p+72,nd[i-1].r,true);dv.setInt32(p+116,e.s,true);dv.setUint32(p+120,e.b.length,true);}
    else{dv.setInt32(p+76,top,true);dir.set(clsid,p+80);dv.setInt32(p+116,ministart,true);dv.setUint32(p+120,miniLen,true);}}
  const dirstart=add(dir);
  let nf=1;while(nf*128<secs.length+nf)nf++;
  const fstart=secs.length;for(let i=0;i<nf;i++)fat.push(-3);
  const fb=new Uint8Array(nf*512).fill(255),fv=new DataView(fb.buffer);fat.forEach((v,i)=>fv.setInt32(i*4,v,true));
  const h=new Uint8Array(512),hv=new DataView(h.buffer);
  h.set([0xD0,0xCF,0x11,0xE0,0xA1,0xB1,0x1A,0xE1]);hv.setUint16(24,0x3E,true);hv.setUint16(26,3,true);hv.setUint16(28,0xFFFE,true);
  hv.setUint16(30,9,true);hv.setUint16(32,6,true);hv.setUint32(44,nf,true);hv.setInt32(48,dirstart,true);hv.setUint32(56,4096,true);
  hv.setInt32(60,mfstart,true);hv.setUint32(64,mfb.length/512,true);hv.setInt32(68,-2,true);
  for(let i=0;i<109;i++)hv.setInt32(76+4*i,i<nf?fstart+i:-1,true);
  return cat([h,...secs,fb]);
}
