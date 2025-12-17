const express = require("express");
const router = express.Router();
const bcrypt = require("bcryptjs"); // ✅ Added bcrypt
const User = require("../models/User");
const { protect, admin } = require("../middleware/authMiddleware");

// @route   GET /api/admin/users
// @desc    Get all users (Admin only)
// @access  Private (Admin)
router.get("/", protect, admin, async (req, res) => {
  try {
    const users = await User.find({}).select("-password"); // remove password
    res.status(200).json(users);
  } catch (error) {
    console.error("Admin users fetch error:", error);
    res.status(500).json({
      message: "Failed to fetch users",
      error: error.message,
    });
  }
});

// @route   POST /api/admin/users
// @desc    Add a new user (Admin only)
// @access  Private/Admin
router.post("/", protect, admin, async (req, res) => {
  const { name, email, password, role } = req.body;

  // 1. Validate input
  if (!name || !email || !password) {
    return res.status(400).json({ message: "All fields are required" });
  }

  try {
    // 2. Check if user already exists
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ message: "User already exists" });
    }

    // 3. Hash the password
    const hashedPassword = await bcrypt.hash(password, 10);

    // 4. Create new user
    const user = new User({
      name,
      email,
      password: hashedPassword, // ✅ store hashed password
      role: role || "customer",
    });
    await user.save();

    // 5. Return user data with message
    res.status(201).json({
      message: "User created successfully",
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        createdAt: user.createdAt,
      },
    });
  } catch (error) {
    console.error("Create user error:", error);
    res.status(500).json({ message: "Server error", error: error.message });
  }
});

// @route   PUT /api/admin/users/:id
// @desc    Update user info (Admin only) - name, email, role
// @access  Private/Admin
router.put("/:id", protect, admin, async (req, res) => {
  const { name, email, role } = req.body;

  // 1. Validate input
  if (!name && !email && !role) {
    return res
      .status(400)
      .json({ message: "At least one field is required to update" });
  }

  try {
    // 2. Find user by ID
    const user = await User.findById(req.params.id);
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    // 3. Update fields if provided
    if (name) user.name = name;
    if (email) user.email = email;
    if (role) user.role = role;

    await user.save();

    // 4. Return updated user (without password)
    res.status(200).json({
      message: "User updated successfully",
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        updatedAt: user.updatedAt,
      },
    });
  } catch (error) {
    console.error("Update user error:", error);
    res.status(500).json({ message: "Server error", error: error.message });
  }
});

// @route   DELETE /api/admin/users/:id
// @desc    Delete a user (Admin only)
// @access  Private/Admin
router.delete("/:id", protect, admin, async (req, res) => {
  try {
    // 1. Find user by ID
    const user = await User.findById(req.params.id);

    if (user) {
      // 2. Delete the user
      await user.deleteOne();

      // 3. Return success message
      res.json({ message: "User deleted successfully" });
    } else {
      // 4. User not found
      res.status(404).json({ message: "User not found" });
    }
  } catch (error) {
    console.error("Delete user error:", error);
    res.status(500).json({ message: "Server error", error: error.message });
  }
});

module.exports = router;
