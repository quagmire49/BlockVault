import express from "express";
import multer from "multer";
import { verifyToken } from "../utils/verifyToken.js";
import {
  issueDocument,
  verifyDocument,
  getIssuedDocuments,
  getReceivedDocuments,
  getIssuerStats,
  getDocumentById,
} from "../controllers/documentController.js";

const router = express.Router();
const upload = multer({ dest: "uploads/" });

// 📄 1️⃣ ISSUE DOCUMENT
router.post("/issue", verifyToken(["issuer"]), upload.single("file"), issueDocument);

// 🔍 2️⃣ VERIFY DOCUMENT
router.post("/verify", upload.single("file"), verifyDocument);

// 📚 3️⃣ LIST DOCUMENTS / STATS
router.get("/issued", verifyToken(["issuer"]), getIssuedDocuments);
router.get("/received", verifyToken(["user", "issuer", "verifier"]), getReceivedDocuments);
router.get("/stats/issuer", verifyToken(["issuer"]), getIssuerStats);
router.get("/:docId", getDocumentById);

export default router;

