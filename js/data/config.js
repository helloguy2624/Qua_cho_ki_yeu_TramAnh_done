/**
 * BLUE HORIZON — Cấu hình trang web & biến tùy chỉnh
 * ----------------------------------------------------
 * Chỉnh sửa file này để thay đổi tên người nhận, chữ ký/tên người tặng,
 * đường dẫn nhạc nền hoặc các chỉ số dự báo bầu trời.
 */

export const SITE_CONFIG = {
  title: 'BLUE HORIZON',
  recipientName: 'Trâm Anh',

  // Để trống ("") nếu muốn giữ ẩn danh, hoặc điền tên của bạn để hiển thị dưới chữ ký cuối trang.
  senderName: '',
  closingSignature: 'Từ một người bạn trong chặng đường lớp 12 của Trâm Anh.',

  // Đường dẫn file nhạc nền (ví dụ: './assets/audio/nhac_nen_web.m4a').
  // Để trống ("") nếu chưa gắn nhạc — trình phát sẽ hiển thị trạng thái chờ trung thực.
  musicSrc: './assets/audio/nhac_nen_web.m4a',
  musicTitle: 'Nhạc nền',
  clickSfxSrc: './assets/audio/click_sfx.mp3',
  clickSfxVolume: 0.45,
  planetSfxSrc: './assets/audio/planet_ping.mp3',
  planetSfxVolume: 0.55,

  // Điều kiện mở khóa tính năng ẩn
  requiredDestinationsForSecret: 5,
  requiredWishesForConstellation: 15,
  requiredWishesForSecret: 15,

  // Chỉ số cho widget Dự báo bầu trời hôm nay
  forecastMetrics: [
    { label: 'Niềm vui', value: 100 },
    { label: 'May mắn', value: 99 },
    { label: 'Kỷ niệm đẹp', value: 100 },
    { label: 'Năng lượng tích cực', value: 100 },
  ],
};
