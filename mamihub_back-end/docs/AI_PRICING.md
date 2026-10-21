# Mamihub — Gợi ý giá sản phẩm

`POST /api/products/pricing-suggestion` dùng phiên Bearer/JWT hiện tại, chỉ hỗ trợ `SALE`. Không thay đổi tin đăng hoặc tự áp dụng giá. Giới hạn 10 yêu cầu/phút/IP. Giữ nguyên request và các field response cũ; hỗ trợ JSON và tiến độ `application/x-ndjson`.

Request bắt buộc: `listingType`, `name`, `categoryId`, `condition`, `sellerPrice` (số nguyên VND dương, tối đa 1 tỷ). Optional: `brand`, `model`, `usageDuration`, `originalPrice`, `hasDefects`, `defectDescription`. Khi có khuyết điểm, mô tả ít nhất 3 ký tự. Dùng enum listing hiện tại, không nhận danh tính người dùng hoặc ảnh.

## Luồng tính giá

Mamihub → external cache/search khi thiếu → chuẩn hóa từng comparable theo tình trạng người bán → thống kê → baseline → AI chọn cách giải thích → backend kiểm tra → frontend.

Chỉ sử dụng tin SALE/ACTIVE, chưa xóa, danh mục hiển thị, người bán không bị đình chỉ, giá hợp lệ. Matching ưu tiên brand/model, brand/category, title/category, category/condition. Luôn cùng category; model đã khai báo khác bị loại. Bộ lọc chung kiểm tra model trong tên, thông số dung tích/kích thước, variant, phụ kiện và combo. Dữ liệu là giá chào bán, không phải giá giao dịch hoàn tất.

Tính thống kê riêng cho NEW, USED và UNKNOWN. Khi có comparable hàng cũ, dùng nhóm này để tính giá; giữ retail riêng để đối chiếu. Nếu chỉ có giá hàng mới và đủ thông tin thời gian sử dụng, ước tính khấu hao theo condition/usage/defect với độ tin cậy LOW. Giá cũ được điều chỉnh tương đối theo condition; chỉ điều chỉnh usage tương đối nếu cả hai bên có thông tin. UNKNOWN không được coi là hàng mới hoặc hàng cũ và không tham gia tính khoảng giá. Không giảm giá lần nữa sau khi tổng hợp.

IQR 1.5 lọc dữ liệu raw external theo từng condition trước cache, rồi lọc giá đã quy đổi trước thống kê. Chỉ lọc khi đủ mẫu (5 external/normalized). Trung tâm là weighted median, kèm P25/P75. Weight Mamihub cơ sở: 1 tin 30%, 2 tin 45%, 3–4 tin 65%, >=5 tin 80%; điều chỉnh theo chất lượng nguồn, giới hạn <=50% cho 1–2 tin. Nếu một nguồn trống, nguồn còn lại dùng 100%. Chỉ bỏ qua external khi Mamihub đủ threshold, matching mạnh và có ít nhất hai nguồn độc lập.

Hệ số tập trung tại `pricing.policy.ts`: condition NEW 1, LIKE_NEW .8, GOOD .65, USED .45; usage 1/.98/.95/.9/.8/.65 theo enum hiện tại; khuyết điểm .75. Không có comparable: dùng giá mua mới × hệ số; không lấy sellerPrice làm mốc. Làm tròn 1.000đ; chỉ cap theo originalPrice khi dùng fallback không có giá thị trường. Khi giá mua nhập dưới một nửa trung vị thị trường, cảnh báo kiểm tra số tiền thay vì kéo giá thị trường xuống.

## Độ tin cậy và khoảng tham khảo

Score backend xét số mẫu, mẫu Mamihub, matching, condition, tuổi dữ liệu, độ phân tán, nguồn độc lập và giá mua mới. LOW khi tổng <5, chỉ ước tính từ retail cho hàng cũ, matching yếu, nguồn thiếu độc lập hoặc phân tán cao. Nhiều nguồn bên ngoài phù hợp, độc lập có thể đạt MEDIUM. HIGH cần >=8 mẫu, >=3 Mamihub, brand/model khớp tốt, condition biết rõ, dữ liệu gần đây, >=3 nguồn độc lập và score đủ cao. Một điểm giá không tạo ra phân phối thị trường; khoảng LOW là khoảng ước tính theo quy tắc, không phải độ chính xác đã kiểm chứng.

Khoảng tối thiểu quanh giá đề xuất: LOW ±30%, MEDIUM ±18%, HIGH ±10%; mở rộng nếu P25/P75 nằm ngoài, giới hạn tối đa 1 tỷ đồng; fallback vẫn cap originalPrice. Đánh giá giá bán kết hợp vị trí trong range và phần trăm chênh lệch so với giá đề xuất. Nếu LOW hoặc tổng <5 hoặc Mamihub <3, luôn dùng lời mềm và cảnh báo dữ liệu hạn chế.

Nhận diện hiện dựa trên tên, hãng, model và danh mục; chưa phân tích ảnh. Lọc phụ kiện/combo và tên dòng sản phẩm trước khi chọn tier nội bộ. Response bổ sung `productIdentity` và tối đa ba `referenceProducts` đã tham gia tính giá, có tình trạng rõ ràng và URL HTTPS công khai đã bỏ query/fragment. Giá nguồn là giá gốc, trước quy đổi theo tình trạng/thời gian sử dụng; frontend cho xem nguồn và không tự áp dụng giá.

Không bắt buộc hãng/model: mã chữ–số rõ ràng, duy nhất trong tên (ví dụ `XGD-2023`, `XGD2023`, `XGD 2023`) được nhận làm model; không suy đoán hãng. Nhiều mã khác nhau hoặc tên dòng không có mã thì không tự chọn một model. Khi đúng mã, bộ lọc vẫn yêu cầu khớp mạnh loại sản phẩm và giữ kiểm tra biến thể/thông số/phụ kiện; mô tả phụ như “kèm điều khiển từ xa” không bắt buộc giống nguyên văn. Tra cứu nội bộ có tier theo mã cho trường hợp không có hãng, sau đó vẫn xác thực tên trước khi dùng giá.

Nếu cùng mã SKU bị nhập ở cả hãng/model, chỉ chuyển về một model khi tên có đúng một mã xác nhận; không tự ghi sửa form/tin đăng. Việc này cũng tránh dùng cache âm của truy vấn hãng=model sai. Frontend gộp nhãn trùng cho response cũ và ghi rõ giá mua mới làm căn cứ khi dùng `RULE_FALLBACK`. `node test/tavily-pricing-smoke.mjs --duplicate-code` tái hiện mẫu giá mua 1.200.000đ, còn tốt, dùng 3–6 tháng: ước tính 741.000đ, nguồn UNKNOWN được hiển thị riêng và không tính vào giá.

`matchedProducts` là tối đa ba nguồn có tên/mã phù hợp, khác với `referenceProducts` đã dùng để định giá. `price` có thể là `null` nếu đoạn trích không có giá hoặc có nhiều giá không thể phân biệt. UI vẫn hiện tên/link và nhãn “Chưa lấy được giá rõ ràng”; không gán 0đ hoặc tự chọn một giá. Nguồn UNKNOWN có giá được hiển thị kèm nhãn “Chưa rõ mới/cũ”, nhưng không tham gia tính giá. Nếu chưa có giá đủ điều kiện và không có giá mua làm căn cứ, response vẫn là `INSUFFICIENT_DATA`; frontend không hiện nút áp dụng giá. Chạy `node test/tavily-pricing-smoke.mjs --name-only` để thử mẫu XGD-2023 thật, bỏ trống hãng/model, không ghi dữ liệu marketplace/cache.

## Hợp đồng response và tiếng Việt

Giữ `recommendedPrice`, `minPrice`, `maxPrice`, `sellerPrice`, `priceAssessment`, `confidence`, `similarListingCount`, `reasons`, `source`, `marketSources`. Bổ sung:

- `summary`, `warnings`: nội dung tiếng Việt do backend kiểm soát.
- `reasonCodes`: mã lý do đã kiểm chứng, tương ứng `reasons`.
- `differencePercent`, `confidenceScore`, `priceStatus` (BELOW_REFERENCE/NEAR_REFERENCE/ABOVE_REFERENCE).
- `marketDetails`: số tham khảo mới/cũ/chưa rõ tình trạng và nguồn độc lập.

Không có comparable: chỉ trả `BASELINE`/LOW khi có originalPrice và thông tin tình trạng/thời gian sử dụng đủ làm căn cứ (hàng NEW không cần thời gian đã sử dụng). Nếu thiếu căn cứ: `INSUFFICIENT_DATA`. Với 0 hoặc 1 comparable, không gọi AI giải thích; dùng các câu tiếng Việt đã kiểm chứng và thông báo dữ liệu ít. Đăng tin vẫn hoạt động.

## Vai trò OpenRouter

`OpenRouterPricingProvider` chỉ chọn/thứ tự 1–4 mã lý do từ tập câu tiếng Việt dựa trên sự thật backend. Prompt yêu cầu giải thích thận trọng, không đổi giá/confidence/số mẫu. JSON model trả `reasonCodes`; adapter dựng lại số liệu và câu tiếng Việt từ context. Backend chỉ chấp nhận giá trùng baseline và lý do nằm trong danh sách đã kiểm chứng. Không hiển thị văn bản tự do hoặc raw English từ model. Frontend cũng dựng câu tiếng Việt từ mã, kể cả response legacy có English.

Model/provider đọc từ env, không thay đổi key thực. `OPENROUTER_MODEL` đổi model sau restart; `OPENROUTER_REASONING_ENABLED=false` mặc định; temperature .2, max_tokens 500, JSON chuẩn, timeout. AI giải thích chỉ nhận thống kê thị trường và tập câu đã kiểm chứng, không nhận raw listing, mô tả tự do, HTML, ảnh hoặc dữ liệu cá nhân. Search là adapter riêng, xem [EXTERNAL_MARKET.md](EXTERNAL_MARKET.md).

Timeout/401/429/5xx, JSON lỗi, English tự do hoặc model sửa giá đều fallback baseline tiếng Việt. Frontend hiển thị cảnh báo nhẹ khi dữ liệu ít; chỉ áp dụng giá khi seller bấm nút.

## Kiểm tra / giới hạn

Unit/HTTP tests mock OpenRouter. PostgreSQL integration tests dùng bảng tạm/schema riêng, không thay đổi listing thật. Frontend Playwright kiểm tra loading, apply price, giveaway và chặn English. Không có migration mới trong lần cải thiện logic này. Hệ số và matching vẫn là heuristic; chưa phân tích ảnh, suy luận giá bán đã hoàn tất hoặc quy đổi ngoại tệ. Dữ liệu chưa rõ condition/usage luôn cần đối chiếu thêm.
