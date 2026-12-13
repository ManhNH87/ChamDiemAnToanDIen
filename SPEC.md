---
status: approved
---
# Chấm điểm An toàn

## Mục tiêu
Theo dõi điểm hằng tháng của khoảng 150 nhân viên thuộc 6 phòng ban, phân xưởng theo Phụ lục VI của Công ty: mỗi người có 2 điểm, An toàn điện (ATĐ, Ki) và Hoàn thành nhiệm vụ (HTNV, Khtnvi), mỗi điểm bắt đầu tháng ở 100. Quản lý trừ điểm nhân viên phòng mình theo bộ 171 tiêu chí chung của Công ty và tiêu chí riêng của phòng; lỗi nặng thì trừ liên đới Trưởng đơn vị và Tập thể phòng. Bảng tổng quan cho thấy tình hình ở mức cá nhân, phòng và Công ty. Nhân viên xem điểm và phản hồi khi bị trừ. Ban lãnh đạo xem bảng điểm, xếp loại và xuất Excel báo cáo nhanh. Quản trị viên quản lý tài khoản và quyền truy cập.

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
- F17. Xuất Excel: theo bộ lọc đang xem hoặc toàn bộ. Trang 1 "Tổng hợp": Mã NV, Họ tên, Phòng ban, Tháng, Số lần bị trừ, Điểm trừ ATĐ, Điểm ATĐ, Xếp loại ATĐ, Điểm trừ HTNV, Điểm HTNV, Xếp loại HTNV, Đang cắt HTNV. Trang 2 "Chi tiết": Ngày, Mã NV, Họ tên, Phòng ban, Mã tiêu chí, Hành vi vi phạm, Điểm ATĐ, Điểm HTNV, Loại (Cá nhân / Liên đới Trưởng đơn vị / Liên đới Tập thể), Người trừ, Ghi chú, Tình trạng. Trang 3 "Tập thể": Phòng ban, Tháng, Điểm tập thể ATĐ, Điểm tập thể HTNV, Số lượt liên đới.
- F19. Ba kiểu bố cục: A (bảng điểm, menu ngang), B (danh sách bên trái, chi tiết bên phải, menu dọc), C (thẻ phòng ban ở đầu trang). Mỗi người tự chọn trong menu tài khoản, ứng dụng nhớ lựa chọn cho lần sau; mặc định A. Giao diện theo phong cách EVN, logo EVNGENCO1 – Công ty Thủy điện Đồng Nai.
- F20. Khởi tạo lần đầu: khi chưa có tài khoản nào, mở ứng dụng sẽ hiện màn hình "Tạo tài khoản quản trị viên" gồm Mã NV, Họ tên, Chức vụ (điền sẵn "Chuyên viên IT"), Phòng ban (điền sẵn "Phòng Kỹ thuật – An toàn", chưa có thì tự thêm), mật khẩu. Ứng dụng tạo người đó trong danh sách nhân sự và tài khoản nhóm Quản trị viên. Đã có tài khoản thì màn hình này không hiện nữa.
- F21. Tạo tài khoản hàng loạt: nút "Tạo tài khoản cho tất cả nhân viên chưa có" trong Quản trị → Người dùng; quản trị viên nhập một mật khẩu ban đầu dùng chung; mọi tài khoản tạo ra thuộc nhóm Nhân viên, bắt buộc đổi mật khẩu ở lần đăng nhập đầu. Nhân viên đã nghỉ việc không được tạo.
- F22. Bộ tiêu chí chung Công ty (Phụ lục VI): nhập từ file chuẩn hóa (JSON như file `Danh_Muc_Tieu_Chi_ATD_HTNV_ChuanHoa-v2.json`, 171 tiêu chí) hoặc Excel cùng các cột; trùng mã tiêu chí thì ghi đè, dòng lỗi bỏ qua và liệt kê. Mỗi tiêu chí có: mã, mã phụ lục gốc, lĩnh vực (A–K), nghiệp vụ, phạm vi áp dụng (Cá nhân / Đơn vị / Công ty, có thể nhiều), đối tượng áp dụng, hành vi vi phạm, đơn vị tính, điểm trừ ATĐ, điểm trừ HTNV (ô trống tính là 0), mức liên đới (Bắt buộc / Gợi ý / Không, kèm mô tả), xử lý đặc biệt (mã quy tắc, kèm mô tả), ghi chú. Xem dạng bảng, lọc theo lĩnh vực, đối tượng, liên đới, xử lý đặc biệt; tìm theo mã hoặc chữ trong hành vi; ngưng dùng từng tiêu chí. Tiêu chí riêng của phòng (F3) vẫn giữ, có cùng các cột; khi trừ điểm, danh sách gồm tiêu chí chung và tiêu chí riêng của phòng nhân viên.
- F23. Hai loại điểm: mỗi người mỗi tháng có điểm ATĐ và điểm HTNV, đều bắt đầu từ điểm đầu tháng (100). Một lượt trừ trừ cả hai theo đúng 2 cột của tiêu chí. Mỗi điểm xếp loại riêng theo cùng ngưỡng Tốt / Khá / Cần nhắc nhở. Bảng điểm, chi tiết nhân viên, Điểm của tôi hiện cả hai điểm.
- F24. Liên đới: mỗi phòng chọn một Trưởng đơn vị (một nhân viên). Mỗi phòng có điểm Tập thể ATĐ và HTNV hằng tháng, bắt đầu từ 100. Tiêu chí liên đới Bắt buộc: khi trừ cá nhân, ứng dụng tự tạo thêm lượt trừ cho Trưởng đơn vị và cho Tập thể phòng, mỗi lượt bằng 50% điểm ATĐ và HTNV của lỗi (tỷ lệ sửa được trong Cài đặt). Tiêu chí Gợi ý: người trừ tự đánh dấu có liên đới Trưởng đơn vị, Tập thể hay không (mô tả chỉ nói Tập thể thì chỉ có ô Tập thể). Tiêu chí chỉ áp dụng cho Đơn vị (B.V.06): chọn phòng thay vì chọn người, trừ thẳng Trưởng đơn vị 100%. Hủy lượt trừ cá nhân thì các lượt liên đới đi kèm cũng hủy theo.
- F25. Xử lý đặc biệt: (1) Lũy tiến: chọn tiêu chí "lần 1" mà người đó đã có lượt "lần 1" cùng lỗi còn hiệu lực trong tháng thì ứng dụng báo và tự chuyển sang "lần 2" (đã có lần 2 thì sang lần 3 nếu có); người trừ vẫn đổi lại được. (2) Cắt HTNV (I.02): trừ 100 HTNV tháng này; người trừ chọn số tháng cắt từ 3 đến 6; các tháng tiếp theo đó điểm HTNV của người này ghi 0 kèm nhãn "Đang cắt HTNV". (3) Điểm tùy chỉnh (K.01): phải nhập số điểm từ 10 đến 100 (áp cho cả ATĐ và HTNV) và số, nội dung biên bản của Hội đồng.
- F26. Ghi nhận KPI Công ty: lượt trừ theo tiêu chí có phạm vi Công ty được đánh dấu "Ghi nhận KPI Công ty"; không có điểm Công ty, chỉ đếm và liệt kê.
- F27. Bảng tổng quan (trang mới "Tổng quan"), 3 mức, chọn tháng:
  - Cá nhân: điểm ATĐ, HTNV và xếp loại tháng này; đường điểm 12 tháng; số lượt và điểm trừ theo lĩnh vực A–K; các lượt trừ gần nhất, nhãn Đang cắt HTNV.
  - Phòng: số nhân viên; điểm trung bình ATĐ, HTNV; điểm Tập thể ATĐ, HTNV; số người Tốt / Khá / Cần nhắc nhở theo từng loại điểm (bấm để mở bảng điểm lọc đúng những người đó); 5 tiêu chí vi phạm nhiều nhất; 5 người bị trừ nhiều nhất; đường điểm trung bình và Tập thể 12 tháng; các lượt liên đới.
  - Công ty: tổng lượt trừ, tổng điểm trừ ATĐ, HTNV; so sánh các phòng (điểm trung bình, điểm Tập thể, số lượt); số người mỗi xếp loại toàn Công ty; 10 tiêu chí vi phạm nhiều nhất; lượt trừ theo lĩnh vực A–K; số vụ việc Ghi nhận KPI Công ty và danh sách; đường 12 tháng.
  - Ai xem: Nhân viên xem mức Cá nhân của mình; người có quyền xem phòng xem thêm Cá nhân từng người và mức Phòng của phòng mình phụ trách; người có quyền xem toàn công ty xem cả 3 mức.

## Dữ liệu
| Loại thông tin | Các mục cần lưu | Bắt buộc | Ghi chú |
|---|---|---|---|
| Phòng ban | Tên, Trưởng đơn vị (một nhân viên) | Tên | 6 đơn vị, tên thật nhập khi dùng |
| Nhân viên | Mã NV, Họ tên, Phòng ban, Chức vụ, Ngày vào làm, Đang làm / Đã nghỉ | Mã, Họ tên, Phòng | Mã NV không trùng, cũng là tên đăng nhập |
| Tiêu chí | Loại (Chung Công ty / Riêng của phòng nào), Mã tiêu chí, Mã phụ lục gốc, Lĩnh vực, Nghiệp vụ, Phạm vi áp dụng (Cá nhân, Đơn vị, Công ty), Đối tượng áp dụng, Hành vi vi phạm, Đơn vị tính, Điểm trừ ATĐ, Điểm trừ HTNV, Mức liên đới (Bắt buộc / Gợi ý / Không) + mô tả, Xử lý đặc biệt (Thường / Lũy tiến lần 1, 2, 3 / Cắt HTNV 3–6 tháng / Điểm tùy chỉnh 10–100) + mô tả, Ghi chú, Đang dùng / Ngưng | Mã, Hành vi, ít nhất một điểm lớn hơn 0 | Mã không trùng trong bộ chung; tiêu chí riêng không trùng mã trong cùng phòng. Ô điểm trống tính là 0 |
| Lượt trừ | Loại (Cá nhân / Liên đới Trưởng đơn vị / Liên đới Tập thể), Nhân viên (trống nếu Tập thể), Phòng ban, Tiêu chí, Điểm ATĐ, Điểm HTNV (lưu tại lúc trừ), Lượt gốc (với lượt liên đới), Ngày vi phạm, Ghi chú, Ảnh, Số và nội dung biên bản (K.01), Số tháng cắt HTNV (I.02), Ghi nhận KPI Công ty, Người trừ, Thời điểm ghi, Tình trạng (Hiệu lực / Đã hủy), Lý do hủy, Người hủy | Loại, Phòng, Tiêu chí, Ngày | Sửa tiêu chí sau này không làm đổi điểm các lượt đã trừ. Lượt trừ cũ chỉ có một số điểm được tính là điểm ATĐ, HTNV = 0 |
| Phản hồi | Lượt trừ, Nội dung, Thời điểm gửi, Trả lời (Giữ nguyên / Hủy lượt trừ), Lý do, Người trả lời | Nội dung | Mỗi lượt trừ một phản hồi |
| Tài khoản | Nhân viên, Nhóm quyền, Phòng phụ trách, Mật khẩu (mã hóa), Phải đổi mật khẩu, Khóa / Mở, Lần đăng nhập cuối | Có | Mỗi tài khoản gắn với đúng một nhân viên trong danh sách, tên đăng nhập là Mã NV; kể cả quản trị viên và Ban giám đốc. Nhân viên nghỉ việc thì tài khoản bị khóa. |
| Nhóm quyền | Tên, Danh sách chức năng được dùng | Có | |
| Nhật ký | Thời điểm, Người làm, Việc làm, Đối tượng, Nội dung trước / sau | Có | Chỉ thêm, không sửa, không xóa |
| Cài đặt | Điểm đầu tháng, Ngưỡng Tốt, Ngưỡng Khá, Tỷ lệ liên đới (50%), Số lần sai, Thời gian khóa, Thời gian tự đăng xuất | Có | |

## Màn hình
- M1. Đăng nhập: ô mã nhân viên, mật khẩu, nút Đăng nhập. Lần đầu thì chuyển sang đổi mật khẩu.
- M0. Tổng quan (trang đầu): 3 thẻ Cá nhân / Phòng / Công ty (chỉ hiện thẻ được phép xem), chọn tháng, chọn phòng hoặc người.
- M2. Bảng điểm: chọn tháng, phòng; 4 số gọn: Tổng nhân viên, Tốt, Khá, Cần nhắc nhở (bấm để lọc); bảng nhân viên với số lần bị trừ, điểm còn lại, xếp loại; nút chính "Trừ điểm"; nút "Xuất Excel" (theo bộ lọc / toàn bộ); thẻ "Theo phòng" xem thống kê. Bấm dòng mở M3.
- M3. Chi tiết nhân viên: thông tin, điểm 6 tháng gần nhất, lượt trừ của tháng đang chọn, hủy lượt trừ.
- M4. Lượt trừ: danh sách mọi lượt trừ trong tháng, lọc Tất cả / Chờ trả lời / Đã hủy; trả lời phản hồi; hủy.
- M5. Danh mục: thẻ Nhân sự (thêm, sửa, nhập Excel, đánh dấu nghỉ việc), thẻ Tiêu chí chung (bảng 171 tiêu chí, lọc, tìm, nhập JSON hoặc Excel), thẻ Tiêu chí riêng (chọn phòng, thêm, sửa, tải Excel), thẻ Phòng ban (tên, Trưởng đơn vị).
- M6. Quản trị: thẻ Người dùng, thẻ Nhóm quyền (bảng đánh dấu chức năng), thẻ Nhật ký, thẻ Cài đặt điểm.
- M7. Điểm của tôi (nhân viên): điểm, xếp loại tháng này, các lượt bị trừ, nút Phản hồi, đổi mật khẩu.
- Hộp thoại Trừ điểm: chọn nhân viên (chỉ phòng mình) hoặc phòng (tiêu chí chỉ áp dụng Đơn vị); tìm tiêu chí trong bộ chung và bộ riêng của phòng; điểm ATĐ, HTNV hiện tự động; khung liên đới (Bắt buộc: hiện sẵn, không bỏ được; Gợi ý: ô đánh dấu) cho thấy Trưởng đơn vị và Tập thể bị trừ bao nhiêu; báo chuyển lần lũy tiến; ô số tháng cắt HTNV; ô điểm và biên bản cho K.01; ngày, ghi chú, ảnh.

## Quy tắc kiểm tra
- R1 (`tru_ngoai_pham_vi`). Quản lý chọn nhân viên không thuộc phòng mình phụ trách thì chặn.
- R2 (`thang_da_khoa`). Hủy hoặc sửa lượt trừ của tháng đã qua mà không phải quản trị viên thì chặn, báo "Tháng đã khóa".
- R3 (`ngay_tuong_lai`). Ngày vi phạm sau ngày hôm nay thì chặn.
- R4 (`trung_luot`). Cùng nhân viên, cùng tiêu chí, cùng ngày đã có lượt trừ còn hiệu lực thì cảnh báo, vẫn cho lưu nếu người dùng xác nhận.
- R5 (`diem_duoi_nguong`). Điểm còn lại của nhân viên xuống dưới 80 thì hiện nhãn "Cần nhắc nhở" ở bảng điểm và chi tiết.
- R6 (`tieu_chi_loi`). Dòng Excel tiêu chí thiếu mã, thiếu nội dung, hoặc điểm không phải số lớn hơn 0 thì bỏ qua dòng đó và liệt kê dòng lỗi sau khi tải.
- R7 (`nhan_vien_nghi`). Nhân viên đã nghỉ thì không chọn được khi trừ điểm.
- R8 (`mat_khau_yeu`). Mật khẩu mới dưới 8 ký tự, hoặc không có cả chữ và số, thì chặn.
- R9 (`luy_tien`). Chọn tiêu chí lũy tiến lần N mà người đó đã có lượt lần N cùng lỗi còn hiệu lực trong tháng: báo "Tái phạm trong tháng, chuyển sang lần N+1" và tự chọn lần N+1 nếu bộ tiêu chí có.
- R10 (`diem_tuy_chinh`). Tiêu chí điểm tùy chỉnh: điểm ngoài 10–100 hoặc thiếu biên bản thì chặn.
- R11 (`cat_htnv`). Tiêu chí cắt HTNV: số tháng ngoài 3–6 thì chặn.
- R12 (`thieu_truong_don_vi`). Lỗi liên đới Trưởng đơn vị mà phòng chưa chọn Trưởng đơn vị: báo "Phòng chưa có Trưởng đơn vị", vẫn lưu lượt cá nhân và lượt Tập thể. Người vi phạm chính là Trưởng đơn vị thì không trừ liên đới Trưởng đơn vị thêm lần nữa.
- R13 (`tieu_chi_chung_loi`). Dòng tiêu chí chung thiếu mã, thiếu hành vi, điểm không phải số không âm, hoặc mã liên đới / mã quy tắc không thuộc danh sách thì bỏ qua và liệt kê.

## Dùng AI
Không.

## Ghi chú kỹ thuật
- File Excel tiêu chí: một trang, dòng đầu là tiêu đề, các cột: Mã tiêu chí, Nội dung, Nhóm, Số điểm trừ. Tải lên trong thẻ Tiêu chí, sau khi đã chọn phòng. Ứng dụng có nút tải file mẫu trống.
- File Excel nhân sự: các cột Mã NV, Họ tên, Phòng ban, Chức vụ, Ngày vào làm. Tên phòng phải khớp danh sách phòng ban.
- File tiêu chí chung: JSON có `metadata` và mảng `data`, mỗi phần tử có các khóa `ma_tieu_chi`, `ma_phu_luc_goc`, `nhom_linh_vuc`, `nhom_nghiep_vu`, `pham_vi_ap_dung` (mảng CA_NHAN / DON_VI / CONG_TY), `doi_tuong_ap_dung`, `hanh_vi_vi_pham`, `don_vi_tinh`, `diem_tru_atd`, `diem_tru_htnv` (số nguyên, ô trống đã thành 0), `muc_do_lien_doi` {`mode`: MANDATORY / OPTIONAL / NONE, `mo_ta`}, `xu_ly_dac_biet` {`rule_code`: STANDARD / PROGRESSIVE_STEP_1..3 / SUSPEND_HTNV_3_6_MONTHS / CUSTOM_SCORE_10_100, `mo_ta`}, `ghi_chu_ky_thuat`. File mẫu bản 2.0 có 171 tiêu chí, 11 lĩnh vực, 23 đối tượng; liên đới: 42 Bắt buộc, 78 Gợi ý, 51 Không; xử lý đặc biệt: 160 Thường, 9 Lũy tiến (A.II.03, A.II.04, A.II.06, C.II.01), 1 Cắt HTNV (I.02), 1 Điểm tùy chỉnh (K.01); 21 tiêu chí điểm ATĐ bằng 0, 7 tiêu chí điểm HTNV bằng 0; chỉ B.V.06 áp dụng riêng Đơn vị. Excel tiêu chí chung dùng cùng tên cột, phạm vi ghi cách nhau bởi dấu phẩy.
- Nhóm lũy tiến: các tiêu chí cùng mã bỏ phần cuối (A.II.03.1, A.II.03.2 thuộc nhóm A.II.03), thứ tự theo PROGRESSIVE_STEP_1, 2, 3.
- Ghi nhận KPI Công ty: tiêu chí có CONG_TY trong phạm vi áp dụng (20 tiêu chí).
- Dữ liệu thử: 6 phòng giả định, nhân viên giả định, bộ 171 tiêu chí thật.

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
- [ ] C17. Lọc Phân xưởng Vận hành, tháng 12/2026, bấm "Xuất Excel theo bộ lọc": file có 3 trang Tổng hợp, Chi tiết, Tập thể, chỉ có phòng đó, đúng các cột ở F17, điểm ghi kiểu 85 hoặc 92,5.
- [ ] C18. Tổng quan mức Công ty tháng 12/2026: số người Tốt / Khá / Cần nhắc nhở theo ATĐ của từng phòng cộng lại bằng số trên bảng điểm toàn Công ty; bấm số "Cần nhắc nhở" của một phòng thì bảng điểm mở ra chỉ có đúng những người đó.
- [ ] C19. Chọn bố cục B trong menu tài khoản rồi đóng và mở lại ứng dụng: vẫn ở bố cục B, bảng điểm hiện danh sách bên trái và chi tiết bên phải, cùng số liệu như bố cục A.
- [ ] C20. Mở ứng dụng lần đầu (chưa có tài khoản): hiện màn hình Tạo tài khoản quản trị viên với Chức vụ "Chuyên viên IT" và Phòng "Phòng Kỹ thuật – An toàn" điền sẵn. Nhập IT01, Trần Văn IT, mật khẩu Abc12345 rồi lưu: đăng nhập được bằng IT01, IT01 có trong Danh mục → Nhân sự thuộc Phòng Kỹ thuật – An toàn. Mở lại ứng dụng thì vào màn hình đăng nhập, không còn màn hình khởi tạo.
- [ ] C22. Nhập file `Danh_Muc_Tieu_Chi_ATD_HTNV_ChuanHoa-v2.json`: báo nhận 171 tiêu chí; lọc liên đới "Bắt buộc" còn 42 dòng; B.IV.01 hiện ATĐ 0, HTNV 10. Nhập lại file lần nữa: vẫn 171, không sinh thêm.
- [ ] C23. Trừ NV001 theo D.I.01.1 (ATĐ 20, HTNV 0): bảng điểm NV001 hiện ATĐ 80 Khá, HTNV 100 Tốt.
- [ ] C24. Phân xưởng Vận hành có Trưởng đơn vị QL01. Trừ NV001 theo A.I.04.3 (100/100, liên đới Bắt buộc): NV001 còn ATĐ 0, HTNV 0; QL01 còn ATĐ 50, HTNV 50; điểm Tập thể Phân xưởng Vận hành còn ATĐ 50, HTNV 50. Hủy lượt của NV001: cả ba trở về 100.
- [ ] C25. Trừ NV001 theo A.II.03.1 (50/50) rồi chọn lại A.II.03.1 cùng tháng: hộp thoại báo tái phạm và tự chọn A.II.03.2 (100/100); lưu xong NV001 còn ATĐ −50, HTNV −50.
- [ ] C26. Trừ NV001 theo B.V.04.2 (50/50, Gợi ý liên đới), không đánh dấu ô liên đới: chỉ NV001 bị trừ 50/50; QL01 và Tập thể giữ nguyên. Làm lại có đánh dấu ô Tập thể: Tập thể bị trừ thêm 25/25.
- [ ] C27. Trừ NV001 theo K.01 với 5 điểm: bị chặn "Điểm từ 10 đến 100"; nhập 40 và biên bản "BB-01/2026": NV001 bị trừ 40/40.
- [ ] C28. Trừ NV001 theo I.02 tháng 12/2026, chọn cắt 3 tháng: tháng 12/2026 HTNV còn 0; các tháng 01, 02, 03/2027 HTNV ghi 0 với nhãn "Đang cắt HTNV"; tháng 04/2027 HTNV 100.
- [ ] C29. Trừ theo B.V.06 cho Phân xưởng Vận hành: chỉ QL01 bị trừ 50/50 (100% điểm của lỗi), không có lượt cá nhân nào khác.
- [ ] C30. Trừ NV001 theo C.I.01 (phạm vi có Công ty): Tổng quan mức Công ty hiện "Ghi nhận KPI Công ty: 1" và lượt đó trong danh sách.
- [ ] C31. NV002 (nhân viên) mở Tổng quan: chỉ thấy thẻ Cá nhân của mình. QL01 thấy Cá nhân và Phòng của Phân xưởng Vận hành, không thấy Công ty.
- [ ] C21. Có 150 nhân viên, 5 người đã có tài khoản, 2 người khác đã nghỉ việc: bấm "Tạo tài khoản cho tất cả nhân viên chưa có" với mật khẩu Ndt2026a thì tạo đúng 143 tài khoản nhóm Nhân viên; NV002 đăng nhập bằng Ndt2026a bị bắt đổi mật khẩu.

## Giai đoạn
### GĐ1. Nền tảng: nhân sự, tiêu chí, trừ điểm
- Chức năng: F1, F2, F3, F4, F5, F6, F7, F16, F19
- Hoàn thành khi: C1, C2, C3, C4, C5, C6, C7, C8, C19

### GĐ2. Đăng nhập, phân quyền, phản hồi
- Chức năng: F8, F9, F10, F11, F12, F13, F14, F15, F20, F21
- Hoàn thành khi: C9, C10, C11, C12, C13, C14, C15, C16, C20, C21

### GĐ3. Bộ tiêu chí Phụ lục VI, hai loại điểm, liên đới
- Chức năng: F22, F23, F24, F25, F26
- Hoàn thành khi: C22, C23, C24, C25, C26, C27, C28, C29

### GĐ4. Tổng quan và báo cáo
- Chức năng: F17, F27
- Hoàn thành khi: C17, C18, C30, C31

## Cần xác nhận
- Tỷ lệ liên đới 50% áp cho cả Trưởng đơn vị và Tập thể, cả điểm ATĐ và HTNV (sửa được trong Cài đặt).
- Lũy tiến chỉ xét trong cùng tháng ("trong kỳ" hiểu là tháng).
- Điểm Tập thể và điểm của Trưởng đơn vị cũng xếp loại Tốt / Khá / Cần nhắc nhở theo cùng ngưỡng.
- Lượt liên đới của Trưởng đơn vị hiện trong Điểm của tôi của người đó, ghi rõ "Liên đới do lỗi của NV001"; Trưởng đơn vị gửi phản hồi được như lượt thường.
- Trang Excel thêm cột ATĐ, HTNV và trang "Tập thể" (thay đổi so với F17 đã duyệt).

## Để sau
- Bậc an toàn điện của từng người, ngày huấn luyện, nhắc khi sắp đến hạn huấn luyện lại.
- Dụng cụ an toàn (găng, ủng cách điện, sào, bút thử điện): hạn kiểm định, nhắc khi sắp hết hạn.
- Phiếu công tác, lệnh công tác.
- Báo cáo sự cố, tai nạn, suýt xảy ra tai nạn, kèm ảnh hiện trường và biện pháp khắc phục.
- Cộng điểm khen thưởng.
- Gửi thông báo qua email hoặc Zalo khi bị trừ điểm.
