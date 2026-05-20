const Measurement = require(
  "../models/Measurement"
);

// CREATE MEASUREMENT
const createMeasurement = async (
  req,
  res
) => {
  try {
    const {
      customer,
      category,
      subcategory,
      profile_name,
      measurements,
      notes,
      isDefault,
    } = req.body;

    const measurement =
      await Measurement.create({
        customer,
        category,
        subcategory,
        profile_name,
        measurements,
        notes,
        isDefault,
        createdBy: req.user._id,
        store: req.user.store,
      });

    res.status(201).json(measurement);
  } catch (error) {
    res.status(500).json({
      message: error.message,
    });
  }
};

// GET ALL MEASUREMENTS
const getMeasurements = async (
  req,
  res
) => {
  try {
    const measurements =
      await Measurement.find({
        isActive: true,
      })
        .populate(
          "customer",
          "first_name last_name phone_number"
        )
        .populate(
          "category",
          "category_name"
        )
        .populate(
          "subcategory",
          "subcategory_name"
        )
        .sort({
          createdAt: -1,
        });

    res.json(measurements);
  } catch (error) {
    res.status(500).json({
      message: error.message,
    });
  }
};

// GET SINGLE MEASUREMENT
const getMeasurementById = async (
  req,
  res
) => {
  try {
    const measurement =
      await Measurement.findById(
        req.params.id
      );

    if (!measurement) {
      return res.status(404).json({
        message:
          "Measurement not found",
      });
    }

    res.json(measurement);
  } catch (error) {
    res.status(500).json({
      message: error.message,
    });
  }
};

// UPDATE MEASUREMENT
const updateMeasurement = async (
  req,
  res
) => {
  try {
    const measurement =
      await Measurement.findByIdAndUpdate(
        req.params.id,
        req.body,
        {
          new: true,
        }
      );

    if (!measurement) {
      return res.status(404).json({
        message:
          "Measurement not found",
      });
    }

    res.json(measurement);
  } catch (error) {
    res.status(500).json({
      message: error.message,
    });
  }
};

// DELETE MEASUREMENT
const deleteMeasurement = async (
  req,
  res
) => {
  try {
    const measurement =
      await Measurement.findByIdAndUpdate(
        req.params.id,
        {
          isActive: false,
        },
        {
          new: true,
        }
      );

    if (!measurement) {
      return res.status(404).json({
        message:
          "Measurement not found",
      });
    }

    res.json({
      message:
        "Measurement deleted successfully",
    });
  } catch (error) {
    res.status(500).json({
      message: error.message,
    });
  }
};

module.exports = {
  createMeasurement,
  getMeasurements,
  getMeasurementById,
  updateMeasurement,
  deleteMeasurement,
};