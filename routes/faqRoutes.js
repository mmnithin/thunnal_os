const express = require("express");
const router = express.Router();
const passport = require("passport");
const authorize = require("../middleware/authorize");

const {
  createFaqQuestion,
  getMyFaqQuestions,
  getAllFaqQuestions,
  updateFaqQuestion,
} = require("../controllers/faqController");

// Any authenticated user can submit a question or check their own
router.post(
  "/",
  passport.authenticate("jwt", { session: false }),
  createFaqQuestion
);

router.get(
  "/mine",
  passport.authenticate("jwt", { session: false }),
  getMyFaqQuestions
);

// Super_Admin ONLY: view all questions across stores & answer/update status
router.get(
  "/",
  passport.authenticate("jwt", { session: false }),
  authorize("Super_Admin"),
  getAllFaqQuestions
);

router.patch(
  "/:id",
  passport.authenticate("jwt", { session: false }),
  authorize("Super_Admin"),
  updateFaqQuestion
);

module.exports = router;
