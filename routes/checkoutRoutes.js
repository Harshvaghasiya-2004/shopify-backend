const express = require("express");
const router = express.Router();
const Checkout = require("../models/Checkout");
const Cart = require("../models/Cart");
const Product = require("../models/Product");
const Order = require("../models/Order");

const { protect } = require("../middleware/authMiddleware");

// @route   POST /api/checkout
// @desc    Create a new checkout session
// @access  Private
router.post("/", protect, async (req, res) => {
  const { checkoutItems, shippingAddress, paymentMethod, totalPrice } =
    req.body;

  // Validate required fields
  if (!checkoutItems || checkoutItems.length === 0) {
    return res.status(400).json({ message: "No checkout items provided" });
  }
  if (!shippingAddress || !paymentMethod || !totalPrice) {
    return res.status(400).json({ message: "Missing required checkout info" });
  }

  try {
    // Create a new checkout document
    const newCheckout = await Checkout.create({
      user: req.user._id,
      checkoutItems,
      shippingAddress,
      paymentMethod,
      totalPrice,
      paymentStatus: "pending",
      isPaid: false,
      createdAt: new Date(),
    });

    console.log(`Checkout created for user ${req.user._id}`);

    res.status(201).json(newCheckout);
  } catch (error) {
    console.error("Checkout creation failed:", error);
    res.status(500).json({ message: "Failed to create checkout" });
  }
});

// @route   PUT /api/checkout/:id/pay
// @desc    Update checkout to mark as paid after successful payment
// @access  Private
router.put("/:id/pay", protect, async (req, res) => {
  const { paymentStatus, paymentDetails } = req.body;

  try {
    const checkout = await Checkout.findById(req.params.id);

    if (!checkout) {
      return res.status(404).json({ message: "Checkout not found" });
    }

    if (paymentStatus === "paid") {
      // Update payment details
      checkout.isPaid = true;
      checkout.paymentStatus = paymentStatus;
      checkout.paymentDetails = paymentDetails;
      checkout.paidAt = Date.now();

      const updatedCheckout = await checkout.save();

      res.status(200).json(updatedCheckout);
    } else {
      res.status(400).json({ message: "Payment status is not 'paid'" });
    }
  } catch (error) {
    console.error("Error updating checkout payment:", error);
    res.status(500).json({ message: "Failed to update checkout payment" });
  }
});

// @route   POST /api/checkout/:id/finalize
// @desc    Finalize checkout and convert to an order after payment confirmation
// @access  Private
  router.post("/:id/finalize", protect, async (req, res) => {
    try {
      const checkout = await Checkout.findById(req.params.id);
      console.log("Checkout found:", checkout);

      if (!checkout)
        return res.status(404).json({ message: "Checkout not found" });

      if (checkout.isPaid && !checkout.isFinalized) {
        console.log("Finalizing checkout...");

        const finalOrder = await Order.create({
          user: checkout.user,
          orderItems: checkout.checkoutItems,
          shippingAddress: checkout.shippingAddress,
          paymentMethod: checkout.paymentMethod,
          totalPrice: checkout.totalPrice,
          isPaid: true,
          paidAt: checkout.paidAt,
          isDelivered: false,
          paymentStatus: "paid",
          paymentDetails: checkout.paymentDetails,
        });

        console.log("Order created:", finalOrder);

        checkout.isFinalized = true;
        checkout.finalizedAt = Date.now();
        await checkout.save();

        await Cart.findOneAndDelete({ user: checkout.user });

        return res.status(201).json(finalOrder);
      } else if (checkout.isFinalized) {
        return res.status(400).json({ message: "Checkout already finalized" });
      } else {
        return res.status(400).json({ message: "Checkout is not paid." });
      }
    } catch (error) {
      console.error("Error finalizing checkout:", error);
      return res.status(500).json({
        message: "Failed to finalize checkout",
        error: error.message, // show actual error in response for debugging
      });
    }
  });

  module.exports = router;
