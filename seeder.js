const mongoose = require("mongoose");
const dotenv = require("dotenv");
const bcrypt = require("bcryptjs");
const connectDB = require("./config/db");
const Product = require("./models/Product");
const Cart = require("./models/Cart");
const User = require("./models/User");
const products = require("./data/products");

// Load environment variables
dotenv.config();

// Connect to MongoDB
connectDB();

const seedData = async () => {
  try {
    // Uncomment if you want to clear old data
    // await Product.deleteMany();
    // await User.deleteMany();
    // await Cart.deleteMany();
    // console.log("Existing data cleared.");

    // 1️⃣ Create instance
    let adminUser = await User.findOne({ email: "admin@example.com" });
    if (!adminUser) {
      adminUser = new User({
        name: "Admin User",
        email: "admin@example.com",
        password: "admin123", // plain password, will be hashed by pre('save')
        role: "admin",
      });
      await adminUser.save(); // ✅ triggers pre('save')
      console.log("Admin user created:", adminUser.email);
    } else {
      console.log("Admin user already exists:", adminUser.email);
    }

    const userID = adminUser._id;

    // Map products and assign admin user
    const sampleProducts = products.map((product) => ({
      ...product,
      collection: product.collections || "Default Collection",
      userTypeRef: userID,
    }));

    // Insert products into DB
    await Product.insertMany(sampleProducts);
    console.log("Products imported successfully!");
    process.exit();
  } catch (error) {
    console.error("Error importing data:", error);
    process.exit(1);
  }
};

seedData();
