const express = require("express");
const router = express.Router();
const Product = require("../models/Product");
const { protect } = require("../middleware/authMiddleware");

// Admin check middleware
const admin = (req, res, next) => {
  if (req.user && req.user.role === "admin") {
    next();
  } else {
    res.status(403).json({ message: "Access denied, admin only" });
  }
};

// @route   POST /api/products
// @desc    Create a new product
// @access  Private/Admin
router.post("/", protect, admin, async (req, res) => {
  try {
    const {
      name,
      description,
      price,
      discountPrice,
      countInStock,
      sku,
      category,
      brand,
      sizes,
      colors,
      collection,
      material,
      gender,
      images,
      isFeatured,
      isPublished,
      tags,
      dimensions,
      weight,
    } = req.body;

    const product = new Product({
      name,
      description,
      price,
      discountPrice,
      countInStock,
      sku,
      category,
      brand,
      sizes,
      colors,
      collection,
      material,
      gender,
      images,
      isFeatured,
      isPublished,
      tags,
      dimensions,
      weight,
      userTypeRef: req.user._id, // fixed field name
    });

    const createdProduct = await product.save();
    res.status(201).json(createdProduct);
  } catch (error) {
    console.error("Create Product Error:", error);
    res.status(500).json({ message: "Server error" });
  }
});

// @route   PUT /api/products/:id
// @desc    Update an existing product by ID
// @access  Private/Admin
router.put("/:id", protect, admin, async (req, res) => {
  try {
    const {
      name,
      description,
      price,
      discountPrice,
      countInStock,
      sku,
      category,
      brand,
      sizes,
      colors,
      collection,
      material,
      gender,
      images,
      isFeatured,
      isPublished,
      tags,
      dimensions,
      weight,
      metaTitle,
      metaDescription,
      metaKeywords,
    } = req.body;

    // Find the product by ID
    const product = await Product.findById(req.params.id);

    if (!product) {
      return res.status(404).json({ message: "Product not found" });
    }

    // Update fields only if provided in req.body
    product.name = name || product.name;
    product.description = description || product.description;
    product.price = price || product.price;
    product.discountPrice = discountPrice || product.discountPrice;
    product.countInStock = countInStock || product.countInStock;
    product.sku = sku || product.sku;
    product.category = category || product.category;
    product.brand = brand || product.brand;
    product.sizes = sizes || product.sizes;
    product.colors = colors || product.colors;
    product.collection = collection || product.collection;
    product.material = material || product.material;
    product.gender = gender || product.gender;
    product.images = images || product.images;
    product.isFeatured =
      isFeatured !== undefined ? isFeatured : product.isFeatured;
    product.isPublished =
      isPublished !== undefined ? isPublished : product.isPublished;
    product.tags = tags || product.tags;
    product.dimensions = dimensions || product.dimensions;
    product.weight = weight || product.weight;
    product.metaTitle = metaTitle || product.metaTitle;
    product.metaDescription = metaDescription || product.metaDescription;
    product.metaKeywords = metaKeywords || product.metaKeywords;

    const updatedProduct = await product.save();
    res.json(updatedProduct);
  } catch (error) {
    console.error("Update Product Error:", error);
    res.status(500).json({ message: "Server error" });
  }
});

// @route   DELETE /api/products/:id
// @desc    Delete a product by ID
// @access  Private/Admin
// @route   DELETE /api/products/:id
// @desc    Delete a product by ID
// @access  Private/Admin
router.delete("/:id", protect, admin, async (req, res) => {
  try {
    const product = await Product.findById(req.params.id);

    if (!product) {
      return res.status(404).json({ message: "Product not found" });
    }

    await product.deleteOne(); // permanently deletes
    res.json({ message: "Product deleted successfully" });
  } catch (error) {
    console.error("Delete Product Error:", error);
    res.status(500).json({ message: "Server error" });
  }
});

// @route   GET /api/products
// @desc    Get all products with optional filters, sorting, and limit
// @access  Public
router.get("/", async (req, res) => {
  try {
    const {
      collections,
      sortBy,
      material,
      limit,
      category,
      brand,
      size,
      color,
      minPrice,
      maxPrice,
      gender,
      search,
    } = req.query;

    // Build dynamic filter object
    let query = {};

    if (category && category.toLocaleLowerCase() !== "all")
      query.category = category;
    if (collections && collections.toLocaleLowerCase() !== "all")
      query.collection = collections;
    if (brand) query.brand = { $in: brand.split(",") };
    if (size) query.sizes = { $in: size.split(",") };
    if (color) query.colors = { $in: color.split(",") };
    if (gender) query.gender = gender;
    if (material) query.material = { $in: material.split(",") };
    if (minPrice || maxPrice) {
      query.price = {};
      if (minPrice) query.price.$gte = Number(minPrice);
      if (maxPrice) query.price.$lte = Number(maxPrice);
    }
    if (search) {
      query.$or = [
        { name: { $regex: search, $options: "i" } },
        { description: { $regex: search, $options: "i" } },
      ];
    }

    // Handle sorting
    let sortOption = {};
    if (sortBy) {
      switch (sortBy) {
        case "priceAsc":
          sortOption = { price: 1 };
          break;
        case "priceDesc":
          sortOption = { price: -1 };
          break;
        case "popularity":
          sortOption = { rating: -1 };
          break;
        default:
          sortOption = { createdAt: -1 };
          break;
      }
    }

    // Limit results
    const queryLimit = limit ? Number(limit) : 0;

    // FIXED: use 'query' instead of 'filter'
    const products = await Product.find(query)
      .sort(sortOption)
      .limit(queryLimit);

    res.json(products);
  } catch (error) {
    console.error("Get Products Error:", error);
    res.status(500).json({ message: "Server error" });
  }
});

// @route   GET /api/products/best-seller
// @desc    Retrieve the product(s) with the highest rating
// @access  Public
router.get("/best-seller", async (req, res) => {
  try {
    // Find the product with the highest rating
    const bestSeller = await Product.findOne().sort({ rating: -1 }); // descending order: highest rating first

    if (!bestSeller) {
      return res.status(404).json({ message: "No products found" });
    }

    res.json(bestSeller);
  } catch (error) {
    console.error("Get Best-Seller Product Error:", error);
    res.status(500).json({ message: "Server error" });
  }
});

// @route   GET /api/products/new-arrivals
// @desc    Retrieve latest 8 products based on creation date
// @access  Public
router.get("/new-arrivals", async (req, res) => {
  try {
    // Fetch latest 8 products sorted by creation date (newest first)
    const newArrivals = await Product.find()
      .sort({ createdAt: -1 }) // descending: newest first
      .limit(8);

    if (!newArrivals || newArrivals.length === 0) {
      return res.status(404).json({ message: "No new arrivals found" });
    }

    res.json(newArrivals);
  } catch (error) {
    console.error("Get New Arrivals Error:", error);
    res.status(500).json({ message: "Server error" });
  }
});

// @route   GET /api/products/:id
// @desc    Get a single product by id
// @access  Public
router.get("/:id", async (req, res) => {
  try {
    const product = await Product.findById(req.params.id);

    if (!product) {
      return res.status(404).json({ message: "Product not found" });
    }

    res.json(product);
  } catch (error) {
    console.error("Get Product Error:", error);
    res.status(500).json({ message: "Server error" });
  }
});

// @route   GET /api/products/similar/:id
// @desc    Retrieve similar products based on the current product's gender and category
// @access  Public

router.get("/similar/:id", async (req, res) => {
  try {
    const { id } = req.params;

    // Find the current product
    const product = await Product.findById(id);
    if (!product) {
      return res.status(404).json({ message: "Product not found" });
    }

    // Find similar products: same category & gender, exclude current product
    const similarProducts = await Product.find({
      _id: { $ne: id }, // exclude current product
      category: product.category,
      gender: product.gender,
    }).limit(5); // optional: limit results

    res.json(similarProducts);
  } catch (error) {
    console.error("Get Similar Products Error:", error);
    res.status(500).json({ message: "Server error" });
  }
});

module.exports = router;
