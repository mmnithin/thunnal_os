const mongoose = require("mongoose");

const styleTagSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },

    store: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Store",
      required: true,
    },

    /**
     * Related Category ObjectIds.
     * Empty array [] means the tag applies to ALL categories in this store.
     */
    categories: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Category",
      },
    ],

    service_types: {
      type: [String],
      enum: ["Stitching", "Alteration"],
      default: ["Stitching", "Alteration"],
    },

    order: {
      type: Number,
      default: 0,
    },

    isActive: {
      type: Boolean,
      default: true,
    },

    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },
  },
  { timestamps: true }
);

styleTagSchema.index({ name: 1, store: 1 }, { unique: true });
styleTagSchema.index({ store: 1, isActive: 1, order: 1 });
styleTagSchema.index({ categories: 1 });

module.exports = mongoose.model("StyleTag", styleTagSchema);
