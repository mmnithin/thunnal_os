const mongoose = require("mongoose");

const paymentSchema =
  new mongoose.Schema(
    {
      order: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Order",
        required: true,
      },

      customer: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Customer",
        required: true,
      },

      payment_method: {
        type: String,
        enum: [
          "Cash",
          "UPI",
          "Card",
          "Bank Transfer"
        ],
        required: true,
      },

      payment_type: {
        type: String,
        enum: [
          "Advance",
          "Partial",
          "Full"
        ],
        required: true,
      },

      transaction_reference: {
        type: String,
      },

      amount_paid: {
        type: Number,
        required: true,
      },

      payment_date: {
        type: Date,
        default: Date.now,
      },

      notes: {
        type: String,
      },

      received_by: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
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
  "Payment",
  paymentSchema
);