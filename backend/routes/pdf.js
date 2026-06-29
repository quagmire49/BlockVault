import express from "express";
import { generateVerificationPDF } from "../controllers/pdfController.js";

const router = express.Router();

router.get("/:docId", generateVerificationPDF);

export default router;

