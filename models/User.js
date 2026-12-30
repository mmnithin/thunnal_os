const mongoose = require("mongoose");

const userSchema = new mongoose.Schema(
    {
        name: {
            type: String,
            required: true,
            trim: true,
        },

        email: {
            type: String,
            unique: true,
            sparse: true,
            lowercase: true,
            trim: true,
            default: null,
        },

        phone: {
            type: String,
            unique: true,
            sparse: true,
            trim: true,
            default: null,
        },
        profileImage: {
            type: String,
            default: null,
        },

        password: {
            type: String,
            required: true,
            select: false,
        },

        role: {
            type: String,
            enum: [
                "Super_Admin",
                "Admin",
                "Boutique_Staff",
                "Tailor",
                "Fashion_Designer",
            ],
            default: "Boutique_Staff",
        },

        store: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Store",
            default: null,
        },

        isActive: {
            type: Boolean,
            default: true,
        },

        preferences: {
            theme: {
                type: String,
                enum: ["light", "dark"],
                default: "light",
            },
            measurement_unit: {
                type: String,
                enum: ["in", "cm"],
                default: "in",
            },
            language: {
                type: String,
                enum: ["en", "ml"],
                default: "en",
            },
        },

        resetPasswordToken: {
            type: String,
            default: null,
        },

        resetPasswordExpire: {
            type: Date,
            default: null,
        },
    },
    { timestamps: true }
);

module.exports = mongoose.model("User", userSchema);