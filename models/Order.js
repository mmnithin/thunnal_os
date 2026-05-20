const mongoose = require("mongoose");

const orderItemSchema =
  new mongoose.Schema(
    {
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

      fabric: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Fabric",
      },

      measurement: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Measurement",
      },

      tailor: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
      },

      quantity: {
        type: Number,
        default: 1,
      },

      unit_price: {
        type: Number,
        required: true,
      },

      total_price: {
        type: Number,
        required: true,
      },

      expected_delivery: Date,

      notes: String,

      item_status: {
        type: String,
        enum: [
          "Pending",
          "Cutting",
          "Stitching",
          "Finishing",
          "Ready",
          "Delivered"
        ],
        default: "Pending",
      },
    },
    {
      timestamps: true,
    }
  );

const orderSchema =
  new mongoose.Schema(
    {
      order_number: {
        type: String,
        unique: true,
      },

      customer: {
        type:
          mongoose.Schema.Types.ObjectId,
        ref: "Customer",
        required: true,
      },

      order_items: [orderItemSchema],

      total_amount: {
        type: Number,
        required: true,
      },

      paid_amount: {
        type: Number,
        default: 0,
      },

      balance_amount: {
        type: Number,
        default: 0,
      },

      payment_status: {
        type: String,
        enum: [
          "Pending",
          "Partial",
          "Paid"
        ],
        default: "Pending",
      },

      order_status: {
        type: String,
        enum: [
          "Pending",
          "In Progress",
          "Ready",
          "Delivered",
          "Cancelled"
        ],
        default: "Pending",
      },

      delivery_date: Date,

      trial_date: Date,

      notes: String,

      isActive: {
        type: Boolean,
        default: true,
      },

      createdBy: {
        type:
          mongoose.Schema.Types.ObjectId,
        ref: "User",
      },

      store: {
        type:
          mongoose.Schema.Types.ObjectId,
        ref: "Store",
      },
    },
    {
      timestamps: true,
    }
  );

module.exports = mongoose.model(
  "Order",
  orderSchema
);