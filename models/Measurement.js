const mongoose = require("mongoose");

const measurementSchema = new mongoose.Schema(
  {
    customer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Customer",
      required: true,
    },

    category: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Category",
      required: true,
    },

    subcategory: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "SubCategory",
      required: true,
    },

    profile_name: {
      type: String,
      required: true,
      trim: true,
    },

    wearer_relation: {
      type: String,
      trim: true,
      default: "Self",
    },

    target_group: {
      type: String,
      enum: ["Men", "Women", "Kids", null],
      default: null,
    },

    measurements: {
      type: Map,
      of: mongoose.Schema.Types.Mixed,
      default: {},
    },

    entered_unit: {
      type: String,
      enum: ["in", "cm"],
      default: "in",
    },

    notes: {
      type: String,
    },

    isDefault: {
      type: Boolean,
      default: false,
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

measurementSchema.index({ customer: 1, category: 1, isActive: 1 });
measurementSchema.index({ customer: 1, isDefault: -1, createdAt: -1 });
measurementSchema.index({ store: 1, isActive: 1 });

module.exports = mongoose.model(
  "Measurement",
  measurementSchema
);