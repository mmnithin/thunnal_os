const express = require("express");
const router = express.Router();
const passport = require("passport");
const mongoose = require("mongoose");

const authorize = require("../middleware/authorize");

const SubCategory = require("../models/SubCategory");
const {
  createSubCategory,
  getSubCategoriesByCategory,
  updateSubCategory,
  deleteSubCategory,
  addSubCategoryMeasurementFields,
} = require("../controllers/categoryController");

// CREATE SUBCATEGORY
router.post(
  "/",
  passport.authenticate("jwt", {
    session: false,
  }),
  authorize("Super_Admin", "Admin", "Fashion_Designer"),
  createSubCategory
);

// GET ALL SUBCATEGORIES (store-scoped for normal roles; supports ?includeInactive=true & ?category= & ?store=)
router.get(
  "/",
  passport.authenticate("jwt", {
    session: false,
  }),
  async (req, res) => {
    try {
      const filter = {};
      if (req.query.includeInactive !== "true") {
        filter.isActive = true;
      }

      if (req.user.role === "Super_Admin") {
        if (req.query.store && req.query.store !== "all") {
          if (!mongoose.Types.ObjectId.isValid(req.query.store)) {
            return res.status(400).json({ message: "Invalid store ID" });
          }
          filter.store = new mongoose.Types.ObjectId(req.query.store);
        }
      } else {
        filter.store = req.user.store;
      }

      if (req.query.category && req.query.category !== "all") {
        if (!mongoose.Types.ObjectId.isValid(req.query.category)) {
          return res.status(400).json({ message: "Invalid category ID" });
        }
        filter.category = new mongoose.Types.ObjectId(req.query.category);
      }

      const subCategories = await SubCategory.find(filter)
        .populate("category", "category_name")
        .populate("store", "name location")
        .sort({ isActive: -1, subcategory_name: 1 });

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
    "Super_Admin",
    "Admin",
    "Boutique_Staff",
    "Tailor",
    "Fashion_Designer"
  ),
  getSubCategoriesByCategory
);

// UPDATE SUBCATEGORY TEMPLATE
router.put(
  "/:id",
  passport.authenticate("jwt", {
    session: false,
  }),
  authorize("Super_Admin", "Admin", "Fashion_Designer"),
  updateSubCategory
);

// DELETE SUBCATEGORY (SOFT DELETE)
router.delete(
  "/:id",
  passport.authenticate("jwt", {
    session: false,
  }),
  authorize("Super_Admin", "Admin"),
  deleteSubCategory
);

// ADD CUSTOM MEASUREMENT FIELDS TO SUBCATEGORY TEMPLATE
router.put(
  "/:id/measurement-fields",
  passport.authenticate("jwt", {
    session: false,
  }),
  authorize(
    "Super_Admin",
    "Admin",
    "Boutique_Staff",
    "Tailor",
    "Fashion_Designer"
  ),
  addSubCategoryMeasurementFields
);

module.exports = router;
