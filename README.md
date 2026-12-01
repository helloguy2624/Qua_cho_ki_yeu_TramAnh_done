# BLUE HORIZON

Website quà tặng kỹ thuật số mang chủ đề khám phá bầu trời dành tặng **Trâm Anh** nhân dịp chụp ảnh kỷ yếu lớp 12.

## Cấu trúc thư mục

- `index.html`: Trang chính và các layer bầu trời, HUD, stage.
- `css/tokens.css`: Bảng màu (Deep Navy, Ocean Blue, Sky Blue, Ice Blue, Cloud White), typography và biến glassmorphism.
- `css/base.css`: Reset, bầu trời chuyển sắc, mây trôi parallax, light rays, reduced-motion.
- `css/scenes.css`: Giao diện chi tiết cho Opening, Sky Map, 5 địa điểm, Secret Star, HUD và responsive mobile.
- `js/data/config.js`: Cấu hình tên người nhận, chữ ký/tên người tặng, đường dẫn nhạc nền, chỉ số Sky Forecast.
- `js/data/wishes.js`: Toàn bộ nội dung lời chúc, 18 điều ước Wish Stars, 4 tầng mây Cloud Nine, 25 tín hiệu Lucky Planet, lời nhắn The Horizon và Secret Star.
- `js/core/`: State + `localStorage` (`state.js`), Canvas bầu trời & sao băng (`skyEngine.js`), chuyển cảnh (`router.js`), nhạc nền (`audio.js`), icon SVG (`icons.js`).
- `js/scenes/` & `js/components/`: Từng màn hình và thanh HUD nổi.

## Chạy local

Mở bằng một static HTTP server (cần HTTP server vì dự án dùng ES Modules):

```bash
python -m http.server 4173
```

Hoặc với Node.js:

```bash
npx serve .
```

Sau đó truy cập `http://localhost:4173`.

## Tùy chỉnh nội dung

- **Đổi tên người tặng / nhạc nền:** Mở `js/data/config.js` và chỉnh `senderName`, `closingSignature`, `musicSrc`.
- **Đổi lời chúc:** Mở `js/data/wishes.js`.
