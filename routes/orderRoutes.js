const express = require("express");

const router = express.Router();

const passport = require("passport");

const authorize = require(
  "../middleware/authorize"
);

const {
  createOrder,
  getOrders,
  getOrderStatusHistory,
  getOrderById,
  updateOrderMeta,
  assignOrderItem,
  updateOrderItemStatus,
} = require(
  "../controllers/orderController"
);

router.post(
  "/",
  passport.authenticate("jwt", {
    session: false,
  }),

  authorize(
    "Admin",
    "Boutique_Staff"
  ),

  createOrder
);

router.get(
  "/",
  passport.authenticate("jwt", {
    session: false,
  }),
  getOrders
);

// FULL ORDER STATUS HISTORY (Admin: own store, Super_Admin: all stores) — KEEP ABOVE /:id
router.get(
  "/history",
  passport.authenticate("jwt", {
    session: false,
  }),
  authorize("Super_Admin", "Admin"),
  getOrderStatusHistory
);

router.get(
  "/:id",
  passport.authenticate("jwt", {
    session: false,
  }),
  getOrderById
);

router.patch(
  "/:id/meta",
  passport.authenticate("jwt", {
    session: false,
  }),
  authorize("Admin", "Boutique_Staff"),
  updateOrderMeta
);

router.patch(
  "/:orderId/items/:itemId/assign",
  passport.authenticate("jwt", {
    session: false,
  }),
  authorize("Admin", "Boutique_Staff"),
  assignOrderItem
);

router.patch(
  "/:orderId/items/:itemId/status",
  passport.authenticate("jwt", {
    session: false,
  }),
  authorize("Admin", "Boutique_Staff", "Tailor", "Fashion_Designer"),
  updateOrderItemStatus
);

module.exports = router;