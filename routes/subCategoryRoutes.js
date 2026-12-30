const express = require("express");
const router = express.Router();
const passport = require("passport");

const authorize = require("../middleware/authorize");

const SubCategory = require("../models/SubCategory");
const { createSubCategory, getSubCategoriesByCategory } = require("../controllers/categoryController");

// CREATE SUBCATEGORY
router.post(
  "/",
  passport.authenticate("jwt", {
    session: false,
  }),
  authorize(
    "Super Admin",
    "Admin",
    "Merchandiser",
    "Fashion Designer"
  ),
  createSubCategory
);

// GET ALL SUBCATEGORIES
router.get(
  "/",
  passport.authenticate("jwt", {
    session: false,
  }),
  async (req, res) => {
    try {
      const subCategories = await SubCategory.find({
        isActive: true,
      })
        .populate("category", "category_name")
        .sort({ createdAt: -1 });

      res.json(subCategories);
    } catch (error) {
      res.status(500).json({
        message: error.message,
      });
    }
  }
);

router.get(
  "/category/:categoryId",

  passport.authenticate("jwt", {
    session: false,
  }),

  authorize(
    "Super Admin",
    "Admin",
    "Merchandiser",
    "Boutique Staff"
  ),

  getSubCategoriesByCategory
);

module.exports = router;