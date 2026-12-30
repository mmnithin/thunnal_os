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
      },

      fabric: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Fabric",
      },

      measurement: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Measurement",
      },

      measurement_snapshot: {
        profile_name: String,
        wearer_relation: String,
        entered_unit: {
          type: String,
          enum: ["in", "cm"],
          default: "in",
        },
        values: {
          type: Map,
          of: mongoose.Schema.Types.Mixed,
          default: {},
        },
      },

      tailor: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        default: null,
      },

      designer: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        default: null,
      },

      priority: {
        type: String,
        enum: ["Low", "Medium", "High", "Urgent"],
        default: "Medium",
      },

      quantity: {
        type: Number,
        default: 1,
      },

      unit_price: {
        type: Number,
        default: 0,
      },

      total_price: {
        type: Number,
        default: 0,
      },

      expected_delivery: Date,

      notes: String,

      service_type: {
        type: String,
        enum: ["Stitching", "Alteration"],
        default: "Stitching",
      },

      target_group: {
        type: String,
        enum: ["Women", "Men", "Kids", null],
        default: null,
      },

      alteration_details: {
        types: [
          {
            type: String,
          },
        ],
        adjustment: String,
        notes: String,
      },

      custom_parameters: [
        {
          type: String,
        },
      ],

      design_reference: {
        template_key: {
          type: String,
          default: null,
        },
        front_sketch_url: {
          type: String,
          default: null,
        },
        back_sketch_url: {
          type: String,
          default: null,
        },
        style_tags: [
          {
            type: String,
          },
        ],
        notes: {
          type: String,
          default: "",
        },
        reference_photos: [
          {
            type: String,
          },
        ],
        field_pins: [
          {
            field: String,
            view: {
              type: String,
              enum: ["front", "back"],
            },
            x: Number,
            y: Number,
          },
        ],
      },

      item_status: {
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

      order_type: {
        type: String,
        enum: ["Regular", "Bridal", "Uniform"],
        default: "Regular",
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