---
status: approved
---
# Chấm điểm An toàn

## Mục tiêu
Theo dõi điểm an toàn hằng tháng của khoảng 150 nhân viên thuộc 6 phòng ban, phân xưởng. Mỗi người bắt đầu tháng với 100 điểm. Quản lý trừ điểm nhân viên phòng mình theo bộ tiêu chí riêng của phòng. Nhân viên xem điểm và phản hồi khi bị trừ. Ban lãnh đạo xem bảng điểm, xếp loại và xuất Excel báo cáo nhanh. Quản trị viên quản lý tài khoản và quyền truy cập.

## Chức năng
- F1. Quản lý phòng ban, phân xưởng: thêm, sửa tên (6 đơn vị ban đầu).
- F2. Quản lý nhân sự: thêm, sửa, tìm theo mã hoặc tên, lọc theo phòng; nhập danh sách từ Excel (trùng mã NV thì ghi đè, dòng lỗi thì bỏ qua và liệt kê); nhân viên nghỉ việc thì ẩn đi nhưng giữ lịch sử điểm.
- F3. Quản lý tiêu chí trừ điểm theo từng phòng: thêm, sửa, ngưng dùng; tải lên từ Excel, tiêu chí trùng mã trong cùng phòng thì ghi đè bằng nội dung mới.
- F4. Trừ điểm: chọn nhân viên, tiêu chí (số điểm lấy theo tiêu chí), ngày vi phạm, ghi chú, ảnh bằng chứng (không bắt buộc). Trừ là tính ngay, không cần duyệt.
- F5. Bảng điểm tháng: điểm còn lại = 100 trừ tổng điểm các lượt trừ còn hiệu lực trong tháng; xếp loại Tốt / Khá / Cần nhắc nhở; lọc theo tháng, phòng, xếp loại; bấm vào số tổng hợp thì lọc đúng những người được đếm.
- F6. Chi tiết nhân viên: thông tin, điểm và xếp loại từng tháng, danh sách lượt trừ kèm tình trạng phản hồi.
- F7. Hủy lượt trừ: người đã trừ tự hủy được trong tháng đó (ghi lý do). Tháng đã qua thì bị khóa, chỉ quản trị viên hủy hoặc sửa được.
- F8. Đăng nhập bằng mã nhân viên và mật khẩu. Mật khẩu ban đầu do quản trị viên đặt, bắt buộc đổi ở lần đầu đăng nhập. Mỗi người tự đổi mật khẩu được.
- F9. Quản lý người dùng: sửa thông tin, đặt lại mật khẩu, khóa hoặc mở tài khoản, gán nhóm quyền và phòng phụ trách.
- F10. Nhóm quyền: quản trị viên tạo nhóm và đánh dấu các chức năng nhóm được dùng. Ba nhóm có sẵn: Quản trị viên (tất cả), Quản lý phòng (trừ điểm, xem và trả lời phản hồi của phòng mình), Nhân viên (chỉ xem điểm của mình và gửi phản hồi).
- F11. Phạm vi phòng: quản lý chỉ thấy và trừ điểm được nhân viên thuộc phòng mình phụ trách.
- F12. Phản hồi: nhân viên gửi phản hồi cho một lượt bị trừ, mỗi lượt một lần, chỉ trong tháng của lượt trừ. Quản lý trả lời bằng "Giữ nguyên" (kèm lý do) hoặc "Hủy lượt trừ".
- F13. Màn hình "Điểm của tôi" cho nhân viên: điểm tháng này, xếp loại, các lượt bị trừ, nút phản hồi, đổi mật khẩu.
- F14. Bảo mật: mật khẩu lưu dạng mã hóa; nhập sai 5 lần liên tiếp thì khóa tài khoản 15 phút; tự đăng xuất sau 30 phút không thao tác (3 con số này sửa được trong Cài đặt).
- F15. Nhật ký thao tác: ghi ai làm gì, lúc nào (trừ điểm, hủy, trả lời phản hồi, đổi quyền, đặt lại mật khẩu, tải tiêu chí). Không ai sửa hay xóa được nhật ký.
- F16. Cài đặt điểm: điểm đầu tháng và ngưỡng xếp loại sửa được (mặc định 100; Tốt = 100; Khá từ 80 đến dưới 100; Cần nhắc nhở dưới 80). Điểm được phép xuống dưới 0 để thấy đúng mức vi phạm (bị trừ 115 điểm thì còn −15).
- F17. Xuất Excel: theo bộ lọc đang xem hoặc toàn bộ. Trang 1 "Tổng hợp": Mã NV, Họ tên, Phòng ban, Tháng, Số lần bị trừ, Tổng điểm bị trừ, Điểm còn lại, Xếp loại. Trang 2 "Chi tiết": Ngày, Mã NV, Họ tên, Phòng ban, Tiêu chí, Số điểm, Người trừ, Ghi chú, Tình trạng.
- F18. Thống kê theo phòng trong tháng: số nhân viên, điểm trung bình, số người mỗi loại; 5 tiêu chí bị vi phạm nhiều nhất.
- F19. Ba kiểu bố cục: A (bảng điểm, menu ngang), B (danh sách bên trái, chi tiết bên phải, menu dọc), C (thẻ phòng ban ở đầu trang). Mỗi người tự chọn trong menu tài khoản, ứng dụng nhớ lựa chọn cho lần sau; mặc định A. Giao diện theo phong cách EVN, logo EVNGENCO1 – Công ty Thủy điện Đồng Nai.
- F20. Khởi tạo lần đầu: khi chưa có tài khoản nào, mở ứng dụng sẽ hiện màn hình "Tạo tài khoản quản trị viên" gồm Mã NV, Họ tên, Chức vụ (điền sẵn "Chuyên viên IT"), Phòng ban (điền sẵn "Phòng Kỹ thuật – An toàn", chưa có thì tự thêm), mật khẩu. Ứng dụng tạo người đó trong danh sách nhân sự và tài khoản nhóm Quản trị viên. Đã có tài khoản thì màn hình này không hiện nữa.
- F21. Tạo tài khoản hàng loạt: nút "Tạo tài khoản cho tất cả nhân viên chưa có" trong Quản trị → Người dùng; quản trị viên nhập một mật khẩu ban đầu dùng chung; mọi tài khoản tạo ra thuộc nhóm Nhân viên, bắt buộc đổi mật khẩu ở lần đăng nhập đầu. Nhân viên đã nghỉ việc không được tạo.

## Dữ liệu
| Loại thông tin | Các mục cần lưu | Bắt buộc | Ghi chú |
|---|---|---|---|
| Phòng ban | Tên | Có | 6 đơn vị, tên thật nhập khi dùng |
| Nhân viên | Mã NV, Họ tên, Phòng ban, Chức vụ, Ngày vào làm, Đang làm / Đã nghỉ | Mã, Họ tên, Phòng | Mã NV không trùng, cũng là tên đăng nhập |
| Tiêu chí | Phòng ban, Mã tiêu chí, Nội dung, Nhóm, Số điểm trừ, Đang dùng / Ngưng | Phòng, Mã, Nội dung, Điểm | Mã không trùng trong cùng phòng; điểm lớn hơn 0, có thể lẻ 0,5 |
| Lượt trừ | Nhân viên, Tiêu chí, Số điểm (lưu tại lúc trừ), Ngày vi phạm, Ghi chú, Ảnh, Người trừ, Thời điểm ghi, Tình trạng (Hiệu lực / Đã hủy), Lý do hủy, Người hủy | Nhân viên, Tiêu chí, Ngày | Sửa tiêu chí sau này không làm đổi điểm các lượt đã trừ |
| Phản hồi | Lượt trừ, Nội dung, Thời điểm gửi, Trả lời (Giữ nguyên / Hủy lượt trừ), Lý do, Người trả lời | Nội dung | Mỗi lượt trừ một phản hồi |
| Tài khoản | Nhân viên, Nhóm quyền, Phòng phụ trách, Mật khẩu (mã hóa), Phải đổi mật khẩu, Khóa / Mở, Lần đăng nhập cuối | Có | Mỗi tài khoản gắn với đúng một nhân viên trong danh sách, tên đăng nhập là Mã NV; kể cả quản trị viên và Ban giám đốc. Nhân viên nghỉ việc thì tài khoản bị khóa. |
| Nhóm quyền | Tên, Danh sách chức năng được dùng | Có | |
| Nhật ký | Thời điểm, Người làm, Việc làm, Đối tượng, Nội dung trước / sau | Có | Chỉ thêm, không sửa, không xóa |
| Cài đặt | Điểm đầu tháng, Ngưỡng Tốt, Ngưỡng Khá | Có | |

## Màn hình
- M1. Đăng nhập: ô mã nhân viên, mật khẩu, nút Đăng nhập. Lần đầu thì chuyển sang đổi mật khẩu.
- M2. Bảng điểm (trang đầu): chọn tháng, phòng; 4 số gọn: Tổng nhân viên, Tốt, Khá, Cần nhắc nhở (bấm để lọc); bảng nhân viên với số lần bị trừ, điểm còn lại, xếp loại; nút chính "Trừ điểm"; nút "Xuất Excel" (theo bộ lọc / toàn bộ); thẻ "Theo phòng" xem thống kê. Bấm dòng mở M3.
- M3. Chi tiết nhân viên: thông tin, điểm 6 tháng gần nhất, lượt trừ của tháng đang chọn, hủy lượt trừ.
- M4. Lượt trừ: danh sách mọi lượt trừ trong tháng, lọc Tất cả / Chờ trả lời / Đã hủy; trả lời phản hồi; hủy.
- M5. Danh mục: thẻ Nhân sự (thêm, sửa, nhập Excel, đánh dấu nghỉ việc), thẻ Tiêu chí (chọn phòng, thêm, sửa, tải Excel), thẻ Phòng ban.
- M6. Quản trị: thẻ Người dùng, thẻ Nhóm quyền (bảng đánh dấu chức năng), thẻ Nhật ký, thẻ Cài đặt điểm.
- M7. Điểm của tôi (nhân viên): điểm, xếp loại tháng này, các lượt bị trừ, nút Phản hồi, đổi mật khẩu.
- Hộp thoại Trừ điểm: chọn nhân viên (chỉ phòng mình), chọn tiêu chí (bộ của phòng nhân viên), số điểm hiện tự động, ngày, ghi chú, ảnh.

## Quy tắc kiểm tra
- R1 (`tru_ngoai_pham_vi`). Quản lý chọn nhân viên không thuộc phòng mình phụ trách thì chặn.
- R2 (`thang_da_khoa`). Hủy hoặc sửa lượt trừ của tháng đã qua mà không phải quản trị viên thì chặn, báo "Tháng đã khóa".
- R3 (`ngay_tuong_lai`). Ngày vi phạm sau ngày hôm nay thì chặn.
- R4 (`trung_luot`). Cùng nhân viên, cùng tiêu chí, cùng ngày đã có lượt trừ còn hiệu lực thì cảnh báo, vẫn cho lưu nếu người dùng xác nhận.
- R5 (`diem_duoi_nguong`). Điểm còn lại của nhân viên xuống dưới 80 thì hiện nhãn "Cần nhắc nhở" ở bảng điểm và chi tiết.
- R6 (`tieu_chi_loi`). Dòng Excel tiêu chí thiếu mã, thiếu nội dung, hoặc điểm không phải số lớn hơn 0 thì bỏ qua dòng đó và liệt kê dòng lỗi sau khi tải.
- R7 (`nhan_vien_nghi`). Nhân viên đã nghỉ thì không chọn được khi trừ điểm.
- R8 (`mat_khau_yeu`). Mật khẩu mới dưới 8 ký tự, hoặc không có cả chữ và số, thì chặn.

## Dùng AI
Không.

## Ghi chú kỹ thuật
- File Excel tiêu chí: một trang, dòng đầu là tiêu đề, các cột: Mã tiêu chí, Nội dung, Nhóm, Số điểm trừ. Tải lên trong thẻ Tiêu chí, sau khi đã chọn phòng. Ứng dụng có nút tải file mẫu trống.
- File Excel nhân sự: các cột Mã NV, Họ tên, Phòng ban, Chức vụ, Ngày vào làm. Tên phòng phải khớp danh sách phòng ban.
- Chưa có file mẫu thật; dữ liệu thử dùng 6 phòng giả định và vài tiêu chí an toàn điện thông dụng.

## Tiêu chí chấp nhận
- [ ] C1. Thêm phòng "Phân xưởng Vận hành" và nhân viên NV001 "Nguyễn Văn An" thuộc phòng đó thì NV001 hiện trong bảng điểm tháng này với 100 điểm, xếp loại Tốt.
- [ ] C2. Tải file tiêu chí 3 dòng cho Phân xưởng Vận hành, trong đó 1 dòng thiếu mã: nhận 2 tiêu chí, báo "Dòng 3: thiếu mã tiêu chí".
- [ ] C3. Tải lại file có tiêu chí VH-01 đổi điểm từ 5 thành 10: VH-01 hiện 10 điểm, không sinh thêm tiêu chí mới.
- [ ] C4. Trừ NV001 theo VH-01 (10 điểm) và VH-02 (5 điểm) trong tháng 12/2026: bảng điểm hiện 2 lần bị trừ, 85 điểm, Khá.
- [ ] C5. Hủy lượt VH-02 (ghi lý do): NV001 còn 90 điểm, lượt hủy hiện nhãn "Đã hủy" kèm lý do.
- [ ] C6. Trừ thêm 15 điểm cho NV001 (còn 75): xếp loại "Cần nhắc nhở"; bấm số "Cần nhắc nhở" thì bảng chỉ còn những người dưới 80 điểm.
- [ ] C7. Chuyển sang xem tháng 01/2027: NV001 có 100 điểm, Tốt. Xem lại tháng 12/2026 vẫn thấy 75 điểm.
- [ ] C8. Đánh dấu NV001 nghỉ việc: không còn trong danh sách đang làm và không chọn được khi trừ điểm; xem tháng 12/2026 vẫn thấy lịch sử.
- [ ] C9. Đăng nhập lần đầu bằng mã NV002 và mật khẩu quản trị viên đặt: bắt buộc đổi mật khẩu; mật khẩu "abc" bị chặn.
- [ ] C10. Nhập sai mật khẩu 5 lần liên tiếp: báo tài khoản tạm khóa 15 phút.
- [ ] C11. Quản lý Phân xưởng Vận hành đăng nhập: chỉ thấy nhân viên phòng mình; trong hộp thoại Trừ điểm không có nhân viên phòng khác.
- [ ] C12. Nhân viên NV002 đăng nhập: chỉ thấy màn hình Điểm của tôi, không vào được Bảng điểm, Danh mục, Quản trị.
- [ ] C13. NV002 gửi phản hồi cho một lượt bị trừ: lượt đó hiện "Chờ trả lời" ở màn hình Lượt trừ của quản lý. Quản lý chọn "Hủy lượt trừ" thì điểm NV002 được cộng lại đúng số điểm đó.
- [ ] C14. Ngày 02/01/2027, quản lý thử hủy lượt trừ ngày 28/12/2026: bị chặn với thông báo "Tháng đã khóa". Quản trị viên hủy được.
- [ ] C15. Quản trị viên bỏ đánh dấu "Trừ điểm" khỏi nhóm Quản lý phòng: quản lý đăng nhập lại không còn nút Trừ điểm.
- [ ] C16. Sau C4, C5, C13, thẻ Nhật ký hiện đủ các việc: trừ điểm, hủy, trả lời phản hồi, kèm người làm và thời điểm.
- [ ] C17. Lọc Phân xưởng Vận hành, tháng 12/2026, bấm "Xuất Excel theo bộ lọc": file có 2 trang Tổng hợp và Chi tiết, chỉ có nhân viên phòng đó, đúng các cột ở F17, điểm ghi kiểu 85 hoặc 92,5.
- [ ] C18. Thẻ "Theo phòng" tháng 12/2026: mỗi phòng hiện số nhân viên, điểm trung bình, số người Tốt / Khá / Cần nhắc nhở, cộng lại bằng số ở bảng điểm.
- [ ] C19. Chọn bố cục B trong menu tài khoản rồi đóng và mở lại ứng dụng: vẫn ở bố cục B, bảng điểm hiện danh sách bên trái và chi tiết bên phải, cùng số liệu như bố cục A.
- [ ] C20. Mở ứng dụng lần đầu (chưa có tài khoản): hiện màn hình Tạo tài khoản quản trị viên với Chức vụ "Chuyên viên IT" và Phòng "Phòng Kỹ thuật – An toàn" điền sẵn. Nhập IT01, Trần Văn IT, mật khẩu Abc12345 rồi lưu: đăng nhập được bằng IT01, IT01 có trong Danh mục → Nhân sự thuộc Phòng Kỹ thuật – An toàn. Mở lại ứng dụng thì vào màn hình đăng nhập, không còn màn hình khởi tạo.
- [ ] C21. Có 150 nhân viên, 5 người đã có tài khoản, 2 người khác đã nghỉ việc: bấm "Tạo tài khoản cho tất cả nhân viên chưa có" với mật khẩu Ndt2026a thì tạo đúng 143 tài khoản nhóm Nhân viên; NV002 đăng nhập bằng Ndt2026a bị bắt đổi mật khẩu.

## Giai đoạn
### GĐ1. Nền tảng: nhân sự, tiêu chí, trừ điểm
- Chức năng: F1, F2, F3, F4, F5, F6, F7, F16, F19
- Hoàn thành khi: C1, C2, C3, C4, C5, C6, C7, C8, C19

### GĐ2. Đăng nhập, phân quyền, phản hồi
- Chức năng: F8, F9, F10, F11, F12, F13, F14, F15, F20, F21
- Hoàn thành khi: C9, C10, C11, C12, C13, C14, C15, C16, C20, C21

### GĐ3. Báo cáo
- Chức năng: F17, F18
- Hoàn thành khi: C17, C18

## Để sau
- Bậc an toàn điện của từng người, ngày huấn luyện, nhắc khi sắp đến hạn huấn luyện lại.
- Dụng cụ an toàn (găng, ủng cách điện, sào, bút thử điện): hạn kiểm định, nhắc khi sắp hết hạn.
- Phiếu công tác, lệnh công tác.
- Báo cáo sự cố, tai nạn, suýt xảy ra tai nạn, kèm ảnh hiện trường và biện pháp khắc phục.
- Cộng điểm khen thưởng.
- Gửi thông báo qua email hoặc Zalo khi bị trừ điểm.
