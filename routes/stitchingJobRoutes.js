const express = require("express");
const router = express.Router();

const passport = require("passport");

const authorize = require(
  "../middleware/authorize"
);

const {
  createStitchingJob,
  getStitchingJobs,
} = require(
  "../controllers/stitchingJobController"
);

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
  createStitchingJob
);

router.get(
  "/",
  passport.authenticate("jwt", {
    session: false,
  }),
  getStitchingJobs
);

module.exports = router;