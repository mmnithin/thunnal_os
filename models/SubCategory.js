const mongoose = require("mongoose");

const subCategorySchema = new mongoose.Schema(
  {
    category: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Category",
      required: true,
    },

    subcategory_name: {
      type: String,
      required: true,
      trim: true,
    },

    description: {
      type: String,
      trim: true,
    },

    measurement_fields: [
      {
        type: String,
      },
    ],
    icon: {
      type: String,
      default: "",
    },

    icon_meta: {
      file_name: {
        type: String,
        default: "",
      },

      original_name: {
        type: String,
        default: "",
      },

      mime_type: {
        type: String,
        default: "",
      },

      size: {
        type: Number,
        default: 0,
      },

      width: {
        type: Number,
        default: 0,
      },

      height: {
        type: Number,
        default: 0,
      },

      uploaded_at: {
        type: Date,
        default: Date.now,
      },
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

subCategorySchema.index({
  category: 1,
  subcategory_name: 1,
});

module.exports = mongoose.model(
  "SubCategory",
  subCategorySchema
);