export interface EmailContent { subject: string; text: string; html: string }
export interface EmailOrderItem { productName: string; quantity: number; unitPrice: number }
export interface OrderEmailData {
  name: string; orderId: string; createdAt: Date; items: EmailOrderItem[];
  subtotal: number; shipping: number; discountAmount: number; total: number; paymentMethod: string; url: string;
}
export function escapeEmailHtml(value: string): string {
  const entities: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
  return value.replace(/[&<>"']/g, char => entities[char] ?? char);
}
export function emailLink(frontendUrl: string, path: string): URL {
  const base = new URL(frontendUrl);
  if (!['http:', 'https:'].includes(base.protocol) || base.username || base.password) throw new Error('Invalid email website URL');
  const link = new URL(path, base);
  if (link.origin !== base.origin) throw new Error('Invalid email link origin');
  return link;
}
function durationLabel(duration: string): string {
  const match = /^([1-9]\d*)(s|m|h|d)$/.exec(duration);
  const units: Record<string, string> = { s: 'giây', m: 'phút', h: 'giờ', d: 'ngày' };
  if (!match) throw new Error('Invalid email expiration duration');
  return `${match[1]} ${units[match[2]]}`;
}
const money = (value: number) => `${new Intl.NumberFormat('vi-VN').format(value)}đ`;
const paragraph = (text: string) => `<p style="margin:0 0 18px;font-size:15px;line-height:1.7;color:#64748B">${escapeEmailHtml(text)}</p>`;
function button(label: string, url: string): string {
  const link = new URL(url);
  if (!['http:', 'https:'].includes(link.protocol) || link.username || link.password) throw new Error('Invalid email action URL');
  return `<table role="presentation" cellpadding="0" cellspacing="0" style="margin:24px 0;width:100%"><tr><td align="center"><a href="${escapeEmailHtml(link.toString())}" style="display:inline-block;background:#D94670;border:1px solid #D94670;border-radius:12px;padding:14px 24px;color:#FFFFFF;font-size:20px;font-weight:700;text-decoration:none;line-height:1.3;mso-padding-alt:14px 24px">${escapeEmailHtml(label)}</a></td></tr></table>`;
}
function layout(title: string, preheader: string, content: string): string {
  return `<!doctype html><html lang="vi"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${escapeEmailHtml(title)}</title>
  <style>@media only screen and (max-width:480px){.email-padding{padding:24px 18px!important}.email-outer{padding:20px 8px!important}.email-title{font-size:24px!important}}</style></head>
  <body style="margin:0;padding:0;background:#FFF8FA;font-family:'Be Vietnam Pro',Arial,sans-serif;color:#1F2937">
  <div style="display:none;font-size:1px;line-height:1px;max-height:0;max-width:0;opacity:0;overflow:hidden;mso-hide:all">${escapeEmailHtml(preheader)}</div>
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#FFF8FA"><tr><td class="email-outer" align="center" style="padding:36px 16px">
  <table role="presentation" width="600" cellpadding="0" cellspacing="0" style="width:100%;max-width:600px;background:#FFFFFF;border:1px solid #FBD8E0;border-radius:20px;overflow:hidden">
  <tr><td class="email-padding" style="padding:28px 32px;background:#FBD8E0;border-bottom:1px solid #FBD8E0"><span style="font-family:'Baloo Bhaijaan 2',Arial,sans-serif;font-size:30px;font-weight:700;color:#D94670;letter-spacing:-1px">MamiHub</span><br><span style="font-size:13px;line-height:1.8;color:#1F2937">Trao yêu thương, nhận niềm vui</span></td></tr>
  <tr><td class="email-padding" style="padding:32px;overflow-wrap:anywhere;word-break:break-word"><h1 class="email-title" style="margin:0 0 20px;font-size:28px;line-height:1.35;font-weight:700;color:#1F2937">${escapeEmailHtml(title)}</h1>${content}</td></tr>
  <tr><td class="email-padding" style="padding:22px 32px;border-top:1px solid #FBD8E0;background:#FFF8FA"><p style="margin:0;font-size:12px;line-height:1.8;color:#64748B">Email tự động từ MamiHub. Vui lòng không trả lời email này.<br>Cảm ơn bạn đã cùng MamiHub xây dựng cộng đồng mẹ và bé.</p></td></tr>
  </table><p style="margin:18px 0 0;font-size:12px;color:#64748B;line-height:1.6">MamiHub · Kết nối mẹ và bé</p></td></tr></table></body></html>`;
}
export function verificationEmail(code: string, duration: string): EmailContent {
  if (!/^\d{6}$/.test(code)) throw new Error('Invalid verification code format');
  const expires = durationLabel(duration);
  const title = 'Xác minh email của bạn';
  return { subject: 'MamiHub — Mã xác minh email của bạn',
    text: `Chào bạn,\nMã xác minh MamiHub của bạn: ${code}\nMã có hiệu lực ${expires}. Nhập mã tại màn hình xác minh email.\nKhông chia sẻ mã với bất kỳ ai. Nếu bạn không yêu cầu mã, hãy bỏ qua email này.`,
    html: layout(title, `Mã xác minh có hiệu lực ${expires}. Không chia sẻ mã với bất kỳ ai.`,
      paragraph('Chào bạn, cảm ơn bạn đã tham gia MamiHub! Nhập mã dưới đây tại màn hình xác minh để hoàn tất đăng ký.') +
      `<div style="margin:24px 0;padding:24px 12px;border:1px dashed #F17899;border-radius:16px;background:#FFF8FA;text-align:center"><p style="margin:0 0 12px;color:#64748B;font-size:12px;font-weight:700;letter-spacing:1px">MÃ XÁC MINH CỦA BẠN</p><p style="margin:0;font-family:'Be Vietnam Pro',Arial,sans-serif;font-size:36px;line-height:1.4;font-weight:700;letter-spacing:6px;color:#D94670">${code}</p><p style="margin:12px 0 0;font-size:13px;line-height:1.6;color:#64748B">Có hiệu lực trong ${expires}</p></div>` +
      paragraph('Để bảo vệ tài khoản, không chia sẻ mã với bất kỳ ai, kể cả người tự xưng là nhân viên MamiHub.') + paragraph('Nếu bạn không yêu cầu mã này, bạn có thể bỏ qua email.')) };
}
export function resetPasswordEmail(url: string, duration: string): EmailContent {
  const expires = durationLabel(duration);
  return { subject: 'MamiHub — Đặt lại mật khẩu', text: `Đặt lại mật khẩu MamiHub: ${url}\nLiên kết có hiệu lực ${expires}. Nếu bạn không yêu cầu, hãy bỏ qua email này.`,
    html: layout('Đặt lại mật khẩu', `Liên kết đặt lại mật khẩu có hiệu lực ${expires}.`,
      paragraph('MamiHub nhận được yêu cầu đặt lại mật khẩu cho tài khoản của bạn. Bấm nút dưới đây để tạo mật khẩu mới.') + button('Đặt lại mật khẩu', url) +
      paragraph(`Liên kết có hiệu lực trong ${expires}. Không chia sẻ liên kết này với bất kỳ ai.`) + paragraph('Nếu bạn không yêu cầu đặt lại mật khẩu, hãy bỏ qua email này. Mật khẩu hiện tại của bạn vẫn được giữ nguyên.')) };
}
export function orderEmail(data: OrderEmailData, role: 'BUYER' | 'SELLER'): EmailContent {
  const seller = role === 'SELLER';
  const title = seller ? 'Bạn có đơn hàng mới!' : 'Đơn hàng đã được ghi nhận';
  const description = seller ? 'Có người mua vừa đặt sản phẩm của bạn. Hãy vào trang quản lý đơn bán để kiểm tra và xác nhận nhóm hàng.' : 'Cảm ơn bạn đã mua sắm trên MamiHub. Người bán sẽ kiểm tra và xác nhận đơn. Bạn có thể theo dõi từng nhóm hàng trên MamiHub.';
  const date = new Intl.DateTimeFormat('vi-VN', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Ho_Chi_Minh' }).format(data.createdAt);
  const payment = data.paymentMethod === 'COD' ? 'Thanh toán khi nhận hàng (COD)' : 'Theo phương thức đã chọn trong đơn hàng';
  const items = data.items.map(item => `<tr><td style="padding:14px 0;border-bottom:1px solid #FBD8E0;vertical-align:top;overflow-wrap:anywhere;word-break:break-word"><span style="font-size:14px;font-weight:700;line-height:1.6">${escapeEmailHtml(item.productName)}</span><br><span style="font-size:13px;color:#64748B;line-height:1.6">SL: ${item.quantity} × ${money(item.unitPrice)}</span></td><td align="right" style="padding:14px 0 14px 12px;border-bottom:1px solid #FBD8E0;vertical-align:top;font-size:14px;white-space:nowrap">${money(item.quantity * item.unitPrice)}</td></tr>`).join('');
  const totals = [['Tiền sản phẩm', money(data.subtotal)], ['Phí giao hàng', money(data.shipping)], ...(data.discountAmount ? [['Giảm giá', `−${money(data.discountAmount)}`]] : [])].map(([label, amount]) => `<tr><td style="padding:5px 0;color:#64748B;font-size:14px">${label}</td><td align="right" style="font-size:14px">${amount}</td></tr>`).join('');
  const content = paragraph(`Chào ${data.name},`) + paragraph(description) +
    `<div style="padding:16px;border:1px solid #FBD8E0;border-radius:12px;background:#FFF8FA"><p style="margin:0 0 6px;font-size:12px;color:#64748B">MÃ ĐƠN HÀNG</p><p style="margin:0;font-size:14px;font-weight:700;line-height:1.5;word-break:break-all">${escapeEmailHtml(data.orderId)}</p><p style="margin:8px 0 0;font-size:13px;color:#64748B">${escapeEmailHtml(date)}</p></div>` +
    `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="table-layout:fixed;margin-top:12px"><col style="width:65%"><col style="width:35%">${items}</table>` +
    `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-top:16px">${totals}<tr><td style="padding-top:14px;font-weight:700;font-size:16px">${seller ? 'Giá trị nhóm hàng' : 'Tổng thanh toán'}</td><td align="right" style="padding-top:14px;font-size:22px;font-weight:700;color:#D94670">${money(data.total)}</td></tr></table>` +
    `<p style="margin:16px 0 0;font-size:13px;line-height:1.6;color:#64748B">${escapeEmailHtml(payment)}</p>` + button(seller ? 'Quản lý đơn bán' : 'Xem đơn hàng', data.url) +
    paragraph(seller ? 'Email này chỉ hiển thị nhóm sản phẩm thuộc về bạn. Chi tiết giao nhận và thao tác xác nhận nằm trong tài khoản MamiHub của bạn.' : 'Đơn hàng đang chờ người bán xác nhận. Email này xác nhận việc đặt hàng, không phải xác nhận đã thanh toán.');
  return { subject: seller ? 'MamiHub — Bạn có đơn hàng mới' : 'MamiHub — Xác nhận đặt hàng', html: layout(title, seller ? 'Kiểm tra và xác nhận nhóm hàng của bạn trên MamiHub.' : 'Cảm ơn bạn đã đặt hàng. Theo dõi tiến trình trên MamiHub.', content),
    text: `Chào ${data.name},\n${title}\n${description}\nMã đơn: ${data.orderId}\nNgày đặt: ${date}\n${data.items.map(item => `${item.productName}: ${item.quantity} × ${money(item.unitPrice)} = ${money(item.quantity * item.unitPrice)}`).join('\n')}\nTiền sản phẩm: ${money(data.subtotal)}\nPhí giao hàng: ${money(data.shipping)}\nGiảm giá: ${money(data.discountAmount)}\n${seller ? 'Giá trị nhóm hàng' : 'Tổng thanh toán'}: ${money(data.total)}\n${payment}\n${data.url}\nĐơn hàng đang chờ người bán xác nhận.` };
}
