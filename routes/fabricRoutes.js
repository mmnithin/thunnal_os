const express = require("express");
const router = express.Router();

const passport = require("passport");

const authorize = require(
  "../middleware/authorize"
);

const {
  createFabric,
  getFabrics,
  getFabricById,
  updateFabric,
  deleteFabric,
} = require(
  "../controllers/fabricController"
);

// CREATE FABRIC
router.post(
  "/",
  passport.authenticate("jwt", {
    session: false,
  }),
  authorize(
    "Super_Admin",
    "Admin",
    "Boutique_Staff"
  ),
  createFabric
);

// GET ALL FABRICS
router.get(
  "/",
  passport.authenticate("jwt", {
    session: false,
  }),
  getFabrics
);

// GET SINGLE FABRIC
router.get(
  "/:id",
  passport.authenticate("jwt", {
    session: false,
  }),
  getFabricById
);

// UPDATE FABRIC
router.put(
  "/:id",
  passport.authenticate("jwt", {
    session: false,
  }),
  authorize(
    "Super_Admin",
    "Admin",
    "Fashion_Designer"
  ),
  updateFabric
);

// DELETE FABRIC
router.delete(
  "/:id",
  passport.authenticate("jwt", {
    session: false,
  }),
  authorize(
    "Super_Admin",
    "Admin"
  ),
  deleteFabric
);

module.exports = router;