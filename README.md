<p align="center">
  <img src="mamihub_front-end/public/assets/images/LOGO%20MAMIHUB-07.webp" alt="Logo MamiHub" width="180" />
</p>

<h1 align="center">MamiHub</h1>

<p align="center">
  <strong>Nền tảng mua bán đồ mẹ và bé — nối dài giá trị, sẻ chia yêu thương.</strong>
</p>

<p align="center">
  React · TypeScript · NestJS · Prisma · PostgreSQL · Capacitor
</p>

<p align="center">
  <a href="#giới-thiệu">Giới thiệu</a> ·
  <a href="#tính-năng">Tính năng</a> ·
  <a href="#cài-đặt-và-chạy-cục-bộ">Cài đặt</a> ·
  <a href="#tài-liệu">Tài liệu</a>
</p>

## Giới thiệu

**MamiHub** là dự án marketplace dành cho mẹ và bé, giúp các gia đình tìm mua những món đồ phù hợp và đăng bán các sản phẩm còn giá trị sử dụng. Từ quần áo, đồ chơi đến xe đẩy và thiết bị chăm sóc bé, dự án hướng đến việc giúp người dùng tiết kiệm chi phí, giảm lãng phí và tiếp tục trao giá trị cho những món đồ ít còn được sử dụng.

Nền tảng kết hợp trải nghiệm mua sắm, quản lý tin đăng và công cụ kiểm duyệt trong cùng một hệ thống. Một người dùng có thể vừa mua vừa bán bằng một tài khoản, trong khi quản trị viên chịu trách nhiệm duyệt tin và quản lý nội dung trên nền tảng.

Dự án đang phát triển theo hướng **MVP**, ưu tiên luồng giao dịch rõ ràng, tính đúng đắn của dữ liệu và khả năng bảo trì. Repository gồm ứng dụng web, REST API và mã đóng gói Android từ giao diện marketplace.

## Tính năng

### Dành cho người dùng

| Nhóm chức năng | Nội dung |
| --- | --- |
| Tài khoản | Đăng ký, đăng nhập, đăng nhập Google, xác thực email, đặt lại và thay đổi mật khẩu. |
| Hồ sơ cá nhân | Cập nhật thông tin, ảnh đại diện và quản lý địa chỉ nhận hàng. |
| Khám phá sản phẩm | Xem danh sách và chi tiết tin đăng; tìm kiếm, lọc theo danh mục, tình trạng, giá và sắp xếp kết quả. |
| Đăng bán | Tạo và quản lý tin đăng của bản thân, tải ảnh, bổ sung thông tin tình trạng và gửi tin để kiểm duyệt. |
| Sản phẩm yêu thích | Lưu, bỏ lưu và xem lại các tin đăng quan tâm. |
| Giỏ hàng và đặt hàng | Quản lý sản phẩm, số lượng, nhận báo giá từ backend và đặt hàng với hình thức COD. |
| Quản lý giao dịch | Theo dõi đơn mua, xử lý đơn bán, xác nhận giao nhận và thực hiện các thao tác hủy/trả theo trạng thái cho phép. |
| Báo cáo và phản hồi | Báo cáo nội dung/người dùng và gửi phản hồi về nền tảng. |

### Dành cho quản trị viên

- Duyệt hoặc từ chối tin đăng trước khi công khai.
- Quản lý người dùng, tin đăng và danh mục sản phẩm.
- Xem và xử lý báo cáo, phản hồi.
- Theo dõi đơn hàng, mã ưu đãi, nhật ký quản trị và thống kê cơ bản.

### Điểm nổi bật

- **Một tài khoản, hai nhu cầu:** người dùng có thể mua và bán mà không cần chuyển đổi vai trò nền tảng.
- **Nội dung được kiểm duyệt:** tin mới cần được quản trị viên phê duyệt trước khi hiển thị công khai.
- **Backend kiểm soát giao dịch:** giá, tồn kho, quyền sở hữu và tổng tiền được xác minh tại API; checkout sử dụng transaction để giữ dữ liệu nhất quán.
- **Hỗ trợ tham khảo giá:** có mô-đun gợi ý giá và tìm nguồn giá thị trường, với các kết nối OpenRouter/Tavily tùy cấu hình. Kết quả là thông tin tham khảo, không tự quyết định giá đăng bán.
- **Địa chỉ theo dữ liệu hành chính Việt Nam:** hỗ trợ chọn tỉnh/phường và gợi ý địa chỉ chi tiết; người dùng vẫn có thể nhập thủ công khi dịch vụ gợi ý không khả dụng.
- **Web và Android:** giao diện React có thể đóng gói thành ứng dụng Android bằng Capacitor.

### Trạng thái các phần mở rộng

Repository có một số thành phần đang được chuẩn bị hoặc chưa mở trong ứng dụng chính:

| Thành phần | Trạng thái hiện tại |
| --- | --- |
| Tặng đồ 0đ (`FREE_EXCHANGE`) | Có schema và API riêng; giao diện đang tắt bằng `FREE_EXCHANGE_ENABLED = false`. |
| Yêu cầu mua và thỏa thuận giao nhận (Model B) | Có service, controller, kiểm thử và giao diện preview; chưa được nối thành luồng công khai trong ứng dụng chính. |
| Chat | Có mã REST, Socket.IO và giao diện liên quan; `ChatModule` chưa được đăng ký trong `AppModule`. |
| Android | Có quy trình build APK thử nghiệm; phát hành chính thức cần cấu hình ký ứng dụng và OAuth phù hợp. |

Thanh toán trực tuyến, tích hợp hãng vận chuyển, đánh giá sản phẩm và gợi ý sản phẩm cá nhân hóa chưa thuộc luồng MVP đang hoạt động. Mã ưu đãi hiện có phần quản trị và xử lý ở backend; phạm vi sử dụng xem trong tài liệu API.

## Vai trò và nghiệp vụ

Hệ thống có hai vai trò nền tảng:

| Vai trò | Quyền chính |
| --- | --- |
| `USER` | Mua hàng, đăng bán, quản lý hồ sơ, tin đăng và giao dịch thuộc tài khoản. |
| `ADMIN` | Kiểm duyệt nội dung và quản lý hoạt động nền tảng. |

Người mua và người bán là hai khả năng của cùng một `USER`.

Luồng mua bán chính:

```text
Người bán tạo tin → Chờ duyệt → Admin phê duyệt → Tin hiển thị công khai
                                                         ↓
Người mua chọn sản phẩm → Giỏ hàng → Checkout COD → Đơn hàng → Giao nhận
```

Với mô hình tặng đồ 0đ, `ExchangeRequest` được xử lý riêng và không đi qua giỏ hàng hay checkout.

## Công nghệ sử dụng

| Thành phần | Công nghệ |
| --- | --- |
| Web frontend | React 19, TypeScript, Vite, React Router |
| Giao diện | Tailwind CSS 4, shadcn/ui, Lucide React, Sonner |
| Dữ liệu và biểu mẫu | TanStack Query, React Hook Form, Zod |
| Backend | NestJS 12, TypeScript, REST API, Swagger/OpenAPI |
| Cơ sở dữ liệu | PostgreSQL, Prisma 7; hỗ trợ PostgreSQL được lưu trữ trên Supabase |
| Xác thực | JWT access/refresh token, Argon2, Google ID token |
| Hình ảnh và email | Cloudinary, Nodemailer/SMTP |
| Tham khảo giá | OpenRouter, Tavily và dữ liệu so sánh nội bộ, tùy cấu hình |
| Android | Capacitor 8, Gradle |
| Kiểm thử | Vitest, Node.js test runner, Playwright |

## Kiến trúc

```mermaid
flowchart LR
    Web[Ứng dụng web React] --> API[NestJS REST API]
    Android[Ứng dụng Android / Capacitor] --> API
    API --> Services[Service: nghiệp vụ và phân quyền]
    Services --> Prisma[Prisma ORM]
    Prisma --> DB[(PostgreSQL / Supabase)]
    Services --> Media[Cloudinary / SMTP]
    Services -. Tham khảo giá tùy cấu hình .-> Pricing[OpenRouter / Tavily]
```

Frontend giao tiếp với API để lấy và cập nhật dữ liệu. NestJS kiểm tra xác thực, phân quyền, quyền sở hữu, trạng thái tin đăng và điều kiện giao dịch trước khi truy cập PostgreSQL qua Prisma. Các thao tác marketplace được bảo vệ không được ghi trực tiếp từ trình duyệt qua Supabase Data API.

## Cấu trúc mã nguồn

```text
mamihub/
├── mamihub_front-end/
│   ├── src/
│   │   ├── api/             # API client và hợp đồng dữ liệu
│   │   ├── components/      # Thành phần giao diện dùng chung
│   │   ├── context/         # Ngữ cảnh và bộ chuyển đổi dữ liệu giao diện
│   │   ├── features/        # Các nhóm chức năng
│   │   ├── pages/           # Trang người dùng và quản trị
│   │   └── routes/          # Điều hướng ứng dụng
│   ├── android/             # Dự án Android dùng Capacitor
│   └── tests/               # Kiểm thử frontend và trình duyệt
├── mamihub_back-end/
│   ├── src/
│   │   ├── common/          # Guard, validation, serializer và xử lý lỗi
│   │   ├── config/          # Kiểm tra cấu hình môi trường
│   │   ├── database/        # Kết nối Prisma
│   │   └── modules/         # Auth, listings, cart, orders, admin, pricing…
│   ├── prisma/              # Schema, migration và seed
│   ├── test/                # Kiểm thử API, tích hợp và test harness
│   └── docs/                # Hợp đồng API và tài liệu nghiệp vụ
└── README.md
```

Cây trên tập trung vào hai ứng dụng chính của marketplace.

## Cài đặt và chạy cục bộ

### 1. Chuẩn bị

- Git và npm.
- Node.js thuộc dải được backend hỗ trợ: `^22.22.3`, `^24.15.0` hoặc `>=26.0.0`.
- PostgreSQL có thể kết nối từ máy phát triển, hoặc một cơ sở dữ liệu Supabase PostgreSQL dành cho phát triển.
- Cấu hình Google OAuth, SMTP và Cloudinary của môi trường phát triển; backend hiện kiểm tra các cấu hình này khi khởi động.

Lấy mã nguồn nhánh `develop`:

```sh
git clone --branch develop https://github.com/diethon/mamihub.git
cd mamihub
```

### 2. Cài đặt backend

```sh
cd mamihub_back-end
npm ci
```

Sao chép `.env.example` thành `.env` trong thư mục backend. Trên PowerShell:

```powershell
Copy-Item .env.example .env
```

Trên macOS/Linux dùng `cp .env.example .env`. Điền cấu hình trước khi chạy các bước tiếp theo:

| Biến | Mục đích |
| --- | --- |
| `DATABASE_URL` | Chuỗi kết nối PostgreSQL của ứng dụng. |
| `DIRECT_URL` | Tùy chọn: kết nối trực tiếp/session pooler dành cho Prisma CLI; nếu bỏ trống sẽ dùng `DATABASE_URL`. |
| `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET` | Hai secret khác nhau, mỗi secret tối thiểu 32 ký tự. |
| `FRONTEND_URL` | Origin frontend, mặc định phát triển là `http://localhost:5173`. |
| `GOOGLE_CLIENT_ID` | Web client ID dùng để xác minh đăng nhập Google. |
| `MAIL_HOST`, `MAIL_PORT`, `MAIL_SECURE` | Kết nối SMTP. |
| `MAIL_USER`, `MAIL_PASSWORD`, `MAIL_FROM_NAME`, `MAIL_FROM_EMAIL` | Tài khoản SMTP và thông tin người gửi email. |
| `CLOUDINARY_URL` | Cấu hình Cloudinary cho tải ảnh. |

Backend dùng Prisma để kết nối PostgreSQL; các khóa Supabase SDK không bắt buộc. Khi dùng Supabase, cấu hình kết nối phù hợp cho migration trong `DIRECT_URL`.

Các khóa OpenRouter/Tavily là tùy chọn. Có thể đặt `AI_PRICING_ENABLED=false` và `EXTERNAL_MARKET_ENABLED=false` khi phát triển mà không cần gọi nhà cung cấp tham khảo giá bên ngoài.

Khởi tạo Prisma, áp dụng migration và chạy API:

```sh
npm run prisma:generate
npm run prisma:validate
npm run prisma:migrate
npm run prisma:seed
npm run start:dev
```

Chỉ áp dụng migration vào cơ sở dữ liệu phát triển đã chuẩn bị. Seed mặc định tạo danh mục; dữ liệu mẫu và tài khoản quản trị cần cấu hình riêng trong `.env` theo [hướng dẫn backend](mamihub_back-end/README.md#local-setup).

### 3. Cài đặt frontend

Mở terminal khác tại thư mục gốc repository:

```sh
cd mamihub_front-end
npm ci
```

Sao chép `.env.example` thành `.env`, sau đó cấu hình:

```dotenv
VITE_API_URL=http://localhost:3000/api
VITE_GOOGLE_CLIENT_ID=
```

Điền `VITE_GOOGLE_CLIENT_ID` bằng cùng Web client ID đã cấu hình ở backend. Thêm origin frontend vào danh sách JavaScript origins được phép trong cấu hình Google OAuth.

```sh
npm run dev
```

| Dịch vụ | Địa chỉ mặc định |
| --- | --- |
| Giao diện web | `http://localhost:5173` |
| REST API | `http://localhost:3000/api` |
| Swagger UI | `http://localhost:3000/api/docs` |
| OpenAPI JSON | `http://localhost:3000/api/docs-json` |

Nếu đổi cổng frontend, cập nhật `FRONTEND_URL` ở backend cho khớp origin thực tế. Mọi biến `VITE_*` đều có thể xuất hiện trong bundle trình duyệt; chỉ đưa cấu hình công khai vào frontend và giữ secret trong backend. Không commit `.env`.

## Kiểm tra chất lượng

Chạy trong thư mục `mamihub_front-end`:

```sh
npm run typecheck
npm run lint
npm run build
```

Chạy trong thư mục `mamihub_back-end`:

```sh
npm run lint
npm test -- --no-file-parallelism
npm run build
```

Kiểm thử tích hợp và Playwright cần môi trường, cơ sở dữ liệu thử nghiệm và cấu hình riêng. Các bài kiểm thử PostgreSQL có thể được bỏ qua khi chưa cung cấp môi trường phù hợp. Xem test harness tại `mamihub_back-end/test/` trước khi chạy; sử dụng cơ sở dữ liệu thử nghiệm tách biệt với dữ liệu thật.

## Ứng dụng Android

Ứng dụng Android dùng chung giao diện React và kết nối tới NestJS API. Để build, cần Java 21, Android SDK/build tools 36 và các thành phần được mô tả trong tài liệu Android.

Chạy trong thư mục `mamihub_front-end`:

```sh
npm run android:apk
```

Lệnh tạo APK thử nghiệm ký bằng debug key. Cấu hình máy chủ API, Google OAuth, ký bản phát hành và cài lên thiết bị được hướng dẫn tại [MamiHub Android](mamihub_front-end/ANDROID.md).

## Tài liệu

| Tài liệu | Nội dung |
| --- | --- |
| [Frontend](mamihub_front-end/README.md) | Thiết lập và tổ chức ứng dụng web. |
| [Backend](mamihub_back-end/README.md) | Thiết lập API, cơ sở dữ liệu và seed. |
| [API contract](mamihub_back-end/docs/API.md) | Endpoint, DTO, response và quy tắc phân quyền. |
| [Implementation map](mamihub_back-end/docs/IMPLEMENTATION.md) | Liên hệ giữa giao diện, mô-đun và dữ liệu. |
| [Vòng đời đơn hàng](mamihub_back-end/docs/ORDER_LIFECYCLE.md) | Xác nhận, giao nhận, hủy/trả và xử lý tồn kho. |
| [Quản trị](mamihub_back-end/docs/ADMIN_PORTAL.md) | Chức năng và nghiệp vụ cổng quản trị. |
| [Gợi ý giá](mamihub_back-end/docs/AI_PRICING.md) | Cấu hình và hành vi gợi ý giá. |
| [Nguồn giá thị trường](mamihub_back-end/docs/EXTERNAL_MARKET.md) | Tìm kiếm, đối chiếu và cache dữ liệu tham khảo. |
| [UI stack](mamihub_front-end/docs/UI_STACK.md) | Thành phần và quy ước giao diện. |
| [Android](mamihub_front-end/ANDROID.md) | Build, OAuth và ký ứng dụng Android. |

Một số tài liệu thành phần mô tả cả chức năng đang phát triển; đối chiếu với bảng trạng thái ở README này và cấu hình ứng dụng khi đánh giá phạm vi đang hoạt động.

## Phát triển cùng dự án

- Đọc `AGENTS.md` ở thư mục gốc và trong ứng dụng liên quan trước khi thay đổi mã nguồn.
- Giữ TypeScript chặt chẽ; tái sử dụng kiểu dữ liệu và quy ước hiện có.
- Khi sửa API, cập nhật đồng thời DTO, hợp đồng dữ liệu và nơi sử dụng ở frontend.
- Với thay đổi dữ liệu, bổ sung migration thay vì reset cơ sở dữ liệu dùng chung.
- Kiểm tra build, lint và các bài kiểm thử liên quan trước khi gửi thay đổi.

## Giấy phép

Repository hiện chưa công bố giấy phép nguồn mở; backend đang khai báo `UNLICENSED` trong `package.json`. Việc sử dụng hoặc phân phối lại cần có sự đồng ý của chủ sở hữu dự án.
