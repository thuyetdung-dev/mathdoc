# MathDoc – Chuyển đề Toán PDF/ảnh sang Word

Ứng dụng một trang (chạy hoàn toàn trên trình duyệt):
Gemini đọc PDF/ảnh → Markdown + LaTeX → xem trước, sửa → xuất .docx có công thức Word Equation (OMML) và hình vẽ đã cắt.

## Dùng ngay
Mở `dist/index.html` bằng Chrome/Edge (bấm đúp là được), dán Gemini API key, kéo thả file.

## Đưa lên web (Vercel/Netlify)
- Netlify: vào app.netlify.com/drop, kéo thư mục `dist` vào là có link.
- Vercel: tạo repo GitHub chứa thư mục `dist` (đổi tên thành `public` hoặc đặt Output Directory = `dist`), Import vào Vercel.

## Sửa mã nguồn
```
npm install
node build.mjs      # tạo lại dist/index.html
```
- `src/main.js`   giao diện, quy trình, câu lệnh (prompt) gửi Gemini
- `src/gemini.js` gọi API Gemini (stream, đổi key khi hết lượt)
- `src/pages.js`  đọc PDF (pdf.js), cắt hình
- `src/md.js`     phân tích Markdown
- `src/solve.js`  giải đề: câu lệnh gửi Gemini, bảng đáp án, ghép lời giải vào đề
- `src/docx.js`   dựng file Word: LaTeX → MathML (temml) → OMML (mathml2omml)

## Khoá chung của tổ (tuỳ chọn)
Trong Vercel → Project mathdoc → Settings → Environment Variables, thêm:
- `GEMINI_API_KEY`: khoá Gemini của tổ (nhiều khoá thì ngăn cách bằng dấu phẩy, tự đổi khi hết lượt)
- `MATHDOC_ACCESS_CODE`: mã truy cập phát cho giáo viên trong tổ
Sau đó Redeploy. Thiếu một trong hai biến thì chế độ khoá chung tự khoá lại.
Giới hạn của Vercel: mỗi lần gửi tối đa ~4,5 MB.

## Tự dò khoá dùng được
Nút “🔍 Tự dò khoá dùng được”: dán nhiều khoá, app gọi thử từng khoá (đúng/sai, đã bật Gemini API chưa, còn lượt trong ngày/phút không), rồi “Dùng các khoá tốt” để đặt khoá nhanh nhất làm khoá chính, các khoá còn lại làm dự phòng.
Ở chế độ khoá chung, máy chủ kiểm tra các khoá trong GEMINI_API_KEY và chỉ trả về khoá đã che bớt (`/api/keycheck`).

## Giải đề
Mục “4. Giải đề (AI)”: sau khi chuyển đổi (hoặc dán đề vào khung Markdown), bấm “Giải đề”.
- Cách trình bày: đáp án + lời giải cuối đề / lời giải ngay sau mỗi câu / chỉ bảng đáp án.
- Bảng đáp án tự dựng theo cấu trúc đề: Phần I (A–D), Phần II (Đ/S từng ý), Phần III (số).
- Giải lại sẽ thay lời giải cũ. Lời giải do AI tạo, cần kiểm tra trước khi dùng; mô hình “Pro” giải chính xác hơn.

## Kiểu công thức khi xuất Word
Mục “3. Định dạng Word” → “Kiểu công thức”: Equation (mặc định), MathType, hoặc LaTeX `$…$`.
- MathType: tạo thẳng đối tượng MathType trên trình duyệt, không cần máy chủ (`src/mathtype.js`, `src/congthuc/`). Công thức nào chưa hỗ trợ sẽ để dạng Equation và báo trong nhật ký.
- Trang `/doi-cong-thuc/`: đổi công thức trong file .docx có sẵn giữa LaTeX, Equation, MathType.

## Đọc nhanh
Tài liệu trên 4 trang được chia nhóm và gửi Gemini song song, tối đa 3 nhóm cùng lúc (`src/chunk.js`). Chỉ áp dụng khi dùng khoá cá nhân; bỏ chọn “Đọc nhanh” để gửi một lần như trước. Nhóm nào lỗi sẽ được đọc lại một lần.

- `src/daude.js`: nhận ra phần đầu đề thi và gom lại để xuất hai cột theo mẫu của Sở (tắt được bằng ô chọn ở phần Xuất Word).
- `src/figfind.js`: dò trọn hình vẽ trên trang từ khung AI chỉ (có thể lệch), loại dòng chữ quanh hình; không chắc thì dùng cách cắt cũ trong `src/trim.js`.
