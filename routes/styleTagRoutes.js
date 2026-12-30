const express = require("express");
const router = express.Router();
const passport = require("passport");
const authorize = require("../middleware/authorize");

const {
  getStyleTags,
  createStyleTag,
  updateStyleTag,
  deleteStyleTag,
} = require("../controllers/styleTagController");

router.get(
  "/",
  passport.authenticate("jwt", { session: false }),
  getStyleTags
);

router.post(
  "/",
  passport.authenticate("jwt", { session: false }),
  authorize("Super_Admin", "Admin", "Fashion_Designer"),
  createStyleTag
);

router.put(
  "/:id",
  passport.authenticate("jwt", { session: false }),
  authorize("Super_Admin", "Admin", "Fashion_Designer"),
  updateStyleTag
);

router.delete(
  "/:id",
  passport.authenticate("jwt", { session: false }),
  authorize("Super_Admin", "Admin"),
  deleteStyleTag
);

module.exports = router;
