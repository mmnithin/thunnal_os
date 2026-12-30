const fs = require("fs");
const path = require("path");
const mongoose = require("mongoose");
const Category = require("../models/Category");
const SubCategory = require("../models/SubCategory");
const Store = require("../models/Store");

const SKETCHES_DIR = path.join(__dirname, "..", "uploads", "sketches");

const saveSketchDataUrl = (dataUrl, prefix) => {
    if (!dataUrl || typeof dataUrl !== "string") return null;
    const match = dataUrl.match(
        /^data:image\/(png|jpeg|jpg|webp|svg\+xml);base64,(.+)$/i
    );
    if (!match) return null;

    if (!fs.existsSync(SKETCHES_DIR)) {
        fs.mkdirSync(SKETCHES_DIR, { recursive: true });
    }
    const rawExt = match[1].toLowerCase();
    const ext =
        rawExt === "jpeg" ? "jpg" : rawExt === "svg+xml" ? "svg" : rawExt;
    const fileName = `${prefix}-${Date.now()}-${Math.random()
        .toString(36)
        .slice(2, 7)}.${ext}`;
    fs.writeFileSync(
        path.join(SKETCHES_DIR, fileName),
        Buffer.from(match[2], "base64")
    );
    return `/uploads/sketches/${fileName}`;
};

const normalizeFieldList = (arr) => [
    ...new Set(
        (Array.isArray(arr) ? arr : [])
            .map((f) =>
                String(f || "")
                    .trim()
                    .toLowerCase()
                    .replace(/[^a-z0-9]+/g, "_")
                    .replace(/^_+|_+$/g, "")
            )
            .filter(Boolean)
    ),
];

const isSuperAdmin = (role) => role === "Super_Admin";
// CREATE CATEGORY
const createCategory = async (req, res) => {
    try {
        const {
            sketch_front_data,
            sketch_back_data,
            store,
            ...rest
        } = req.body;

        const targetStore = isSuperAdmin(req.user.role)
            ? store || req.user.store
            : req.user.store;

        if (!targetStore) {
            return res.status(400).json({
                message: "Store is required to create a category",
            });
        }

        const payload = {
            ...rest,
            estimated_price: Math.max(0, Number(rest.estimated_price) || 0),
            alteration_estimated_price: Math.max(
                0,
                Number(rest.alteration_estimated_price) || 0
            ),
            createdBy: req.user._id,
            store: targetStore,
        };

        const frontSaved = saveSketchDataUrl(sketch_front_data, "front");
        if (frontSaved) payload.sketch_front_url = frontSaved;
        const backSaved = saveSketchDataUrl(sketch_back_data, "back");
        if (backSaved) payload.sketch_back_url = backSaved;

        const category = await Category.create(payload);

        res.status(201).json(category);
    } catch (error) {
        const isDup = error.code === 11000;
        res.status(isDup ? 409 : 400).json({
            message: isDup
                ? "A category with this name already exists in this store"
                : error.message,
        });
    }
};

// GET ALL CATEGORIES (supports ?includeInactive=true for Admin Catalog UI)
const getCategories = async (req, res) => {
    try {
        const filter = {};
        if (req.query.includeInactive !== "true") {
            filter.isActive = true;
        }

        if (isSuperAdmin(req.user.role)) {
            if (req.query.store && req.query.store !== "all") {
                if (!mongoose.Types.ObjectId.isValid(req.query.store)) {
                    return res.status(400).json({
                        message: "Invalid store ID",
                    });
                }
                filter.store = new mongoose.Types.ObjectId(req.query.store);
            }
        } else {
            filter.store = req.user.store;
        }

        const categories = await Category.find(filter)
            .populate("createdBy", "name")
            .populate("store", "name location")
            .sort({ isActive: -1, category_name: 1 });

        res.json(categories);
    } catch (error) {
        res.status(500).json({
            message: error.message,
        });
    }
};

// GET SINGLE CATEGORY
const getCategoryById = async (req, res) => {
    try {
        const category = await Category.findById(
            req.params.id
        );

        if (!category) {
            return res.status(404).json({
                message: "Category not found",
            });
        }

        res.json(category);
    } catch (error) {
        res.status(500).json({
            message: error.message,
        });
    }
};

// UPDATE CATEGORY
const updateCategory = async (req, res) => {
    try {
        if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
            return res.status(400).json({ message: "Invalid category ID" });
        }

        const filter = { _id: req.params.id };
        if (!isSuperAdmin(req.user.role)) {
            filter.store = req.user.store;
        }

        const { sketch_front_data, sketch_back_data, ...rest } = req.body;
        const updates = { ...rest };

        if (updates.estimated_price !== undefined) {
            updates.estimated_price = Math.max(
                0,
                Number(updates.estimated_price) || 0
            );
        }
        if (updates.alteration_estimated_price !== undefined) {
            updates.alteration_estimated_price = Math.max(
                0,
                Number(updates.alteration_estimated_price) || 0
            );
        }

        if (sketch_front_data === null) {
            updates.sketch_front_url = null;
        } else if (sketch_front_data) {
            const frontSaved = saveSketchDataUrl(sketch_front_data, "front");
            if (frontSaved) updates.sketch_front_url = frontSaved;
        }

        if (sketch_back_data === null) {
            updates.sketch_back_url = null;
        } else if (sketch_back_data) {
            const backSaved = saveSketchDataUrl(sketch_back_data, "back");
            if (backSaved) updates.sketch_back_url = backSaved;
        }

        const category = await Category.findOneAndUpdate(filter, updates, {
            returnDocument: "after",
        }).populate("store", "name location");

        if (!category) {
            return res.status(404).json({
                message: "Category not found",
            });
        }

        res.json(category);
    } catch (error) {
        const isDup = error.code === 11000;
        res.status(isDup ? 409 : 400).json({
            message: isDup
                ? "A category with this name already exists in this store"
                : error.message,
        });
    }
};

// DELETE CATEGORY (SOFT DELETE)
const deleteCategory = async (req, res) => {
    try {
        const filter = { _id: req.params.id };
        if (!isSuperAdmin(req.user.role)) {
            filter.store = req.user.store;
        }

        const category = await Category.findOneAndUpdate(
            filter,
            {
                isActive: false,
            },
            {
                returnDocument: "after",
            }
        );

        if (!category) {
            return res.status(404).json({
                message: "Category not found",
            });
        }

        res.json({
            message: "Category disabled successfully",
        });
    } catch (error) {
        res.status(500).json({
            message: error.message,
        });
    }
};

// GET CATEGORIES WITH SUBCATEGORIES
const getCategoryWithSubCategories =
    async (req, res) => {
        try {
            // DEFAULT FILTER
            let matchFilter = {
                isActive: true,
            };

            /**
             * STORE ACCESS LOGIC
             *
             * Super Admin:
             * Can pass store id in query
             *
             * Other Users:
             * Store automatically picked
             */

            if (isSuperAdmin(req.user.role)) {
                // OPTIONAL STORE FILTER
                if (req.query.store) {
                    if (!mongoose.Types.ObjectId.isValid(req.query.store)) {
                        return res.status(400).json({
                            success: false,
                            message: "Invalid store ID",
                        });
                    }
                    matchFilter.store = new mongoose.Types.ObjectId(
                        req.query.store
                    );
                }
            } else {
                // NORMAL USERS (Store Admin, Boutique Staff, Tailor, Fashion Designer)
                matchFilter.store = req.user.store;
            }

            const categories =
                await Category.aggregate([
                    {
                        $match: matchFilter,
                    },

                    {
                        $lookup: {
                            from: "subcategories",

                            let: {
                                categoryId: "$_id",
                            },

                            pipeline: [
                                {
                                    $match: {
                                        $expr: {
                                            $and: [
                                                {
                                                    $eq: [
                                                        "$category",
                                                        "$$categoryId",
                                                    ],
                                                },

                                                {
                                                    $eq: [
                                                        "$isActive",
                                                        true,
                                                    ],
                                                },
                                            ],
                                        },
                                    },
                                },

                                {
                                    $sort: {
                                        subcategory_name: 1,
                                    },
                                },

                                {
                                    $project: {
                                        subcategory_name: 1,
                                        description: 1,
                                        measurement_fields: 1,
                                    },
                                },
                            ],

                            as: "subcategories",
                        },
                    },

                    {
                        $lookup: {
                            from: "stores",
                            localField: "store",
                            foreignField: "_id",
                            as: "storeInfo",
                        },
                    },

                    {
                        $unwind: {
                            path: "$storeInfo",
                            preserveNullAndEmptyArrays: true,
                        },
                    },

                    {
                        $sort: {
                            category_name: 1,
                        },
                    },

                    {
                        $project: {
                            category_name: 1,
                            description: 1,
                            estimated_price: 1,
                            alteration_estimated_price: 1,
                            default_target_group: 1,
                            sketch_template_key: 1,
                            sketch_front_url: 1,
                            sketch_back_url: 1,
                            subcategories: 1,
                            store: {
                                _id: "$storeInfo._id",
                                name: "$storeInfo.name",
                                location: "$storeInfo.location",
                            },
                        },
                    },
                ]);

            res.status(200).json({
                success: true,
                count: categories.length,
                data: categories,
            });
        } catch (error) {
            res.status(500).json({
                success: false,
                message: error.message,
            });
        }
    };


const createSubCategory = async (req, res) => {
    try {
        const {
            category,
            subcategory_name,
            description,
            icon,
            icon_meta,
            measurement_fields,
            store,
        } = req.body;

        let targetStore = isSuperAdmin(req.user.role)
            ? store || req.user.store
            : req.user.store;

        if (!targetStore && category && mongoose.Types.ObjectId.isValid(category)) {
            const catDoc = await Category.findById(category).select("store");
            targetStore = catDoc?.store || null;
        }

        const subCategory = await SubCategory.create({
            category,
            subcategory_name,
            description,
            icon,
            icon_meta,
            measurement_fields: normalizeFieldList(measurement_fields),
            createdBy: req.user._id,
            store: targetStore,
        });

        res.status(201).json({
            success: true,
            message: "Subcategory created successfully",
            data: subCategory,
        });
    } catch (error) {
        res.status(400).json({
            success: false,
            message: error.message,
        });
    }
};



/**
 * GET SUBCATEGORIES
 * BY CATEGORY ID
 */

const getSubCategoriesByCategory =
    async (req, res) => {
        try {
            const {
                page = 1,
                limit = 10,
                store,
            } = req.query;

            const { categoryId } =
                req.params;

            // PAGINATION
            const pageNumber =
                parseInt(page) || 1;

            const pageSize =
                parseInt(limit) || 10;

            const skip =
                (pageNumber - 1) * pageSize;

            // BASE FILTER
            let filter = {
                category: categoryId,
                isActive: true,
            };

            /**
             * STORE ACCESS
             */

            if (isSuperAdmin(req.user.role)) {
                if (store) {
                    if (!mongoose.Types.ObjectId.isValid(store)) {
                        return res.status(400).json({
                            success: false,
                            message: "Invalid store ID",
                        });
                    }
                    filter.store = new mongoose.Types.ObjectId(store);
                }
            } else {
                filter.store = req.user.store;
            }

            // FETCH DATA
            const subCategories =
                await SubCategory.find(
                    filter
                )
                    .populate(
                        "category",
                        "category_name"
                    )
                    .sort({
                        subcategory_name: 1,
                    })
                    .skip(skip)
                    .limit(pageSize);

            // TOTAL COUNT
            const total =
                await SubCategory.countDocuments(
                    filter
                );

            // HAS MORE
            const hasMore =
                skip +
                subCategories.length <
                total;

            res.status(200).json({
                success: true,

                page: pageNumber,

                limit: pageSize,

                total,

                hasMore,

                count:
                    subCategories.length,

                data: subCategories,
            });
        } catch (error) {
            res.status(500).json({
                success: false,
                message: error.message,
            });
        }
    };


/**
 * ADD CUSTOM MEASUREMENT FIELDS TO SUBCATEGORY TEMPLATE
 */
const addSubCategoryMeasurementFields = async (req, res) => {
    try {
        const { id } = req.params;
        const { fields } = req.body;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid subcategory ID",
            });
        }

        if (!Array.isArray(fields) || fields.length === 0) {
            return res.status(400).json({
                success: false,
                message: "Provide at least one measurement field",
            });
        }

        const normalizedFields = [
            ...new Set(
                fields
                    .map((f) =>
                        String(f || "")
                            .trim()
                            .toLowerCase()
                            .replace(/[^a-z0-9]+/g, "_")
                            .replace(/^_+|_+$/g, "")
                    )
                    .filter(Boolean)
            ),
        ];

        if (normalizedFields.length === 0) {
            return res.status(400).json({
                success: false,
                message: "No valid measurement field names provided",
            });
        }

        const filter = { _id: id, isActive: true };
        if (!isSuperAdmin(req.user.role)) {
            filter.store = req.user.store;

            // Check store-level permission configured by Admin in Settings
            const storeDoc = await Store.findById(req.user.store).select(
                "settings"
            );
            const allowedRoles = Array.isArray(
                storeDoc?.settings?.extra_parameter_roles
            )
                ? storeDoc.settings.extra_parameter_roles
                : ["Admin", "Boutique_Staff"];

            if (!allowedRoles.includes(req.user.role)) {
                return res.status(403).json({
                    success: false,
                    message:
                        "Your role is not allowed to add extra measurement parameters",
                });
            }
        }

        const updated = await SubCategory.findOneAndUpdate(
            filter,
            {
                $addToSet: {
                    measurement_fields: { $each: normalizedFields },
                },
            },
            { returnDocument: "after" }
        );

        if (!updated) {
            return res.status(404).json({
                success: false,
                message: "Subcategory not found",
            });
        }

        res.status(200).json({
            success: true,
            message: "Measurement fields saved to template",
            data: updated,
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message,
        });
    }
};

/**
 * UPDATE SUBCATEGORY (name, description, measurement_fields, isActive)
 */
const updateSubCategory = async (req, res) => {
    try {
        const { id } = req.params;
        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid subcategory ID",
            });
        }

        const filter = { _id: id };
        if (!isSuperAdmin(req.user.role)) {
            filter.store = req.user.store;
        }

        const updates = { ...req.body };
        if (updates.measurement_fields !== undefined) {
            updates.measurement_fields = normalizeFieldList(
                updates.measurement_fields
            );
        }

        const updated = await SubCategory.findOneAndUpdate(filter, updates, {
            returnDocument: "after",
        }).populate("category", "category_name");

        if (!updated) {
            return res.status(404).json({
                success: false,
                message: "Subcategory not found",
            });
        }

        res.status(200).json({
            success: true,
            data: updated,
        });
    } catch (error) {
        res.status(400).json({
            success: false,
            message: error.message,
        });
    }
};

/**
 * DELETE SUBCATEGORY (SOFT DELETE)
 */
const deleteSubCategory = async (req, res) => {
    try {
        const { id } = req.params;
        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid subcategory ID",
            });
        }

        const filter = { _id: id };
        if (!isSuperAdmin(req.user.role)) {
            filter.store = req.user.store;
        }

        const deleted = await SubCategory.findOneAndUpdate(
            filter,
            { isActive: false },
            { returnDocument: "after" }
        );

        if (!deleted) {
            return res.status(404).json({
                success: false,
                message: "Subcategory not found",
            });
        }

        res.status(200).json({
            success: true,
            message: "Subcategory disabled successfully",
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message,
        });
    }
};

module.exports = {
    createCategory,
    getCategories,
    getCategoryById,
    updateCategory,
    deleteCategory,
    getCategoryWithSubCategories,
    createSubCategory,
    getSubCategoriesByCategory,
    updateSubCategory,
    deleteSubCategory,
    addSubCategoryMeasurementFields,
};