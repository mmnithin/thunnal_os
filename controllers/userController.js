const User = require("../models/User");

// Create user
const createUser = async (req, res) => {
  try {
    const user = await User.create(req.body);
    res.status(201).json(user);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

// Get all users
const getUsers = async (req, res) => {
  const users = await User.find();
  res.json(users);
};

// Get single user
const getUser = async (req, res) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ message: "User not found" });
    res.json(user);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

// Update user
const updateUser = async (req, res) => {
  const user = await User.findByIdAndUpdate(req.params.id, req.body, {
    new: true,
  });
  res.json(user);
};

// Update logged-in user's preferences (all roles)
const updateMyPreferences = async (req, res) => {
  try {
    const { theme, measurement_unit, language } = req.body;
    const updateFields = {};

    if (theme !== undefined) {
      if (!["light", "dark"].includes(theme)) {
        return res.status(400).json({
          message: "Invalid theme. Allowed values: light, dark",
        });
      }
      updateFields["preferences.theme"] = theme;
    }

    if (measurement_unit !== undefined) {
      if (!["in", "cm"].includes(measurement_unit)) {
        return res.status(400).json({
          message: "Invalid measurement unit. Allowed values: in, cm",
        });
      }
      updateFields["preferences.measurement_unit"] = measurement_unit;
    }

    if (language !== undefined) {
      if (!["en", "ml"].includes(language)) {
        return res.status(400).json({
          message: "Invalid language. Allowed values: en, ml",
        });
      }
      updateFields["preferences.language"] = language;
    }

    if (Object.keys(updateFields).length === 0) {
      return res.status(400).json({
        message: "Provide at least one preference to update",
      });
    }

    const user = await User.findByIdAndUpdate(
      req.user._id,
      { $set: updateFields },
      { returnDocument: "after" }
    ).select("preferences");

    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    res.json({
      success: true,
      preferences: {
        theme: user.preferences?.theme || "light",
        measurement_unit: user.preferences?.measurement_unit || "in",
        language: user.preferences?.language || "en",
      },
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Get staff list for the logged-in user's store (for Tailor / Designer assignment)
const getStoreStaff = async (req, res) => {
  try {
    const filter = { isActive: true };
    if (req.user.role === "Super_Admin") {
      if (req.query.store && req.query.store !== "all") {
        filter.store = req.query.store;
      } else {
        filter.store = { $ne: null };
      }
    } else if (req.user.store) {
      filter.store = req.user.store;
    } else {
      return res.json({ success: true, data: [] });
    }

    if (req.query.role) {
      filter.role = req.query.role;
    }

    const staff = await User.find(filter)
      .select("name email phone role store")
      .sort({ role: 1, name: 1 });

    res.json({ success: true, data: staff });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// Delete user
const deleteUser = async (req, res) => {
  await User.findByIdAndDelete(req.params.id);
  res.json({ message: "User deleted" });
};

module.exports = {
  createUser,
  getUsers,
  getUser,
  getStoreStaff,
  updateUser,
  updateMyPreferences,
  deleteUser,
};