const express = require("express");
const Cart = require("../models/Cart");
const Product = require("../models/Product");
const { protect } = require("../middleware/authMiddleware");
const router = express.Router();

const getCart = async (userId, guestId) => {
  if (userId) {
    return await Cart.findOne({ user: userId });
  } else if (guestId) {
    return await Cart.findOne({ guestId });
  }
  return null;
};

//@route /api/cart
//@desc add a product to the cart for a guest or logged in user
//@access public
router.post("/", async (req, res) => {
  const { productId, quantity, size, color, guestId, userId } = req.body;
  try {
    const product = await Product.findById(productId);
    if (!product) return res.status(404).json({ massage: "Product not found" });

    let cart = await getCart(userId, guestId);
    if (cart) {
      const productIndex = cart.products.findIndex(
        (p) =>
          p.productId.toString() === productId &&
          p.size === size &&
          p.color === color
      );

      if (productIndex > -1) {
        // Product exists → increase quantity
        cart.products[productIndex].quantity += quantity;
      } else {
        // Product does not exist → add new item
        cart.products.push({
          productId,
          name: product.name,
          image: product.images[0]?.url,
          price: product.price,
          quantity,
          size,
          color,
        });
      }
      //recalculate total price
      // Calculate total
      cart.totalPrice = cart.products.reduce(
        (sum, p) => sum + p.price * p.quantity,
        0
      );
      await cart.save();
      return res.status(200).json(cart);
    } else {
      const newCart = await Cart.create({
        user: userId ? userId : undefined,
        guestId: guestId ? guestId : "guast_" + new Date().getTime(),
        products: [
          {
            productId,
            name: product.name,
            image: product.images[0]?.url,
            price: product.price,
            quantity,
            size,
            color,
          },
        ],
        totalPrice: product.price * quantity,
      });
      return res.status(201).json(newCart);
    }
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error", error: err.message });
  }
});
//@route PUT /api/cart
//@desc Update product quantity in the cart for a guest or logged-in user
//@access public
router.put("/", async (req, res) => {
  const { productId, quantity, size, color, guestId, userId } = req.body;

  try {
    // Find the cart
    let cart = await getCart(userId, guestId);
    if (!cart) return res.status(404).json({ message: "Cart not found" });

    // Find the product in the cart
    const productIndex = cart.products.findIndex(
      (p) =>
        p.productId.toString() === productId &&
        p.size === size &&
        p.color === color
    );

    if (productIndex > -1) {
      if (quantity > 0) {
        cart.products[productIndex].quantity = quantity;
      } else {
        cart.products.splice(productIndex, 1);
      }
      // Recalculate total price
      cart.totalPrice = cart.products.reduce(
        (sum, p) => sum + p.price * p.quantity,
        0
      );
    }

    await cart.save();
    return res.status(200).json(cart);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error", error: err.message });
  }
});

//@route DELETE /api/cart
//@desc remove a product from the cart
//@access public
router.delete("/", async (req, res) => {
  const { productId, size, color, guestId, userId } = req.body;

  try {
    const cart = await getCart(userId, guestId);
    if (!cart) return res.status(404).json({ message: "Cart not found" });

    const beforeCount = cart.products.length;

    cart.products = cart.products.filter(
      (item) =>
        !(
          item.productId.toString() === productId.toString() &&
          item.size === size &&
          item.color === color
        )
    );

    if (cart.products.length === beforeCount) {
      return res.status(400).json({
        message: "Product not found in cart",
      });
    }

    cart.totalPrice = cart.products.reduce(
      (sum, p) => sum + p.price * p.quantity,
      0
    );

    await cart.save();
    return res.json(cart);
  } catch (err) {
    console.error("DELETE CART ERROR:", err);
    res.status(500).json({ message: "Server error" });
  }
});

//@route GET /api/cart
//@desc Get logged-in user's or guest user's cart
//@access public

router.get("/", async (req, res) => {
  try {
    const { userId, guestId } = req.query;

    // Find the cart
    let cart = await getCart(userId, guestId);

    if (cart) {
      return res.json(cart);
    } else {
      return res.status(404).json({ message: "Cart not found" });
    }
  } catch (error) {
    console.error("GET CART ERROR:", error);
    return res.status(500).json({
      message: "Server error",
      error: error.message,
    });
  }
});

// @route   POST /api/cart/merge
// @desc    Merge guest cart into logged-in user's cart on login
// @access  Private
router.post("/merge", protect, async (req, res) => {
  try {
    const { guestId } = req.body;
    const userId = req.user._id; // from protect middleware

    if (!guestId) {
      return res.status(400).json({ message: "guestId is required" });
    }

    // Fetch guest cart
    const guestCart = await Cart.findOne({ guestId });
    if (!guestCart || guestCart.products.length === 0) {
      return res
        .status(200)
        .json({ message: "Guest cart empty. Nothing to merge." });
    }

    // Fetch user cart
    let userCart = await Cart.findOne({ user: userId });

    if (userCart) {
      guestCart.products.forEach((guestItem) => {
        const productIndex = userCart.products.findIndex(
          (u) =>
            u.productId.toString() === guestItem.productId.toString() &&
            u.size === guestItem.size &&
            u.color === guestItem.color
        );

        if (productIndex > -1) {
          userCart.products[productIndex].quantity += guestItem.quantity;
        } else {
          userCart.products.push(guestItem);
        }
      });

      // Recalculate total
      userCart.totalPrice = userCart.products.reduce(
        (sum, p) => sum + p.price * p.quantity,
        0
      );

      await userCart.save();

      // Delete guest cart safely
      try {
        await Cart.findOneAndDelete({ guestId });
      } catch (err) {
        console.log("Error Deleting Cart : ", err);
      }

      return res.status(200).json(userCart);
    } else {
      guestCart.user = userId;
      guestCart.guestId = undefined;
      await guestCart.save();
      return res.status(200).json(guestCart);
    }
  } catch (err) {
    console.error("MERGE CART ERROR:", err);
    return res.status(500).json({
      message: "Server error",
      error: err.message,
    });
  }
});

module.exports = router;
