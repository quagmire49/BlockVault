import PDFDocument from "pdfkit";
import Document from "../models/Document.js";

// Generate validation confirmation PDF report
export const generateVerificationPDF = async (req, res) => {
  try {
    const doc = await Document.findOne({ docId: req.params.docId });
    if (!doc) {
      return res.status(404).send("Document not found");
    }

    res.setHeader("Content-Type", "application/pdf");
    res.setHeader("Content-Disposition", `inline; filename=verification-${doc.docId}.pdf`);

    const pdf = new PDFDocument();
    pdf.pipe(res);

    pdf.fontSize(18).text("Digital Locker Blockchain Verification", { align: "center" });
    pdf.moveDown();
    pdf.fontSize(12).text(`Document ID: ${doc.docId}`);
    pdf.text(`Title: ${doc.title || "Untitled"}`);
    pdf.text(`Type: ${doc.docType || "Document"}`);
    pdf.text(`File Hash (SHA-256): ${doc.hash}`);
    pdf.text(`Blockchain Tx Hash: ${doc.blockchainTx}`);
    pdf.text(`Verified authenticity status: ${doc.verified ? "Yes ✅" : "No ❌"}`);
    pdf.text(`Issued On: ${new Date(doc.createdAt).toLocaleString()}`);
    
    pdf.end();
  } catch (err) {
    console.error("❌ Error generating PDF verification document:", err);
    res.status(500).send("Error generating PDF");
  }
};
