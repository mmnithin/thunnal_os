const mongoose = require("mongoose");

const productSchema = new mongoose.Schema(
  {
    category_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Category",
      required: true,
    },

    title: {
      type: String,
      required: true,
    },

    description: String,

    base_stitching_charge: {
      type: Number,
      required: true,
    },

    image_url: String,

    created_by: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },

    store: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Store",
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model(
  "Product",
  productSchema
);