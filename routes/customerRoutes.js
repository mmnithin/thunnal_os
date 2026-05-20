const express = require("express");
const router = express.Router();

const passport = require("passport");

const authorize = require(
  "../middleware/authorize"
);

const {
  createCustomer,
  getCustomers,
  getCustomerById,
  updateCustomer,
  deleteCustomer,
} = require(
  "../controllers/customerController"
);

// CREATE CUSTOMER
router.post(
  "/",
  passport.authenticate("jwt", {
    session: false,
  }),
  authorize(
    "Super Admin",
    "Admin",
    "Merchandiser",
    "Boutique Staff"
  ),
  createCustomer
);

// GET ALL CUSTOMERS
router.get(
  "/",
  passport.authenticate("jwt", {
    session: false,
  }),
  getCustomers
);

// GET SINGLE CUSTOMER
router.get(
  "/:id",
  passport.authenticate("jwt", {
    session: false,
  }),
  getCustomerById
);

// UPDATE CUSTOMER
router.put(
  "/:id",
  passport.authenticate("jwt", {
    session: false,
  }),
  authorize(
    "Super Admin",
    "Merchandiser",
    "Boutique Staff"
  ),
  updateCustomer
);

// DELETE CUSTOMER
router.delete(
  "/:id",
  passport.authenticate("jwt", {
    session: false,
  }),
  authorize(
    "Super Admin",
    "Merchandiser"
  ),
  deleteCustomer
);

module.exports = router;