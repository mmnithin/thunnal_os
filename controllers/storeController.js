const Store = require("../models/Store");

// Create Store
const createStore = async (req, res) => {
  try {
    const store = await Store.create({
      name: req.body.name,
      location: req.body.location,
      address: req.body.address,
      phone: req.body.phone,

      image: req.file
        ? `/uploads/stores/${req.file.filename}`
        : null,
    });

    res.status(201).json(store);

  } catch (error) {
    res.status(500).json({
      message: error.message,
    });
  }
};

// Get All Stores
const getStores = async (req, res) => {
  try {
    const stores = await Store.find();

    res.json(stores);
  } catch (error) {
    res.status(500).json({
      message: error.message,
    });
  }
};

// Get Single Store
const getStoreById = async (req, res) => {
  try {
    const store = await Store.findById(req.params.storeId);

    if (!store) {
      return res.status(404).json({
        message: "Store not found",
      });
    }

    res.json(store);
  } catch (error) {
    res.status(500).json({
      message: error.message,
    });
  }
};

// Update Store
const updateStore = async (req, res) => {
  try {
    const store = await Store.findByIdAndUpdate(
      req.params.storeId,
      req.body,
      { new: true }
    );

    res.json(store);
  } catch (error) {
    res.status(500).json({
      message: error.message,
    });
  }
};

const ALLOWED_STORE_ROLES = [
  "Admin",
  "Boutique_Staff",
  "Tailor",
  "Fashion_Designer",
];

// Get logged-in user's store settings
const getMyStoreSettings = async (req, res) => {
  try {
    const storeId = req.user.store;
    if (!storeId) {
      return res.json({
        success: true,
        settings: {
          extra_parameter_roles: [],
          enable_fashion_designer: false,
        },
      });
    }

    const store = await Store.findById(storeId).select("name settings");
    if (!store) {
      return res.status(404).json({ message: "Store not found" });
    }

    res.json({
      success: true,
      store: {
        _id: store._id,
        name: store.name,
      },
      settings: {
        extra_parameter_roles: Array.isArray(
          store.settings?.extra_parameter_roles
        )
          ? store.settings.extra_parameter_roles
          : ["Admin", "Boutique_Staff"],
        enable_fashion_designer: Boolean(
          store.settings?.enable_fashion_designer
        ),
      },
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Update logged-in Admin's store settings
const updateMyStoreSettings = async (req, res) => {
  try {
    const storeId = req.user.store;
    if (!storeId) {
      return res.status(400).json({
        message: "No store associated with this account",
      });
    }

    const { extra_parameter_roles, enable_fashion_designer } = req.body;
    const updates = {};

    if (extra_parameter_roles !== undefined) {
      if (!Array.isArray(extra_parameter_roles)) {
        return res.status(400).json({
          message: "extra_parameter_roles must be an array",
        });
      }

      updates["settings.extra_parameter_roles"] = [
        ...new Set(
          extra_parameter_roles.filter((r) => ALLOWED_STORE_ROLES.includes(r))
        ),
      ];
    }

    if (enable_fashion_designer !== undefined) {
      if (typeof enable_fashion_designer !== "boolean") {
        return res.status(400).json({
          message: "enable_fashion_designer must be a boolean",
        });
      }

      updates["settings.enable_fashion_designer"] = enable_fashion_designer;

      // If turning Fashion Designer off, drop it from extra_parameter_roles too
      if (!enable_fashion_designer && updates["settings.extra_parameter_roles"]) {
        updates["settings.extra_parameter_roles"] = updates[
          "settings.extra_parameter_roles"
        ].filter((r) => r !== "Fashion_Designer");
      }
    }

    if (Object.keys(updates).length === 0) {
      return res.status(400).json({
        message: "No valid settings provided",
      });
    }

    const updateOps = { $set: updates };
    if (
      enable_fashion_designer === false &&
      !updates["settings.extra_parameter_roles"]
    ) {
      updateOps.$pull = {
        "settings.extra_parameter_roles": "Fashion_Designer",
      };
    }

    const updated = await Store.findByIdAndUpdate(storeId, updateOps, {
      returnDocument: "after",
    }).select("name settings");

    if (!updated) {
      return res.status(404).json({ message: "Store not found" });
    }

    res.json({
      success: true,
      message: "Store settings updated",
      settings: {
        extra_parameter_roles: updated.settings?.extra_parameter_roles || [],
        enable_fashion_designer: Boolean(
          updated.settings?.enable_fashion_designer
        ),
      },
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Delete Store
const deleteStore = async (req, res) => {
  try {
    await Store.findByIdAndDelete(req.params.storeId);

    res.json({
      message: "Store deleted",
    });
  } catch (error) {
    res.status(500).json({
      message: error.message,
    });
  }
};

module.exports = {
  createStore,
  getStores,
  getStoreById,
  updateStore,
  getMyStoreSettings,
  updateMyStoreSettings,
  deleteStore,
};