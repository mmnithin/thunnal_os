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
  getCustomerDirectory,
  getCustomerProfile,
  updateCustomer,
  deleteCustomer,
  searchCustomers,
} = require(
  "../controllers/customerController"
);

/**
 * CREATE CUSTOMER
 */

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

  createCustomer
);

/**
 * SEARCH CUSTOMERS
 * KEEP ABOVE /:id
 */

router.get(
  "/search",

  passport.authenticate("jwt", {
    session: false,
  }),

  authorize(
    "Super_Admin",
    "Admin",
    "Boutique_Staff"
  ),

  searchCustomers
);

/**
 * GET ALL CUSTOMERS
 */

router.get(
  "/",

  passport.authenticate("jwt", {
    session: false,
  }),

  getCustomers
);

/**
 * CUSTOMER DIRECTORY (global paginated + aggregated stats)
 * KEEP ABOVE /:id
 */

router.get(
  "/directory",

  passport.authenticate("jwt", {
    session: false,
  }),

  authorize("Super_Admin", "Admin", "Boutique_Staff"),

  getCustomerDirectory
);

/**
 * FULL CUSTOMER PROFILE (contact + orders + saved measurements)
 */

router.get(
  "/:id/profile",

  passport.authenticate("jwt", {
    session: false,
  }),

  authorize("Super_Admin", "Admin", "Boutique_Staff"),

  getCustomerProfile
);

/**
 * GET SINGLE CUSTOMER
 */

router.get(
  "/:id",

  passport.authenticate("jwt", {
    session: false,
  }),

  getCustomerById
);

/**
 * UPDATE CUSTOMER
 */

router.put(
  "/:id",

  passport.authenticate("jwt", {
    session: false,
  }),

  authorize(
    "Super_Admin",
    "Admin",
    "Boutique_Staff"
  ),

  updateCustomer
);

/**
 * DELETE CUSTOMER
 */

router.delete(
  "/:id",

  passport.authenticate("jwt", {
    session: false,
  }),

  authorize(
    "Super_Admin",
    "Admin"
  ),

  deleteCustomer
);

module.exports = router;