const Category = require("../models/Category");
const SubCategory = require("../models/SubCategory");
// CREATE CATEGORY
const createCategory = async (req, res) => {
    try {
        const category = await Category.create({
            ...req.body,
            createdBy: req.user._id,
            store: req.user.store,
        });

        res.status(201).json(category);
    } catch (error) {
        res.status(500).json({
            message: error.message,
        });
    }
};

// GET ALL CATEGORIES
const getCategories = async (req, res) => {
    try {
        const categories = await Category.find({
            isActive: true,
        })
            .populate("createdBy", "name")
            .sort({ createdAt: -1 });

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
        const category = await Category.findByIdAndUpdate(
            req.params.id,
            req.body,
            {
                new: true,
            }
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

// DELETE CATEGORY (SOFT DELETE)
const deleteCategory = async (req, res) => {
    try {
        const category = await Category.findByIdAndUpdate(
            req.params.id,
            {
                isActive: false,
            },
            {
                new: true,
            }
        );

        if (!category) {
            return res.status(404).json({
                message: "Category not found",
            });
        }

        res.json({
            message: "Category deleted successfully",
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

            if (
                req.user.role ===
                "Super Admin"
            ) {
                // OPTIONAL STORE FILTER
                if (req.query.store) {
                    matchFilter.store =
                        req.query.store;
                }
            } else {
                // NORMAL USERS
                matchFilter.store =
                    req.user.store;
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
                        $sort: {
                            category_name: 1,
                        },
                    },

                    {
                        $project: {
                            category_name: 1,
                            description: 1,
                            subcategories: 1,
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


const createSubCategory =
    async (req, res) => {
        try {
            const {
                category,
                subcategory_name,
                description,
                icon,
                icon_meta,
                measurement_fields,
            } = req.body;

            const subCategory =
                await SubCategory.create({
                    category,
                    subcategory_name,
                    description,
                    icon,
                    icon_meta,
                    measurement_fields,
                    createdBy:
                        req.user._id,
                    store: req.user.store,
                });

            res.status(201).json({
                success: true,
                message:
                    "Subcategory created successfully",
                data: subCategory,
            });
        } catch (error) {
            res.status(500).json({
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

            if (
                req.user.role ===
                "Super Admin"
            ) {
                if (store) {
                    filter.store = store;
                }
            } else {
                filter.store =
                    req.user.store;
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


module.exports = {
    createCategory,
    getCategories,
    getCategoryById,
    updateCategory,
    deleteCategory,
    getCategoryWithSubCategories,
    createSubCategory,
    getSubCategoriesByCategory,
};