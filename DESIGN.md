# Giao diện

## Phong cách của ứng dụng này
Trạng thái: **đã chọn**.

Người dùng yêu cầu giao diện theo phong cách các trang EVN (mẫu: evngenco1.vn) và dùng logo Công ty Thủy điện Đồng Nai. Màu EVN nằm trong `frontend/src/app/evn.css` (đè lên bảng màu của kit), lấy từ logo. Logo gốc: `samples/Doc - Copy_tyleChuan.png`; biểu tượng ngôi sao cắt riêng ở `frontend/src/assets/logo-mark.png` (đầu trang), logo đầy đủ ở `frontend/src/assets/logo-full.png` (màn hình đăng nhập).

Khung trang: dải trên xanh đậm (ngày, tài khoản), đầu trang trắng có logo và tên công ty, thanh menu (xanh EVN, chữ trắng in hoa, gạch chân đỏ ở mục đang chọn), chân trang xanh đậm. Góc bo nhỏ.

| Mục | Giá trị |
|---|---|
| Bảng màu (id) | EVN (evn.css): xanh #013BCD, xanh đậm #002C96, đỏ #E8101A (logo: đỏ #FF0B15) |
| Font (id) | be-vietnam-pro-noto-sans |
| Bố cục | Giữ cả 3, mỗi người tự chọn (nhớ lựa chọn), mặc định A: A bảng điểm với menu ngang xanh; B menu dọc, danh sách trái và chi tiết phải; C thẻ 6 phòng ban ở đầu trang rồi bảng |

## Quy tắc
- Dùng thành phần shadcn/ui có sẵn, không tự làm lại. Icon Lucide, không emoji.
- Tình trạng **chỉ** thể hiện bằng nhãn (`badge`) có chữ: không tô nền dòng hay thẻ, không thêm vạch màu ở mép.
- Mục không có giá trị thì không hiện (thẻ, danh sách) hoặc để trống (bảng); không viết "Ngày trả: —".
- Màu nhãn: đạt `bg-green-100 text-green-800`, cảnh báo `bg-amber-100 text-amber-900`, lỗi `bg-red-100 text-red-800`.
- Mỗi trang một nút hành động chính. Xóa thì hỏi lại.
- Có trạng thái đang tải, chưa có dữ liệu, báo lỗi.
- Tiếng Việt, không thuật ngữ. Ngày `dd/mm/yyyy`, số kiểu `1.234,5`.
- Không tải gì từ mạng khi ứng dụng chạy.
