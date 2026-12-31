// Chuẩn hoá: gom biểu thức dưới dấu tổng/tích phân, gắn cơ số cho mũ/chỉ số
const REL='=<>≤≥⩽⩾≠≈≡∈∉⇒⇔→,;';
export const rowOf=n=>!n?{t:'row',c:[]}:n.t==='row'?n:{t:'row',c:[n]};
export function absorb(r){ // big có e rỗng -> lấy phần sau làm biểu thức
  const c=rowOf(r).c.flatMap(n=>n.t==='row'?n.c:[n]);
  const out=[];
  for(let i=0;i<c.length;i++){const n=c[i];
    if(n.t==='big'&&!n.e.c.length){const int=/[∫∬∭∮∯∰]/.test(n.op);let k=i+1,any=false;
      for(;k<c.length;k++){const x=c[k];if(x.t==='ch'&&REL.includes(x.v))break;
        if(!int&&any&&x.t==='ch'&&(x.v==='+'||x.v==='−'))break; any=true;
        if(int&&x.t==='ch'&&x.v==='d'&&c[k+1]&&c[k+1].t==='ch'&&/[a-zα-ω]/.test(c[k+1].v)){k+=2;break;}}
      out.push({...n,e:absorb({t:'row',c:c.slice(i+1,k)})});i=k-1;}
    else out.push(n);}
  return{t:'row',c:out};
}
