const express = require("express");
const router = express.Router();

const passport = require("passport");

const authorize = require(
  "../middleware/authorize"
);

const {
  createMeasurement,
  getMeasurements,
  getMeasurementById,
  updateMeasurement,
  deleteMeasurement,
} = require(
  "../controllers/measurementController"
);

// CREATE MEASUREMENT
router.post(
  "/",
  passport.authenticate("jwt", {
    session: false,
  }),
  authorize(
    "Super_Admin",
    "Admin",
    "Boutique_Staff",
    "Fashion_Designer"
  ),
  createMeasurement
);

// GET ALL MEASUREMENTS
router.get(
  "/",
  passport.authenticate("jwt", {
    session: false,
  }),
  getMeasurements
);

// GET SINGLE MEASUREMENT
router.get(
  "/:id",
  passport.authenticate("jwt", {
    session: false,
  }),
  getMeasurementById
);

// UPDATE MEASUREMENT
router.put(
  "/:id",
  passport.authenticate("jwt", {
    session: false,
  }),
  authorize(
    "Super_Admin",
    "Admin",
    "Boutique_Staff",
    "Fashion_Designer"
  ),
  updateMeasurement
);

// DELETE MEASUREMENT
router.delete(
  "/:id",
  passport.authenticate("jwt", {
    session: false,
  }),
  authorize(
    "Super_Admin",
    "Admin"
  ),
  deleteMeasurement
);

module.exports = router;