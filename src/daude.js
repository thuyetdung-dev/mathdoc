// Nhận ra phần đầu đề thi (Sở/Trường, tên kỳ kiểm tra, thời gian, họ tên, mã đề…) và gom thành một khối
// {type:'dethi', left, right, info, code} để xuất hai cột theo mẫu đề của Sở. Không nhận ra chắc chắn → giữ nguyên.

const plain = inl => inl.map(t => t.t === 'math' ? t.tex : t.s).join('');
const END = /^\s*(?:PHẦN\s+[IVX\d]|(?:Câu|Bài)\s*\d|Thí sinh trả lời|[IVX]+\s*[.)]|[A-D]\s*[.)]|\d+\s*[.)])/iu;
const RULES = [
  ['code', /^Mã đề/iu],
  ['info', /^(?:Họ\b|Họ[\s,]|Số báo danh|SBD|Lớp\s*:|Phòng thi|Trường\s*:|Chữ k[ýí])/iu],
  ['box', /^ĐỀ\s+(?:THI\s+)?(?:CHÍNH THỨC|THAM KHẢO|MINH HỌA|MINH HOẠ|DỰ PHÒNG|DỰ BỊ|ÔN TẬP|LUYỆN TẬP|THI THỬ)\s*$/iu],
  ['pages', /^\(?\s*Đề\s+(?:thi|kiểm tra)?\s*(?:này\s+)?(?:gồm|có)\s.*(?:trang|câu)/iu],
  ['left', /^(?:SỞ|BỘ|PHÒNG|UBND|ỦY BAN|UỶ BAN|TRƯỜNG|THPT|THCS|TRUNG TÂM|CỤM|TỔ|LIÊN TRƯỜNG|THÀNH PHỐ|TP\.?|TỈNH|QUẬN|HUYỆN|PHƯỜNG)\s/u],
  ['right', /^(?:(?:ĐỀ\s+)?(?:KIỂM TRA|THI|KHẢO SÁT|ÔN)\b|ĐỀ\s|KỲ\s|KÌ\s|NĂM HỌC|HỌC K[ỲÌ]|MÔN|BÀI THI|BÀI KIỂM TRA|KHỐI|LỚP\s*\d|NGÀY|THỜI GIAN|\(?\s*KHÔNG KỂ|TUYỂN SINH|KHẢO SÁT)/iu],
];
const kindOf = s => { for (const [k, re] of RULES) if (re.test(s)) return k; return null; };

/** Tách tại vị trí ký tự `at` của phần chữ, giữ nguyên công thức. */
function cut(inl, at) {
  const a = [], b = []; let n = 0;
  for (const t of inl) {
    const len = t.t === 'math' ? t.tex.length : t.s.length;
    if (n >= at) b.push(t);
    else if (n + len <= at || t.t === 'math') a.push(t);
    else { a.push({ ...t, s: t.s.slice(0, at - n) }); b.push({ ...t, s: t.s.slice(at - n) }); }
    n += len;
  }
  return [a, b];
}
const trim = inl => {
  const r = inl.map(t => ({ ...t }));
  while (r.length && r[0].t === 'text' && !(r[0].s = r[0].s.trimStart())) r.shift();
  while (r.length && r.at(-1).t === 'text' && !(r.at(-1).s = r.at(-1).s.trimEnd())) r.pop();
  return r;
};

/** Một dòng có thể chứa nhiều mục (AI dồn hai cột vào một dòng) → tách ra từng mục. */
const SPLITS = [
  /\t+|[ \u00a0]{4,}/u,
  /(?<=\S)[\s.…_–-]+(?=Mã đề)/iu,
  /(?<=^(?:SỞ|BỘ|PHÒNG)\s[^:]*\S)\s+(?=(?:THÀNH PHỐ|TP\.|TỈNH|TRƯỜNG|KIỂM TRA|KỲ|KÌ|ĐỀ)\s)/u,
  /(?<=^(?:THÀNH PHỐ|TP\.|TỈNH|TRƯỜNG)\s[^:]*\S)\s+(?=(?:TRƯỜNG|KIỂM TRA|KỲ|KÌ|ĐỀ|NĂM HỌC)\s)/u,
  /(?<=\.{3}|…)[\s.…]*(?=(?:Số báo danh|SBD|Lớp|Phòng thi)\s*:?)/iu,
];
function pieces(inl) {
  const s = plain(inl);
  for (const re of SPLITS) {
    const m = re.exec(s);
    if (m && m.index > 0 && m.index + m[0].length < s.length) {
      const [a, r] = cut(inl, m.index), [, b] = cut(r, m[0].length);
      return [...pieces(a), ...pieces(b)];
    }
  }
  // số đơn giản trong đầu đề ($90$ phút) để dạng chữ cho cùng nét đậm với cả dòng
  const t = trim(inl.map(x => x.t === 'math' && /^[\d\s.,:/-]+$/.test(x.tex) ? { t: 'text', s: x.tex } : x));
  return t.length ? [t] : [];
}

function readHeader(blocks, from) {
  const h = { type: 'dethi', left: [], right: [], info: [], code: null };
  const items = [];                               // {k, inl, i}: mục đã tách, i = chỉ số khối
  let i = from;
  for (; i < blocks.length && i < from + 40; i++) {
    const b = blocks[i];
    if (b.type === 'hr') continue;
    let lines;
    if (b.type === 'para' || b.type === 'heading') lines = [b.inl];
    else if (b.type === 'table') lines = b.rows.flatMap(r => r.flat());          // AI chép hai cột thành bảng
    else break;
    const ps = lines.filter(l => plain(l).trim()).flatMap(pieces);
    if (ps.some(p => END.test(plain(p)) || plain(p).length > 110)) break;
    const ks = ps.map(p => kindOf(plain(p)));
    if (b.type === 'table' && !ks.some(Boolean)) break;
    ps.forEach((inl, j) => items.push({ k: ks[j], inl, i }));
  }
  while (items.length && !items.at(-1).k) items.pop();                          // dòng lạ ở cuối thuộc về phần sau
  if (!items.length) return null;
  const end = items.at(-1).i + 1, has = k => items.some(x => x.k === k);
  if (!has('right') || !(has('left') || has('box') || has('code')) || items.filter(x => x.k).length < 4) return null;
  if (items.filter(x => !x.k).length > 3) return null;
  let side = 'left';
  for (const { k, inl } of items) {
    if (k === 'code' && !h.code) { h.code = inl; continue; }
    if (k === 'info') { h.info.push(inl); side = 'info'; continue; }
    if (k === 'left' || k === 'box' || k === 'pages') side = 'left'; else if (k === 'right') side = 'right';
    if (side === 'info') h.info.push(inl); else h[side].push({ kind: k || 'text', inl });
  }
  const rank = { box: 1, pages: 2 };                                            // khung và số trang luôn dưới tên đơn vị
  h.left = h.left.map((x, j) => [x, j]).sort((a, b) => (rank[a[0].kind] || 0) - (rank[b[0].kind] || 0) || a[1] - b[1]).map(x => x[0]);
  return { h, end };
}

/** Chữ trong ngoặc đơn: nghiêng, không đậm; phần còn lại: đậm. */
export function styleHead(inl) {
  const out = []; let depth = 0;
  for (const t of inl) {
    if (t.t !== 'text') { out.push(t); continue; }
    for (const part of t.s.split(/(?=\()|(?<=\))/u)) {
      if (part.startsWith('(')) depth = 1;
      if (part) out.push({ t: 'text', s: part, b: !depth && !(t.i && !t.b), i: !!depth || !!t.i });
      if (part.endsWith(')')) depth = 0;
    }
  }
  return out;
}
/** "Họ, tên thí sinh:………" → {label, dots}: bỏ dấu chấm gõ tay để kẻ dòng chấm đều nhau. */
export function infoField(inl) {
  const s = plain(inl), m = s.match(/[\s.…_]*$/u)[0];
  const label = s.slice(0, s.length - m.length);
  return { label: cut(inl, label.length)[0].map(t => t.t === 'text' ? { ...t, b: true, i: false } : t), dots: /[.…_]{2}/u.test(m) || /:$/.test(label) };
}

export function groupHeader(blocks) {
  const out = [];
  for (let i = 0; i < blocks.length;) {
    if (i === 0 || blocks[i - 1].type === 'page') {
      const r = readHeader(blocks, i);
      if (r) { out.push(r.h); i = r.end; continue; }
    }
    out.push(blocks[i++]);
  }
  return out;
}
