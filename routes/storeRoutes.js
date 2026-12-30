const express = require("express");
const router = express.Router();

const passport = require("passport");
const upload = require("../middleware/uploadStoreImage");

const authorize = require("../middleware/authorize");

const {
  createStore,
  getStores,
  getStoreById,
  updateStore,
  getMyStoreSettings,
  updateMyStoreSettings,
  deleteStore,
} = require("../controllers/storeController");

// Create Store
router.post(
  "/",
  passport.authenticate("jwt", { session: false }),
  authorize("Super_Admin"),
  upload.single("image"),
  createStore
);

// Get all stores
router.get(
  "/",
  passport.authenticate("jwt", { session: false }),
  getStores
);

// Logged-in user's store settings (KEEP ABOVE /:storeId)
router.get(
  "/my/settings",
  passport.authenticate("jwt", { session: false }),
  getMyStoreSettings
);

router.put(
  "/my/settings",
  passport.authenticate("jwt", { session: false }),
  authorize("Admin"),
  updateMyStoreSettings
);

// Get single store
router.get(
  "/:storeId",
  passport.authenticate("jwt", { session: false }),
  getStoreById
);

// Update store
router.put(
  "/:storeId",
  passport.authenticate("jwt", { session: false }),
  authorize("Super_Admin"),
  updateStore
);

// Delete store
router.delete(
  "/:storeId",
  passport.authenticate("jwt", { session: false }),
  authorize("Super_Admin"),
  deleteStore
);

module.exports = router;