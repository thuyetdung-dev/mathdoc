import temml from 'temml';
import { FIG_RE, parseBlocks } from './md.js';
import { buildDocx } from './docx.js';
import { groupHeader, styleHead, infoField } from './daude.js';
import { VERSION, VERSION_DATE, CHANGES } from './version.js';
import { pageGroups, groupPrompt, keepPages, runPool, PARALLEL } from './chunk.js';
import { listModels, generate, relocate, pickAuto, fallbackChain, dcttInfo, DCTT_MAX_IMAGES, DCTT_MAX_PDF } from './gemini.js';
import { initKeyCheck } from './keycheck-ui.js';
import { tablesToFigures } from './bbt.js';
import { stripSolutions, solvePrompt, parseSolution, composeEnd, composeInline, splitExamAnswer } from './solve.js';
import { openPdf, renderPdfPage, fileToDataUrl, imageFileToCanvas, canvasToJpeg, cropBox } from './pages.js';

const $ = s => document.querySelector(s);
const LS = {
  get(k, d = '') { try { return localStorage.getItem('mathdoc_' + k) ?? d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem('mathdoc_' + k, v); } catch {} },
  del(k) { try { localStorage.removeItem('mathdoc_' + k); } catch {} },
};

const PROMPT_PDF = `Bạn là chuyên gia số hoá đề thi, tài liệu Toán THPT Việt Nam. Hãy OCR toàn bộ tài liệu thành MỘT văn bản Markdown để xuất sang Word.

QUY TẮC BẮT BUỘC
1. Đọc lần lượt từng trang. Đầu mỗi trang ghi một dòng riêng: <!-- Trang N --> (N bắt đầu từ 1).
2. Chép NGUYÊN VĂN: tiêu đề, đoạn văn, số câu, phương án A. B. C. D., ý a) b) c) d). Không giải bài, không sửa đề, không thêm lời bình. Giữ đúng chính tả tiếng Việt.
3. Mỗi phương án/ý nằm trên một dòng riêng nếu trong đề chúng xuống dòng; nếu nhiều phương án trên cùng một dòng thì ngăn cách bằng ký tự TAB.
4. Mọi biểu thức toán (kể cả số đơn lẻ có dấu, toạ độ, vectơ, đơn vị kèm số mũ) viết bằng LaTeX: trong dòng dùng $...$, công thức đứng riêng dòng dùng $$...$$. Dùng \\dfrac cho phân số lớn, \\overrightarrow{AB} cho vectơ, \\widehat{ABC} cho góc, \\begin{cases}...\\end{cases} cho hệ, \\left[\\begin{array}{l}...\\end{array}\\right. cho tuyển. Không dùng \\( \\) hay \\[ \\].
5. Bảng số liệu, bảng tần số, bảng phân bố xác suất… viết bằng bảng Markdown có dấu |, giữ đủ hàng, cột, ô trống; nội dung xuống dòng trong ô dùng <br>. Không dùng HTML table. RIÊNG bảng biến thiên và bảng xét dấu (hàng x, f'(x) hoặc y', f(x) hoặc y, có mũi tên): TUYỆT ĐỐI KHÔNG chép thành bảng Markdown, phải đánh dấu là hình theo quy tắc 6 để cắt ảnh.
6. Hình vẽ, đồ thị, biểu đồ, bảng biến thiên, bảng xét dấu, sơ đồ: đặt trên MỘT DÒNG RIÊNG đúng vị trí của nó trong đề:
   [[HINH:trang,ymin,xmin,ymax,xmax|mô tả ngắn]]
   trong đó toạ độ là số nguyên thang 0..1000 tính trên TOÀN trang (góc trên-trái (0,0), góc dưới-phải (1000,1000)), thứ tự y trước x. Hộp phải bao trọn hình và nhãn trong hình, nhưng KHÔNG lấn sang dòng chữ của đề ở phía trên, dưới hay bên cạnh hình. Không đánh dấu logo, chữ ký, watermark, số trang, khung trang trí.
7. BỎ phần đầu trang/chân trang lặp lại ở mỗi trang (ví dụ "Mã đề 357 – Trang 1", "Trang 2/4", số trang, tên trường lặp lại ở đầu trang sau). Chỉ chép phần tiêu đề đề thi ở đầu trang 1.
8. Không dùng thẻ HTML (<div>, <b>, <center>…). In đậm bằng **...** cho những chữ in đậm trong đề (ví dụ **Câu 1.**, **PHẦN I.**).
9. OCR đủ mọi trang được yêu cầu, không bỏ trang, không viết "..." thay cho nội dung. Không bọc kết quả trong \`\`\`. Chỉ trả về Markdown.`;

const PROMPT_IMG_EXTRA = `Các ảnh được gửi theo thứ tự trang (ảnh thứ k là trang k). Toạ độ hình tính trên chính ảnh trang đó.`;

const state = {
  files: [], kind: null, pdfDoc: null, pageCanvases: new Map(),
  images: new Map(), markdown: '', busy: false, abort: null, t0: 0, models: [],
};

// ---------------- UI helpers ----------------
function log(msg, cls = '') {
  const el = document.createElement('div');
  el.className = 'log-line ' + cls;
  el.textContent = `[${new Date().toLocaleTimeString('vi-VN')}] ${msg}`;
  $('#log').prepend(el);
}
function toast(msg) {
  const t = $('#toast'); t.textContent = msg; t.classList.add('show');
  clearTimeout(toast._t); toast._t = setTimeout(() => t.classList.remove('show'), 2600);
}
function setBusy(b, label) {
  state.busy = b;
  $('#btnRun').disabled = b; $('#btnSolve').disabled = b; $('#btnStop').hidden = !b;
  $('#progress').hidden = !b;
  if (label) $('#progressLabel').textContent = label;
}
function keyMode() { return document.querySelector('input[name="keyMode"]:checked').value; }
function keys() {
  return [$('#key1').value, ...$('#keysBackup').value.split(/[\s,;]+/)].map(x => x.trim()).filter(Boolean);
}
/** Connection for gemini.js, or null (with a toast) when nothing has been entered. */
function connection() {
  if (keyMode() === 'dctt') return { mode: 'dctt' };
  if (keyMode() === 'school') {
    const code = $('#accessCode').value.trim();
    if (!code) { toast('Nhập mã truy cập của tổ.'); return null; }
    return { mode: 'school', code };
  }
  const ks = keys();
  if (!ks.length) { toast('Hãy dán khoá API Gemini, hoặc chọn “Khoá chung của tổ”.'); return null; }
  return { mode: 'personal', keys: ks };
}
/** Model ids to try: the chosen one, or an automatic chain. */
function modelChain() {
  const v = $('#modelSel').value;
  const first = v && v !== 'auto' ? v : (state.models.length ? pickAuto(state.models) : null);
  return fallbackChain(first, state.models);
}
function setKeyStatus(stateName, text) {
  const el = $('#keyStatus'); el.dataset.state = stateName; el.querySelector('.txt').textContent = text;
}
function download(blob, name) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = name;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}
const fmtSize = n => n < 1048576 ? `${(n / 1024).toFixed(0)} KB` : `${(n / 1048576).toFixed(1)} MB`;

// ---------------- settings ----------------
function initSettings() {
  const mem = { get: k => { try { return sessionStorage.getItem('mathdoc_' + k) || ''; } catch { return ''; } },
                set: (k, v) => { try { v ? sessionStorage.setItem('mathdoc_' + k, v) : sessionStorage.removeItem('mathdoc_' + k); } catch {} } };
  $('#remember').checked = LS.get('remember', '0') === '1';
  const src = $('#remember').checked ? LS.get : mem.get;
  $('#key1').value = src('key1'); $('#keysBackup').value = src('keysBackup');
  $('#accessCode').value = mem.get('code') || LS.get('code');
  const mode = LS.get('keyMode', 'personal');
  document.querySelector(`input[name="keyMode"][value="${mode}"]`).checked = true;
  $('#fontName').value = LS.get('font', 'Times New Roman');
  $('#fontSize').value = LS.get('fsize', '12');
  const savedModel = LS.get('model', 'auto');
  if (savedModel !== 'auto') $('#modelSel').insertAdjacentHTML('beforeend', `<option value="${savedModel}">${savedModel}</option>`);
  $('#modelSel').value = savedModel;

  const updateBackupCount = () => {
    const n = $('#keysBackup').value.split(/[\s,;]+/).filter(Boolean).length;
    $('#backupCount').textContent = n ? `(${n})` : '';
  };
  const save = () => {
    const remember = $('#remember').checked;
    LS.set('remember', remember ? '1' : '0');
    for (const k of ['key1', 'keysBackup']) {
      if (remember) { LS.set(k, $('#' + k).value); mem.set(k, ''); }
      else { LS.del(k); mem.set(k, $('#' + k).value); }
    }
    mem.set('code', $('#accessCode').value);
    LS.set('model', $('#modelSel').value);
    LS.set('font', $('#fontName').value); LS.set('fsize', $('#fontSize').value);
    updateBackupCount();
  };
  ['#key1', '#keysBackup', '#remember', '#accessCode', '#modelSel', '#fontName', '#fontSize'].forEach(sel => $(sel).addEventListener('change', save));
  $('#key1').addEventListener('input', () => setKeyStatus('idle', 'Chưa kiểm tra kết nối — bấm “Dò”'));
  updateBackupCount();

  const applyMode = () => {
    const m = keyMode();
    $('#personalBox').hidden = m !== 'personal';
    $('#schoolBox').hidden = m !== 'school';
    $('#dcttBox').hidden = m !== 'dctt';
    $('#modelWrap').hidden = m === 'dctt';
    $('#privacyNote').textContent = m === 'school'
      ? 'Tài liệu được gửi qua máy chủ Vercel của tổ rồi tới Google. Máy chủ không lưu tài liệu.'
      : m === 'dctt' ? 'Tài liệu được gửi qua máy chủ dinhcaotritue.com rồi tới Google bằng khoá của tổ. Máy chủ không lưu tài liệu.'
      : 'Khoá chỉ giữ trong phiên làm việc này (trừ khi bật “Ghi nhớ”) và được gửi thẳng tới Google; không đi qua máy chủ nào khác.';
    if (m === 'school' || m === 'dctt') $('#refImages').checked = false;
    LS.set('keyMode', m);
    state.models = []; resetModelList();
    if (m === 'dctt') refreshDctt();
    else setKeyStatus('idle', 'Chưa kiểm tra kết nối — bấm “Dò”');
  };
  document.querySelectorAll('input[name="keyMode"]').forEach(r => r.addEventListener('change', applyMode));
  applyMode();

  const toggle = (inp, btn, what) => () => {
    const show = inp.type === 'password';
    inp.type = show ? 'text' : 'password';
    btn.textContent = show ? 'Ẩn' : 'Hiện';
    btn.setAttribute('aria-label', `${show ? 'Ẩn' : 'Hiện'} ${what}`);
  };
  $('#showKey1').addEventListener('click', toggle($('#key1'), $('#showKey1'), 'khoá API'));
  $('#showCode').addEventListener('click', toggle($('#accessCode'), $('#showCode'), 'mã truy cập'));
  $('#clearKey1').addEventListener('click', () => {
    $('#key1').value = ''; $('#key1').type = 'password'; $('#showKey1').textContent = 'Hiện';
    save(); state.models = []; resetModelList();
    setKeyStatus('idle', 'Đã xoá khoá khỏi phiên này');
    toast('Đã xoá khoá Gemini khỏi phiên này');
  });
  $('#btnScan').addEventListener('click', scanModels);
  initKeyCheck({
    mode: keyMode, code: () => $('#accessCode').value.trim(), model: () => $('#modelSel').value,
    getKeys: keys, log, toast,
    setKeys: list => {
      $('#key1').value = list[0] || ''; $('#keysBackup').value = list.slice(1).join('\n');
      save(); setKeyStatus('ok', `${list.length} khoá dùng được · khoá chính ${list[0] ? list[0].slice(0, 6) + '…' + list[0].slice(-4) : '—'}`);
    },
  });
}

// ---------------- AI của tổ (khi app chạy trên dinhcaotritue.com) ----------------
const ON_DCTT = /(^|\.)dinhcaotritue\.com$/i.test(location.hostname);
async function refreshDctt() {
  setKeyStatus('busy', 'Đang kiểm tra AI của tổ…');
  const x = await dcttInfo();
  if (x.ok) setKeyStatus(x.remaining > 0 ? 'ok' : 'err', `AI của tổ · ${x.model} · còn ${x.remaining}/${x.limit} lượt hôm nay`);
  else setKeyStatus('err', x.status === 401 ? 'Chưa đăng nhập giáo viên V17' : x.status === 503 ? 'Tổ chưa đặt khoá AI (trang Công cụ)' : 'Không kết nối được AI của tổ');
  return x;
}
async function initDctt() {
  if (ON_DCTT) {
    $('#dcttHome').hidden = false;
    $('#linkDoi').href = 'https://mathdoc.vercel.app/doi-cong-thuc/';      // trang này chỉ có trên bản Vercel
    $('#schoolOpt').hidden = true;                                   // khoá chung kiểu Vercel không có ở đây
    $('#topNote').innerHTML = 'Công cụ của Đỉnh Cao Trí Tuệ.<br>Dùng AI của tổ hoặc khoá Gemini riêng.';
    if (keyMode() === 'school') { document.querySelector('input[name="keyMode"][value="personal"]').checked = true; document.querySelector('input[name="keyMode"][value="personal"]').dispatchEvent(new Event('change')); }
  }
  const x = await dcttInfo();
  if (!x.ok && x.status !== 503) { if (ON_DCTT) $('#dcttLogin').hidden = false; return; }
  $('#dcttOpt').hidden = false;
  $('#dcttHome').hidden = false;
  const saved = LS.get('keyMode', '');
  if (!saved || saved === 'dctt' || (saved === 'personal' && !keys().length)) {
    const r = document.querySelector('input[name="keyMode"][value="dctt"]');
    r.checked = true; r.dispatchEvent(new Event('change'));
  }
}

function resetModelList() {
  const keep = $('#modelSel').value;
  $('#modelSel').innerHTML = '<option value="auto">Tự động chọn mô hình</option>' +
    state.models.map(m => `<option value="${m.id}">${m.label}${m.label !== m.id ? ' · ' + m.id : ''}</option>`).join('');
  $('#modelSel').value = [...$('#modelSel').options].some(o => o.value === keep) ? keep : 'auto';
}

async function scanModels() {
  const conn = connection();
  if (!conn) return;
  if (conn.mode === 'dctt') return refreshDctt();
  setKeyStatus('busy', 'Đang kiểm tra…');
  $('#btnScan').disabled = true;
  try {
    state.models = await listModels(conn);
    resetModelList();
    const auto = pickAuto(state.models);
    setKeyStatus('ok', `Đã kết nối ${state.models.length} mô hình · tự động dùng ${auto || '—'}`);
    log(`Kết nối thành công (${conn.mode === 'school' ? 'khoá chung' : 'khoá cá nhân'}): ${state.models.length} mô hình.`, 'ok');
  } catch (e) {
    state.models = []; resetModelList();
    const msg = /401|UNAUTHENTICATED/.test(e.message) ? 'Mã truy cập không đúng'
      : /API key|API_KEY|400|403/.test(e.message) ? 'Khoá không hợp lệ hoặc chưa bật Gemini API'
      : /NOT_CONFIGURED|503/.test(e.message) ? 'Máy chủ chưa cấu hình khoá chung'
      : 'Không kết nối được';
    setKeyStatus('err', msg);
    log('Kiểm tra kết nối lỗi: ' + e.message, 'err');
  } finally { $('#btnScan').disabled = false; }
}

// ---------------- file input ----------------
function setFiles(list) {
  const arr = [...list].filter(f => /pdf$/i.test(f.type) || /\.pdf$/i.test(f.name) || /^image\//.test(f.type));
  if (!arr.length) return toast('Chỉ nhận PDF hoặc ảnh PNG/JPG/WebP.');
  const pdfs = arr.filter(f => /pdf/i.test(f.type) || /\.pdf$/i.test(f.name));
  if (pdfs.length) { state.files = [pdfs[0]]; state.kind = 'pdf'; if (pdfs.length > 1 || arr.length > 1) toast('Chỉ dùng 1 file PDF mỗi lần.'); }
  else { state.files = arr.slice(0, 30); state.kind = 'img'; if (arr.length > 30) toast('Tối đa 30 ảnh, đã lấy 30 ảnh đầu.'); }
  state.pdfDoc = null; state.pageCanvases.clear();
  const name = state.files[0].name.replace(/\.[^.]+$/, '');
  if (!$('#outName').dataset.touched) $('#outName').value = name;
  renderFileList();
}
function renderFileList() {
  const el = $('#fileList');
  if (!state.files.length) { el.innerHTML = ''; return; }
  el.innerHTML = state.files.map((f, i) => `<li><span class="ficon">${state.kind === 'pdf' ? 'PDF' : 'IMG'}</span><span class="fname">${i + 1}. ${f.name}</span><span class="fsize">${fmtSize(f.size)}</span></li>`).join('') +
    `<li class="fclear"><button type="button" id="btnClear" class="link">Xoá danh sách</button></li>`;
  $('#btnClear').onclick = () => { state.files = []; state.kind = null; renderFileList(); };
}
function initDrop() {
  const dz = $('#drop'), inp = $('#fileInput');
  dz.addEventListener('click', () => inp.click());
  dz.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); inp.click(); } });
  inp.addEventListener('change', () => { setFiles(inp.files); inp.value = ''; });
  ['dragenter', 'dragover'].forEach(ev => dz.addEventListener(ev, e => { e.preventDefault(); dz.classList.add('over'); }));
  ['dragleave', 'drop'].forEach(ev => dz.addEventListener(ev, e => { e.preventDefault(); dz.classList.remove('over'); }));
  dz.addEventListener('drop', e => setFiles(e.dataTransfer.files));
  window.addEventListener('paste', e => {
    if (e.target.closest('textarea, input')) return;
    const fs = [...(e.clipboardData?.files || [])];
    if (fs.length) { e.preventDefault(); setFiles(state.kind === 'img' ? [...state.files, ...fs] : fs); toast('Đã dán ảnh từ clipboard'); }
  });
  $('#outName').addEventListener('input', () => { $('#outName').dataset.touched = '1'; });
}

// ---------------- page canvases ----------------
async function getPageCanvas(n) {
  if (state.pageCanvases.has(n)) return state.pageCanvases.get(n);
  let c = null;
  if (state.kind === 'pdf') {
    if (!state.pdfDoc) state.pdfDoc = await openPdf(state.files[0]);
    if (n >= 1 && n <= state.pdfDoc.numPages) c = await renderPdfPage(state.pdfDoc, n, 2200);
  } else {
    const f = state.files[n - 1];
    if (f) c = await imageFileToCanvas(f);
  }
  state.pageCanvases.set(n, c);
  return c;
}

// ---------------- main pipeline ----------------
async function run() {
  if (!state.files.length) return toast('Chưa chọn file PDF hoặc ảnh.');
  const conn = connection();
  if (!conn) return;
  const chain = modelChain();
  let model = chain[0];
  const maxPages = Math.max(1, +$('#maxPages').value || 30);
  state.images.clear(); state.markdown = '';
  state.abort = new AbortController();
  state.t0 = performance.now();
  setBusy(true, 'Đang chuẩn bị dữ liệu…');
  $('#editor').value = ''; renderPreview(); updateStats();
  try {
    const common = [], pageParts = [];           // phần gửi chung + phần riêng từng trang
    let nPages;
    if (state.kind === 'pdf') {
      const f = state.files[0];
      if (f.size > 19 * 1048576) throw new Error(`File PDF ${fmtSize(f.size)} quá lớn (giới hạn khoảng 19 MB). Hãy tách nhỏ file.`);
      if (conn.mode === 'dctt' && f.size > DCTT_MAX_PDF) throw new Error(`File PDF ${fmtSize(f.size)} vượt giới hạn ~12 MB của AI của tổ. Hãy tách nhỏ file hoặc dùng khoá cá nhân.`);
      state.pdfDoc = await openPdf(f);
      nPages = Math.min(state.pdfDoc.numPages, maxPages);
      common.push({ inline_data: { mime_type: 'application/pdf', data: (await fileToDataUrl(f)).split(',')[1] } });
      if ($('#refImages').checked && conn.mode !== 'dctt') {   // AI của tổ chỉ nhận tối đa 6 tệp
        setBusy(true, 'Đang tạo ảnh tham chiếu các trang…');
        const lim = Math.min(nPages, 20);
        for (let p = 1; p <= lim; p++) {
          const c = await getPageCanvas(p);
          pageParts[p] = [{ text: `Ảnh tham chiếu trang ${p} (dùng để xác định toạ độ hình):` },
            { inline_data: { mime_type: 'image/jpeg', data: canvasToJpeg(c, 1200, 0.8).split(',')[1] } }];
        }
      }
      log(`PDF ${state.pdfDoc.numPages} trang, OCR ${nPages} trang đầu.`);
    } else {
      nPages = Math.min(state.files.length, maxPages);
      if (conn.mode === 'dctt' && nPages > DCTT_MAX_IMAGES) {
        log(`AI của tổ nhận tối đa ${DCTT_MAX_IMAGES} ảnh mỗi lần – chỉ chuyển ${DCTT_MAX_IMAGES} ảnh đầu. Ghép ảnh thành PDF để chuyển cả đề.`, 'warn');
        nPages = DCTT_MAX_IMAGES;
      }
      for (let p = 1; p <= nPages; p++) {
        const c = await getPageCanvas(p);
        pageParts[p] = [{ text: `Trang ${p}:` }, { inline_data: { mime_type: 'image/jpeg', data: canvasToJpeg(c, 2000, 0.9).split(',')[1] } }];
      }
      log(`${nPages} ảnh trang.`);
    }
    const extra = $('#customPrompt').value.trim();
    const partsFor = (a, b) => {
      const parts = [...common];
      for (let p = a; p <= b; p++) if (pageParts[p]) parts.push(...pageParts[p]);
      parts.push({ text: [PROMPT_PDF, state.kind === 'img' ? PROMPT_IMG_EXTRA : '', groupPrompt(a, b, nPages), extra ? `YÊU CẦU BỔ SUNG CỦA GIÁO VIÊN:\n${extra}` : ''].filter(Boolean).join('\n\n') });
      const approx = parts.reduce((n, x) => n + (x.text?.length || x.inline_data.data.length) + 60, 0);
      if (approx > 19.5 * 1048576) throw new Error('Dữ liệu gửi đi vượt ~20 MB. Hãy giảm số trang hoặc bỏ chọn “Gửi kèm ảnh tham chiếu”.');
      if (conn.mode === 'school' && approx > 4.2 * 1048576) throw new Error(`Dữ liệu ${fmtSize(approx)} vượt giới hạn ~4 MB của khoá chung. Hãy giảm số trang, bỏ “Gửi kèm ảnh tham chiếu”, hoặc dùng khoá cá nhân.`);
      return parts;
    };
    // đọc song song chỉ dùng với khoá cá nhân: khoá chung và AI của tổ tính lượt theo ngày cho cả tổ
    const groups = conn.mode === 'personal' && $('#fastRead').checked ? pageGroups(nPages) : [[1, nPages]];
    const many = groups.length > 1;
    if (many) log(`Đọc song song ${groups.length} nhóm trang: ${groups.map(g => g.join('–')).join(', ')}.`);

    setBusy(true, `Gemini (${model}) đang đọc tài liệu…`);
    const live = groups.map(() => ''), done = groups.map(() => false);
    let lastPaint = 0;
    const readGroup = async ([a, b], gi, keyShift = gi) => {
      // mỗi nhóm bắt đầu bằng một khoá khác nhau để đỡ dồn lượt vào một khoá
      const nk = conn.keys?.length || 1, shift = keyShift % nk;
      const c = conn.keys ? { ...conn, keys: [...conn.keys.slice(shift), ...conn.keys.slice(0, shift)], keyNo: conn.keys.map((_, i) => (i + shift) % nk + 1) } : conn;
      const tag = many ? `[trang ${a}–${b}] ` : '';
      const res = await generate({
        conn: c, models: chain, parts: partsFor(a, b), signal: state.abort.signal, quick: true,
        onLog: msg => { log(tag + msg, 'warn'); if (msg.startsWith('→')) $('#progressLabel').textContent = tag + msg.slice(2); },
        onText: t => {
          live[gi] = t;
          const now = performance.now();
          if (now - lastPaint > 250) {
            lastPaint = now;
            $('#editor').value = live.filter(Boolean).join('\n\n'); $('#editor').scrollTop = $('#editor').scrollHeight;
            $('#progressLabel').textContent = `Đang nhận kết quả… ${live.reduce((n, x) => n + x.length, 0).toLocaleString('vi-VN')} ký tự` + (many ? ` · xong ${done.filter(Boolean).length}/${groups.length} nhóm` : '');
          }
        },
      });
      done[gi] = true;
      const text = res.text.replace(/^```(?:markdown|md)?\s*\n?/i, '').replace(/\n?```\s*$/i, '');
      log(`${tag}Gemini (${res.model}) trả về ${text.length.toLocaleString('vi-VN')} ký tự (${conn.mode === 'school' ? 'khoá chung' : conn.mode === 'dctt' ? 'AI của tổ' : 'khoá #' + (res.keyIndex + 1)}, finishReason ${res.finishReason || '—'}).` + (res.totalSec ? ` Chờ ${res.waitSec.toFixed(0)} giây, viết ${(res.totalSec - res.waitSec).toFixed(0)} giây${res.thoughts ? `, suy nghĩ ${res.thoughts.toLocaleString('vi-VN')} token` : ''}.` : ''), 'ok');
      if (res.finishReason === 'MAX_TOKENS') log(tag + 'Kết quả bị cắt do vượt giới hạn độ dài. Hãy giảm số trang mỗi lần.', 'err');
      if (!many) return { text, model: res.model };
      const kept = keepPages(text, a, b);
      if (kept.missing.length) log(`${tag}Không thấy trang ${kept.missing.join(', ')} trong kết quả – hãy kiểm tra lại.`, 'warn');
      live[gi] = kept.md;
      return { text: kept.md, model: res.model };
    };
    // đồng hồ chờ: cho biết app vẫn đang chạy khi Gemini chưa trả chữ nào
    const tRead = performance.now();
    const clock = setInterval(() => { if (!live.some(Boolean)) $('#progressLabel').textContent = `Đang chờ Gemini trả lời… ${((performance.now() - tRead) / 1000).toFixed(0)} giây`; }, 1000);
    let results;
    try { results = await runPool(groups, PARALLEL, readGroup); } finally { clearInterval(clock); }
    for (const [gi, r] of results.entries()) {
      if (r.ok) continue;
      if (r.error.name === 'AbortError' || !many) throw r.error;
      const [a, b] = groups[gi];
      log(`[trang ${a}–${b}] Lỗi: ${r.error.message} – đọc lại nhóm này.`, 'warn');
      try { results[gi] = { ok: true, value: await readGroup(groups[gi], gi, gi + 1) }; }
      catch (e) { if (e.name === 'AbortError') throw e; results[gi] = { ok: false, error: e }; }
    }
    if (results.every(r => !r.ok)) throw results[0].error;
    for (const [gi, r] of results.entries()) if (!r.ok) log(`CHƯA ĐỌC ĐƯỢC trang ${groups[gi].join('–')}: ${r.error.message}. Hãy chuyển lại hoặc bổ sung phần này.`, 'err');
    model = results.find(r => r.ok).value.model;
    let md = results.map((r, gi) => r.ok ? r.value.text : `<!-- Trang ${groups[gi][0]} -->\n**[CHƯA ĐỌC ĐƯỢC TRANG ${groups[gi].join('–')}]**`).join('\n\n');

    // chân trang/đầu trang lặp lại ("Mã đề 357 – Trang 1", "Trang 2/4") lọt vào nội dung → bỏ
    md = md.split('\n').filter(l => !/^\s*[*_]*\s*(?:Mã đề\s*:?\s*\w+\s*[-–—|]\s*)?Trang\s*\d+(?:\s*\/\s*\d+)?\s*[*_]*\s*$/i.test(l)).join('\n');
    md = await processFigures(md, conn, model);
    state.markdown = md;
    $('#editor').value = md;
    renderPreview(); updateStats();
    const secs = ((performance.now() - state.t0) / 1000).toFixed(0);
    log(`Hoàn tất sau ${secs} giây.`, 'ok');
    toast('Xong! Kiểm tra lại rồi bấm “Xuất Word”.');
  } catch (e) {
    if (e.name === 'AbortError') log('Đã dừng theo yêu cầu.', 'warn');
    else { log('Lỗi: ' + e.message, 'err'); toast('Có lỗi – xem nhật ký bên dưới.'); }
  } finally { setBusy(false); }
}

async function processFigures(md, conn, model) {
  const cropOn = $('#cropFigures').checked;
  // bảng biến thiên/xét dấu mà Gemini lỡ chép thành bảng chữ → chuyển thành hình để cắt ảnh
  let fallbacks = [];
  if (cropOn) {
    const r = tablesToFigures(md);
    if (r.fallbacks.length) log(`Phát hiện ${r.fallbacks.length} bảng biến thiên/xét dấu dạng chữ – sẽ cắt ảnh từ trang gốc.`);
    md = r.md; fallbacks = r.fallbacks;
  }
  const figs = [];
  md.replace(FIG_RE, (all, p, a, b, c, d, alt) => { figs.push({ all, page: +p, box: [+a, +b, +c, +d], alt: (alt || '').trim() }); return all; });
  if (!figs.length) return md;
  if (!cropOn) {
    return md.replace(FIG_RE, (all, p, a, b, c, d, alt) => `*[Hình: ${(alt || 'hình vẽ').trim()}]*`);
  }
  figs.forEach((f, i) => { f.id = i + 1; });
  const unknown = f => f.box.every(v => !v);
  for (const f of figs) if (unknown(f)) { const fb = fallbacks.shift(); if (fb) { f.fallback = fb.text; f.hint = fb.hint; } }
  // normalise if the model used 0..100 scale
  for (const f of figs) if (!unknown(f) && f.box.every(v => v <= 100)) f.box = f.box.map(v => v * 10);
  const byPage = new Map();
  figs.forEach(f => { if (!byPage.has(f.page)) byPage.set(f.page, []); byPage.get(f.page).push(f); });
  let k = 0;
  for (const [page, list] of byPage) {
    k++;
    setBusy(true, `Đang cắt hình trang ${page} (${k}/${byPage.size})…`);
    const c = await getPageCanvas(page);
    if (!c) { log(`Không có trang ${page} để cắt hình.`, 'warn'); continue; }
    if ($('#relocate').checked || list.some(unknown)) {
      try {
        const fixed = await relocate({ conn, model, pageDataUrl: canvasToJpeg(c, 1600, 0.85), figures: list.map(f => ({ id: f.id, alt: f.alt, box: f.box, hint: f.hint })), signal: state.abort.signal });
        for (const r of fixed) { const f = list.find(x => x.id === r.id); if (f && !r.box.every(v => !v)) f.box = r.box; }
        if (fixed.length) log(`Định vị lại ${fixed.length} hình ở trang ${page}.`);
      } catch (e) { if (e.name === 'AbortError') throw e; log(`Định vị lại trang ${page} lỗi, dùng toạ độ ban đầu: ${e.message}`, 'warn'); }
    }
    for (const f of list) {
      if (unknown(f)) { log(`Không tìm được vị trí ${f.alt} (trang ${page}) – giữ dạng bảng chữ.`, 'warn'); continue; }
      const img = cropBox(c, f.box);
      if (img) state.images.set(f.id, { ...img, alt: f.alt, page });
      else log(`Hình #${f.id} (trang ${page}) cắt ra vùng trống – ${f.fallback ? 'giữ dạng bảng chữ' : 'giữ chỗ trống để bạn chèn tay'}.`, 'warn');
    }
  }
  let i = 0;
  return md.replace(FIG_RE, (all, p, a, b, c, d, alt) => {
    const f = figs[i++];
    if (f.fallback && !state.images.has(f.id)) return f.fallback;
    return `![${(alt || 'Hình').trim().replace(/[\[\]]/g, '')}](img:${f.id})`;
  });
}

// ---------------- giải đề ----------------
/** File gốc gửi kèm để AI xem hình (PDF nguyên file, hoặc ảnh các trang). */
async function sourcePartsForSolve(conn) {
  if (!state.files.length || !$('#solveSendFile').checked) return [];
  const parts = [];
  if (state.kind === 'pdf') {
    const f = state.files[0];
    const limit = conn.mode === 'school' ? 3 * 1048576 : conn.mode === 'dctt' ? DCTT_MAX_PDF * 1.37 : 18 * 1048576;
    if (f.size * 1.37 > limit) { log(`File gốc ${fmtSize(f.size)} quá lớn để gửi kèm khi giải – chỉ gửi nội dung chữ.`, 'warn'); return []; }
    parts.push({ text: 'File đề gốc (để xem hình vẽ, bảng biến thiên):' });
    parts.push({ inline_data: { mime_type: 'application/pdf', data: (await fileToDataUrl(f)).split(',')[1] } });
  } else {
    const n = Math.min(state.files.length, conn.mode === 'dctt' ? DCTT_MAX_IMAGES : 20);
    let total = 0;
    for (let p = 1; p <= n; p++) {
      const data = canvasToJpeg(await getPageCanvas(p), 1600, 0.85).split(',')[1];
      total += data.length;
      if (conn.mode === 'school' && total > 3 * 1048576) { log('Ảnh đề quá lớn để gửi kèm qua khoá chung – chỉ gửi nội dung chữ.', 'warn'); return []; }
      parts.push({ text: `Ảnh trang ${p} của đề:` });
      parts.push({ inline_data: { mime_type: 'image/jpeg', data } });
    }
  }
  return parts;
}

async function solveExam() {
  const exam = stripSolutions($('#editor').value).trim();
  if (!exam) return toast('Chưa có đề trong khung Markdown – hãy chuyển đổi đề hoặc dán đề vào trước.');
  const conn = connection();
  if (!conn) return;
  const layout = $('#solveLayout').value;
  const keyOnly = layout === 'key';
  state.abort = new AbortController();
  const t0 = performance.now();
  setBusy(true, 'Đang chuẩn bị gửi đề cho AI giải…');
  try {
    const parts = await sourcePartsForSolve(conn);
    parts.push({ text: solvePrompt({ detail: $('#solveDetail').value, keyOnly }) + '\n\nĐỀ BÀI (Markdown):\n' + exam.replace(/!\[([^\]]*)\]\(img:\d+\)/g, '[Hình: $1]') });
    const extra = $('#customPrompt').value.trim();
    if (extra) parts.push({ text: 'YÊU CẦU BỔ SUNG CỦA GIÁO VIÊN:\n' + extra });
    let lastPaint = 0;
    const res = await generate({
      conn, models: modelChain(), parts, signal: state.abort.signal,
      onLog: msg => { log(msg, 'warn'); if (msg.startsWith('→')) $('#progressLabel').textContent = msg.slice(2); },
      onText: t => {
        const now = performance.now();
        if (now - lastPaint > 300) { lastPaint = now; const n = (t.match(/@@CAU/g) || []).length; $('#progressLabel').textContent = `AI đang giải… đã xong ${n} câu`; }
      },
    });
    const sols = parseSolution(res.text);
    log(`Gemini (${res.model}) giải xong ${sols.length} câu (finishReason ${res.finishReason || '—'}).`, 'ok');
    if (res.finishReason === 'MAX_TOKENS') log('Lời giải bị cắt do quá dài – thử chọn “Ngắn gọn” hoặc giải bớt số trang.', 'err');
    let md;
    if (!sols.length) {
      log('AI không trả về đúng định dạng – chèn nguyên văn lời giải ở cuối đề.', 'warn');
      md = exam + '\n\n<!-- LOI GIAI: BAT DAU -->\n**LỜI GIẢI**\n\n' + res.text.trim() + '\n';
    } else if (layout === 'inline') {
      const r = composeInline(exam, sols);
      md = r.md;
      if (r.unmatched) log(`${r.unmatched} câu không khớp được vị trí trong đề – đã đưa xuống cuối đề.`, 'warn');
    } else {
      md = composeEnd(exam, sols, { keyOnly });
    }
    $('#editor').value = md;
    renderPreview(); updateStats();
    log(`Hoàn tất giải đề sau ${((performance.now() - t0) / 1000).toFixed(0)} giây.`, 'ok');
    toast('Đã giải xong – kiểm tra lại lời giải rồi bấm “Xuất Word”.');
  } catch (e) {
    if (e.name === 'AbortError') log('Đã dừng theo yêu cầu.', 'warn');
    else { log('Giải đề lỗi: ' + e.message, 'err'); toast('Có lỗi – xem nhật ký bên dưới.'); }
  } finally { setBusy(false); }
}

// ---------------- preview ----------------
function mathHtml(tex, display) {
  try { return temml.renderToString(tex, { displayMode: display, throwOnError: true }); }
  catch { return `<span class="math-err" title="Công thức lỗi">$${escapeHtml(tex)}$</span>`; }
}
const escapeHtml = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
function inlineHtml(tokens) {
  return tokens.map(t => {
    if (t.t === 'math') return mathHtml(t.tex, false);
    let h = escapeHtml(t.s).replace(/\t/g, '<span class="tab"></span>');
    if (t.b) h = `<strong>${h}</strong>`;
    if (t.i) h = `<em>${h}</em>`;
    return h;
  }).join('');
}
function headerHtml(h) {
  const line = x => x.kind === 'box' ? `<div class="hd-box">${inlineHtml(x.inl)}</div>` : `<div>${inlineHtml(styleHead(x.inl))}</div>`;
  const info = h.info.map(inl => { const f = infoField(inl); return `<div class="hd-info">${inlineHtml(f.label)}${f.dots ? '<i></i>' : ''}</div>`; }).join('');
  return `<div class="hd"><div>${h.left.map(line).join('')}</div><div>${h.right.map(line).join('')}<div class="hd-rule"></div></div></div>` +
    (info || h.code ? `<div class="hd hd2"><div>${info}</div><div>${h.code ? `<div class="hd-box">${inlineHtml(h.code)}</div>` : ''}</div></div>` : '');
}
function renderPreview() {
  const md = $('#editor').value;
  const out = [];
  const blocks = parseBlocks(md);
  for (const b of $('#examHeader').checked ? groupHeader(blocks) : blocks) {
    if (b.type === 'dethi') out.push(headerHtml(b));
    else if (b.type === 'page') out.push(`<div class="page-mark">Trang ${b.n}</div>`);
    else if (b.type === 'heading') out.push(`<h${Math.min(b.level + 1, 4)}>${inlineHtml(b.inl)}</h${Math.min(b.level + 1, 4)}>`);
    else if (b.type === 'para') out.push(`<p${b.align ? ' style="text-align:center"' : ''}>${inlineHtml(b.inl)}</p>`);
    else if (b.type === 'math') out.push(`<div class="dmath">${mathHtml(b.tex, true)}</div>`);
    else if (b.type === 'hr') out.push('<hr>');
    else if (b.type === 'image') {
      const img = state.images.get(b.id);
      out.push(img ? `<figure><img src="${img.dataUrl}" alt="${escapeHtml(b.alt)}"><figcaption>Hình ${b.id}: ${escapeHtml(b.alt)}</figcaption></figure>`
        : `<div class="img-missing">Hình ${b.id}: ${escapeHtml(b.alt)} – chưa có ảnh</div>`);
    } else if (b.type === 'table') {
      out.push('<div class="tbl-wrap"><table>' + b.rows.map(r => '<tr>' + r.map(c => `<td>${c.map(inlineHtml).join('<br>')}</td>`).join('') + '</tr>').join('') + '</table></div>');
    }
  }
  $('#preview').innerHTML = out.join('') || '<div class="empty">Kết quả nhận dạng (chữ, công thức, bảng và hình đã cắt) sẽ hiện ở đây.</div>';
  renderGallery();
}
function renderGallery() {
  const g = $('#gallery');
  if (!state.images.size) { g.innerHTML = ''; g.hidden = true; return; }
  g.hidden = false;
  g.innerHTML = '<div class="gal-title">Hình đã cắt</div><div class="gal-grid">' + [...state.images.entries()].map(([id, im]) =>
    `<div class="gal-item"><img src="${im.dataUrl}" alt=""><div class="gal-meta">#${id} · trang ${im.page}</div><button class="link" data-dl="${id}">Tải PNG</button></div>`).join('') + '</div>';
  g.querySelectorAll('[data-dl]').forEach(b => b.onclick = async () => {
    const im = state.images.get(+b.dataset.dl); const blob = await (await fetch(im.dataUrl)).blob();
    download(blob, `hinh-${b.dataset.dl}.png`);
  });
}
function updateStats() {
  const md = $('#editor').value;
  const pages = (md.match(/<!--\s*Trang\s+\d+\s*-->/gi) || []).length;
  let formulas = 0;
  for (const b of parseBlocks(md)) {
    if (b.type === 'math') formulas++;
    const inl = b.inl || (b.rows ? b.rows.flat(2) : []);
    if (b.inl) formulas += b.inl.filter(t => t.t === 'math').length;
    if (b.rows) b.rows.forEach(r => r.forEach(c => c.forEach(x => formulas += x.filter(t => t.t === 'math').length)));
  }
  $('#stPages').textContent = pages; $('#stMath').textContent = formulas;
  $('#stImg').textContent = state.images.size; $('#stChars').textContent = md.length.toLocaleString('vi-VN');
}

// ---------------- export ----------------
async function exportWord() {
  const md = $('#editor').value;
  if (!md.trim()) return toast('Chưa có nội dung để xuất.');
  const base = $('#outName').value.trim() || 'tai-lieu';
  const opts = { fontName: $('#fontName').value, fontSize: +$('#fontSize').value || 12, pageBreaks: $('#pageBreaks').checked, examHeader: $('#examHeader').checked, mathFormat: $('#mathFormat').value };
  // có lời giải và đang bật "tách riêng" → 2 file: đề sạch + đáp án
  const { exam, answer } = splitExamAnswer(md);
  const files = answer && $('#splitAnswer').checked
    ? [{ md: exam, name: base + '.docx', label: 'Đề' }, { md: answer, name: base + '-dap-an.docx', label: 'Đáp án' }]
    : [{ md, name: base + '.docx', label: '' }];
  try {
    let errors = [];
    for (const [i, f] of files.entries()) {
      const { blob, stats } = await buildDocx(f.md, state.images, opts);
      if (i) await new Promise(r => setTimeout(r, 600));          // trình duyệt dễ chặn 2 lượt tải liền nhau
      download(blob, f.name);
      log(`Đã xuất Word${f.label ? ' (' + f.label + ')' : ''} – ${f.name}: ${stats.formulas} công thức, ${stats.images} hình, ${stats.tables} bảng.`, 'ok');
      errors = errors.concat(stats.mathErrors);
      if (stats.asEquation.length) log(`${stats.asEquation.length} công thức chưa đổi được sang MathType nên để dạng Equation: ${stats.asEquation.slice(0, 5).map(t => '$' + t + '$').join('  ')}`, 'warn');
    }
    if (errors.length) {
      log(`${errors.length} công thức lỗi cú pháp được giữ nguyên dạng chữ đỏ: ${errors.slice(0, 5).map(t => '$' + t + '$').join('  ')}`, 'warn');
      toast(`Đã xuất – có ${errors.length} công thức cần sửa tay (chữ đỏ)`);
    } else toast(files.length > 1 ? 'Đã tải 2 file: đề và đáp án' : 'Đã tải file Word');
  } catch (e) { log('Xuất Word lỗi: ' + e.message, 'err'); }
}

// ---------------- view tabs ----------------
function setView(v) {
  document.body.dataset.view = v;
  document.querySelectorAll('.seg button').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === v));
  LS.set('view', v);
}

function initVersion() {
  const preview = /-git-/.test(location.hostname);           // địa chỉ xem thử của Vercel
  $('#ver').textContent = `v${VERSION}${preview ? ' · xem thử' : ''}`;
  $('#verList').innerHTML = CHANGES.map(([v, d, t]) => `<li><b>v${v}</b> (${d}): ${escapeHtml(t)}</li>`).join('');
  $('#ver').addEventListener('click', () => $('#verDlg').showModal());
  log(`MathDoc phiên bản ${VERSION} (${VERSION_DATE})${preview ? ' – bản xem thử' : ''}.`);
}

function init() {
  initVersion();
  initSettings(); initDrop(); initDctt();
  $('#btnRun').addEventListener('click', run);
  $('#btnStop').addEventListener('click', () => state.abort?.abort());
  $('#btnWord').addEventListener('click', exportWord);
  $('#btnSolve').addEventListener('click', solveExam);
  $('#splitAnswer').checked = LS.get('splitAnswer', '1') === '1';
  $('#splitAnswer').addEventListener('change', () => LS.set('splitAnswer', $('#splitAnswer').checked ? '1' : '0'));
  $('#fastRead').checked = LS.get('fastRead', '1') === '1';
  $('#examHeader').checked = LS.get('examHeader', '1') !== '0';
  $('#examHeader').addEventListener('change', () => { LS.set('examHeader', $('#examHeader').checked ? '1' : '0'); renderPreview(); });
  $('#fastRead').addEventListener('change', () => LS.set('fastRead', $('#fastRead').checked ? '1' : '0'));
  for (const id of ['mathFormat', 'solveLayout', 'solveDetail']) { $('#' + id).value = LS.get(id, $('#' + id).value); $('#' + id).addEventListener('change', () => LS.set(id, $('#' + id).value)); }
  $('#btnMd').addEventListener('click', () => download(new Blob([$('#editor').value], { type: 'text/markdown' }), ($('#outName').value.trim() || 'tai-lieu') + '.md'));
  $('#btnCopy').addEventListener('click', async () => { try { await navigator.clipboard.writeText($('#editor').value); toast('Đã sao chép Markdown'); } catch { toast('Trình duyệt chặn sao chép'); } });
  let t;
  $('#editor').addEventListener('input', () => { clearTimeout(t); t = setTimeout(() => { renderPreview(); updateStats(); }, 300); });
  document.querySelectorAll('.seg button').forEach(b => b.addEventListener('click', () => setView(b.dataset.v)));
  setView(LS.get('view', 'split'));
  $('#btnDemo').addEventListener('click', () => {
    $('#editor').value = DEMO; renderPreview(); updateStats(); toast('Đã nạp nội dung mẫu – thử bấm “Xuất Word”');
  });
  renderPreview();
}

const DEMO = `<!-- Trang 1 -->
# ĐỀ MẪU – KIỂM TRA TOÁN 12
**PHẦN I. Câu trắc nghiệm nhiều phương án lựa chọn.**
**Câu 1.** Tiệm cận ngang của đồ thị hàm số $y=\\dfrac{2x+1}{x-1}$ là
A. $y=2$.	B. $y=1$.	C. $x=1$.	D. $y=-1$.
**Câu 2.** Giá trị của tích phân $\\displaystyle\\int_0^1 (3x^2+2x)\\,dx$ bằng
A. $1$.	B. $2$.	C. $3$.	D. $4$.
**PHẦN II. Câu trắc nghiệm đúng sai.**
**Câu 3.** Cho hàm số $f(x)=x^3-3x^2+2$.
a) $f'(x)=3x^2-6x$.
b) Hàm số nghịch biến trên khoảng $(0;2)$.
**Câu 4.** Bảng xét dấu:
| $x$ | $-\\infty$ | $0$ | $2$ | $+\\infty$ |
|---|---|---|---|---|
| $f'(x)$ | $+$ | $0$ | $-$ | $0$ |
**Câu 5.** Giải hệ phương trình
$$\\begin{cases} x+y=3\\\\ x-y=1 \\end{cases}$$
`;

init();
