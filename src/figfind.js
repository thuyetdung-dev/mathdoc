// Tìm trọn hình vẽ trên trang từ khung (có thể lệch) do AI chỉ: dò các mảng nét liền nhau trên CẢ trang,
// phân biệt nét vẽ với dòng chữ của đề → mở rộng khung cho đủ hình, bỏ dòng chữ dính quanh hình.

const REF = 1000;                         // làm việc trên bản thu nhỏ rộng ~1000 điểm

/** Phân tích một trang (một lần, dùng chung cho mọi hình trong trang). d: RGBA w×h. */
export function analyzePage(d, w, h) {
  const n = w * h, lab = new Int32Array(n), stack = new Int32Array(n), comps = [null];
  const ink = k => { const o = k * 4; return d[o] * 0.2126 + d[o + 1] * 0.7152 + d[o + 2] * 0.0722 < 205; };
  for (let s = 0; s < n; s++) {
    if (lab[s] || !ink(s)) continue;
    const id = comps.length, c = { id, x0: w, y0: h, x1: 0, y1: 0, n: 0 };
    let sp = 0; stack[sp++] = s; lab[s] = id;
    while (sp) {
      const k = stack[--sp], x = k % w, y = (k - x) / w;
      c.n++; if (x < c.x0) c.x0 = x; if (x > c.x1) c.x1 = x; if (y < c.y0) c.y0 = y; if (y > c.y1) c.y1 = y;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        const X = x + dx, Y = y + dy, q = Y * w + X;
        if (X >= 0 && Y >= 0 && X < w && Y < h && !lab[q] && ink(q)) { lab[q] = id; stack[sp++] = q; }
      }
    }
    comps.push(c);
  }
  const u = w / REF, W = c => c.x1 - c.x0 + 1, H = c => c.y1 - c.y0 + 1, big = [], small = [];
  for (const c of comps) {
    if (!c) continue;
    const flat = H(c) <= 5 * u, tallSign = W(c) < 13 * u && H(c) < 90 * u;               // gạch ngang rời; ngoặc cao, dấu tích phân
    if (flat && W(c) > 80 * u) { c.flat = true; big.push(c); }
    else if (!tallSign && (H(c) > 27 * u || W(c) > 80 * u)) big.push(c);
    else small.push(c);
  }
  // gom chữ thành cụm (từ, dòng)
  small.sort((a, b) => a.x0 - b.x0);
  const par = small.map((_, i) => i), find = i => { while (par[i] !== i) i = par[i] = par[par[i]]; return i; };
  const gapX = 12 * u, gapY = 5 * u;
  for (let i = 0; i < small.length; i++) {
    const a = small[i];
    for (let j = i + 1; j < small.length && small[j].x0 <= a.x1 + gapX; j++) {
      const b = small[j], ov = Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0) + 1;
      const sameLine = ov >= 0.4 * Math.min(H(a), H(b)), accent = b.x0 <= a.x1 + 2 * u && -ov <= gapY && Math.min(H(a), H(b)) < 9 * u;
      if (sameLine || accent) par[find(i)] = find(j);
    }
  }
  const map = new Map();
  small.forEach((c, i) => {
    const r = find(i); let g = map.get(r);
    if (!g) map.set(r, g = { ids: [], x0: w, y0: h, x1: 0, y1: 0 });
    g.ids.push(c.id); grow(g, c);
  });
  const words = [...map.values()];
  // lề trái của phần chữ: vị trí bắt đầu dòng hay gặp nhất
  const hist = new Map();
  for (const g of words) if (W(g) > 60 * u) { const k = Math.round(g.x0 / (6 * u)); hist.set(k, (hist.get(k) || 0) + 1); }
  let margin = -1, best = 1;
  for (const [k, v] of hist) if (v > best) { best = v; margin = k * 6 * u; }
  return { w, h, u, lab, comps, big, words, margin };
}

function grow(a, b) { a.x0 = Math.min(a.x0, b.x0); a.y0 = Math.min(a.y0, b.y0); a.x1 = Math.max(a.x1, b.x1); a.y1 = Math.max(a.y1, b.y1); }
const area = r => Math.max(0, r.x1 - r.x0 + 1) * Math.max(0, r.y1 - r.y0 + 1);
const inter = (a, b) => area({ x0: Math.max(a.x0, b.x0), y0: Math.max(a.y0, b.y0), x1: Math.min(a.x1, b.x1), y1: Math.min(a.y1, b.y1) });
const gap = (a, b) => Math.max(0, a.x0 - b.x1, b.x0 - a.x1, a.y0 - b.y1, b.y0 - a.y1);

/**
 * box: {x0,y0,x1,y1} theo điểm ảnh của trang đã phân tích.
 * Trả về {x0,y0,x1,y1, drop:Set<id>} (drop = các mảng chữ phải xoá trắng) hoặc null nếu không chắc → dùng cách cắt cũ.
 */
export function findFigure(pg, box) {
  const { u, big, words, margin } = pg, sel = new Set();
  const boxA = area(box), pad = { x0: box.x0 - 15 * u, y0: box.y0 - 15 * u, x1: box.x1 + 15 * u, y1: box.y1 + 15 * u };
  const container = c => area(c) > 1.6 * boxA && c.x0 <= box.x0 + 4 * u && c.y0 <= box.y0 + 4 * u && c.x1 >= box.x1 - 4 * u && c.y1 >= box.y1 - 4 * u;
  const cand = big.filter(c => !container(c) && area(c) <= 3 * boxA);
  for (const c of cand) if (!c.flat) { const a = inter(c, box); if (a >= 0.5 * area(c) || a >= 0.5 * boxA) sel.add(c); }
  if (!sel.size) return null;
  const R = { x0: Infinity, y0: Infinity, x1: -1, y1: -1 };
  for (const c of sel) grow(R, c);
  for (let again = true; again;) {
    again = false;
    for (const c of cand) if (!sel.has(c) && (inter(c, R) >= 0.5 * area(c) || (c.flat ? gap(c, R) <= 8 * u && inter(c, pad) >= 0.5 * area(c) : gap(c, R) <= 40 * u && inter(c, pad) >= 0.05 * area(c)))) { sel.add(c); grow(R, c); again = true; }
  }
  if (area(R) < 0.12 * boxA) return null;                                      // nét vẽ quá ít so với khung → không chắc
  const G = { ...R }, keep = new Set();
  const isLabel = k => {
    const wk = k.x1 - k.x0 + 1, a = area(k), g = gap(k, R);
    if (inter(k, G) >= 0.6 * a) return true;
    const outside = k.y1 < G.y0 + 3 * u || k.y0 > G.y1 - 3 * u;                // nằm hẳn trên / dưới phần nét vẽ
    const mates = words.filter(q => q !== k && inter(q, G) < 0.6 * area(q) && Math.min(q.y1, k.y1) - Math.max(q.y0, k.y0) >= 0.4 * Math.min(q.y1 - q.y0, k.y1 - k.y0) + 1);
    if (wk <= 40 * u && g <= 8 * u && !mates.some(q => gap(q, k) <= 25 * u && q.x1 - q.x0 > 40 * u)) return true;     // tên đỉnh, số trên trục sát hình
    if (wk <= 40 * u && g <= 20 * u && !mates.length) return true;             // nhãn đứng một mình, dù khung AI chỉ bị hụt
    if (inter(k, pad) < 0.95 * a || g > 40 * u) return false;                  // dòng chữ chạy ra ngoài khung
    if (outside && margin >= 0 && Math.abs(k.x0 - margin) <= 10 * u) return false;                                   // dòng bắt đầu từ lề trái
    if (outside && mates.some(q => q.x0 > pad.x1 || q.x1 < pad.x0)) return false;                                    // cùng dòng với chữ ngoài khung
    if (outside && mates.some(q => margin >= 0 && Math.abs(q.x0 - margin) <= 10 * u)) return false;
    return wk <= 40 * u ? g <= 25 * u : true;
  };
  for (let again = true; again;) {
    again = false;
    for (const k of words) if (!keep.has(k) && isLabel(k)) { keep.add(k); grow(R, k); again = true; }
  }
  const drop = new Set();
  for (const k of words) if (!keep.has(k) && inter(k, R)) k.ids.forEach(i => drop.add(i));
  for (const c of big) if (!sel.has(c) && !container(c) && inter(c, R) && inter(c, G) < 0.3 * area(c)) drop.add(c.id);
  return { ...R, drop };
}
export { REF };
