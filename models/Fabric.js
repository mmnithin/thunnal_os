const mongoose = require("mongoose");

const fabricSchema = new mongoose.Schema(
  {
    fabric_name: {
      type: String,
      required: true,
      trim: true,
    },

    material_type: {
      type: String,
      required: true,
      trim: true,
    },

    color: {
      type: String,
      trim: true,
    },

    price_per_meter: {
      type: Number,
      required: true,
      min: 0,
    },

    stock_quantity: {
      type: Number,
      default: 0,
      min: 0,
    },

    unit: {
      type: String,
      default: "meter",
    },

    image_url: {
      type: String,
    },

    description: {
      type: String,
    },

    isActive: {
      type: Boolean,
      default: true,
    },

    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },

    store: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Store",
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model(
  "Fabric",
  fabricSchema
);