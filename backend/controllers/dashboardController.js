import Document from "../models/Document.js";

// Fetch overall dashboard metrics
export const getSystemStats = async (req, res) => {
  try {
    const total = await Document.countDocuments();
    const verified = await Document.countDocuments({ verified: true });
    const tampered = total - verified;
    const byType = await Document.aggregate([
      { $group: { _id: "$docType", count: { $sum: 1 } } },
    ]);
    res.json({ total, verified, tampered, byType });
  } catch (err) {
    console.error("❌ Error fetching system dashboard stats:", err);
    res.status(500).json({ error: err.message });
  }
};
