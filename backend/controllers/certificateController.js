const PDFDocument = require('pdfkit');
const Transaction = require('../models/Transaction');

const generateCertificate = async (req, res) => {
  try {
    const transaction = await Transaction.findById(req.params.transactionId)
      .populate('buyerId', 'name email companyName')
      .populate('sellerId', 'name email');

    if (!transaction) {
      return res.status(404).json({ message: 'Transaction not found' });
    }

    const doc = new PDFDocument({
      size: 'A4',
      layout: 'landscape',
      margins: { top: 50, bottom: 50, left: 60, right: 60 },
    });

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename=certificate-${transaction._id}.pdf`);

    doc.pipe(res);

    // Border
    doc.rect(20, 20, doc.page.width - 40, doc.page.height - 40).lineWidth(3).stroke('#0d9488');
    doc.rect(30, 30, doc.page.width - 60, doc.page.height - 60).lineWidth(1).stroke('#0d9488');

    // Header
    doc.fontSize(36).font('Helvetica-Bold').fillColor('#0d9488')
      .text('CARBON OFFSET CERTIFICATE', 0, 60, { align: 'center' });

    doc.moveDown(0.5);
    doc.fontSize(14).font('Helvetica').fillColor('#374151')
      .text('Government Approved Carbon Credit Trading Platform', { align: 'center' });

    doc.moveDown(1);
    doc.fontSize(12).fillColor('#6b7280')
      .text('This is to certify that', { align: 'center' });

    doc.moveDown(0.5);
    doc.fontSize(24).font('Helvetica-Bold').fillColor('#1f2937')
      .text(transaction.buyerId.companyName || transaction.buyerId.name, { align: 'center' });

    doc.moveDown(0.5);
    doc.fontSize(12).font('Helvetica').fillColor('#6b7280')
      .text('has successfully purchased and retired', { align: 'center' });

    doc.moveDown(0.5);
    doc.fontSize(28).font('Helvetica-Bold').fillColor('#0d9488')
      .text(`${transaction.creditsTransferred} Carbon Credits`, { align: 'center' });

    doc.moveDown(0.5);
    doc.fontSize(14).font('Helvetica').fillColor('#374151')
      .text(`Equivalent to ${(transaction.creditsTransferred * 1000).toLocaleString()} kg of CO₂ offset`, { align: 'center' });

    doc.moveDown(1.5);

    const detailsX = 200;
    doc.fontSize(11).font('Helvetica').fillColor('#4b5563');
    doc.text(`Transaction ID: ${transaction._id}`, detailsX);
    doc.text(`Date: ${new Date(transaction.createdAt).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}`, detailsX);
    doc.text(`Credits Purchased: ${transaction.creditsTransferred}`, detailsX);
    doc.text(`Price per Credit: $${transaction.pricePerCredit}`, detailsX);
    doc.text(`Total Amount: $${transaction.totalPrice}`, detailsX);

    doc.moveDown(2);
    doc.fontSize(10).fillColor('#9ca3af')
      .text('This certificate is digitally generated and verified by the Carbon Credit Trading Platform.', { align: 'center' });
    doc.text('Government Regulatory Authority Stamp: VERIFIED', { align: 'center' });

    doc.end();
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = { generateCertificate };
