const express = require("express");
const router = express.Router();
const passport = require("passport");

const authorize = require("../middleware/authorize");

const SubCategory = require("../models/SubCategory");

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
  async (req, res) => {
    try {
      const subCategory = await SubCategory.create({
        ...req.body,
        createdBy: req.user._id,
        store: req.user.store,
      });

      res.status(201).json(subCategory);
    } catch (error) {
      res.status(500).json({
        message: error.message,
      });
    }
  }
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

module.exports = router;