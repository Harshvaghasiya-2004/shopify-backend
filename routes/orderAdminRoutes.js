const express = require("express");
const router = express.Router();
const Order = require("../models/Order");
const { protect, admin } = require("../middleware/authMiddleware");

// @route   GET /api/admin/orders
// @desc    Get all orders (Admin only)
// @access  Private/Admin
router.get("/", protect, admin, async (req, res) => {
  try {
    // Fetch all orders and optionally populate user info
    const orders = await Order.find({}).populate("user", "name email");
    res.status(200).json(orders);
  } catch (error) {
    console.error("Admin orders fetch error:", error);
    res.status(500).json({
      message: "Failed to fetch orders",
      error: error.message,
    });
  }
});

// @route   PUT /api/admin/orders/:id
// @desc    Update order status (Admin only)
// @access  Private/Admin
router.put("/:id", protect, admin, async (req, res) => {
  const { status } = req.body; // e.g., "Processing", "Shipped", "Delivered"

  if (!status) {
    return res.status(400).json({ message: "Status is required" });
  }

  try {
    const { status } = req.body;

    // 1. Find the order by ID
    const order = await Order.findById(req.params.id).populate("user", "name");
    if (!order) {
      return res.status(404).json({ message: "Order not found" });
    }

    // 2. Update the status
    order.status = status || order.status;
    order.isDelivered = status === "Delivered" ? true : order.isDelivered;
    order.deliveredAt = status === "Delivered" ? Date.now() : order.deliveredAt;

    await order.save();

    // 3. Return updated order
    res.status(200).json({
      message: "Order status updated successfully",
      order,
    });
  } catch (error) {
    console.error("Update order error:", error);
    res.status(500).json({ message: "Server error", error: error.message });
  }
});

// @route   DELETE /api/admin/orders/:id
// @desc    Delete an order (Admin only)
// @access  Private/Admin
router.delete("/:id", protect, admin, async (req, res) => {
  try {
    // 1. Find order by ID
    const order = await Order.findById(req.params.id);
    if (!order) {
      return res.status(404).json({ message: "Order not found" });
    }

    // 2. Delete the order
    await order.deleteOne();

    // 3. Return success message
    res.status(200).json({ message: "Order deleted successfully" });
  } catch (error) {
    console.error("Delete order error:", error);
    res.status(500).json({ message: "Server error", error: error.message });
  }
});

module.exports = router;
