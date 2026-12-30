const express = require("express");
const router = express.Router();
const passport = require("passport");
const { getDashboardSummary } = require("../controllers/dashboardController");

router.get(
  "/summary",
  passport.authenticate("jwt", { session: false }),
  getDashboardSummary
);

module.exports = router;
