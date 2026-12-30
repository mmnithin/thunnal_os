const User = require("../models/User");
const Store = require("../models/Store");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

// REGISTER
const registerUser = async (req, res) => {
    try {
        const { name, email, phone, password, role, store } = req.body;

        // validation
        if (!email && !phone) {
            return res.status(400).json({
                message: "Email or phone number is required",
            });
        }

        if (!password) {
            return res.status(400).json({
                message: "Password is required",
            });
        }

        // check existing user
        const existingUser = await User.findOne({
            $or: [
                ...(email ? [{ email }] : []),
                ...(phone ? [{ phone }] : []),
            ],
        });

        if (existingUser) {
            return res.status(400).json({
                message: "User already exists",
            });
        }

        if (role === "Fashion_Designer" && store) {
            const storeDoc = await Store.findById(store).select(
                "settings.enable_fashion_designer"
            );
            if (!storeDoc?.settings?.enable_fashion_designer) {
                return res.status(400).json({
                    message:
                        "Fashion Designer role is not enabled for this store",
                });
            }
        }

        // hash password
        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(password, salt);

        // create user
        const user = await User.create({
            name,
            email,
            phone,
            password: hashedPassword,
            role: role || "Boutique_Staff",
            store: store || null,
            profileImage: req.file
                ? `/uploads/users/${req.file.filename}`
                : null,
            isActive: true,
        });

        res.status(201).json({
            id: user._id,
            name: user.name,
            email: user.email,
            phone: user.phone,
            role: user.role,
            store: user.store,
            profileImage: user.profileImage,
        });

    } catch (error) {
        res.status(500).json({
            message: error.message,
        });
    }
};

// LOGIN
const loginUser = async (req, res) => {
    try {
        const { email, phone, password } = req.body;

        // validation
        if ((!email && !phone) || !password) {
            return res.status(400).json({
                message: "Email/Phone and password are required",
            });
        }

        // find user
        const user = await User.findOne({
            $or: [
                ...(email ? [{ email }] : []),
                ...(phone ? [{ phone }] : []),
            ],
        }).select("+password");

        if (!user) {
            return res.status(400).json({
                message: "Invalid credentials",
            });
        }

        // password check
        const isMatch = await bcrypt.compare(password, user.password);

        if (!isMatch) {
            return res.status(400).json({
                message: "Invalid credentials",
            });
        }

        if (user.role === "Fashion_Designer" && user.store) {
            const storeDoc = await Store.findById(user.store).select(
                "settings.enable_fashion_designer"
            );
            if (!storeDoc?.settings?.enable_fashion_designer) {
                return res.status(403).json({
                    message:
                        "Fashion Designer role is not enabled for this store. Please contact your store Admin.",
                });
            }
        }

        // JWT payload (IMPORTANT UPDATE)
        const payload = {
            id: user._id,
            role: user.role,
            store: user.store,
        };

        const token = jwt.sign(payload, process.env.JWT_SECRET, {
            expiresIn: "1d",
        });

        res.json({
            token: "Bearer " + token,
            user: {
                id: user._id,
                name: user.name,
                email: user.email,
                phone: user.phone,
                role: user.role,
                store: user.store,
                isActive: user.isActive,
                profileImage: user.profileImage,
                preferences: {
                    theme: user.preferences?.theme || "light",
                    measurement_unit: user.preferences?.measurement_unit || "in",
                    language: user.preferences?.language || "en",
                },
            },
        });

    } catch (error) {
        res.status(500).json({
            message: error.message,
        });
    }
};

module.exports = { registerUser, loginUser };