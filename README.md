# Healthcare System - Selenium Test Automation

Bộ kiểm thử tự động Giao Diện (Frontend UI Automation) chuyên sâu cho **Hệ thống Quản lý Bệnh viện Bắc Hưng**.
Hiện tại hệ thống đang được tập trung test cho Module **Authentication (Đăng nhập / Đăng ký)**, xây dựng theo chuẩn Page Object Model (POM) sử dụng Selenium WebDriver + Mocha + Chai.

---

## 📁 Cấu trúc thư mục

```text
selenium-tests/
├── config/
│   ├── driver.js              # Khởi tạo Webdriver tự động (Chrome)
│   ├── hooks.js               # Quản lý Global Set Up và Tearing down cho Mocha
│   └── generate-report.js     # Script xuất Markdown Report
├── pages/
│   ├── LoginPage.js           # POM cho trang Đăng Nhập
│   └── RegisterPage.js        # POM cho trang Đăng Ký
├── helpers/
│   ├── reportHelper.js        # Log và lưu danh sách Tắt/Nhật test-results.json
│   └── utils.js               # Hàm dùng chung chuẩn hóa file ảnh, nhấp chuột, gõ text
├── tests/
│   └── auth/
│       ├── login.test.js      # Kịch bản cụ thể cho Đăng nhập (10 TCs)
│       └── register.test.js   # Kịch bản cụ thể cho Đăng ký (7 TCs)
├── screenshots/               # Chứa ảnh chụp tự động lưu sau mỗi Test Case
├── .env.test                  # Cấu hình tài khoản test
└── package.json
```

---

## ⚙️ Cài đặt

### Yêu cầu
- Node.js >= 18
- Google Chrome
- Chạy hệ thống local Backend/Frontend (hoặc chỉnh lại url qua `.env.test`) trước khi chạy script.

### Cài dependencies
```bash
cd selenium-tests
npm install
```

---

## ▶️ Chạy test

Lệnh khởi chạy hệ thống Test Suite cho Auth. Hệ thống sẽ tự click chuột kiểm tra, chụp màn hình các lỗi UI, sau đó tạo file `TEST_REPORT.md`:
```bash
npm run test:auth
```
Mỗi khi khởi chạy, tool sẽ tự dọn dẹp các thư mục ảnh cũ để tránh rác source code.

---

## 📋 Danh sách Test Cases (Module Auth)

Dưới đây là 17 kịch bản Test Cases đã được thực thi và tự động hóa.

### 🔐 1. Login Tests (10 cases)
Kiểm thử tính năng xác thực và chặn lỗi hiển thị trên trang đăng nhập (URL `/auth/login`).

| ID Test | Kịch bản / Thao tác lập trình | Kết quả mong đợi (Expected) |
|---|---|---|
| **TC_AUTH_001** | Nhập email và password của Admin (`admin@benhvien.com`) rồi Submit. | Đăng nhập trót lọt, Redirect qua url `/admin`. |
| **TC_AUTH_002** | Nhập email và password của Doctor (`doctor@benhvien.com`) rồi Submit. | Đăng nhập trót lọt, Redirect qua url `/doctor`. |
| **TC_AUTH_003** | Nhập email và password của Bệnh Nhân (`test@test.com`) rồi Submit. | Redirect về trang tin tức chính (`/`), thoát khỏi trang login. |
| **TC_AUTH_004** | Cố tình điền **Sai Mật Khẩu** của user hợp lệ rồi Submit. | Vẫn ở trang login. Toast bật lên và chứa chính xác chuỗi từ khóa `"sai mật khẩu"`. |
| **TC_AUTH_005** | Cố tình điền một **Email không tồn tại** rồi Submit. | Vẫn ở trang login. Toast bật lên và chứa chính xác chuỗi từ khóa `"email không tồn tại"`. |
| **TC_AUTH_006** | Bỏ trống hoàn toàn ô Email, bấm Đăng Nhập. | Không submit form, bắt buộc render viền lỗi "Email required" chặn lại. |
| **TC_AUTH_007** | Bỏ trống hoàn toàn ô Mật Khẩu, bấm Đăng Nhập. | Không submit form, hiện validate Mật Khẩu chặn lại. |
| **TC_AUTH_008** | Gõ chuỗi Text rối (`notanemail`) vào ổ Email, bấm Submit. | Chặn validate báo "Email không đúng định dạng". |
| **TC_AUTH_009** | Chọn link "Đăng ký" dưới đáy form. | Navigate trình duyệt chuyển sang trang `/register`. |
| **TC_AUTH_010** | Chọn link "Quên mật khẩu" bên góc form. | Navigate trình duyệt chuyển sang trang `/forgot`. |

### 📝 2. Register Tests (7 cases)
Kiểm thử tính năng đăng ký tài khoản (Bước 1: Validate thông tin cá nhân).

| ID Test | Kịch bản / Thao tác lập trình | Kết quả mong đợi (Expected) |
|---|---|---|
| **TC_REG_001** | Mở trình duyệt đến trang Đăng ký. | Trình duyệt load thành công Form Bước 1. Xuất hiện ô Tên Đăng Nhập. |
| **TC_REG_002** | Happy Path: Gõ một file Email mới tinh (unique), nhập Pass hợp lệ. | Bấm Tiếp, website phản hồi tự động búng sang giao diện "Họ Tên/Giới Tính" của Bước 2. |
| **TC_REG_003** | Email trùng lặp: Điền thẳng email Admin `admin@benhvien.com`. | Chặn ở Bước 1. Xuất hiện Toast báo đỏ nội dung phải đi kèm cụm từ khóa `"email đã tồn tại"`. |
| **TC_REG_004** | Email Rỗng: Xóa trống Email, điền full thông tin khác. | Bị form bắt lỗi, render text đỏ chữ Email, từ chối qua Bước 2. |
| **TC_REG_005** | Mật khẩu siêu ngắn: Nhập Pass có 3 tự (`123`). | Regex của form bắt lỗi Mật khẩu thiếu ký tự, từ chối qua Bước 2. |
| **TC_REG_006** | Mật khẩu xác nhận xô lệch: Nhập Pass và Confirm khác nhau. | Form báo lỗi đỏ thông báo không khớp, từ chối qua phần 2. |
| **TC_REG_007** | Thiếu Username: Xóa bỏ dữ liệu "Tên Đăng Nhập". | Hiển thị chữ đỏ "Tên đăng nhập là bắt buộc" chặn dưới ổ text. |

---

## 📸 Hình ảnh báo lỗi tự động

Toàn bộ các test case PASS hay FAIL sau khi chạy `npm run test:auth` đều được máy tự động Snapshot lại tình trạng UI ở giây cuối cùng vào thư mục `screenshots/`. 
File sẽ được tự động đổi tên sang định dạng thuần việt không dấu Windows-safe. Tên file có dạng: `PASS_TC_AUTH_007_-_Password_rong_form...`

Nếu có Bug phát sinh hoặc API Error, Test framework sẽ tóm gọn thông báo vào file tổng hợp `TEST_REPORT.md` nằm ngay root project.
