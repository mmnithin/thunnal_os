const mongoose = require("mongoose");

const faqQuestionSchema = new mongoose.Schema(
  {
    subject: {
      type: String,
      required: true,
      trim: true,
      maxlength: 160,
    },

    question: {
      type: String,
      required: true,
      trim: true,
      maxlength: 2000,
    },

    answer: {
      type: String,
      default: "",
      trim: true,
      maxlength: 4000,
    },

    category: {
      type: String,
      enum: [
        "Orders",
        "Measurements",
        "Workflow",
        "Settings",
        "Billing",
        "General",
      ],
      default: "General",
    },

    status: {
      type: String,
      enum: ["Open", "Answered", "Closed"],
      default: "Open",
    },

    asked_by: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    asked_by_name: {
      type: String,
      default: "",
      trim: true,
    },

    asked_by_role: {
      type: String,
      default: "",
    },

    store: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Store",
      default: null,
    },

    answered_by: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },

    answered_at: {
      type: Date,
      default: null,
    },

    isActive: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true }
);

faqQuestionSchema.index({ status: 1, createdAt: -1 });
faqQuestionSchema.index({ asked_by: 1, createdAt: -1 });
faqQuestionSchema.index({ createdAt: -1 });

module.exports = mongoose.model("FaqQuestion", faqQuestionSchema);
