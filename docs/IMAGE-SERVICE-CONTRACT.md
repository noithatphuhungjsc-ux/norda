# NORDA Image Service — Integration Contract

> Tài liệu chính thức cho team/AI chịu trách nhiệm sinh ảnh sản phẩm.
> Mọi quy ước trong file này là **bắt buộc** — phía CMS (NORDA backend) đã được code khớp với nó.

---

## 1. Tổng quan

```
NORDA Backend                         Image Service (do bạn xây)
─────────────                         ──────────────────────────
Admin click "🪄 AI tạo SP"
   │
   │  POST /api/ai/norda-create
   ▼
Claude sinh content + 4 prompt ảnh
   │
   │  POST {IMAGE_SERVICE_URL}/generate     (1) DISPATCH
   ▶─────────────────────────────────────▶
                                          │
                                          │  Sinh 4 ảnh JPG/PNG
                                          │  Ghi vào output_dir
                                          │  với đúng filename
                                          ▼
   ◀─────────────────────────────────────◀  (2) CALLBACK
   │  POST {BACKEND_URL}/api/ai/image-callback
   ▼
Cập nhật DB → auto-publish HOẶC giữ draft
```

---

## 2. Endpoint dispatch — `POST {IMAGE_SERVICE_URL}/generate`

### Request

```http
POST /generate HTTP/1.1
Host: <your-image-service>
Content-Type: application/json
Authorization: Bearer <IMAGE_SERVICE_TOKEN>   ← optional, nếu cấu hình

{
  "request_id":  "req_1730000000000_a1b2c3d4",
  "slug":        "ban-giam-doc-walnut-180cm",
  "output_dir":  "/absolute/path/to/norda-backend/uploads/products/ban-giam-doc-walnut-180cm",
  "brand_guide": {
    "style":        "Scandinavian minimalist, natural soft lighting, neutral backdrop",
    "palette":      ["warm walnut #6B4F35", "sage green #4D6358", "midnight black #1C1C1A", "off-white #F5F0E8", "gold accent #C4973F"],
    "forbidden":    ["cluttered background", "neon colors", "cartoon style", "watermark", "text overlay", "human faces"],
    "aspect_ratio": "1:1",
    "resolution":   "1024x1024"
  },
  "shots": [
    { "filename": "01-main.jpg",    "angle": "3/4 front view, isolated on off-white seamless backdrop, studio lighting", "prompt": "<prompt chi tiết do Claude sinh>" },
    { "filename": "02-side.jpg",    "angle": "pure side profile, same off-white backdrop, soft shadow underneath",      "prompt": "..." },
    { "filename": "03-detail.jpg",  "angle": "macro closeup of material texture and craftsmanship details",             "prompt": "..." },
    { "filename": "04-context.jpg", "angle": "product placed in a modern Scandinavian office, soft window daylight",   "prompt": "..." }
  ],
  "callback_url": "http://localhost:5000/api/ai/image-callback"
}
```

### Response (synchronous ack)

Image service phải **acknowledge nhanh (≤ 15s)**, không cần đợi sinh ảnh xong:

```http
HTTP/1.1 202 Accepted
Content-Type: application/json

{ "accepted": true, "request_id": "req_1730000000000_a1b2c3d4" }
```

Nếu từ chối:

```http
HTTP/1.1 4xx | 5xx
{ "accepted": false, "error": "<lý do>" }
```

---

## 3. Lưu file (CONTRACT BẤT BIẾN)

Image service **bắt buộc** ghi đúng đường dẫn:

```
<output_dir>/
  ├── 01-main.jpg     ← khớp shots[0].filename
  ├── 02-side.jpg     ← khớp shots[1].filename
  ├── 03-detail.jpg   ← khớp shots[2].filename
  └── 04-context.jpg  ← khớp shots[3].filename
```

- **Format**: JPG hoặc PNG (extension trong filename là chuẩn cuối)
- **Kích thước**: 1024×1024 (hoặc theo `brand_guide.resolution`)
- **Đè file**: được phép — orchestrator chỉ check tồn tại
- **KHÔNG** ghi file ngoài `output_dir`. KHÔNG xóa `meta.json` đã có sẵn.

---

## 4. Endpoint callback — `POST {BACKEND_URL}/api/ai/image-callback`

Sau khi sinh xong (hoặc thất bại), gọi:

```http
POST /api/ai/image-callback HTTP/1.1
Host: <BACKEND_URL>
Content-Type: application/json
Authorization: Bearer <IMAGE_SERVICE_TOKEN>   ← khớp với env backend

{
  "request_id":  "req_1730000000000_a1b2c3d4",
  "slug":        "ban-giam-doc-walnut-180cm",
  "status":      "success",        // "success" | "partial" | "failed"
  "files":       ["01-main.jpg", "02-side.jpg", "03-detail.jpg", "04-context.jpg"],
  "errors":      [],               // [{ filename, error }]
  "engine":      "<tên engine>",   // tự do, sẽ được lưu vào meta.json
  "duration_ms": 28430             // optional
}
```

### Quy tắc status

| status | Ý nghĩa | Hành vi backend |
|---|---|---|
| `success`   | Đủ 4 ảnh, không lỗi | Update `images[]`, auto-publish (nếu được bật) hoặc draft chờ duyệt |
| `partial`   | 1-3 ảnh OK, có lỗi  | Update với ảnh hiện có, ghi `errors[]` vào meta.json, auto-publish bình thường nếu có ≥1 ảnh |
| `failed`    | 0 ảnh hoặc lỗi nặng | Sản phẩm vẫn ở `draft`, meta.json `status="image_failed"` |

### Response

```json
{ "success": true, "slug": "...", "status": "published|awaiting_review|image_failed", "productStatus": "active|draft", "images": [...] }
```

---

## 5. Timeout & Retry

- Backend timeout dispatch: **15s** (chỉ chờ ack, không phải hoàn thành)
- Image service nên hoàn thành callback trong **≤ 90s**. Nếu lâu hơn, gửi `status: "partial"` cho ảnh đã có rồi gửi tiếp callback bổ sung sau (idempotent — slug + filename là khóa).
- Nếu image service down: backend ghi `meta.status = "image_dispatch_failed"`, admin có thể bấm **"Retry sinh ảnh"** (sẽ implement nút này nếu cần).

---

## 6. Bảo mật

- Đặt `IMAGE_SERVICE_TOKEN` trong `.env` của cả 2 phía.
- Backend kiểm tra header `Authorization: Bearer <token>` ở `/api/ai/image-callback`.
- Image service nên kiểm tra header tương tự khi nhận `/generate`.
- Network: ưu tiên đặt cùng VPC / Tailscale / private network. Không expose `output_dir` ra Internet.

---

## 7. Test fixture

Image service có thể test bằng curl mock callback:

```bash
curl -X POST http://localhost:5000/api/ai/image-callback \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer test-token" \
  -d '{
    "request_id": "req_test",
    "slug": "san-pham-test",
    "status": "success",
    "files": ["01-main.jpg","02-side.jpg","03-detail.jpg","04-context.jpg"]
  }'
```

(Nhớ dispatch 1 sản phẩm test trước để folder + meta.json tồn tại.)

---

## 8. Versioning

- Contract version: **1.0** (2026-05-05)
- Mọi thay đổi breaking sẽ tăng major (1.x → 2.0). Backend gửi `X-NORDA-Contract-Version: 1.0` trong header dispatch để image service tự kiểm.
