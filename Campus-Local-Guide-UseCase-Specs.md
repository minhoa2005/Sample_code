# Campus Local Guide — Use Case Specification

> **Phiên bản:** 1.0 (theo Specs v2.0 — reduced scope)
> **Phạm vi:** Đặc tả chi tiết 26 use case (main flow + alternative + exception + business rules).
> **Không bao gồm:** code, thiết kế SQL/schema, API endpoint.

---

## Quy ước

| Ký hiệu | Nghĩa |
|---|---|
| **MF** | Main Flow — luồng chính (happy path) |
| **AF** | Alternative Flow — nhánh phụ vẫn dẫn tới thành công hoặc biến thể hợp lệ |
| **EF** | Exception Flow — nhánh lỗi / thất bại |
| **BR** | Business Rule — ràng buộc nghiệp vụ |

**Priority:** 🔴 MUST · 🟡 SHOULD · 🟢 COULD

**Actors:** Customer · Vendor · Admin
**External systems** (không phải actor): Goong Maps API · Email Service · Supabase Storage

**System mechanisms** (chức năng nội bộ, trigger trong các UC, không phải actor):
- **M1 — Duplicate detection:** fuzzy match tên + khoảng cách < 50m → cảnh báo (rule-based, không AI).
- **M2 — Trust score update:** cộng/trừ điểm tín nhiệm contributor khi nội dung được duyệt/từ chối/report.
- **M3 — Notification:** gửi email khi có kết quả duyệt/claim/report.

**Quan hệ Use Case:**
```
UC07  --«include»--> M1, UC19       UC14  --«include»--> UC19
UC13  --«include»--> UC20           UC11  --«include»--> UC22
UC20  --«extend»---> UC25           UC10  --«extend»---> UC17
UC25a --«include»--> M3             UC25b --«include»--> M3
UC25c --«include»--> M3             UC25d (Admin tự xử lý)
UC25b <--trigger--- UC25d           UC25c <--trigger--- duplicate flag
```

---

# A. Authentication

## UC01 — Đăng ký tài khoản 🔴

- **Actor chính:** Customer, Vendor
- **Mô tả:** Người dùng tạo tài khoản bằng email + mật khẩu, chọn vai trò. Vendor bắt buộc xác minh SĐT qua OTP.
- **Trigger:** Bấm "Đăng ký" ở màn Welcome.
- **Pre-conditions:** Có email hợp lệ chưa được đăng ký.
- **Post-conditions:** Tài khoản được tạo (trust_score = 0); nếu là Vendor thì SĐT đã verified; người dùng được tự đăng nhập.

**MF**
1. Người dùng mở màn Đăng ký.
2. Nhập email, mật khẩu, xác nhận mật khẩu, chọn vai trò (Customer / Vendor).
3. Nếu là Vendor: nhập số điện thoại.
4. Hệ thống kiểm tra định dạng và email chưa tồn tại.
5. Nếu là Vendor: hệ thống gửi OTP về SĐT; người dùng nhập OTP; hệ thống xác minh.
6. Hệ thống tạo tài khoản, lưu mật khẩu đã mã hóa, cấp phiên đăng nhập.
7. Chuyển người dùng vào trang chính.

**AF**
- **AF01.1 — Customer không nhập SĐT:** Tại bước 3, Customer bỏ qua SĐT → tạo tài khoản không cần OTP, tiếp tục bước 6.

**EF**
- **EF01.1 — Email đã tồn tại:** Tại bước 4 → báo lỗi, gợi ý đăng nhập hoặc quên mật khẩu.
- **EF01.2 — Mật khẩu yếu / không khớp:** Tại bước 4 → báo lỗi, yêu cầu nhập lại.
- **EF01.3 — OTP sai hoặc hết hạn:** Tại bước 5 → cho nhập lại / gửi lại OTP; vượt số lần cho phép → tạm khóa gửi OTP.
- **EF01.4 — SĐT đã verify cho tài khoản khác:** Tại bước 5 → từ chối, báo lỗi.

**BR**
- **BR01.1** Vendor bắt buộc verify SĐT; Customer tùy chọn.
- **BR01.2** OTP hết hạn sau 5 phút; tối đa 5 lần nhập sai liên tiếp.
- **BR01.3** Mật khẩu được lưu dưới dạng mã hóa an toàn (không lưu plain text).
- **BR01.4** Mỗi email là duy nhất trong hệ thống.

---

## UC02 — Đăng nhập / Đăng xuất 🔴

- **Actor chính:** Customer, Vendor, Admin
- **Mô tả:** Người dùng đăng nhập bằng email + mật khẩu để truy cập tính năng yêu cầu xác thực; đăng xuất để kết thúc phiên.
- **Trigger:** Bấm "Đăng nhập" hoặc "Đăng xuất".
- **Pre-conditions:** Đã có tài khoản (với đăng nhập).
- **Post-conditions:** Có phiên đăng nhập hợp lệ / phiên bị hủy.

**MF**
1. Người dùng nhập email + mật khẩu.
2. Hệ thống xác thực thông tin.
3. Hệ thống cấp phiên đăng nhập, chuyển vào trang chính theo vai trò.
4. (Đăng xuất) Người dùng bấm Đăng xuất → hệ thống hủy phiên, quay về màn Welcome.

**AF**
- **AF02.1 — Đăng nhập bằng phiên còn hiệu lực:** Nếu phiên cũ còn hạn → vào thẳng trang chính, bỏ qua bước 1–2.

**EF**
- **EF02.1 — Sai email/mật khẩu:** Tại bước 2 → báo lỗi chung, không tiết lộ trường nào sai.
- **EF02.2 — Sai mật khẩu 5 lần liên tiếp:** Tài khoản bị khóa tạm 15 phút.
- **EF02.3 — Tài khoản bị ban:** Chặn ngay tại bước 2, không cấp phiên, hiển thị lý do.

**BR**
- **BR02.1** Sai mật khẩu 5 lần → khóa 15 phút.
- **BR02.2** Tài khoản bị ban không được cấp phiên.

---

## UC03 — Quên / Reset mật khẩu 🔴

- **Actor chính:** Customer, Vendor
- **Mô tả:** Người dùng đặt lại mật khẩu khi quên, qua link gửi email.
- **Trigger:** Bấm "Quên mật khẩu".
- **Pre-conditions:** Email tồn tại trong hệ thống.
- **Post-conditions:** Mật khẩu được cập nhật; các phiên cũ bị vô hiệu.

**MF**
1. Người dùng nhập email.
2. Hệ thống gửi link reset về email (qua Email Service).
3. Người dùng mở link, nhập mật khẩu mới + xác nhận.
4. Hệ thống cập nhật mật khẩu, vô hiệu hóa link, báo thành công.

**AF**
- **AF03.1 — Email không tồn tại:** Tại bước 2, hệ thống vẫn báo "đã gửi nếu email tồn tại" (tránh dò email), không gửi link.

**EF**
- **EF03.1 — Link hết hạn / đã dùng:** Tại bước 3 → báo lỗi, yêu cầu gửi lại.
- **EF03.2 — Mật khẩu mới không hợp lệ:** Tại bước 4 → báo lỗi, nhập lại.

**BR**
- **BR03.1** Link reset hết hạn sau 15 phút, chỉ dùng được 1 lần.
- **BR03.2** Reset thành công → vô hiệu mọi phiên đăng nhập cũ.

---

## UC04 — Quản lý hồ sơ cá nhân 🔴

- **Actor chính:** Customer, Vendor, Admin
- **Mô tả:** Người dùng xem và chỉnh sửa thông tin cá nhân (tên, avatar, SĐT).
- **Trigger:** Vào trang Hồ sơ.
- **Pre-conditions:** Đã đăng nhập.
- **Post-conditions:** Thông tin được cập nhật.

**MF**
1. Người dùng mở trang Hồ sơ, xem thông tin hiện tại.
2. Chỉnh sửa tên / avatar / SĐT.
3. Lưu → hệ thống validate và cập nhật.

**AF**
- **AF04.1 — Đổi SĐT (Vendor):** Tại bước 2, nếu Vendor đổi SĐT → yêu cầu verify OTP cho số mới trước khi lưu.
- **AF04.2 — Upload avatar:** Ảnh được lưu qua Supabase Storage, hệ thống lưu đường dẫn.

**EF**
- **EF04.1 — File ảnh không hợp lệ:** Sai định dạng / quá dung lượng → báo lỗi.
- **EF04.2 — OTP SĐT mới sai/hết hạn:** Giữ SĐT cũ, báo lỗi.

**BR**
- **BR04.1** Không cho đổi email (email là định danh tài khoản).
- **BR04.2** Vendor đổi SĐT phải verify lại OTP.

---

# B. Customer

## UC05 — Tìm kiếm & xem địa điểm 🔴

- **Actor chính:** Customer (Guest cũng xem được)
- **Actor phụ:** Goong Maps API
- **Mô tả:** Người dùng xem địa điểm trên map view / list view, tìm kiếm theo tên và lọc theo category/tag/khu vực.
- **Trigger:** Mở trang chính.
- **Pre-conditions:** Hệ thống có địa điểm đã publish.
- **Post-conditions:** Hiển thị kết quả phù hợp.

**MF**
1. Hệ thống lấy vị trí người dùng (fused location), tải địa điểm publish quanh khu vực.
2. Hiển thị pin trên map + danh sách; người dùng toggle map/list.
3. Người dùng nhập từ khóa và/hoặc chọn filter (category, tag, khu vực).
4. Hệ thống trả về kết quả khớp.
5. Người dùng chọn 1 địa điểm → mở UC06.

**AF**
- **AF05.1 — Không có kết quả:** Tại bước 4 → gợi ý "Bạn có muốn đóng góp địa điểm này?" (dẫn tới UC07).
- **AF05.2 — Zoom map mức rộng:** Hệ thống gom pin theo cụm (clustering) để tránh lag; load theo viewport.
- **AF05.3 — Guest:** Vẫn xem/tìm được; khi bấm Bookmark/Review/Report → chuyển sang đăng nhập.

**EF**
- **EF05.1 — Không lấy được vị trí:** Định vị thất bại / từ chối quyền → mặc định khu trung tâm Hòa Lạc, cho phép tìm bằng địa chỉ/tên.
- **EF05.2 — Lỗi map provider:** Goong không phản hồi → fallback hiển thị list-only.

**BR**
- **BR05.1** Chỉ hiển thị địa điểm có status PUBLISHED.
- **BR05.2** Map dùng viewport-based loading + clustering.

---

## UC06 — Xem chi tiết địa điểm 🔴

- **Actor chính:** Customer (Guest xem được)
- **Mô tả:** Hiển thị đầy đủ thông tin một địa điểm: ảnh, giờ mở, sản phẩm, review, rating.
- **Trigger:** Chọn 1 địa điểm.
- **Pre-conditions:** Địa điểm tồn tại.
- **Post-conditions:** Tăng view_count của địa điểm.

**MF**
1. Hệ thống tải chi tiết: tên, địa chỉ, giờ mở, mô tả, ảnh.
2. Hiển thị rating trung bình + số review, danh sách review (kèm reply của Vendor nếu có).
3. Hiển thị danh sách sản phẩm (nếu có) kèm disclaimer "Giá tham khảo".
4. Hiển thị các nút: Bookmark, Share, Report, Viết review; map mini + nút mở bản đồ ngoài.
5. Hệ thống tăng view_count.

**AF**
- **AF06.1 — Địa điểm đã claimed:** Hiển thị badge "Đã xác minh bởi chủ"; cho phép Vendor reply review.
- **AF06.2 — Địa điểm chưa claimed:** Hiển thị "Bạn là chủ? Claim địa điểm này" (dẫn UC13 nếu là Vendor).

**EF**
- **EF06.1 — Địa điểm bị ẩn/xóa:** Hiển thị "Địa điểm này hiện không khả dụng".

**BR**
- **BR06.1** Mỗi lượt mở chi tiết tính 1 view (chống đếm trùng theo phiên/thời gian ngắn).
- **BR06.2** Trường giá luôn kèm disclaimer, không tắt được.

---

## UC07 — Đóng góp địa điểm mới 🔴

- **Actor chính:** Customer
- **Mô tả:** Customer submit một địa điểm mới để chia sẻ; hệ thống kiểm tra trùng lặp; Admin duyệt trước khi publish.
- **Includes:** M1 (dedup), UC19 (Admin duyệt).
- **Trigger:** Bấm "Đóng góp địa điểm".
- **Pre-conditions:** Đã đăng nhập; trust_level không bị Restricted.
- **Post-conditions:** Tạo địa điểm status SUBMITTED, vào hàng đợi Admin.

**MF**
1. Customer nhập thông tin: tên, mô tả, chọn tag.
2. Ghim vị trí trên map / nhập địa chỉ (auto-fill từ pin).
3. Upload ảnh (tối thiểu 1, tối đa 5).
4. **«include» M1:** Hệ thống fuzzy match tên + tính khoảng cách với địa điểm gần.
5. Customer xác nhận → hệ thống tạo bản ghi status SUBMITTED.
6. Hệ thống thông báo "Đang chờ duyệt" và chuyển vào UC19.

**AF**
- **AF07.1 — Phát hiện nghi trùng (M1):** Tại bước 4, nếu similarity > 0.8 AND distance < 50m → cảnh báo "Có vẻ trùng với [X]". Customer chọn: "Không phải trùng" (gắn cờ potential-duplicate cho Admin, tiếp bước 5) hoặc "Hủy & xem [X]" (mở UC06 của [X]).
- **AF07.2 — Định vị kém:** Tại bước 2, accuracy radius > 50m → yêu cầu Customer kéo pin chỉnh tay trước khi tiếp tục.
- **AF07.3 — Trust cao auto-fast-track:** Nếu trust_level = Trusted → đánh dấu ưu tiên duyệt nhanh (vẫn qua UC19).

**EF**
- **EF07.1 — Thiếu trường bắt buộc / chưa có ảnh:** Chặn submit, báo trường thiếu.
- **EF07.2 — Vượt rate limit:** Đã submit ≥ 3 địa điểm trong ngày → chặn, báo thử lại sau.
- **EF07.3 — Upload ảnh thất bại:** Lỗi Supabase → cho thử lại, không mất dữ liệu đã nhập.

**BR**
- **BR07.1** 1 Customer submit tối đa 3 địa điểm/ngày.
- **BR07.2** Ngưỡng nghi trùng: similarity > 0.8 AND distance < 50m.
- **BR07.3** Bị reject 3 lần liên tiếp → gắn cờ cho Admin xem lại tài khoản.

---

## UC08 — Bookmark địa điểm 🟡

- **Actor chính:** Customer
- **Mô tả:** Lưu / bỏ lưu địa điểm vào danh sách cá nhân.
- **Trigger:** Bấm nút Bookmark.
- **Pre-conditions:** Đã đăng nhập.
- **Post-conditions:** Địa điểm được thêm/xóa khỏi danh sách lưu.

**MF**
1. Customer bấm Bookmark trên địa điểm.
2. Hệ thống lưu vào danh sách cá nhân, đổi trạng thái icon.
3. Customer mở trang "Đã lưu" để xem danh sách.

**AF**
- **AF08.1 — Bỏ bookmark:** Bấm lại nút đang active → gỡ khỏi danh sách.

**EF**
- **EF08.1 — Guest bấm Bookmark:** Chuyển sang đăng nhập.

**BR**
- **BR08.1** Một địa điểm chỉ xuất hiện 1 lần trong danh sách của mỗi người.

---

## UC09 — Chia sẻ địa điểm 🟢

- **Actor chính:** Customer
- **Mô tả:** Tạo link chia sẻ địa điểm ra ngoài app.
- **Trigger:** Bấm Share.
- **Pre-conditions:** Địa điểm đang publish.
- **Post-conditions:** Link được tạo / copy.

**MF**
1. Customer bấm Share trên địa điểm.
2. Hệ thống tạo deeplink, hiển thị tùy chọn copy / chia sẻ qua app khác.
3. Người nhận mở link → mở thẳng UC06.

**AF**
- **AF09.1 — Copy clipboard:** Chọn "Copy link" → hệ thống copy và báo đã copy.

**EF**
- **EF09.1 — Địa điểm bị ẩn khi mở link:** Người nhận thấy "Địa điểm không khả dụng".

**BR**
- **BR09.1** Chỉ chia sẻ được địa điểm PUBLISHED.

---

## UC10 — Viết & quản lý đánh giá 🔴

- **Actor chính:** Customer
- **Extends:** UC17 (Vendor reply).
- **Mô tả:** Customer viết, sửa, xóa đánh giá (rating + nội dung + ảnh). Review là đơn vị nội dung cộng đồng (đã gộp phần chia sẻ trải nghiệm).
- **Trigger:** Bấm "Viết review" trên trang chi tiết.
- **Pre-conditions:** Đã đăng nhập; địa điểm không phải của chính mình.
- **Post-conditions:** Review hiển thị; rating trung bình được tính lại.

**MF**
1. Customer bấm "Viết review".
2. Nhập rating (1–5), nội dung (≥ 20 ký tự), ảnh tùy chọn (tối đa 3).
3. Submit → review hiển thị ngay (không cần duyệt).
4. Hệ thống tính lại rating trung bình của địa điểm.
5. Nếu địa điểm đã claimed → thông báo Vendor (mở khả năng UC17).

**AF**
- **AF10.1 — Đã có review cho địa điểm:** Tại bước 1, nếu user đã review → mở form Edit thay vì Create.
- **AF10.2 — Xóa review:** Customer xóa review của mình bất cứ lúc nào → rating trung bình cập nhật lại.
- **AF10.3 — Nội dung chứa từ cấm:** Vẫn hiển thị nhưng gắn cờ cho Admin (UC22).

**EF**
- **EF10.1 — Nội dung quá ngắn / thiếu rating:** Chặn submit, báo lỗi.
- **EF10.2 — Vendor cố review địa điểm của chính mình:** Từ chối, báo không hợp lệ.

**BR**
- **BR10.1** 1 user chỉ có 1 review / địa điểm (cập nhật được, không tạo thêm).
- **BR10.2** Customer có toàn quyền sửa/xóa review của mình; Vendor không xóa được review khách.
- **BR10.3** Review được giữ (không bị gỡ) → M2 cộng điểm trust cho người viết.

---

## UC11 — Report địa điểm / review 🟡

- **Actor chính:** Customer
- **Includes:** UC22 (Admin xử report).
- **Mô tả:** Báo cáo địa điểm sai thông tin/spam/đã đóng cửa, hoặc review vi phạm, hoặc chủ sở hữu sai.
- **Trigger:** Bấm Report.
- **Pre-conditions:** Đã đăng nhập.
- **Post-conditions:** Tạo report status PENDING, vào hàng đợi Admin.

**MF**
1. Customer bấm Report trên địa điểm hoặc review.
2. Chọn loại: sai info / spam / đã đóng cửa / chủ sở hữu sai / khác.
3. Nhập mô tả (tùy chọn) → gửi.
4. Hệ thống tạo report PENDING, chuyển vào UC22.

**AF**
- **AF11.1 — Report "chủ sở hữu sai":** Hệ thống đánh dấu report là tranh chấp ownership → định tuyến tới UC25.

**EF**
- **EF11.1 — Report trùng:** User đã report cùng đối tượng & loại đang PENDING → báo "đã ghi nhận".
- **EF11.2 — Guest bấm Report:** Chuyển sang đăng nhập.

**BR**
- **BR11.1** 1 user 1 report PENDING / đối tượng / loại.
- **BR11.2** Report bị Admin xác định vu cáo → M2 trừ điểm trust người report.

---

## UC12 — Xem top trending 🟢

- **Actor chính:** Customer
- **Mô tả:** Xem danh sách địa điểm nổi bật theo lượt xem / số review / độ mới. Không cá nhân hóa.
- **Trigger:** Mở mục Trending.
- **Pre-conditions:** Có địa điểm publish.
- **Post-conditions:** Hiển thị danh sách xếp hạng.

**MF**
1. Customer mở mục Trending.
2. Hệ thống tính điểm trending (view_count + số review + recency) và sắp xếp.
3. Hiển thị danh sách; chọn 1 → mở UC06.

**AF**
- **AF12.1 — Lọc theo category:** Customer chọn category → trending trong nhóm đó.

**EF**
- **EF12.1 — Chưa đủ dữ liệu:** Ít địa điểm → hiển thị danh sách mới nhất thay thế.

**BR**
- **BR12.1** Chỉ tính địa điểm PUBLISHED.

---

# C. Vendor

## UC13 — Claim địa điểm 🔴

- **Actor chính:** Vendor
- **Includes:** UC20 (Admin xét claim).
- **Mô tả:** Vendor yêu cầu quyền sở hữu một địa điểm đã có, bằng cách chứng minh kiểm soát vật lý (OTP + bằng chứng tại chỗ).
- **Trigger:** Bấm "Claim địa điểm này" trên trang chi tiết.
- **Pre-conditions:** Vendor đã đăng nhập & verify SĐT; địa điểm PUBLISHED và chưa có chủ.
- **Post-conditions:** Tạo claim status PENDING, vào hàng đợi Admin.

**MF**
1. Vendor bấm "Claim địa điểm này".
2. Hệ thống hiển thị form: họ tên đại diện, SĐT (auto-fill), email.
3. Vendor gửi OTP về SĐT trên listing và xác minh.
4. Vendor upload bằng chứng tại chỗ: ảnh/video geotagged tại quán, có biển hiệu + mã xác nhận hệ thống cấp.
5. (Tùy chọn) upload giấy phép kinh doanh.
6. Tick cam kết thông tin chính xác → gửi.
7. Hệ thống tạo claim PENDING, chuyển vào UC20.

**AF**
- **AF13.1 — Bỏ qua giấy phép:** Tại bước 5, Vendor không có giấy phép → vẫn gửi được (giấy phép tùy chọn).
- **AF13.2 — Cung cấp giấy phép:** Có giấy phép → đánh dấu bằng chứng mạnh, hỗ trợ Admin duyệt nhanh.

**EF**
- **EF13.1 — Địa điểm đã có chủ:** Tại bước 1 → chặn, hiển thị "Địa điểm đã có chủ"; gợi ý report nếu nghi chủ sai (UC11 → UC25).
- **EF13.2 — OTP sai/hết hạn:** Tại bước 3 → cho thử lại; quá số lần → tạm khóa.
- **EF13.3 — Bằng chứng tại chỗ thiếu:** Không có ảnh geotagged → chặn gửi.

**BR**
- **BR13.1** Claim bắt buộc: OTP + bằng chứng tại chỗ. Giấy phép kinh doanh là tùy chọn.
- **BR13.2** 1 địa điểm chỉ có 1 owner.
- **BR13.3** Verify dựa trên kiểm soát vật lý địa điểm, không dựa tư cách pháp nhân.

---

## UC14 — Đăng ký địa điểm mới (Vendor) 🟡

- **Actor chính:** Vendor
- **Includes:** M1 (dedup), UC19 (Admin duyệt).
- **Mô tả:** Vendor đăng ký địa điểm chưa có trong hệ thống; sau khi Admin duyệt, địa điểm tự gán quyền sở hữu cho Vendor.
- **Trigger:** Bấm "Đăng ký địa điểm mới" trong Vendor area.
- **Pre-conditions:** Vendor đã đăng nhập & verify SĐT.
- **Post-conditions:** Tạo địa điểm SUBMITTED (đánh dấu Vendor-submitted), vào hàng đợi Admin.

**MF**
1. Vendor nhập thông tin địa điểm + ghim vị trí + ảnh (như UC07 bước 1–3).
2. **«include» M1:** kiểm tra trùng lặp.
3. Vendor xác nhận → tạo bản ghi SUBMITTED, đánh dấu nguồn Vendor.
4. Chuyển vào UC19; khi approve → tự set owner_id = Vendor.

**AF**
- **AF14.1 — Nghi trùng (M1):** Như AF07.1; nếu trùng với địa điểm chưa chủ → gợi ý dùng UC13 (claim) thay vì tạo mới.

**EF**
- **EF14.1 — Thiếu trường / ảnh:** Chặn submit.
- **EF14.2 — Định vị kém:** Yêu cầu kéo pin tay (như AF07.2).

**BR**
- **BR14.1** Sau khi Admin approve, địa điểm Vendor-submitted tự động thuộc sở hữu Vendor đó (không cần claim lại).

---

## UC15 — Quản lý thông tin địa điểm sở hữu 🔴

- **Actor chính:** Vendor
- **Mô tả:** Vendor chỉnh sửa thông tin địa điểm mình sở hữu.
- **Trigger:** Vào Vendor Dashboard → tab Thông tin.
- **Pre-conditions:** Vendor sở hữu ít nhất 1 địa điểm (qua UC13 hoặc UC14).
- **Post-conditions:** Thông tin cập nhật (có thể cần Admin duyệt lại nếu thay đổi lớn).

**MF**
1. Vendor mở địa điểm sở hữu, vào tab Thông tin.
2. Sửa giờ mở, mô tả, ảnh bìa/phụ, SĐT liên hệ.
3. Lưu → hệ thống cập nhật, địa điểm hiển thị info mới.

**AF**
- **AF15.1 — Đổi tên hoặc địa chỉ (thay đổi lớn):** Tại bước 3 → status chuyển PENDING_RE-APPROVAL; bản public giữ info cũ tới khi Admin duyệt (UC19).
- **AF15.2 — Ẩn địa điểm:** Vendor set inactive (hide) thay vì xóa.

**EF**
- **EF15.1 — Upload ảnh lỗi:** Báo lỗi, giữ dữ liệu đang nhập.
- **EF15.2 — Không còn quyền sở hữu (bị revoke):** Chặn chỉnh sửa, thông báo lý do.

**BR**
- **BR15.1** Đổi tên/địa chỉ → cần Admin duyệt lại.
- **BR15.2** Vendor không xóa cứng địa điểm, chỉ ẩn; xóa thật chỉ Admin (UC21).

---

## UC16 — Quản lý sản phẩm (info-only) 🟡

- **Actor chính:** Vendor
- **Mô tả:** Vendor thêm/sửa/xóa sản phẩm của địa điểm — chỉ thông tin tham khảo, không bán hàng.
- **Trigger:** Vendor Dashboard → tab Sản phẩm.
- **Pre-conditions:** Vendor sở hữu địa điểm.
- **Post-conditions:** Danh sách sản phẩm cập nhật.

**MF**
1. Vendor mở tab Sản phẩm.
2. Thêm/sửa/xóa: tên, ảnh, mô tả, giá (tùy chọn).
3. Lưu → hiển thị trên trang chi tiết kèm disclaimer "Giá tham khảo".

**AF**
- **AF16.1 — Không nhập giá:** Sản phẩm hiển thị không có giá; vẫn hợp lệ.

**EF**
- **EF16.1 — Vượt giới hạn sản phẩm:** Đã đủ 50 sản phẩm → chặn thêm.

**BR**
- **BR16.1** Trường giá luôn kèm disclaimer locked, Vendor không tắt được.
- **BR16.2** Không có giỏ hàng/thanh toán/đặt hàng.
- **BR16.3** Tối đa 50 sản phẩm/địa điểm.

---

## UC17 — Phản hồi review 🟡

- **Actor chính:** Vendor
- **Mô tả:** Vendor trả lời review của khách trên địa điểm sở hữu.
- **Trigger:** Vendor Dashboard → tab Reviews → Reply.
- **Pre-conditions:** Vendor sở hữu địa điểm; review tồn tại.
- **Post-conditions:** Reply hiển thị dưới review.

**MF**
1. Vendor mở danh sách review của địa điểm.
2. Chọn 1 review, viết reply.
3. Gửi → reply hiển thị dưới review.

**AF**
- **AF17.1 — Sửa reply:** Vendor chỉnh sửa reply đã đăng.

**EF**
- **EF17.1 — Cố reply lần 2 cùng review:** Chặn, chỉ cho sửa reply hiện có.

**BR**
- **BR17.1** 1 reply / review.
- **BR17.2** Chỉ reply được trên địa điểm mình sở hữu.

---

## UC18 — Xem thống kê địa điểm 🟢

- **Actor chính:** Vendor
- **Mô tả:** Vendor xem thống kê cơ bản (tối giản) của địa điểm sở hữu.
- **Trigger:** Vendor Dashboard → tab Thống kê.
- **Pre-conditions:** Vendor sở hữu địa điểm.
- **Post-conditions:** Hiển thị số liệu.

**MF**
1. Vendor mở tab Thống kê của 1 địa điểm.
2. Hệ thống hiển thị: lượt xem, số review, rating trung bình.

**AF**
- **AF18.1 — Chọn khoảng thời gian:** Lọc lượt xem theo 7 / 30 ngày.

**EF**
- **EF18.1 — Chưa có dữ liệu:** Hiển thị 0 / "chưa có lượt xem".

**BR**
- **BR18.1** Phiên bản MVP chỉ gồm 3 chỉ số: view, số review, rating trung bình.

---

# D. Admin

## UC19 — Duyệt địa điểm đóng góp 🔴

- **Actor chính:** Admin
- **Includes:** M2 (trust), M3 (notification).
- **Mô tả:** Admin duyệt (approve/reject) địa điểm do Customer (UC07) hoặc Vendor (UC14) submit.
- **Trigger:** Mở Place Approval Queue.
- **Pre-conditions:** Có địa điểm status SUBMITTED.
- **Post-conditions:** Địa điểm chuyển PUBLISHED hoặc REJECTED; người submit được thông báo.

**MF**
1. Admin mở hàng đợi địa điểm pending.
2. Chọn 1 địa điểm, xem chi tiết + cờ nghi trùng (nếu có).
3. Bấm Approve → status PUBLISHED.
4. **M2:** cộng điểm trust cho người submit. **M3:** thông báo "đã duyệt".

**AF**
- **AF19.1 — Reject:** Tại bước 3, Admin bấm Reject + nhập lý do → status REJECTED; M3 thông báo lý do; M2 trừ điểm trust. Người submit có thể sửa & gửi lại.
- **AF19.2 — Reject do trùng lặp:** Lý do "trùng lặp" → kèm link tới địa điểm gốc trong thông báo.
- **AF19.3 — Duyệt thay đổi lớn (re-approval):** Địa điểm ở PENDING_RE-APPROVAL (từ UC15) → approve thì áp info mới lên bản public.

**EF**
- **EF19.1 — Địa điểm bị người submit rút:** Không còn trong hàng đợi → bỏ qua.

**BR**
- **BR19.1** Mọi action Admin được ghi audit (ai, khi nào, lý do).
- **BR19.2** Approve → M2 +điểm; Reject vi phạm → M2 −điểm.

---

## UC20 — Xét duyệt yêu cầu Claim 🔴

- **Actor chính:** Admin
- **Extends:** UC25 (dispute). **Includes:** M3.
- **Mô tả:** Admin đối chiếu bằng chứng claim (OTP + on-site proof) và cấp quyền sở hữu.
- **Trigger:** Mở Claim Approval Queue.
- **Pre-conditions:** Có claim status PENDING.
- **Post-conditions:** Claim APPROVED (gán owner) hoặc REJECTED; Vendor được thông báo.

**MF**
1. Admin mở hàng đợi claim.
2. Chọn 1 claim, xem trạng thái OTP + bằng chứng tại chỗ (+ giấy phép nếu có).
3. Đối chiếu bằng chứng với địa điểm.
4. Bấm Approve → gán owner_id = Vendor, claim APPROVED.
5. **M3:** thông báo Vendor "bạn đã sở hữu địa điểm X".

**AF**
- **AF20.1 — Reject:** Tại bước 4, Admin Reject + lý do (vd bằng chứng yếu) → claim REJECTED; M3 thông báo; Vendor có thể bổ sung & gửi lại (tạo claim mới, không ghi đè cũ).
- **AF20.2 — Yêu cầu bổ sung:** Admin để claim ở trạng thái chờ bổ sung thay vì reject hẳn.

**EF**
- **EF20.1 — «extend» Địa điểm đã có chủ khi xét:** Phát hiện đã có owner khác → chuyển sang UC25 (dispute) thay vì approve trực tiếp.

**BR**
- **BR20.1** Chỉ approve khi OTP đã verify + bằng chứng tại chỗ khớp địa điểm.
- **BR20.2** Reject claim → giữ nguyên record cũ, claim mới tạo riêng (không ghi đè).

---

## UC21 — Quản lý địa điểm 🟡

- **Actor chính:** Admin
- **Mô tả:** Admin sửa / ẩn / xóa (soft delete) địa điểm vi phạm.
- **Trigger:** Mở quản lý địa điểm hoặc xử lý từ report (UC22).
- **Pre-conditions:** Địa điểm tồn tại.
- **Post-conditions:** Địa điểm được chỉnh / ẩn / soft-delete.

**MF**
1. Admin tìm địa điểm cần xử lý.
2. Chọn hành động: sửa thông tin / ẩn (HIDDEN) / xóa (soft delete).
3. Xác nhận → hệ thống áp dụng + ghi audit.

**AF**
- **AF21.1 — Khôi phục:** Địa điểm HIDDEN → Admin restore về PUBLISHED.

**EF**
- **EF21.1 — Địa điểm đang có dispute:** Cảnh báo Admin trước khi xóa.

**BR**
- **BR21.1** Admin chỉ soft delete (đánh dấu is_deleted), không xóa cứng dữ liệu.
- **BR21.2** Mọi action ghi audit.

---

## UC22 — Xử lý report 🟡

- **Actor chính:** Admin
- **Includes:** M2 (trust), M3. **Liên kết:** UC21 (xử lý địa điểm), UC23 (xử lý user).
- **Mô tả:** Admin xem và xử lý báo cáo từ cộng đồng (UC11).
- **Trigger:** Mở Report Queue.
- **Pre-conditions:** Có report PENDING.
- **Post-conditions:** Report được resolve; có thể kéo theo sửa/ẩn địa điểm, gỡ review, hoặc phạt user.

**MF**
1. Admin mở hàng đợi report, xem loại + mô tả + đối tượng.
2. Điều tra đối tượng bị báo cáo.
3. Chọn xử lý: sửa thông tin / ẩn địa điểm (UC21) / gỡ review / bỏ qua.
4. **M2:** nếu report đúng → +điểm người report; nếu vu cáo → −điểm người report.
5. Đóng report; **M3** thông báo kết quả (nếu cần).

**AF**
- **AF22.1 — Vi phạm nghiêm trọng:** Tại bước 3, kéo sang UC23 để cảnh cáo/ban user vi phạm.
- **AF22.2 — Report là tranh chấp ownership:** Chuyển sang UC25.
- **AF22.3 — Gỡ review vi phạm:** Review chuyển trạng thái removed-by-admin; rating trung bình tính lại.

**EF**
- **EF22.1 — Đối tượng đã bị xử lý trước đó:** Đóng report là "đã xử lý".

**BR**
- **BR22.1** Vendor không xóa được review; chỉ Admin gỡ qua UC22.
- **BR22.2** Mọi action ghi audit.

---

## UC23 — Quản lý tài khoản người dùng 🔴

- **Actor chính:** Admin
- **Mô tả:** Admin ban / cảnh cáo / phân quyền user và điều chỉnh trust score thủ công.
- **Trigger:** Mở User Management.
- **Pre-conditions:** Đã đăng nhập với quyền Admin.
- **Post-conditions:** Trạng thái / quyền / trust của user được cập nhật.

**MF**
1. Admin tìm user.
2. Chọn hành động: cảnh cáo / ban / đổi role / điều chỉnh trust_score.
3. Nhập lý do, xác nhận → áp dụng + ghi audit.

**AF**
- **AF23.1 — Gỡ ban:** Admin bỏ trạng thái ban của user.
- **AF23.2 — Điều chỉnh trust thủ công:** Admin tăng/giảm trust_score (vd phục hồi sau khiếu nại).

**EF**
- **EF23.1 — Admin tự ban chính mình:** Bị chặn.
- **EF23.2 — Hệ thống chỉ còn 1 Admin:** Cảnh báo trước khi hạ quyền Admin cuối cùng.

**BR**
- **BR23.1** Admin không thể tự ban mình.
- **BR23.2** Hệ thống luôn có tối thiểu 2 Admin (chống lockout).
- **BR23.3** trust_level: Restricted (<0), New (0–T), Trusted (≥T) — ảnh hưởng quyền auto-publish.

---

## UC24 — Quản lý danh mục & tag 🔴

- **Actor chính:** Admin
- **Mô tả:** Admin CRUD category / subcategory / tag và bật/tắt hiển thị.
- **Trigger:** Mở Tag Management.
- **Pre-conditions:** Quyền Admin.
- **Post-conditions:** Danh mục/tag được cập nhật.

**MF**
1. Admin mở quản lý danh mục & tag.
2. Thêm / sửa / xóa category, subcategory, tag.
3. Bật/tắt visibility của tag.
4. Lưu → cập nhật + ghi audit.

**AF**
- **AF24.1 — Ẩn tag thay vì xóa:** Tag đang gắn với địa điểm → khuyến nghị ẩn (tắt visibility) thay vì xóa.

**EF**
- **EF24.1 — Xóa tag đang được dùng:** Cảnh báo số địa điểm bị ảnh hưởng trước khi cho xóa.

**BR**
- **BR24.1** Tag có cờ visibility bật/tắt.
- **BR24.2** Mọi action ghi audit.

---

## UC25 — Xử lý tranh chấp ownership 🔴

- **Actor chính:** Admin
- **Mô tả:** Admin xử lý tranh chấp quyền sở hữu (giả danh chủ / nhiều bên claim / report chủ sai). Quyết định giữ / chuyển / thu hồi ownership.
- **Trigger:** Từ UC20 (địa điểm đã có chủ khi xét claim) hoặc UC11/UC22 (report chủ sai).
- **Pre-conditions:** Tồn tại tranh chấp về owner của một địa điểm.
- **Post-conditions:** Owner được giữ / chuyển sang bên khác / thu hồi (địa điểm về no-owner).

**MF**
1. Admin mở hồ sơ tranh chấp, xem bằng chứng các bên (OTP, on-site proof, giấy phép nếu có).
2. Đối chiếu mức độ mạnh của bằng chứng từng bên.
3. Ra quyết định:
   - Giữ chủ hiện tại → đóng tranh chấp.
   - Chuyển quyền → set owner_id = bên có bằng chứng mạnh hơn.
   - Thu hồi → REVOKE, địa điểm về trạng thái no-owner.
4. **M3:** thông báo các bên liên quan; ghi audit.

**AF**
- **AF25.1 — Yêu cầu bổ sung bằng chứng:** Tại bước 2, Admin tạm hoãn, yêu cầu bên claim bổ sung trước khi quyết.
- **AF25.2 — Thu hồi do vi phạm:** Phát hiện owner hiện tại giả mạo → REVOKE + cân nhắc cảnh cáo/ban qua UC23.

**EF**
- **EF25.1 — Cả hai bên bằng chứng yếu:** Giữ trạng thái no-owner (không cấp cho ai), đóng tranh chấp.

**BR**
- **BR25.1** Bằng chứng kiểm soát vật lý mạnh hơn được ưu tiên.
- **BR25.2** Sau khi REVOKE, địa điểm trở lại community-owned, mở cho claim mới.

---

## UC25a — Yêu cầu quyền truy cập (Request Access) 🔴

- **Actor chính:** Vendor
- **Includes:** M3 (notification)
- **Mô tả:** Vendor yêu cầu quyền sở hữu địa điểm đã có chủ, dựa trên mô hình Google Business Profile. Chủ hiện tại có 3 ngày phản hồi; nếu không phản hồi, Vendor tự xác nhận quyền sở hữu.
- **Trigger:** Vendor bấm "Yêu cầu quyền truy cập" trên trang chi tiết địa điểm có chủ.
- **Pre-conditions:** Vendor đã đăng nhập & verify SĐT; địa điểm đã có owner; không có request-access PENDING nào cho địa điểm này.
- **Post-conditions:** Tạo dispute loại REQUEST_ACCESS; chủ hiện tại được thông báo.

**MF**
1. Vendor bấm "Yêu cầu quyền truy cập" trên địa điểm.
2. Hệ thống hiển thị form: lý do yêu cầu, upload bằng chứng (ảnh biển hiệu, giấy tờ kinh doanh).
3. Vendor gửi yêu cầu → hệ thống tạo dispute REQUEST_ACCESS.
4. **M3:** thông báo cho chủ hiện tại "Có người yêu cầu quyền sở hữu địa điểm X. Vui lòng phản hồi trong 3 ngày."
5. Chủ hiện tại phản hồi:
   - **Đồng ý:** owner_id chuyển sang Vendor; dispute OWNER_APPROVED; **M3** thông báo Vendor.
   - **Từ chối:** dispute OWNER_REJECTED; **M3** thông báo Vendor + hướng dẫn kháng nghị lên Admin.
   - **Không phản hồi sau 3 ngày:** hệ thống tự chuyển quyền (AUTO_TRANSFER); owner_id = Vendor; **M3** thông báo cả hai.

**AF**
- **AF25a.1 — Gửi lại sau bị từ chối:** Vendor tạo request-access mới (không ghi đè record cũ), bắt đầu lại quy trình 3 ngày.

**EF**
- **EF25a.1 — Vendor là chủ hiện tại:** Chặn, hiển thị "Bạn đã là chủ địa điểm này".
- **EF25a.2 — Đã có request PENDING:** Chặn, hiển thị "Bạn đã gửi yêu cầu, đang chờ phản hồi".
- **EF25a.3 — Hết hạn 3 ngày nhưng hệ thống lỗi:** Admin có thể thủ công chuyển quyền.

**BR**
- **BR25a.1** Owner có 3 ngày phản hồi yêu cầu; hết hạn → Vendor tự xác nhận.
- **BR25a.2** Chỉ 1 request-access PENDING cho mỗi địa điểm tại một thời điểm.
- **BR25a.3** Request-access bị từ chối → Vendor có thể gửi lại (tạo dispute mới).
- **BR25a.4** Yêu cầu bằng chứng kiểm soát vật lý (ảnh biển hiệu tại địa điểm).

---

## UC25b — Hợp nhất địa điểm trùng lặp (Merge) 🔴

- **Actor chính:** Admin
- **Includes:** M3 (notification)
- **Mô tả:** Admin hợp nhất hai địa điểm trùng lặp thành một. Địa điểm chính giữ thông tin, review từ cả hai được gộp.
- **Trigger:** Từ UC25 (DUPLICATE_LOCATION) hoặc UC22 (report trùng lặp) hoặc UC25d (nhiều doanh nghiệp cùng địa chỉ).
- **Pre-conditions:** Hai địa điểm được xác nhận là cùng một doanh nghiệp.
- **Post-conditions:** Địa điểm phụ bị xóa/bỏ; review + view_count gộp vào địa điểm chính.

**MF**
1. Admin chọn 2 địa điểm nghi trùng.
2. Hệ thống hiển thị so sánh: tên, địa chỉ, ảnh, tọa độ, review.
3. Admin xác nhận trùng → chọn địa điểm chính (giữ thông tin).
4. Hệ thống gộp review từ địa điểm phụ sang địa điểm chính.
5. Cảnh báo: "Review reply có thể bị mất khi hợp nhất" (BR-58).
6. Admin xác nhận → thực hiện merge:
   - Review chuyển sang địa điểm chính.
   - View_count = tổng cả hai.
   - Địa điểm phụ chuyển DELETED hoặc marked as merged.
7. **M3:** thông báo owner cả hai địa điểm (nếu có); ghi audit.

**AF**
- **AF25b.1 — Không trùng, là 2 doanh nghiệp khác nhau:** Admin xác nhận "không trùng" → dismiss dispute. Nếu cùng địa chỉ → yêu cầu bằng chứng biển hiệu khác biệt (UC25d).

**EF**
- **EF25b.1 — Địa điểm phụ đang có dispute khác:** Cảnh báo Admin trước khi merge.
- **EF25b.2 — Cả hai đều có owner khác nhau:** Admin cần quyết định owner cuối cùng trước khi merge.

**BR**
- **BR25b.1** Merge giữ tất cả review từ cả hai địa điểm.
- **BR25b.2** Review reply có thể bị mất khi merge (cảnh báo trước).
- **BR25b.3** Địa điểm chính giữ thông tin, địa điểm phụ bị xóa.
- **BR25b.4** View_count = tổng cả hai sau merge.

---

## UC25c — Kháng nghị đánh dấu trùng lặp (Appeal Duplicate) 🟡

- **Actor chính:** Vendor
- **Includes:** M3 (notification)
- **Mô tả:** Vendor kháng nghị khi địa điểm bị đánh dấu là trùng lặp (ẩn khỏi tìm kiếm/bản đồ). Phải cung cấp bằng chứng biển hiệu cố định tại địa điểm.
- **Trigger:** Vendor nhận thông báo "Địa điểm X bị đánh dấu trùng lặp".
- **Pre-conditions:** Địa điểm bị is_duplicate = true; không có kháng nghị PENDING nào.
- **Post-conditions:** Tạo dispute APPEAL_DUPLICATE; Admin xem xét.

**MF**
1. Vendor mở thông báo, xem lý do đánh dấu trùng lặp.
2. Vendor bấm "Kháng nghị".
3. Hệ thống hiển thị form: upload ảnh biển hiệu cố định tại địa điểm (chụp thực tế).
4. Vendor gửi kháng nghị → hệ thống tạo dispute APPEAL_DUPLICATE.
5. Admin xem xét bằng chứng:
   - **Hợp lệ:** bỏ đánh dấu trùng (is_duplicate = false), khôi phục hiển thị; APPEAL_APPROVED; **M3**.
   - **Không hợp lệ:** giữ nguyên; APPEAL_REJECTED; **M3**.

**AF**
- **AF25c.1 — Có giấy phép kinh doanh:** Vendor upload giấy phép → bằng chứng mạnh hơn, Admin ưu tiên duyệt.

**EF**
- **EF25c.1 — Đã có kháng nghị PENDING:** Chặn gửi thêm.
- **EF25c.2 — Ảnh không rõ biển hiệu:** Admin reject, yêu cầu ảnh rõ hơn.

**BR**
- **BR25c.1** Kháng nghị phải có bằng chứng biển hiệu cố định tại địa điểm.
- **BR25c.2** Giấy phép kinh doanh là bằng chứng bổ sung (không bắt buộc).
- **BR25c.3** Chỉ 1 kháng nghị PENDING cho mỗi địa điểm.

---

## UC25d — Nhiều doanh nghiệp cùng địa chỉ 🟡

- **Actor chính:** Admin
- **Mô tả:** Admin xử lý khi nhiều địa điểm cùng tọa độ hoặc cùng địa chỉ, xác định là trùng lặp hay là 2 doanh nghiệp riêng biệt.
- **Trigger:** Hệ thống phát hiện nhiều địa điểm cùng tọa độ/địa chỉ (M1) hoặc từ UC22 (report).
- **Pre-conditions:** Nhiều địa điểm cùng địa chỉ.
- **Post-conditions:** Quyết định: merge (trùng lặp) / cho phép tồn tại (khác nhau).

**MF**
1. Admin mở danh sách địa điểm cùng địa chỉ (hoặc hệ thống flag).
2. Admin kiểm tra:
   - **Cùng doanh nghiệp:** → merge (UC25b).
   - **Khác doanh nghiệp:** yêu cầu bằng chứng biển hiệu cố định khác biệt.
3. Nếu biển hiệu rõ ràng → cho phép cả hai tồn tại.
4. Nếu không có biển hiệu khác biệt → merge hoặc ẩn một địa điểm.

**AF**
- **AF25d.1 — Cả hai đều community-owned:** Merge vào 1 địa điểm.
- **AF25d.2 — Một có owner, một không:** Ưu tiên giữ địa điểm có owner.

**EF**
- **EF25d.1 — Không có biển hiệu nào:** Khó xác định → Admin yêu cầu bằng chứng bổ sung hoặc giữ cả hai ở trạng thái HIDDEN.

**BR**
- **BR25d.1** Nhiều doanh nghiệp cùng địa chỉ được phép nếu tên khác + biển hiệu cố định khác biệt.
- **BR25d.2** Cùng doanh nghiệp, nhiều dịch vụ → không tạo địa điểm riêng (BR-60).

---

## UC26 — Xem báo cáo tổng quan 🟢

- **Actor chính:** Admin
- **Mô tả:** Admin xem thống kê tổng quan hệ thống (tối giản).
- **Trigger:** Mở Dashboard tổng quan.
- **Pre-conditions:** Quyền Admin.
- **Post-conditions:** Hiển thị số liệu tổng quan.

**MF**
1. Admin mở Dashboard tổng quan.
2. Hệ thống hiển thị: tổng số user, tổng số địa điểm (theo status), tổng số review.

**AF**
- **AF26.1 — Lọc theo khoảng thời gian:** Xem số liệu theo tháng.

**EF**
- **EF26.1 — Dữ liệu rỗng (giai đoạn đầu):** Hiển thị 0.

**BR**
- **BR26.1** Phiên bản MVP chỉ gồm các chỉ số đếm cơ bản, không biểu đồ phức tạp.

---

*Use Case Specification — Campus Local Guide. 30 use cases (26 gốc + 4 mới: UC25a/25b/25c/25d). Mọi luồng đã loại bỏ Community Posts (gộp vào Review) và AI actor (dedup là chức năng rule-based nội bộ), theo Specs v2.0. Dispute resolution mở rộng theo mô hình Google Business Profile.*
