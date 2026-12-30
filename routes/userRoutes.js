const express = require("express");
const router = express.Router();

const {
  getUsers,
  getUser,
  getStoreStaff,
  updateUser,
  updateMyPreferences,
  deleteUser,
} = require("../controllers/userController");

router.put("/me/preferences", updateMyPreferences);
router.get("/store-staff", getStoreStaff);
router.get("/", getUsers);
router.get("/:id", getUser);
router.put("/:id", updateUser);
router.delete("/:id", deleteUser);

module.exports = router;