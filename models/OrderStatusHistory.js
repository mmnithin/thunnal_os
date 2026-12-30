const mongoose = require("mongoose");

const orderStatusHistorySchema = new mongoose.Schema(
  {
    order: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Order",
      required: true,
    },

    order_number: {
      type: String,
      required: true,
      trim: true,
    },

    order_item_id: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
    },

    category_name: {
      type: String,
      default: "",
      trim: true,
    },

    service_type: {
      type: String,
      enum: ["Stitching", "Alteration"],
      default: "Stitching",
    },

    store: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Store",
      required: true,
    },

    from_status: {
      type: String,
      default: null,
    },

    to_status: {
      type: String,
      required: true,
    },

    sub_status: {
      type: String,
      default: "",
      trim: true,
    },

    note: {
      type: String,
      default: "",
      trim: true,
    },

    changed_by: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },

    role: {
      type: String,
      default: "",
    },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
  }
);

// Fast per-item timeline lookup (Order Detail modal)
orderStatusHistorySchema.index({ order: 1, order_item_id: 1, createdAt: -1 });
// Fast store-wide audit log (Admin History page)
orderStatusHistorySchema.index({ store: 1, createdAt: -1 });
// Fast staff productivity & Completed Today queries
orderStatusHistorySchema.index({ changed_by: 1, createdAt: -1 });
// Fast global audit log filtering by status (Super Admin History page)
orderStatusHistorySchema.index({ to_status: 1, createdAt: -1 });

module.exports = mongoose.model(
  "OrderStatusHistory",
  orderStatusHistorySchema
);
