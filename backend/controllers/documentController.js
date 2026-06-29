import fs from "fs";
import crypto from "crypto";
import { v4 as uuidv4 } from "uuid";
import nodemailer from "nodemailer";
import Document from "../models/Document.js";
import { contract } from "../utils/blockchain.js";

// Utility: Generate SHA-256 hash from file buffer
const hashFile = (buf) => crypto.createHash("sha256").update(buf).digest("hex");

// 📄 Issue Document
export const issueDocument = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: "No file uploaded" });
    }

    const buf = fs.readFileSync(req.file.path);
    const fileHash = hashFile(buf);
    const docId = uuidv4();

    console.log(`🧾 Registering docId=${docId} with hash=${fileHash} on blockchain`);

    // Register on blockchain
    const tx = await contract.registerDocument(docId, fileHash);
    await tx.wait();
    console.log("✅ Blockchain confirmation tx:", tx.hash);

    // Save in DB
    const doc = await Document.create({
      docId,
      title: req.body.title,
      docType: req.body.docType,
      hash: fileHash,
      blockchainTx: tx.hash,
      issuer: req.user.id,
      receiverEmail: req.body.receiverEmail,
    });

    // Send email notification (optional)
    if (process.env.EMAIL_USER && req.body.receiverEmail) {
      try {
        const transporter = nodemailer.createTransport({
          service: "gmail",
          auth: { user: process.env.EMAIL_USER, pass: process.env.EMAIL_PASS },
        });

        const verifyUrl = `${process.env.FRONTEND_ORIGIN}/verify?docId=${docId}`;

        await transporter.sendMail({
          from: `Digital Locker <${process.env.EMAIL_USER}>`,
          to: req.body.receiverEmail,
          subject: "✅ Your Document Has Been Issued",
          html: `
            <h2>Digital Locker Blockchain</h2>
            <p>A new document has been issued to you.</p>
            <p><b>Document ID:</b> ${docId}</p>
            <p><b>Verify here:</b> <a href="${verifyUrl}" target="_blank">${verifyUrl}</a></p>
          `,
        });
        console.log(`📧 Email sent to ${req.body.receiverEmail}`);
      } catch (emailErr) {
        console.warn("⚠️ Failed to send notification email:", emailErr.message);
      }
    }

    // Clean up file
    fs.unlinkSync(req.file.path);
    res.json({ ok: true, doc });
  } catch (err) {
    if (req.file && fs.existsSync(req.file.path)) {
      fs.unlinkSync(req.file.path);
    }
    console.error("❌ Error issuing document:", err);
    res.status(500).json({ error: err.message });
  }
};

// 🔍 Verify Document
export const verifyDocument = async (req, res) => {
  try {
    if (!req.file || !req.body.docId) {
      return res.status(400).json({ error: "File and docId are required" });
    }

    const { docId } = req.body;
    const buf = fs.readFileSync(req.file.path);
    const fileHash = hashFile(buf);

    console.log(`🔍 Verification lookup: docId=${docId}, current hash=${fileHash}`);

    // Call blockchain smart contract
    const storedDoc = await contract.getDocument(docId);
    const blockchainHash = storedDoc[0];

    const isValid = await contract.verifyDocument(docId, fileHash);
    console.log(`🧠 Smart contract verification match status: ${isValid}`);

    // Save/update status in DB
    const doc = await Document.findOne({ docId });
    if (doc) {
      doc.verified = isValid;
      await doc.save();
    }

    fs.unlinkSync(req.file.path);
    res.json({ ok: true, isValid, doc });
  } catch (err) {
    if (req.file && fs.existsSync(req.file.path)) {
      fs.unlinkSync(req.file.path);
    }
    console.error("❌ Error verifying document:", err);
    res.status(500).json({ error: err.message });
  }
};

// 📚 List Issued Documents (by Issuer)
export const getIssuedDocuments = async (req, res) => {
  try {
    let issuerId = req.query.issuerId;

    if (!issuerId || issuerId === "undefined" || issuerId === "null") {
      issuerId = req.user.id;
    }

    const isValidObjectId = /^[0-9a-fA-F]{24}$/.test(String(issuerId));
    if (!isValidObjectId) {
      return res.status(400).json({ error: "Invalid issuerId" });
    }

    const documents = await Document.find({ issuer: issuerId }).sort({ createdAt: -1 });
    res.json({ documents });
  } catch (err) {
    console.error("❌ Error fetching issued documents:", err);
    res.status(500).json({ error: err.message });
  }
};

// 📥 List Received Documents (by Email)
export const getReceivedDocuments = async (req, res) => {
  try {
    const email = req.query.email;
    if (!email) {
      return res.status(400).json({ error: "email query param is required" });
    }
    const documents = await Document.find({ receiverEmail: email }).sort({ createdAt: -1 });
    res.json({ documents });
  } catch (err) {
    console.error("❌ Error fetching received documents:", err);
    res.status(500).json({ error: err.message });
  }
};

// 📄 Get Single Document
export const getDocumentById = async (req, res) => {
  try {
    const doc = await Document.findOne({ docId: req.params.docId });
    if (!doc) {
      return res.status(404).json({ error: "Document not found" });
    }
    res.json(doc);
  } catch (err) {
    console.error("❌ Error fetching document:", err);
    res.status(500).json({ error: err.message });
  }
};

// 📊 Issuer Stats
export const getIssuerStats = async (req, res) => {
  try {
    let issuerId = req.query.issuerId;
    if (!issuerId || issuerId === "undefined" || issuerId === "null") {
      issuerId = req.user.id;
    }
    const isValidObjectId = /^[0-9a-fA-F]{24}$/.test(String(issuerId));
    if (!isValidObjectId) {
      return res.status(400).json({ error: "Invalid issuerId" });
    }

    const totalIssued = await Document.countDocuments({ issuer: issuerId });
    const verified = await Document.countDocuments({ issuer: issuerId, verified: true });
    const pending = Math.max(totalIssued - verified, 0);

    res.json({ totalIssued, verified, pending });
  } catch (err) {
    console.error("❌ Error fetching issuer stats:", err);
    res.status(500).json({ error: err.message });
  }
};
