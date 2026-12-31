// Gemini calls. Two connection modes:
//  - personal: browser → Google directly with the teacher's own key(s), rotating on quota errors
//  - school:   browser → /api/gemini on our Vercel project (key kept in env vars, guarded by an access code)
const BASE = 'https://generativelanguage.googleapis.com/v1beta';

export const AUTO_CHAIN = ['gemini-2.5-flash', 'gemini-2.0-flash'];

function filterModels(list) {
  return (list || [])
    .filter(m => (m.supportedGenerationMethods || []).includes('generateContent') && /gemini/i.test(m.name) && !/embedding|tts|image|live|audio|robotics/i.test(m.name))
    .map(m => ({ id: m.name.replace(/^models\//, ''), label: m.displayName || m.name.replace(/^models\//, ''), out: m.outputTokenLimit }))
    .sort((a, b) => b.id.localeCompare(a.id, 'en', { numeric: true }));
}

async function readError(r) {
  let msg = `HTTP ${r.status}`;
  try { const j = await r.json(); msg = `${r.status} ${j.error?.status || ''}: ${j.error?.message || j.message || ''}`; } catch {}
  return new Error(msg);
}

export async function listModels(conn) {
  if (conn.mode === 'school') {
    const r = await fetch('/api/models', { headers: { 'x-access-code': conn.code } });
    if (!r.ok) throw await readError(r);
    return filterModels((await r.json()).models);
  }
  const r = await fetch(`${BASE}/models?pageSize=200`, { headers: { 'x-goog-api-key': conn.keys[0] } });
  if (!r.ok) throw await readError(r);
  return filterModels((await r.json()).models);
}

/** Pick a sensible default from a scanned list: newest stable "flash" (not lite), else first. */
export function pickAuto(models) {
  const stable = models.filter(m => /^gemini-\d+(\.\d+)?-flash$/.test(m.id));
  if (stable.length) return stable[0].id;
  const flash = models.find(m => /flash/.test(m.id) && !/lite|preview|exp/.test(m.id));
  return (flash || models[0])?.id;
}

const RETRY_KEY = /429|RESOURCE_EXHAUSTED|quota|rate|API key|API_KEY|PERMISSION_DENIED|403|401/i;
const MODEL_MISSING = /404|NOT_FOUND|not found|is not supported|no longer available/i;
const TRANSIENT = /\b(500|502|503|504)\b|UNAVAILABLE|INTERNAL|DEADLINE_EXCEEDED|overloaded|high demand|try again later/i;
const BUSY_WAIT = [4000, 10000];
const shortMsg = m => m.length > 160 ? m.slice(0, 157) + '…' : m;
function sleep(ms, signal) {
  return new Promise((res, rej) => {
    const t = setTimeout(res, ms);
    signal?.addEventListener('abort', () => { clearTimeout(t); rej(Object.assign(new Error('aborted'), { name: 'AbortError' })); }, { once: true });
  });
}

/** Fallback order: the chosen model, then other stable flash models (newest first), then a built-in chain. */
export function fallbackChain(first, models = []) {
  const flash = models.map(m => m.id).filter(id => /^gemini-\d+(\.\d+)?-flash$/.test(id)).sort((a, b) => b.localeCompare(a, 'en', { numeric: true }));
  const lite = models.map(m => m.id).filter(id => /^gemini-\d+(\.\d+)?-flash-lite$/.test(id)).sort((a, b) => b.localeCompare(a, 'en', { numeric: true }));
  return [...new Set([first, ...flash, ...AUTO_CHAIN, ...lite.slice(0, 1)].filter(Boolean))].slice(0, 4);
}

async function streamOnce({ conn, key, model, body, onText, signal }) {
  const t0 = performance.now();
  const r = conn.mode === 'school'
    ? await fetch('/api/gemini', {
        method: 'POST', signal,
        headers: { 'Content-Type': 'application/json', 'x-access-code': conn.code },
        body: JSON.stringify({ model, body }),
      })
    : await fetch(`${BASE}/models/${encodeURIComponent(model)}:streamGenerateContent?alt=sse`, {
        method: 'POST', signal,
        headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
        body: JSON.stringify(body),
      });
  if (!r.ok) throw await readError(r);
  const reader = r.body.getReader();
  const dec = new TextDecoder();
  let buf = '', text = '', finish = '', first = 0, thoughts = 0;
  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    buf += dec.decode(value, { stream: true });
    let nl;
    while ((nl = buf.indexOf('\n')) >= 0) {
      const line = buf.slice(0, nl).trim(); buf = buf.slice(nl + 1);
      if (!line.startsWith('data:')) continue;
      const payload = line.slice(5).trim();
      if (!payload || payload === '[DONE]') continue;
      let j; try { j = JSON.parse(payload); } catch { continue; }
      if (j.error) throw new Error(`${j.error.code || ''} ${j.error.status || ''}: ${j.error.message}`);
      if (j.usageMetadata?.thoughtsTokenCount) thoughts = j.usageMetadata.thoughtsTokenCount;
      const c = j.candidates?.[0];
      const t = (c?.content?.parts || []).filter(p => !p.thought).map(p => p.text || '').join('');
      if (t) { first ||= performance.now(); text += t; onText?.(text); }
      if (c?.finishReason) finish = c.finishReason;
      if (j.promptFeedback?.blockReason) throw new Error('Nội dung bị chặn: ' + j.promptFeedback.blockReason);
    }
  }
  if (!text.trim()) throw new Error(`Gemini không trả về nội dung (finishReason: ${finish || 'không rõ'}).`);
  return { text, finishReason: finish, thoughts, waitSec: ((first || performance.now()) - t0) / 1000, totalSec: (performance.now() - t0) / 1000 };
}

/**
 * models: list of model ids to try in order (auto mode passes a chain).
 * Returns {text, finishReason, keyIndex, model}.
 */
// ---- AI của tổ trên dinhcaotritue.com (V17): POST /api/tools?a=ai, khoá Gemini nằm trên máy chủ ----
export const DCTT_MAX_IMAGES = 6;            // máy chủ nhận tối đa 6 tệp: ảnh + tối đa 1 PDF
export const DCTT_MAX_PDF = 11.5 * 1048576;   // PDF < ~12 MB

/** Thông tin AI của tổ: {ok, model, limit, used, remaining} | {ok:false, status} */
export async function dcttInfo() {
  try {
    const r = await fetch('/api/tools?a=ai', { credentials: 'same-origin' });
    const j = await r.json().catch(() => ({}));
    return r.ok && j.ok ? j : { ok: false, status: r.status, error: j.error };
  } catch { return { ok: false, status: 0 }; }
}

async function dcttGenerate({ parts, onText, signal }) {
  const images = parts.filter(p => p.inline_data).map(p => ({ mimeType: p.inline_data.mime_type, data: p.inline_data.data }));
  if (images.length > DCTT_MAX_IMAGES) throw new Error(`AI của tổ nhận tối đa ${DCTT_MAX_IMAGES} ảnh/tệp mỗi lần (đang gửi ${images.length}).`);
  const prompt = parts.filter(p => typeof p.text === 'string').map(p => p.text).join('\n\n');
  const r = await fetch('/api/tools?a=ai', {
    method: 'POST', credentials: 'same-origin', signal,
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ prompt, images, temperature: 0.1 }),
  });
  if (!r.ok) {
    const j = await r.json().catch(() => ({}));
    const why = r.status === 401 ? 'Chưa đăng nhập giáo viên V17 (hoặc phiên đã hết hạn) – đăng nhập lại ở trang chủ dinhcaotritue.com.'
      : r.status === 503 ? 'Tổ chưa đặt khoá AI – vào trang Công cụ → Khóa API Google Gemini của tổ.'
      : (j.error || '') + (j.detail ? ' – ' + j.detail : '');
    throw new Error(`AI của tổ ${r.status}: ${why}`);
  }
  const rd = r.body.getReader(), dec = new TextDecoder();
  let raw = '';
  for (;;) {
    const { value, done } = await rd.read();
    if (done) break;
    raw += dec.decode(value, { stream: true });
    const shown = raw.split('\u0000')[0];
    if (shown) onText?.(shown);
  }
  const [text, ...tail] = raw.split('\u0000');
  const err = tail.find(m => m.startsWith('ERROR'));
  if (err) throw new Error('AI của tổ báo lỗi: ' + err.replace(/^ERROR:?/, '') + (/SAFETY/.test(err) ? ' (nội dung bị chặn)' : ''));
  if (!text.trim()) throw new Error('AI của tổ không trả về nội dung.');
  return { text, finishReason: tail.some(m => m.startsWith('TRUNCATED')) ? 'MAX_TOKENS' : 'STOP', keyIndex: 0, model: 'AI của tổ' };
}

/** Chép lại tài liệu không cần suy luận sâu: đặt mức suy nghĩ thấp để có kết quả sớm. Mô hình lạ → để mặc định. */
export function quickThinking(model) {
  if (/^gemini-[3-9]/.test(model)) return { thinkingLevel: 'low' };
  if (/^gemini-2\.5-flash/.test(model)) return { thinkingBudget: 0 };
  return null;
}

/** quick = true: việc chép/định vị hình; bỏ trống khi giải đề để Gemini suy nghĩ đầy đủ. */
export async function generate({ conn, models, parts, maxOutputTokens, onText, onLog, signal, quick }) {
  if (conn.mode === 'dctt') return dcttGenerate({ parts, onText, signal });
  const body = {
    contents: [{ role: 'user', parts }],
    generationConfig: { temperature: 0.1, ...(maxOutputTokens ? { maxOutputTokens } : {}) },
  };
  const keys = conn.mode === 'school' ? [null] : conn.keys;
  const no = k => conn.keyNo?.[k] ?? k + 1;              // số thứ tự khoá đúng như người dùng nhập
  let lastErr;
  for (let mi = 0; mi < models.length; mi++) {
    const model = models[mi];
    let busyRetries = 0;
    let thinking = quick ? quickThinking(model) : null;
    for (let k = 0; k < keys.length; k++) {
      try {
        const res = await streamOnce({ conn, key: keys[k], model, onText, signal, body: thinking ? { ...body, generationConfig: { ...body.generationConfig, thinkingConfig: thinking } } : body });
        return { ...res, keyIndex: no(k) - 1, model };
      } catch (e) {
        if (e.name === 'AbortError') throw e;
        lastErr = e;
        if (thinking && /thinking/i.test(e.message)) { thinking = null; k--; continue; }      // mô hình không nhận mức suy nghĩ này → gọi lại như thường
        const who = conn.mode === 'school' ? 'Khoá chung' : `Khoá #${no(k)}`;
        onLog?.(`${who} · ${model}: ${shortMsg(e.message)}`);
        if (MODEL_MISSING.test(e.message)) break;                       // model gone → next model
        if (TRANSIENT.test(e.message)) {                                // Google overloaded → wait, retry, then next model
          if (busyRetries < BUSY_WAIT.length) {
            const w = BUSY_WAIT[busyRetries++];
            onLog?.(`→ ${model} đang quá tải, chờ ${w / 1000} giây rồi thử lại (${busyRetries}/${BUSY_WAIT.length})`);
            await sleep(w, signal); k--; continue;
          }
          break;
        }
        if (RETRY_KEY.test(e.message)) {
          if (k < keys.length - 1) { onLog?.(`→ Chuyển sang khoá dự phòng #${no(k + 1)}`); continue; }
          break;                                                        // all keys out of quota for this model → next model
        }
        throw e;                                                        // other errors: stop
      }
    }
    if (mi < models.length - 1) onLog?.(`→ Chuyển sang mô hình ${models[mi + 1]}`);
  }
  throw lastErr || new Error('Không gọi được Gemini.');
}

/** Ask Gemini to re-locate figures on one page image; returns [{id, box}] */
export async function relocate({ conn, model, pageDataUrl, figures, signal }) {
  const prompt = `Đây là ảnh MỘT trang tài liệu. Hãy xác định hộp bao chính xác của từng hình vẽ/biểu đồ/bảng biến thiên được mô tả dưới đây.
Trả về DUY NHẤT một mảng JSON dạng [{"id":1,"box_2d":[ymin,xmin,ymax,xmax]}], toạ độ là số nguyên thang 0..1000 trên toàn trang. Hộp phải bao trọn hình (cả nhãn, chú thích chữ trong hình) nhưng không lấn sang đoạn văn bản xung quanh.
Danh sách hình:
${figures.map(f => `- id ${f.id}: ${f.alt || 'hình'} (${f.box.every(v => !v) ? `chưa rõ vị trí, hãy tự tìm trên trang${f.hint ? `; nội dung: ${f.hint}` : ''}` : `vị trí gợi ý ${f.box.join(',')}`})`).join('\n')}`;
  const { text } = await generate({
    conn, models: [model], signal, quick: true,
    parts: [{ inline_data: { mime_type: 'image/jpeg', data: pageDataUrl.split(',')[1] } }, { text: prompt }],
  });
  const m = text.match(/\[[\s\S]*\]/);
  if (!m) return [];
  try {
    return JSON.parse(m[0]).filter(o => Array.isArray(o.box_2d) && o.box_2d.length === 4).map(o => ({ id: +o.id, box: o.box_2d.map(Number) }));
  } catch { return []; }
}
