const mongoose = require("mongoose");

const stitchingJobSchema =
  new mongoose.Schema(
    {
      order: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Order",
        required: true,
      },

      order_item_id: {
        type: mongoose.Schema.Types.ObjectId,
        required: true,
      },

      tailor: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true,
      },

      assigned_by: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
      },

      job_status: {
        type: String,
        enum: [
          "Pending",
          "Design Pending",
          "Design Approved",
          "Cutting",
          "Stitching",
          "Handwork",
          "Finishing",
          "Quality Check",
          "Ready",
          "Delivered",
          "On Hold",
        ],
        default: "Pending",
      },

      sub_status: {
        type: String,
        default: "",
      },

      hold_reason: {
        type: String,
        default: "",
      },

      priority: {
        type: String,
        enum: [
          "Low",
          "Medium",
          "High",
          "Urgent"
        ],
        default: "Medium",
      },

      assigned_at: {
        type: Date,
        default: Date.now,
      },

      expected_delivery: {
        type: Date,
      },

      completed_at: {
        type: Date,
      },

      notes: {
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
  "StitchingJob",
  stitchingJobSchema
);