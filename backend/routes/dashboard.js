import express from "express";
import { getSystemStats } from "../controllers/dashboardController.js";

const router = express.Router();

router.get("/", getSystemStats);

export default router;

