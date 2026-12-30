const mongoose = require("mongoose");
const StyleTag = require("../models/StyleTag");

const isSuperAdmin = (role) => role === "Super_Admin";

// GET STYLE TAGS (filterable by category & service_type, store-scoped)
const getStyleTags = async (req, res) => {
  try {
    const { category, service_type, store } = req.query;

    const filter = {};
    if (req.query.includeInactive !== "true") {
      filter.isActive = true;
    }

    if (isSuperAdmin(req.user.role)) {
      if (store && store !== "all") {
        if (!mongoose.Types.ObjectId.isValid(store)) {
          return res.status(400).json({
            success: false,
            message: "Invalid store ID",
          });
        }
        filter.store = new mongoose.Types.ObjectId(store);
      }
    } else {
      filter.store = req.user.store;
    }

    // Include tags linked to this specific category OR shared tags (categories: [])
    if (category) {
      if (!mongoose.Types.ObjectId.isValid(category)) {
        return res.status(400).json({
          success: false,
          message: "Invalid category ID",
        });
      }
      const catId = new mongoose.Types.ObjectId(category);
      filter.$or = [
        { categories: { $size: 0 } },
        { categories: catId },
      ];
    }

    if (service_type) {
      filter.service_types = service_type;
    }

    const tags = await StyleTag.find(filter)
      .populate("categories", "category_name")
      .populate("store", "name location")
      .sort({ order: 1, name: 1 });

    res.status(200).json({
      success: true,
      count: tags.length,
      data: tags,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// CREATE STYLE TAG
const createStyleTag = async (req, res) => {
  try {
    const { name, categories, service_types, order, store } = req.body;

    if (!name || !name.trim()) {
      return res.status(400).json({
        success: false,
        message: "Tag name is required",
      });
    }

    const targetStore = isSuperAdmin(req.user.role)
      ? store || req.user.store
      : req.user.store;

    if (!targetStore) {
      return res.status(400).json({
        success: false,
        message: "Store is required",
      });
    }

    const tag = await StyleTag.create({
      name: name.trim(),
      store: targetStore,
      categories: Array.isArray(categories) ? categories : [],
      service_types:
        Array.isArray(service_types) && service_types.length > 0
          ? service_types
          : ["Stitching", "Alteration"],
      order: typeof order === "number" ? order : 0,
      createdBy: req.user._id,
      isActive: true,
    });

    res.status(201).json({
      success: true,
      data: tag,
    });
  } catch (error) {
    res.status(error.code === 11000 ? 409 : 500).json({
      success: false,
      message:
        error.code === 11000
          ? "A style tag with this name already exists in this store"
          : error.message,
    });
  }
};

// UPDATE STYLE TAG
const updateStyleTag = async (req, res) => {
  try {
    const filter = { _id: req.params.id, isActive: true };
    if (!isSuperAdmin(req.user.role)) {
      filter.store = req.user.store;
    }

    const updated = await StyleTag.findOneAndUpdate(
      filter,
      req.body,
      { returnDocument: "after" }
    ).populate("categories", "category_name");

    if (!updated) {
      return res.status(404).json({
        success: false,
        message: "Style tag not found",
      });
    }

    res.status(200).json({
      success: true,
      data: updated,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// DELETE STYLE TAG (SOFT DELETE)
const deleteStyleTag = async (req, res) => {
  try {
    const filter = { _id: req.params.id, isActive: true };
    if (!isSuperAdmin(req.user.role)) {
      filter.store = req.user.store;
    }

    const deleted = await StyleTag.findOneAndUpdate(
      filter,
      { isActive: false },
      { returnDocument: "after" }
    );

    if (!deleted) {
      return res.status(404).json({
        success: false,
        message: "Style tag not found",
      });
    }

    res.status(200).json({
      success: true,
      message: "Style tag deleted successfully",
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

module.exports = {
  getStyleTags,
  createStyleTag,
  updateStyleTag,
  deleteStyleTag,
};
