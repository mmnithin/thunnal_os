const mongoose = require("mongoose");

const storeSchema = new mongoose.Schema(
    {
        name: {
            type: String,
            required: true,
        },

        location: {
            type: String,
            required: true,
        },

        address: {
            type: String,
        },

        phone: {
            type: String,
        },

        email: {
            type: String,
        },
        image: {
            type: String,
            default: null,
        },

        isActive: {
            type: Boolean,
            default: true,
        },

        settings: {
            extra_parameter_roles: {
                type: [String],
                enum: [
                    "Admin",
                    "Boutique_Staff",
                    "Tailor",
                    "Fashion_Designer",
                ],
                default: ["Admin", "Boutique_Staff"],
            },
            enable_fashion_designer: {
                type: Boolean,
                default: false,
            },
        },
    },
    { timestamps: true }
);

module.exports = mongoose.model("Store", storeSchema);