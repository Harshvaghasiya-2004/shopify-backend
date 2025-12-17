const express = require("express");
const router = express.Router();
const Product = require("../models/Product");
const { protect, admin } = require("../middleware/authMiddleware");

// @route   GET /api/admin/products
// @desc    Get all products (Admin only)
// @access  Private/Admin
router.get("/", protect, admin, async (req, res) => {
  try {
    const products = await Product.find({}); // fetch all products
    res.status(200).json(products);
  } catch (error) {
    console.error("Admin products fetch error:", error);
    res.status(500).json({
      message: "Failed to fetch products",
      error: error.message,
    });
  }
});

module.exports = router;
