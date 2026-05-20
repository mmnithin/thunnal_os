const express = require("express");

const router = express.Router();

const passport = require("passport");

const authorize = require(
  "../middleware/authorize"
);

const {
  createOrder,
} = require(
  "../controllers/orderController"
);

router.post(
  "/",
  passport.authenticate("jwt", {
    session: false,
  }),

  authorize(
    "Super Admin",
    "Merchandiser",
    "Boutique Staff"
  ),

  createOrder
);

module.exports = router;