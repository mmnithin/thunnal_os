const express = require("express");
const router = express.Router();
const passport = require("passport");

const authorize = require("../middleware/authorize");

const {
  createCategory,
  getCategories,
  getCategoryById,
  updateCategory,
  deleteCategory,
} = require("../controllers/categoryController");

// CREATE CATEGORY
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
  createCategory
);

// GET ALL CATEGORIES
router.get(
  "/",
  passport.authenticate("jwt", {
    session: false,
  }),
  getCategories
);

// GET SINGLE CATEGORY
router.get(
  "/:id",
  passport.authenticate("jwt", {
    session: false,
  }),
  getCategoryById
);

// UPDATE CATEGORY
router.put(
  "/:id",
  passport.authenticate("jwt", {
    session: false,
  }),
  authorize(
    "Super Admin",
    "Admin",
    "Merchandiser",
    "Fashion Designer"
  ),
  updateCategory
);

// DELETE CATEGORY
router.delete(
  "/:id",
  passport.authenticate("jwt", {
    session: false,
  }),
  authorize(
    "Super Admin",
    "Admin",
    "Merchandiser"
  ),
  deleteCategory
);

module.exports = router;