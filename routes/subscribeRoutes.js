const express = require("express");
const router = express.Router();
const Subscriber = require("../models/Subscriber");

// @route   POST /api/subscribe
// @desc    Handle newsletter subscription
// @access  Public
router.post("/subscribe", async (req, res) => {
  const { email } = req.body;
  if (!email) {
    return res.status(400).json({ message: "Email is required" });
  }

  try {
    // Check if email already subscribed
    const existing = await Subscriber.findOne({ email });
    if (existing) {
      return res.status(400).json({ message: "Email already subscribed" });
    }

    // Create new subscriber
    const subscriber = new Subscriber({ email });
    await subscriber.save();

    return res.status(201).json({
      message: "Subscription successful",
      subscriber,
    });
  } catch (error) {
    console.error("Subscription error:", error);
    return res.status(500).json({
      message: "Failed to subscribe",
      error: error.message,
    });
  }
});

module.exports = router;
