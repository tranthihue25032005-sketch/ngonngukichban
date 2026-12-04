import PDFDocument from 'pdfkit';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export const generateInvoicePDFBuffer = async (invoiceData) => {
    return new Promise((resolve, reject) => {
        try {
            const doc = new PDFDocument({ margin: 50, size: 'A5' });
            doc.lineGap(5);
            const buffers = [];
            
            doc.on('data', buffers.push.bind(buffers));
            doc.on('end', () => {
                const pdfData = Buffer.concat(buffers);
                resolve(pdfData);
            });
            doc.on('error', reject);

            const robotoRegularPath = path.join(__dirname, 'Roboto-Regular.ttf');
            const robotoBoldPath = path.join(__dirname, 'Roboto-Bold.ttf');
            
            doc.registerFont('Roboto', robotoRegularPath);
            doc.registerFont('Roboto-Bold', robotoBoldPath);
            
            doc.font('Roboto-Bold').fontSize(18).text('VINTAGE FADE BARBER', { align: 'center' });
            doc.font('Roboto').fontSize(12).text(`125 Đường Cầu Giấy, Hà Nội`, { align: 'center' });
            doc.text(`Điện thoại: 0989123999`, { align: 'center' });
            
            doc.moveDown(0.5);
            doc.strokeColor('#000').lineWidth(0.5).dash(2, { space: 2 });
            doc.moveTo(doc.page.margins.left, doc.y).lineTo(doc.page.width - doc.page.margins.right, doc.y).stroke();
            doc.undash();
            doc.moveDown(0.5);
            
            doc.font('Roboto-Bold').fontSize(14).text('HÓA ĐƠN THANH TOÁN', { align: 'center' });
            doc.moveDown(0.5);
            
            doc.font('Roboto').fontSize(12);
            doc.text(`Mã HĐ: ${invoiceData.invoiceCode || 'N/A'}`);
            doc.text(`Ngày: ${new Date().toLocaleDateString('vi-VN')} ${new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })}`);
            doc.text(`Khách hàng: ${invoiceData.customerName || 'Khách vãng lai'}`);
            if (invoiceData.customerPhone) {
                doc.text(`SĐT Khách: ${invoiceData.customerPhone}`);
            }
            doc.text(`Thợ cắt: ${invoiceData.barberName || 'N/A'}`);
            doc.text(`Thu ngân: ${invoiceData.receptionistName}`);
            doc.text(`Phương thức TT: ${invoiceData.paymentMethod || 'Tiền mặt'}`);
            
            doc.moveDown(0.5);
            doc.strokeColor('#000').lineWidth(0.5).dash(2, { space: 2 });
            doc.moveTo(doc.page.margins.left, doc.y).lineTo(doc.page.width - doc.page.margins.right, doc.y).stroke();
            doc.undash();
            doc.moveDown(0.5);
            
            doc.font('Roboto-Bold').text('Dịch vụ', { continued: false, align: 'left' });
            doc.moveUp();
            doc.text('Thành tiền', { align: 'right' });
            doc.moveDown(0.5);
            
            doc.font('Roboto');
            if (invoiceData.servicesList && invoiceData.servicesList.length > 0) {
                invoiceData.servicesList.forEach(s => {
                    const priceStr = new Intl.NumberFormat('vi-VN').format(s.price) + ' đ';
                    const nameStr = s.qty > 1 ? `${s.name} (x${s.qty})` : s.name;
                    doc.text(nameStr, doc.page.margins.left, doc.y, { continued: false, align: 'left' });
                    doc.moveUp();
                    doc.text(priceStr, doc.page.margins.left, doc.y, { align: 'right' });
                });
            }
            doc.moveDown(0.5);
            
            doc.strokeColor('#000').lineWidth(0.5).dash(2, { space: 2 });
            doc.moveTo(doc.page.margins.left, doc.y).lineTo(doc.page.width - doc.page.margins.right, doc.y).stroke();
            doc.undash();
            doc.moveDown(0.5);
            
            if (invoiceData.summaryRows && invoiceData.summaryRows.length > 0) {
                invoiceData.summaryRows.forEach(r => {
                    const val = r.isNotCurrency ? r.value : new Intl.NumberFormat('vi-VN').format(r.value) + ' đ';
                    const prefix = r.isNegative ? '- ' : '';
                    doc.text(r.label, doc.page.margins.left, doc.y, { continued: false, align: 'left' });
                    doc.moveUp();
                    doc.text(`${prefix}${val}`, doc.page.margins.left, doc.y, { align: 'right' });
                });
            }
            
            doc.moveDown(0.5);
            const total = new Intl.NumberFormat('vi-VN').format(invoiceData.totalAmount || 0) + ' đ';
            doc.font('Roboto-Bold').fontSize(14);
            doc.text(`Tổng tiền phải trả:`, doc.page.margins.left, doc.y, { continued: false, align: 'left' });
            doc.moveUp();
            doc.text(total, doc.page.margins.left, doc.y, { align: 'right' });
            
            doc.moveDown(0.8);
            
            doc.strokeColor('#000').lineWidth(0.5).dash(2, { space: 2 });
            doc.moveTo(doc.page.margins.left, doc.y).lineTo(doc.page.width - doc.page.margins.right, doc.y).stroke();
            doc.undash();
            
            doc.moveDown(1.0);
            doc.font('Roboto').fontSize(12).text('Cảm ơn quý khách đã sử dụng dịch vụ!', { align: 'center', italic: true });
            
            // Watermark ĐÃ THANH TOÁN
            doc.save();
            doc.font('Roboto-Bold').fontSize(28).fillColor('#ef4444').opacity(0.8);
            doc.rotate(-25, { origin: [150, 150] });
            doc.text('ĐÃ THANH TOÁN', 150, 150, { lineBreak: false });
            doc.restore();
            
            doc.end();
        } catch (error) {
            reject(error);
        }
    });
};
