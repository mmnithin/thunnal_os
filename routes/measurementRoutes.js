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
    "Super Admin",
    "Admin",
    "Merchandiser",
    "Boutique Staff",
    "Fashion Designer"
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
    "Super Admin",
    "Admin",
    "Merchandiser",
    "Boutique Staff"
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
    "Super Admin",
    "Merchandiser"
  ),
  deleteMeasurement
);

module.exports = router;