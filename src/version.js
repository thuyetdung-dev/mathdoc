// Mỗi lần cập nhật: thêm một dòng ở ĐẦU danh sách. Số đầu tiên là phiên bản đang chạy.
export const CHANGES = [
  ['2.5', '31/12/2026', 'Cắt hình: tự dò trọn hình vẽ, bỏ dòng chữ dính quanh hình, bảng biến thiên không bị cụt; dấu phẩy trên (y′, A′) và mũi tên vectơ nét thanh hơn.'],
  ['2.4', '31/12/2026', 'Phần đầu đề thi tự trình bày 2 cột theo mẫu của Sở, có khung “Đề chính thức” và khung “Mã đề”.'],
  ['2.3', '31/12/2026', 'Sửa công thức MathType bị mất mũi tên vectơ, gạch phân số, ngoặc khi xem trên màn hình Word.'],
  ['2.2', '31/12/2026', 'Gemini đọc đề nhanh hơn (giảm mức suy nghĩ); nhật ký ghi thời gian chờ và viết; hiện số phiên bản.'],
  ['2.1', '31/12/2026', 'Sửa lỗi mất hình khi mô tả có ngoặc vuông; bỏ mã HTML lọt vào Word; cột bảng rộng theo chữ.'],
  ['2.0', '31/12/2026', 'Xuất công thức MathType hoặc LaTeX; trang đổi công thức file Word; đọc song song đề trên 4 trang.'],
];
export const VERSION = CHANGES[0][0];
export const VERSION_DATE = CHANGES[0][1];
