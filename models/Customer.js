const mongoose = require("mongoose");

const customerSchema = new mongoose.Schema(
  {
    first_name: {
      type: String,
      required: true,
      trim: true,
    },

    last_name: {
      type: String,
      trim: true,
    },

    phone_number: {
      type: String,
      required: true,
      trim: true,
    },

    email: {
      type: String,
      lowercase: true,
      trim: true,
      sparse: true,
    },

    location: {
      address_line_1: String,
      address_line_2: String,
      city: String,
      state: String,
      district: String,
      country: String,
      pincode: String,
      landmark: String,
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

/**
 * UNIQUE CUSTOMER
 * PER STORE
 */

customerSchema.index(
  {
    phone_number: 1,
    store: 1,
  },
  {
    unique: true,
  }
);

/**
 * SEARCH INDEXES
 */

customerSchema.index({
  first_name: 1,
});

customerSchema.index({
  last_name: 1,
});

customerSchema.index({
  email: 1,
});

customerSchema.index({
  phone_number: 1,
});

customerSchema.index({
  createdAt: -1,
});

module.exports = mongoose.model(
  "Customer",
  customerSchema
);