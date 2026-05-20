const Fabric = require("../models/Fabric");

// CREATE FABRIC
const createFabric = async (req, res) => {
  try {
    const {
      fabric_name,
      material_type,
      color,
      price_per_meter,
      stock_quantity,
      unit,
      image_url,
      description,
    } = req.body;

    const fabric = await Fabric.create({
      fabric_name,
      material_type,
      color,
      price_per_meter,
      stock_quantity,
      unit,
      image_url,
      description,
      createdBy: req.user._id,
      store: req.user.store,
    });

    res.status(201).json(fabric);
  } catch (error) {
    res.status(500).json({
      message: error.message,
    });
  }
};

// GET ALL FABRICS
const getFabrics = async (req, res) => {
  try {
    const fabrics = await Fabric.find({
      isActive: true,
    }).sort({
      createdAt: -1,
    });

    res.json(fabrics);
  } catch (error) {
    res.status(500).json({
      message: error.message,
    });
  }
};

// GET SINGLE FABRIC
const getFabricById = async (
  req,
  res
) => {
  try {
    const fabric =
      await Fabric.findById(req.params.id);

    if (!fabric) {
      return res.status(404).json({
        message: "Fabric not found",
      });
    }

    res.json(fabric);
  } catch (error) {
    res.status(500).json({
      message: error.message,
    });
  }
};

// UPDATE FABRIC
const updateFabric = async (
  req,
  res
) => {
  try {
    const fabric =
      await Fabric.findByIdAndUpdate(
        req.params.id,
        req.body,
        {
          new: true,
        }
      );

    if (!fabric) {
      return res.status(404).json({
        message: "Fabric not found",
      });
    }

    res.json(fabric);
  } catch (error) {
    res.status(500).json({
      message: error.message,
    });
  }
};

// DELETE FABRIC (SOFT DELETE)
const deleteFabric = async (
  req,
  res
) => {
  try {
    const fabric =
      await Fabric.findByIdAndUpdate(
        req.params.id,
        {
          isActive: false,
        },
        {
          new: true,
        }
      );

    if (!fabric) {
      return res.status(404).json({
        message: "Fabric not found",
      });
    }

    res.json({
      message:
        "Fabric deleted successfully",
    });
  } catch (error) {
    res.status(500).json({
      message: error.message,
    });
  }
};

module.exports = {
  createFabric,
  getFabrics,
  getFabricById,
  updateFabric,
  deleteFabric,
};