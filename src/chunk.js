// Chia tài liệu nhiều trang thành các nhóm để Gemini đọc song song.
export const GROUP_PAGES = 4;
export const PARALLEL = 3;

/** 12 trang → [[1,4],[5,8],[9,12]]; chia đều để không có nhóm cuối quá ngắn. */
export function pageGroups(n, size = GROUP_PAGES) {
  const k = Math.max(1, Math.ceil(n / size)), out = [];
  let a = 1;
  for (let i = 0; i < k; i++) { const len = Math.floor(n / k) + (i < n % k ? 1 : 0); out.push([a, a + len - 1]); a += len; }
  return out;
}

export const groupPrompt = (a, b, n) => a === 1 && b === n ? `Chỉ OCR ${n} trang đầu.` :
  `PHẠM VI: CHỈ OCR ${a === b ? `trang ${a}` : `các trang từ ${a} đến ${b}`} của tài liệu (${n} trang). Không chép nội dung của trang khác.
Số trang N trong <!-- Trang N --> và trong [[HINH:trang,...]] là số thứ tự trang trong tài liệu đính kèm (bắt đầu là ${a}).` +
  (a > 1 ? `\nTrang ${a} có thể bắt đầu ở giữa một câu hoặc một lời giải: chép tiếp từ đúng dòng đầu trang, không tự thêm tiêu đề, không nhắc lại phần trước.` : '');

/** Giữ đúng các trang a..b trong kết quả của một nhóm. Trả về {md, missing: [số trang không thấy]}. */
export function keepPages(md, a, b) {
  const re = /^[ \t]*<!--\s*Trang\s+(\d+)\s*-->[ \t]*$/gim;
  const marks = [...md.matchAll(re)];
  if (!marks.length) return { md: `<!-- Trang ${a} -->\n${md.trim()}`, missing: Array.from({ length: b - a }, (_, i) => a + 1 + i) };
  const head = md.slice(0, marks[0].index).trim();
  const seen = new Set(), keep = [];
  marks.forEach((m, i) => {
    const p = +m[1];
    if (p < a || p > b || seen.has(p)) return;
    seen.add(p);
    keep.push(md.slice(m.index, i + 1 < marks.length ? marks[i + 1].index : md.length).trim());
  });
  if (head && !seen.has(a)) { seen.add(a); keep.unshift(`<!-- Trang ${a} -->\n${head}`); }
  const missing = [];
  for (let p = a; p <= b; p++) if (!seen.has(p)) missing.push(p);
  return { md: keep.join('\n\n'), missing };
}

/** Chạy các việc với tối đa `limit` việc cùng lúc; trả về mảng {ok, value|error} đúng thứ tự. */
export async function runPool(items, limit, fn) {
  const res = new Array(items.length);
  let next = 0;
  const worker = async () => { while (next < items.length) { const i = next++; try { res[i] = { ok: true, value: await fn(items[i], i) }; } catch (error) { res[i] = { ok: false, error }; } } };
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, worker));
  return res;
}
