# Campus Local Guide — Master Business Specification

> **Vai trò:** Single source of truth để xây toàn bộ dự án. Mọi quyết định nghiệp vụ chuẩn nằm ở đây.
> **Mức:** Business / functional level. **Không** chứa code, schema SQL, hay API contract.
> **Thay thế:** `Campus-Local-Guide-Specs-v2.md` và `Campus-Local-Guide-UseCase-Specs.md` (đã gộp vào tài liệu này).

---

## 0. Cách đọc tài liệu

Tài liệu gồm 12 phần. Khi build, đọc theo thứ tự:
1. **Domain objects** (P2) — hiểu dữ liệu nào tồn tại.
2. **Status & state machines** (P3) — vòng đời từng đối tượng.
3. **Use cases** (P4) — luồng nghiệp vụ; mỗi luồng tham chiếu rule bằng mã **BR-xx**.
4. **Các catalog tập trung** (P5–P11) — rule, trust, validation, quota, quyền, notification, cross-cutting.

Mọi rule được đánh số toàn cục **BR-01, BR-02, …** và được tham chiếu trong use case. Khi sửa rule, chỉ sửa ở P5.

**Quy ước flow:** MF = Main Flow · AF = Alternative Flow · EF = Exception Flow.
**Priority:** MUST · SHOULD · COULD.

---

## 1. Tổng quan & phạm vi

Ứng dụng hyperlocal tổng hợp địa điểm quanh khu sinh viên Hòa Lạc. Customer đóng góp + đánh giá; Vendor claim & quản lý địa điểm; Admin kiểm duyệt.

- **Actors:** Customer, Vendor, Admin.
- **External systems** (không phải actor): Goong Maps API, Email Service, Supabase Storage.
- **Không có:** AI actor, community posts, tính năng bán hàng.
- **Phạm vi địa lý:** nội dung giới hạn trong bán kính quanh khu Hòa Lạc (xem BR-40).
- **Nền tảng:** mobile-first.

---

## 2. Domain Objects (góc nhìn nghiệp vụ)

> Mô tả **dữ liệu nghiệp vụ** mỗi khái niệm mang, KHÔNG phải schema. Không kiểu dữ liệu, không khóa, không bảng.

| Đối tượng | Thuộc tính nghiệp vụ chính | Trạng thái / quan hệ |
|---|---|---|
| **User** | email, mật khẩu (đã mã hóa), vai trò (Customer/Vendor/Admin), tên, avatar, SĐT, cờ SĐT-đã-verify, trust_score, trust_level, trạng thái tài khoản | trạng thái: ACTIVE/WARNED/BANNED |
| **Location** | tên, mô tả, tọa độ (lat/long), độ chính xác định vị, địa chỉ, ảnh (1–5), nguồn (Customer/Vendor-submitted), chủ sở hữu (có/không), cờ nghi-trùng, lượt xem, thời điểm tạo/duyệt | trạng thái: xem P3.1; ownership: xem P3.2 |
| **Category / SubCategory** | tên, mô tả, cờ hiển thị | SubCategory thuộc Category |
| **Tag** | tên, cờ hiển thị | gắn n-n với Location |
| **Review** | rating (1–5), nội dung, ảnh (0–3), người viết, địa điểm | trạng thái: xem P3.3; có tối đa 1 Reply |
| **Reply** | nội dung, người trả lời (Vendor), thuộc 1 Review | 1 reply/review |
| **Product** | tên, ảnh, mô tả, giá (tùy chọn) + disclaimer locked, thuộc 1 Location | — |
| **Claim** | người claim (Vendor), địa điểm, trạng thái OTP, bằng chứng tại chỗ, giấy phép (tùy chọn), ghi chú | trạng thái: xem P3.4 |
| **Report** | người báo cáo, đối tượng (địa điểm/review), loại, mô tả, kết quả xử lý | trạng thái: xem P3.5 |
| **Dispute** | địa điểm, loại tranh chấp, các bên liên quan, bằng chứng từng bên, quyết định, thời hạn phản hồi | trạng thái: xem P3.6; loại: OWNER_WRONG / DUPLICATE_LOCATION / SAME_ADDRESS / REQUEST_ACCESS / MERGE_REQUEST / APPEAL_DUPLICATE |
| **Merge** | địa điểm nguồn, địa điểm đích, số review gộp, thời điểm, admin thực hiện | kết quả của dispute MERGE_REQUEST |
| **Bookmark** | người dùng, địa điểm | 1 cặp duy nhất/người |
| **Notification** | người nhận, loại sự kiện, nội dung, đã đọc/chưa | gắn với 1 đối tượng nguồn |
| **AuditLog** | actor (Admin), hành động, đối tượng, thời điểm, lý do | ghi mọi action Admin |
| **TrustEvent** | người dùng, loại sự kiện, điểm +/-, thời điểm | nguồn gốc thay đổi trust_score |

---

## 3. Status & State Machines

### 3.1 Location.status

| Status | Ý nghĩa |
|---|---|
| SUBMITTED | Vừa gửi, chờ Admin duyệt |
| PUBLISHED | Hiển thị công khai |
| REJECTED | Bị từ chối |
| HIDDEN | Bị Admin ẩn tạm |
| PENDING_RE_APPROVAL | Vendor sửa thay đổi lớn, chờ duyệt lại |
| DELETED | Soft delete |

```
SUBMITTED --approve--> PUBLISHED --hide--> HIDDEN --restore--> PUBLISHED
SUBMITTED --reject--> REJECTED
PUBLISHED --Vendor đổi tên/địa chỉ--> PENDING_RE_APPROVAL --approve--> PUBLISHED
(bất kỳ) --Admin xóa--> DELETED
```

### 3.2 Location ownership

```
no-owner (community-owned)
   --claim approved (UC20)--> owned (owner_id = Vendor)
owned --Vendor release (UC15)--> no-owner
owned --Admin revoke (UC25)--> no-owner
```

### 3.3 Review.status

```
PUBLISHED --tác giả sửa--> PUBLISHED (edited)
PUBLISHED --tác giả xóa--> DELETED
PUBLISHED --Admin gỡ vi phạm--> REMOVED_BY_ADMIN
```

### 3.4 Claim.status

```
PENDING --approve--> APPROVED --Vendor release--> RELEASED
PENDING --reject--> REJECTED
APPROVED --Admin revoke--> REVOKED   (kéo theo Location về no-owner)
```

### 3.5 Report.status

```
PENDING --xử lý hợp lệ--> RESOLVED
PENDING --bác bỏ (vu cáo/không hợp lệ)--> DISMISSED
```

### 3.6 Dispute.status & dispute_type

**dispute_type:**
- `OWNER_WRONG` — có người cho rằng chủ hiện tại không đúng
- `DUPLICATE_LOCATION` — hai địa điểm là cùng một doanh nghiệp
- `SAME_ADDRESS` — nhiều doanh nghiệp cùng địa chỉ
- `REQUEST_ACCESS` — Vendor yêu cầu quyền truy cập từ chủ hiện tại
- `MERGE_REQUEST` — yêu cầu hợp nhất hai địa điểm trùng lặp
- `APPEAL_DUPLICATE` — kháng nghị khi bị đánh dấu trùng lặp

**State machine theo loại:**

```
=== OWNER_WRONG / SAME_ADDRESS ===
OPEN --giữ chủ cũ--> RESOLVED_KEEP
OPEN --chuyển quyền--> RESOLVED_TRANSFER
OPEN --thu hồi--> RESOLVED_REVOKE   (Location về no-owner)
OPEN --yêu cầu bằng chứng--> PENDING_EVIDENCE --nộp đủ--> OPEN

=== REQUEST_ACCESS ===
REQUEST_ACCESS --chủ đồng ý--> OWNER_APPROVED (gán owner mới)
REQUEST_ACCESS --chủ từ chối--> OWNER_REJECTED (có thể kháng nghị lên Admin)
REQUEST_ACCESS --không phản hồi 3 ngày--> AUTO_TRANSFER (tự chuyển quyền)

=== DUPLICATE_LOCATION / MERGE_REQUEST ===
OPEN --xác nhận trùng--> RESOLVED_MERGE (hợp nhất 2 địa điểm)
OPEN --không trùng--> DISMISSED

=== APPEAL_DUPLICATE ===
APPEAL_DUPLICATE --kháng nghị hợp lệ--> APPEAL_APPROVED (bỏ đánh dấu trùng)
APPEAL_DUPLICATE --kháng nghị không hợp lệ--> APPEAL_REJECTED
```

### 3.7 User.status & trust_level

```
ACTIVE --cảnh cáo--> WARNED --ban--> BANNED --unban--> ACTIVE

trust_level suy ra từ trust_score:
  RESTRICTED : trust_score < 0
  NEW        : 0 ≤ trust_score < T
  TRUSTED    : trust_score ≥ T        (T = 30, xem P6)
```

---

## 4. Use Case Specifications (30 UC — 26 gốc + 4 dispute: UC25a/b/c/d)

> Mỗi UC chỉ liệt kê luồng + tham chiếu rule (**BR-xx** ở P5). Validation chi tiết ở P7, quyền ở P9, notification ở P10.

### A. Authentication

**UC01 — Đăng ký tài khoản** · Customer, Vendor · MUST
- Trigger: bấm "Đăng ký". Pre: email hợp lệ chưa tồn tại. Post: tài khoản tạo (trust_score=0); Vendor thì SĐT verified; tự đăng nhập.
- MF: (1) nhập email/mật khẩu/vai trò; (2) Vendor nhập SĐT; (3) validate (BR-01); (4) Vendor verify OTP (BR-02, BR-03); (5) tạo tài khoản, mã hóa mật khẩu (BR-04), đăng nhập.
- AF: **AF01.1** Customer bỏ SĐT → không cần OTP.
- EF: **EF01.1** email tồn tại; **EF01.2** mật khẩu yếu/không khớp; **EF01.3** OTP sai/hết hạn; **EF01.4** SĐT đã verify cho người khác.

**UC02 — Đăng nhập / Đăng xuất** · All · MUST
- Pre: có tài khoản. Post: có/hủy phiên.
- MF: (1) nhập email/mật khẩu; (2) xác thực; (3) cấp phiên theo vai trò; (4) đăng xuất → hủy phiên.
- AF: **AF02.1** phiên còn hạn → vào thẳng.
- EF: **EF02.1** sai thông tin (báo chung); **EF02.2** sai 5 lần → khóa 15' (BR-05); **EF02.3** tài khoản BANNED → chặn (BR-06).

**UC03 — Quên / Reset mật khẩu** · Customer, Vendor · MUST
- MF: (1) nhập email; (2) gửi link reset; (3) nhập mật khẩu mới; (4) cập nhật + vô hiệu phiên cũ (BR-07).
- AF: **AF03.1** email không tồn tại → vẫn báo "đã gửi nếu tồn tại".
- EF: **EF03.1** link hết hạn/đã dùng (BR-08); **EF03.2** mật khẩu mới không hợp lệ.

**UC04 — Quản lý hồ sơ** · All · MUST
- MF: (1) xem hồ sơ; (2) sửa tên/avatar/SĐT; (3) lưu.
- AF: **AF04.1** Vendor đổi SĐT → verify OTP số mới (BR-09); **AF04.2** upload avatar qua Supabase.
- EF: **EF04.1** file ảnh không hợp lệ (BR-31); **EF04.2** OTP số mới sai → giữ số cũ. (BR-10: không đổi email.)

### B. Customer

**UC05 — Tìm kiếm & xem địa điểm** · Customer, Guest · MUST
- Pre: có địa điểm PUBLISHED. Post: hiển thị kết quả.
- MF: (1) lấy vị trí (P11.4), tải địa điểm quanh khu vực; (2) map/list toggle; (3) nhập từ khóa/filter; (4) trả kết quả; (5) chọn → UC06.
- AF: **AF05.1** không kết quả → gợi ý đóng góp (UC07); **AF05.2** zoom rộng → clustering (BR-41); **AF05.3** Guest → action ghi cần login (BR-21).
- EF: **EF05.1** không lấy được vị trí → mặc định trung tâm Hòa Lạc; **EF05.2** lỗi Goong → list-only. (BR-11: chỉ hiện PUBLISHED.)

**UC06 — Xem chi tiết địa điểm** · Customer, Guest · MUST
- Post: tăng view_count (BR-12).
- MF: (1) tải chi tiết; (2) rating TB + review (+ reply); (3) sản phẩm + disclaimer (BR-16); (4) nút Bookmark/Share/Report/Review + map mini; (5) +view_count.
- AF: **AF06.1** đã claimed → badge "đã xác minh", cho Vendor reply; **AF06.2** chưa claimed → gợi ý Claim (UC13).
- EF: **EF06.1** HIDDEN/DELETED → "không khả dụng".

**UC07 — Đóng góp địa điểm mới** · Customer · MUST · «include» M1, UC19
- Pre: đã login; trust_level ≠ RESTRICTED (BR-26). Post: Location SUBMITTED vào hàng đợi.
- MF: (1) nhập tên/mô tả/tag; (2) ghim vị trí/địa chỉ; (3) ảnh 1–5 (BR-32); (4) **M1** dedup (BR-13); (5) xác nhận → SUBMITTED; (6) thông báo + UC19.
- AF: **AF07.1** nghi trùng (BR-13) → chọn "không trùng" (gắn cờ, tiếp) hoặc "xem [X]"; **AF07.2** định vị kém (BR-42) → kéo pin tay; **AF07.3** TRUSTED → fast-track (BR-25).
- EF: **EF07.1** thiếu trường/ảnh; **EF07.2** vượt 3 địa điểm/ngày (BR-22); **EF07.3** upload ảnh lỗi → giữ data.

**UC08 — Bookmark** · Customer · SHOULD
- MF: (1) bấm Bookmark; (2) lưu; (3) xem trang "Đã lưu".
- AF: **AF08.1** bỏ bookmark. EF: **EF08.1** Guest → login. (BR-23: 1 cặp/người.)

**UC09 — Chia sẻ địa điểm** · Customer · COULD
- MF: (1) bấm Share; (2) tạo deeplink + copy; (3) người nhận mở → UC06.
- AF: **AF09.1** copy clipboard. EF: **EF09.1** địa điểm bị ẩn → "không khả dụng". (BR-11.)

**UC10 — Viết & quản lý đánh giá** · Customer · MUST · «extend» UC17
- Pre: login; địa điểm không phải của mình. Post: review hiển thị; rating TB tính lại.
- MF: (1) bấm "Viết review"; (2) rating + nội dung ≥20 ký tự (BR-33) + ảnh ≤3 (BR-34); (3) hiển thị ngay; (4) tính lại rating TB; (5) địa điểm claimed → báo Vendor.
- AF: **AF10.1** đã có review → mở Edit (BR-17); **AF10.2** xóa review → tính lại rating; **AF10.3** chứa từ cấm → hiển thị + gắn cờ (UC22).
- EF: **EF10.1** quá ngắn/thiếu rating; **EF10.2** Vendor review chính địa điểm mình → từ chối (BR-18). (BR-19: review survived → M2 +điểm.)

**UC11 — Report địa điểm / review** · Customer · SHOULD · «include» UC22
- MF: (1) bấm Report; (2) chọn loại (sai info/spam/đóng cửa/chủ sai/khác); (3) mô tả; (4) tạo PENDING → UC22.
- AF: **AF11.1** loại "chủ sở hữu sai" → định tuyến UC25.
- EF: **EF11.1** report trùng (BR-24); **EF11.2** Guest → login. (BR-27: vu cáo → M2 −điểm.)

**UC12 — Xem top trending** · Customer · COULD
- MF: (1) mở Trending; (2) tính điểm (view + review + recency); (3) hiển thị → UC06.
- AF: **AF12.1** lọc theo category. EF: **EF12.1** thiếu data → hiện mới nhất. (BR-11.)

### C. Vendor

**UC13 — Claim địa điểm** · Vendor · MUST · «include» UC20
- Pre: Vendor login & SĐT verified; địa điểm PUBLISHED & chưa có chủ. Post: Claim PENDING.
- MF: (1) bấm Claim; (2) form đại diện/SĐT/email; (3) verify OTP số trên listing (BR-02); (4) upload bằng chứng tại chỗ geotagged + mã (BR-14); (5) (tùy chọn) giấy phép; (6) cam kết → gửi; (7) PENDING → UC20.
- AF: **AF13.1** bỏ giấy phép (vẫn hợp lệ — BR-15); **AF13.2** có giấy phép → bằng chứng mạnh.
- EF: **EF13.1** đã có chủ → chặn, gợi ý report nếu nghi chủ sai (UC11→UC25); **EF13.2** OTP sai/hết hạn; **EF13.3** thiếu bằng chứng tại chỗ. (BR-28: 1 owner/địa điểm; BR-15: verify = kiểm soát vật lý.)

**UC14 — Đăng ký địa điểm mới (Vendor)** · Vendor · SHOULD · «include» M1, UC19
- Post: Location SUBMITTED (đánh dấu Vendor); approve → tự gán owner (BR-29).
- MF: (1) nhập info + vị trí + ảnh; (2) **M1** dedup; (3) xác nhận → SUBMITTED; (4) UC19 → approve set owner.
- AF: **AF14.1** trùng địa điểm chưa chủ → gợi ý dùng UC13.
- EF: **EF14.1** thiếu trường/ảnh; **EF14.2** định vị kém → kéo pin (BR-42).

**UC15 — Quản lý thông tin địa điểm sở hữu** · Vendor · MUST
- Pre: Vendor sở hữu ≥1 địa điểm. Post: info cập nhật (có thể chờ duyệt lại).
- MF: (1) mở địa điểm; (2) sửa giờ/mô tả/ảnh/SĐT; (3) lưu.
- AF: **AF15.1** đổi tên/địa chỉ → PENDING_RE_APPROVAL, public giữ info cũ (BR-30); **AF15.2** ẩn địa điểm (set inactive).
- EF: **EF15.1** upload ảnh lỗi; **EF15.2** bị revoke quyền → chặn sửa. (BR-35: Vendor không xóa cứng.)

**UC16 — Quản lý sản phẩm** · Vendor · SHOULD
- MF: (1) tab Sản phẩm; (2) CRUD tên/ảnh/mô tả/giá; (3) lưu + disclaimer (BR-16).
- AF: **AF16.1** không nhập giá. EF: **EF16.1** vượt 50 sản phẩm (BR-37). (BR-36: không bán hàng.)

**UC17 — Phản hồi review** · Vendor · SHOULD · «extend» của UC10
- Pre: Vendor sở hữu địa điểm. MF: (1) xem review; (2) viết reply; (3) hiển thị.
- AF: **AF17.1** sửa reply. EF: **EF17.1** reply lần 2 → chặn (BR-38). (BR-39: chỉ reply địa điểm sở hữu.)

**UC18 — Xem thống kê địa điểm** · Vendor · COULD
- MF: (1) tab Thống kê; (2) hiển thị view/số review/rating TB.
- AF: **AF18.1** lọc 7/30 ngày. EF: **EF18.1** chưa có data → 0.

### D. Admin

**UC19 — Duyệt địa điểm đóng góp** · Admin · MUST · «include» M2, M3
- Pre: có Location SUBMITTED. Post: PUBLISHED/REJECTED; người submit được báo.
- MF: (1) mở hàng đợi; (2) xem chi tiết + cờ nghi trùng; (3) Approve → PUBLISHED; (4) **M2** +điểm; **M3** báo "đã duyệt".
- AF: **AF19.1** Reject + lý do → REJECTED, **M3** báo lý do, **M2** −điểm, cho sửa & gửi lại; **AF19.2** reject do trùng → kèm link gốc; **AF19.3** duyệt PENDING_RE_APPROVAL → áp info mới.
- EF: **EF19.1** đã bị rút. (BR-43 audit; BR-44 trust.)

**UC20 — Xét duyệt yêu cầu Claim** · Admin · MUST · «extend» UC25, «include» M3
- Pre: có Claim PENDING. Post: APPROVED (gán owner) / REJECTED.
- MF: (1) mở hàng đợi; (2) xem OTP + bằng chứng (+ giấy phép); (3) đối chiếu; (4) Approve → set owner, APPROVED; (5) **M3** báo Vendor.
- AF: **AF20.1** Reject + lý do → REJECTED, cho gửi lại (claim mới, không ghi đè — BR-46); **AF20.2** yêu cầu bổ sung.
- EF: **EF20.1** «extend» đã có chủ khác khi xét → chuyển UC25. (BR-45: chỉ approve khi OTP verified + bằng chứng khớp.)

**UC21 — Quản lý địa điểm** · Admin · SHOULD
- MF: (1) tìm địa điểm; (2) sửa/ẩn/soft-delete; (3) xác nhận + audit.
- AF: **AF21.1** restore HIDDEN→PUBLISHED. EF: **EF21.1** đang có dispute → cảnh báo. (BR-47 soft delete; BR-43 audit.)

**UC22 — Xử lý report** · Admin · SHOULD · «include» M2, M3
- Pre: có Report PENDING. Post: RESOLVED/DISMISSED; có thể kéo theo UC21/UC23.
- MF: (1) mở hàng đợi; (2) điều tra; (3) xử lý: sửa/ẩn (UC21)/gỡ review/bỏ qua; (4) **M2** report đúng → +điểm reporter / vu cáo → −điểm; (5) đóng + **M3**.
- AF: **AF22.1** vi phạm nặng → UC23 (cảnh cáo/ban); **AF22.2** tranh chấp owner → UC25; **AF22.3** gỡ review → REMOVED_BY_ADMIN, tính lại rating.
- EF: **EF22.1** đã xử lý trước → DISMISSED "đã xử lý". (BR-48: chỉ Admin gỡ review.)

**UC23 — Quản lý tài khoản người dùng** · Admin · MUST
- MF: (1) tìm user; (2) cảnh cáo/ban/đổi role/chỉnh trust; (3) lý do + xác nhận + audit.
- AF: **AF23.1** gỡ ban; **AF23.2** chỉnh trust thủ công.
- EF: **EF23.1** tự ban mình → chặn (BR-49); **EF23.2** còn 1 Admin → cảnh báo trước khi hạ quyền (BR-50). (BR-51: trust_level tác động auto-publish.)

**UC24 — Quản lý danh mục & tag** · Admin · MUST
- MF: (1) mở quản lý; (2) CRUD category/sub/tag; (3) bật/tắt visibility; (4) lưu + audit.
- AF: **AF24.1** ẩn tag thay vì xóa. EF: **EF24.1** xóa tag đang dùng → cảnh báo số địa điểm ảnh hưởng. (BR-52 visibility.)

**UC25 — Xử lý tranh chấp ownership** · Admin · MUST · «include» M3
- Trigger: từ UC20 (đã có chủ) hoặc UC11/UC22 (report chủ sai). Pre: tồn tại tranh chấp. Post: giữ/chuyển/thu hồi owner.
- MF: (1) mở hồ sơ tranh chấp, xem bằng chứng các bên; (2) đối chiếu mức độ mạnh; (3) quyết định: RESOLVED_KEEP / RESOLVED_TRANSFER (set owner mới) / RESOLVED_REVOKE (về no-owner); (4) **M3** báo các bên + audit.
- AF: **AF25.1** yêu cầu bổ sung bằng chứng; **AF25.2** owner giả mạo → REVOKE + cân nhắc ban (UC23).
- EF: **EF25.1** cả hai bằng chứng yếu → giữ no-owner. (BR-53 ưu tiên kiểm soát vật lý; BR-54 revoke → mở claim mới.)

**UC25a — Yêu cầu quyền truy cập (Request Access)** · Vendor · MUST · «include» M3
- Mô tả: Vendor yêu cầu quyền sở hữu địa điểm đã có chủ, dựa trên mô hình Google Business Profile.
- Trigger: Vendor bấm "Yêu cầu quyền truy cập" trên địa điểm có chủ. Pre: Vendor đã login & verify SĐT; địa điểm đã có owner. Post: tạo dispute REQUEST_ACCESS.
- MF: (1) Vendor gửi yêu cầu + lý do + bằng chứng; (2) hệ thống gửi thông báo cho chủ hiện tại; (3) chủ hiện tại có 3 ngày phản hồi; (4) nếu đồng ý → gán owner mới (OWNER_APPROVED); (5) nếu từ chối → Vendor có thể kháng nghị lên Admin (OWNER_REJECTED); (6) nếu không phản hồi sau 3 ngày → Vendor tự xác nhận quyền sở hữu (AUTO_TRANSFER).
- AF: **AF25a.1** Vendor gửi lại yêu cầu mới sau khi bị từ chối (tạo dispute mới, không ghi đè).
- EF: **EF25a.1** Vendor là chủ hiện tại → chặn; **EF25a.2** đã có request PENDING → chặn. (BR-55 hết hạn 3 ngày; BR-62 chỉ 1 request PENDING/địa điểm.)

**UC25b — Hợp nhất địa điểm trùng lặp (Merge)** · Admin · MUST · «include» M3
- Mô tả: Admin hợp nhất hai địa điểm trùng lặp thành một, gộp review.
- Trigger: từ UC25 (DUPLICATE_LOCATION) hoặc UC22 (report trùng lặp). Pre: hai địa điểm cùng doanh nghiệp. Post: hợp nhất thành 1 địa điểm.
- MF: (1) Admin chọn 2 địa điểm trùng; (2) chọn địa điểm chính (giữ info); (3) hệ thống gộp review + view_count; (4) cảnh báo review reply có thể mất; (5) xóa/bỏ địa điểm phụ; (6) audit + **M3**.
- AF: **AF25b.1** hai doanh nghiệp khác nhau tại cùng địa chỉ → không hợp nhất, cho phép tồn tại nếu có biển hiệu khác biệt.
- EF: **EF25b.1** một địa điểm đang có dispute khác → cảnh báo trước khi merge. (BR-58 merge giữ review; BR-57 cùng địa chỉ nhưng khác tên → cho phép.)

**UC25c — Kháng nghị đánh dấu trùng lặp (Appeal Duplicate)** · Vendor · SHOULD · «include» M3
- Mô tả: Vendor kháng nghị khi địa điểm bị đánh dấu là trùng lặp (ẩn khỏi tìm kiếm).
- Trigger: Vendor nhận thông báo "Địa điểm bị đánh dấu trùng lặp". Pre: địa điểm bị is_duplicate = true. Post: kháng nghị APPEAL_DUPLICATE.
- MF: (1) Vendor xem lý do đánh dấu trùng; (2) nộp bằng chứng biển hiệu cố định tại địa điểm (ảnh); (3) Admin xem xét; (4) nếu hợp lệ → bỏ đánh dấu trùng, khôi phục hiển thị (APPEAL_APPROVED); (5) nếu không hợp lệ → giữ nguyên (APPEAL_REJECTED).
- AF: **AF25c.1** Vendor cung cấp giấy phép kinh doanh → bằng chứng mạnh hơn.
- EF: **EF25c.1** đã có kháng nghị PENDING → chặn gửi thêm. (BR-61 kháng nghị bằng biển hiệu; BR-56 trùng = ẩn khỏi tìm kiếm.)

**UC25d — Nhiều doanh nghiệp cùng địa chỉ** · Admin · SHOULD
- Mô tả: Admin xử lý khi nhiều doanh nghiệp tại cùng một địa chỉ.
- Trigger: hệ thống phát hiện nhiều địa điểm cùng tọa độ/địa chỉ (M1). Pre: nhiều địa điểm cùng địa chỉ. Post: quyết định cho phép/từ chối.
- MF: (1) Admin xem danh sách địa điểm cùng địa chỉ; (2) kiểm tra: cùng doanh nghiệp? → merge (UC25b); khác doanh nghiệp? → yêu cầu bằng chứng biển hiệu khác biệt; (3) cho phép nếu biển hiệu rõ ràng, từ chối nếu không.
- EF: **EF25d.1** cả hai đều là community-owned → gộp vào 1. (BR-57 biển hiệu khác biệt; BR-60 dịch vụ khác nhau → cùng 1 địa điểm.)

**UC26 — Xem báo cáo tổng quan** · Admin · COULD
- MF: (1) mở Dashboard; (2) hiển thị tổng user / địa điểm theo status / review.
- AF: **AF26.1** lọc theo tháng. EF: **EF26.1** data rỗng → 0.

---

## 5. Business Rules Catalog (tập trung)

**Auth & tài khoản**
- **BR-01** Email duy nhất, định dạng hợp lệ.
- **BR-02** Vendor bắt buộc verify SĐT (đăng ký & claim); Customer tùy chọn.
- **BR-03** OTP hết hạn 5 phút; tối đa 5 lần sai → tạm khóa gửi OTP.
- **BR-04** Mật khẩu lưu dạng mã hóa an toàn, không plain text.
- **BR-05** Sai mật khẩu 5 lần → khóa đăng nhập 15 phút.
- **BR-06** Tài khoản BANNED không được cấp phiên.
- **BR-07** Reset thành công → vô hiệu mọi phiên cũ.
- **BR-08** Link reset hết hạn 15 phút, dùng 1 lần.
- **BR-09** Vendor đổi SĐT phải verify OTP số mới.
- **BR-10** Không cho đổi email.

**Hiển thị & địa điểm**
- **BR-11** Chỉ địa điểm PUBLISHED hiển thị công khai / chia sẻ / trending.
- **BR-12** Mỗi lượt mở chi tiết tính 1 view (chống đếm trùng trong khoảng thời gian ngắn).
- **BR-13** Nghi trùng: name similarity > 0.8 **AND** distance < 50m → cảnh báo (không tự chặn).
- **BR-16** Trường giá luôn kèm disclaimer "Giá tham khảo", locked.

**Đóng góp**
- **BR-22** 1 Customer submit tối đa 3 địa điểm/ngày.
- **BR-25** trust_level TRUSTED → đóng góp fast-track/auto-publish.
- **BR-26** trust_level RESTRICTED → submit bị chặn/siết duyệt.
- **BR-44** Approve → M2 +điểm; reject vi phạm → M2 −điểm.

**Review**
- **BR-17** 1 user 1 review/địa điểm (cập nhật được, không tạo thêm).
- **BR-18** Vendor không review địa điểm của chính mình.
- **BR-19** Review survived → M2 +điểm người viết.
- **BR-48** Vendor không xóa review khách; chỉ Admin gỡ (UC22).

**Report & tranh chấp**
- **BR-24** 1 user 1 report PENDING/đối tượng/loại.
- **BR-27** Report bị xác định vu cáo → M2 −điểm reporter.
- **BR-53** Trong tranh chấp, bằng chứng kiểm soát vật lý mạnh hơn được ưu tiên.
- **BR-54** Sau REVOKE, địa điểm về community-owned, mở claim mới.
- **BR-55** Request-access: Vendor gửi yêu cầu → chủ có 3 ngày phản hồi; hết hạn → Vendor tự xác nhận (UC25a).

**Claim & ownership**
- **BR-14** Claim bắt buộc: OTP + bằng chứng tại chỗ geotagged.
- **BR-15** Giấy phép kinh doanh tùy chọn; verify dựa kiểm soát vật lý, không tư cách pháp nhân.
- **BR-28** 1 địa điểm chỉ có 1 owner.
- **BR-29** Vendor-submitted được duyệt → tự gán owner Vendor đó.
- **BR-30** Vendor đổi tên/địa chỉ → cần Admin duyệt lại; public giữ info cũ tới khi duyệt.
- **BR-45** Admin chỉ approve claim khi OTP verified + bằng chứng khớp.
- **BR-46** Reject claim → giữ record cũ, claim mới tạo riêng (không ghi đè).

**Vendor & sản phẩm**
- **BR-35** Vendor không xóa cứng địa điểm, chỉ ẩn.
- **BR-36** Không có giỏ hàng/thanh toán/đặt hàng.
- **BR-37** Tối đa 50 sản phẩm/địa điểm.
- **BR-38** 1 reply/review.
- **BR-39** Vendor chỉ reply địa điểm sở hữu.

**Admin & hệ thống**
- **BR-43** Mọi action Admin ghi audit (ai, khi nào, gì, lý do).
- **BR-47** Admin chỉ soft delete (is_deleted), không xóa cứng.
- **BR-49** Admin không thể tự ban mình.
- **BR-50** Hệ thống luôn ≥ 2 Admin (chống lockout).
- **BR-51** trust_level tác động quyền auto-publish.
- **BR-52** Tag có cờ visibility bật/tắt.

**Cross-cutting**
- **BR-21** Guest read-only; mọi action ghi → yêu cầu login.
- **BR-40** Nội dung giới hạn trong bán kính địa lý quanh Hòa Lạc.
- **BR-41** Map dùng viewport-based loading + clustering.
- **BR-42** Độ chính xác định vị > 50m → bắt kéo pin chỉnh tay.

**Duplicate & Merge (Google-style)**
- **BR-55** Request-access: Vendor gửi yêu cầu → chủ có 3 ngày phản hồi; hết hạn → Vendor tự xác nhận.
- **BR-56** Địa điểm bị đánh dấu trùng lặp → ẩn khỏi tìm kiếm/bản đồ (như Google).
- **BR-57** Nhiều doanh nghiệp cùng địa chỉ được phép nếu: tên khác nhau + biển hiệu cố định khác biệt rõ ràng.
- **BR-58** Merge 2 địa điểm: giữ review, gộp view_count; review reply có thể mất (cảnh báo trước).
- **BR-59** Doanh nghiệp chuyển địa điểm → cập nhật địa chỉ trên địa điểm hiện có, không tạo mới.
- **BR-60** Nhiều dịch vụ của cùng 1 doanh nghiệp → không tạo địa điểm riêng; thêm dịch vụ vào địa điểm hiện có.
- **BR-61** Kháng nghị đánh dấu trùng lặp: phải có bằng chứng biển hiệu cố định tại địa điểm.
- **BR-62** Chỉ 1 request-access PENDING cho mỗi địa điểm; owner có 3 ngày phản hồi.

---

## 6. Trust & Reputation (chi tiết)

**trust_score** khởi tạo 0. **trust_level** suy ra: RESTRICTED (<0), NEW (0..29), TRUSTED (≥30). **T = 30**.

| Sự kiện (TrustEvent) | Điểm |
|---|---|
| Địa điểm submit được duyệt (UC19) | +15 |
| Report được xác nhận đúng (UC22) | +5 |
| Review được giữ, không bị gỡ (UC10/UC22) | +2 |
| Nội dung bị reject/gỡ vi phạm (UC19/UC22) | −10 |
| Report bị xác định vu cáo (UC22) | −10 |

**Hệ quả theo level:**
- RESTRICTED → submit địa điểm bị chặn/siết duyệt; tái phạm → Admin ban (UC23).
- NEW → đóng góp đi qua hàng đợi Admin bình thường.
- TRUSTED → đóng góp fast-track / auto-publish (giảm tải Admin).
- Admin có thể chỉnh trust_score thủ công (UC23, AF23.2).

**Phạm vi MVP:** chỉ trust_score + logic +/- + ngưỡng auto-publish. **Defer (Phase 2):** badge / level UI / leaderboard.

---

## 7. Validation & Constraints (field-level, business)

| Trường | Ràng buộc |
|---|---|
| email | định dạng hợp lệ; duy nhất |
| mật khẩu | tối thiểu 8 ký tự |
| SĐT | định dạng VN hợp lệ; Vendor phải verified |
| Location.tên | 3–100 ký tự |
| Location.mô tả | ≥ 10 ký tự |
| Location.tọa độ | lat/long hợp lệ, trong bán kính Hòa Lạc (BR-40) |
| Location.tag | ≥ 1 tag |
| Location.ảnh | 1–5 ảnh; định dạng ảnh; ≤ 5MB/ảnh |
| Review.rating | bắt buộc, 1–5 |
| Review.nội dung | ≥ 20 ký tự |
| Review.ảnh | 0–3 ảnh |
| Product.giá | tùy chọn; ≥ 0; luôn kèm disclaimer |
| Claim.bằng chứng | bắt buộc ≥ 1 ảnh/video geotagged + OTP verified |

---

## 8. Rate Limits & Quotas

| Giới hạn | Giá trị |
|---|---|
| Submit địa điểm | 3 / Customer / ngày |
| Review | 1 / user / địa điểm |
| Reply | 1 / review |
| Ảnh địa điểm | 1–5 / địa điểm |
| Ảnh review | tối đa 3 |
| Sản phẩm | tối đa 50 / địa điểm |
| OTP | hết hạn 5 phút, tối đa 5 lần sai |
| Đăng nhập sai | 5 lần → khóa 15 phút |
| Link reset | hết hạn 15 phút, 1 lần |
| Reject liên tiếp | 3 lần → gắn cờ tài khoản |
| Admin tối thiểu | 2 |

---

## 9. Permission Matrix

| Action | Guest | Customer | Vendor | Admin |
|---|---|---|---|---|
| Xem / search địa điểm | ✅ | ✅ | ✅ | ✅ |
| Bookmark | ❌ | ✅ | ✅ | ✅ |
| Viết review | ❌ | ✅ | ✅ (không phải địa điểm của mình) | ✅ |
| Reply review | ❌ | ❌ | ✅ (chỉ địa điểm sở hữu) | ✅ |
| Submit địa điểm | ❌ | ✅ | ✅ | ✅ |
| Claim địa điểm | ❌ | ❌ | ✅ | — |
| Sửa info địa điểm | ❌ | ❌ | ✅ (sở hữu) | ✅ (all) |
| Duyệt place/claim | ❌ | ❌ | ❌ | ✅ |
| Xử lý report/tranh chấp | ❌ | ❌ | ❌ | ✅ |
| Quản lý user/tag/trust | ❌ | ❌ | ❌ | ✅ |

---

## 10. Notification Catalog (M3)

| Sự kiện | Người nhận | Kênh | Nội dung |
|---|---|---|---|
| Địa điểm được duyệt | Người submit | Email + in-app | "Địa điểm X đã được duyệt" |
| Địa điểm bị từ chối | Người submit | Email + in-app | Lý do (+ link gốc nếu trùng) |
| Claim được duyệt | Vendor | Email + in-app | "Bạn đã sở hữu địa điểm X" |
| Claim bị từ chối | Vendor | Email + in-app | Lý do; có thể gửi lại |
| Có review mới | Vendor (địa điểm claimed) | in-app | "Địa điểm X có review mới" |
| Report được xử lý | Người report | in-app | Kết quả (tùy chọn) |
| Tranh chấp được giải quyết | Các bên liên quan | Email + in-app | Quyết định |
| Cảnh cáo / ban | User bị xử lý | Email + in-app | Lý do |
| Yêu cầu quyền truy cập nhận được | Chủ hiện tại | Email + in-app | "Có người yêu cầu quyền sở hữu địa điểm X" |
| Yêu cầu truy cập được đồng ý | Vendor gửi yêu cầu | Email + in-app | "Bạn đã được cấp quyền sở hữu địa điểm X" |
| Yêu cầu truy cập bị từ chối | Vendor gửi yêu cầu | Email + in-app | Lý do từ chối + hướng dẫn kháng nghị |
| Yêu cầu truy cập tự chuyển quyền | Vendor gửi yêu cầu | Email + in-app | "Chủ không phản hồi sau 3 ngày, bạn đã sở hữu địa điểm X" |
| Địa điểm bị đánh dấu trùng lặp | Chủ địa điểm | Email + in-app | "Địa điểm X bị đánh dấu trùng lặp, không hiển thị trên tìm kiếm" |
| Kháng nghị trùng lặp kết quả | Vendor kháng nghị | Email + in-app | Kết quả: được gỡ đánh dấu / bị giữ nguyên |
| Hợp nhất hoàn tất | Chủ các bên | Email + in-app | "Địa điểm X đã được hợp nhất với Y" |
| Yêu cầu bằng chứng bổ sung | Các bên liên quan | Email + in-app | "Vui lòng cung cấp bằng chứng trong 3 ngày" |

---

## 11. Cross-cutting Concerns

**11.1 Audit (BR-43):** mọi action Admin ghi AuditLog: actor, hành động, đối tượng, thời điểm, lý do. Không xóa AuditLog.

**11.2 Soft delete (BR-47):** không xóa cứng dữ liệu nghiệp vụ; đánh dấu trạng thái DELETED/REMOVED. Áp dụng cho Location, Review.

**11.3 Guest (BR-21):** xem/tìm/đọc tự do; mọi action ghi (bookmark/review/report/claim/submit) → chuyển đăng nhập.

**11.4 GPS / định vị:** dùng fused location của OS (GPS + WiFi + cell), đọc accuracy radius. Accuracy > 50m → bắt kéo pin tay (BR-42). Dùng Goong reverse geocoding làm kênh thứ hai (địa chỉ ↔ tọa độ). GPS là một kênh, không phải duy nhất.

**11.5 Duplicate detection (M1):** trigger trong UC07/UC14. Fuzzy match tên (string-similarity) + khoảng cách Haversine. Ngưỡng BR-13. Rule-based, không AI. Cảnh báo, không tự chặn. Nâng cấp: phát hiện trùng địa chỉ + trùng tên → đánh dấu is_duplicate, ẩn khỏi tìm kiếm (BR-56). Nhiều doanh nghiệp cùng địa chỉ → kiểm tra biển hiệu khác biệt (BR-57). Vendor có thể kháng nghị đánh dấu trùng (UC25c).

**11.6 Trust update (M2):** trigger khi UC19/UC22/UC25 resolve. Sinh TrustEvent, cập nhật trust_score → trust_level. Bảng điểm ở P6.

**11.7 Notification (M3):** trigger theo catalog P10.

**11.8 Phạm vi địa lý (BR-40):** chỉ nhận/hiển thị địa điểm trong bán kính quanh Hòa Lạc.

---

## 12. Glossary

| Thuật ngữ | Nghĩa |
|---|---|
| **Location** | Đơn vị địa điểm (danh từ domain chuẩn — không dùng "Place"). |
| **Community-owned** | Địa điểm chưa có chủ; thuộc cộng đồng. |
| **Claim** | Yêu cầu xác nhận quyền sở hữu địa điểm của Vendor. |
| **On-site proof** | Bằng chứng tại chỗ (ảnh/video geotagged) chứng minh kiểm soát vật lý. |
| **trust_score / trust_level** | Điểm & cấp tín nhiệm contributor. |
| **Dispute** | Tranh chấp quyền sở hữu địa điểm. |
| **Fast-track** | Đóng góp của user TRUSTED được ưu tiên/auto-publish. |
| **M1 / M2 / M3** | Chức năng nội bộ: dedup / trust update / notification. |
| **Request Access** | Vendor yêu cầu quyền sở hữu từ chủ hiện tại (3 ngày phản hồi). |
| **Merge** | Hợp nhất 2 địa điểm trùng lặp thành 1, gộp review. |
| **Appeal Duplicate** | Kháng nghị khi bị đánh dấu trùng lặp (cần biển hiệu cố định). |
| **Same-address** | Nhiều doanh nghiệp tại cùng 1 địa chỉ, cho phép nếu biển hiệu khác biệt. |

---

*Master Business Specification — Campus Local Guide. Đây là tài liệu nghiệp vụ chuẩn, đủ để xây toàn bộ dự án. Khi cần sửa logic, sửa tại catalog tương ứng (P5–P11) để giữ nhất quán.*
