const mongoose = require("mongoose");

const categorySchema = new mongoose.Schema(
  {
    category_name: {
      type: String,
      required: true,
      trim: true,
    },

    description: {
      type: String,
    },

    estimated_price: {
      type: Number,
      default: 0,
      min: 0,
    },

    alteration_estimated_price: {
      type: Number,
      default: 0,
      min: 0,
    },

    default_target_group: {
      type: String,
      enum: ["Men", "Women", "Kids", null],
      default: null,
    },

    sketch_template_key: {
      type: String,
      enum: [
        "gown",
        "blouse",
        "shirt",
        "pants",
        "kurta",
        "lehenga",
        "jacket",
        "kids",
        "custom",
        null,
      ],
      default: null,
    },

    sketch_front_url: {
      type: String,
      default: null,
    },

    sketch_back_url: {
      type: String,
      default: null,
    },

    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },

    store: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Store",
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true }
);

categorySchema.index(
  { category_name: 1, store: 1 },
  { unique: true }
);

module.exports = mongoose.model(
  "Category",
  categorySchema
);