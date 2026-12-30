const Customer = require(
  "../models/Customer"
);

/**
 * CREATE CUSTOMER
 */

const createCustomer = async (
  req,
  res
) => {
  try {
    const {
      first_name,
      last_name,
      phone_number,
      email,
      location,
      notes,
    } = req.body;

    // CHECK EXISTING CUSTOMER
    const existingCustomer =
      await Customer.findOne({
        phone_number,
        store: req.user.store,
        isActive: true,
      });

    if (existingCustomer) {
      return res.status(400).json({
        success: false,
        message:
          "Customer already exists with this phone number",
      });
    }

    const customer =
      await Customer.create({
        first_name,
        last_name,
        phone_number,
        email,
        location,
        notes,
        createdBy: req.user._id,
        store: req.user.store,
      });

    res.status(201).json({
      success: true,
      message:
        "Customer created successfully",
      data: customer,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

/**
 * GET ALL CUSTOMERS
 */

const getCustomers = async (
  req,
  res
) => {
  try {
    let filter = {
      isActive: true,
    };

    // STORE ACCESS
    if (
      req.user.role !==
      "Super Admin"
    ) {
      filter.store =
        req.user.store;
    }

    const customers =
      await Customer.find(filter)
        .sort({
          createdAt: -1,
        });

    res.status(200).json({
      success: true,
      count: customers.length,
      data: customers,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

/**
 * GET SINGLE CUSTOMER
 */

const getCustomerById = async (
  req,
  res
) => {
  try {
    let filter = {
      _id: req.params.id,
      isActive: true,
    };

    // STORE ACCESS
    if (
      req.user.role !==
      "Super Admin"
    ) {
      filter.store =
        req.user.store;
    }

    const customer =
      await Customer.findOne(filter);

    if (!customer) {
      return res.status(404).json({
        success: false,
        message:
          "Customer not found",
      });
    }

    res.status(200).json({
      success: true,
      data: customer,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

/**
 * UPDATE CUSTOMER
 */

const updateCustomer = async (
  req,
  res
) => {
  try {
    let filter = {
      _id: req.params.id,
      isActive: true,
    };

    // STORE ACCESS
    if (
      req.user.role !==
      "Super Admin"
    ) {
      filter.store =
        req.user.store;
    }

    const customer =
      await Customer.findOneAndUpdate(
        filter,
        req.body,
        {
          new: true,
        }
      );

    if (!customer) {
      return res.status(404).json({
        success: false,
        message:
          "Customer not found",
      });
    }

    res.status(200).json({
      success: true,
      message:
        "Customer updated successfully",
      data: customer,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

/**
 * DELETE CUSTOMER
 */

const deleteCustomer = async (
  req,
  res
) => {
  try {
    let filter = {
      _id: req.params.id,
      isActive: true,
    };

    // STORE ACCESS
    if (
      req.user.role !==
      "Super Admin"
    ) {
      filter.store =
        req.user.store;
    }

    const customer =
      await Customer.findOneAndUpdate(
        filter,
        {
          isActive: false,
        },
        {
          new: true,
        }
      );

    if (!customer) {
      return res.status(404).json({
        success: false,
        message:
          "Customer not found",
      });
    }

    res.status(200).json({
      success: true,
      message:
        "Customer deleted successfully",
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

/**
 * SEARCH CUSTOMERS
 * TYPEAHEAD + PAGINATION
 */

const searchCustomers = async (
  req,
  res
) => {
  try {
    const {
      search = "",
      page = 1,
      limit = 10,
      store,
    } = req.query;

    // PAGINATION
    const pageNumber =
      parseInt(page) || 1;

    const pageSize =
      parseInt(limit) || 10;

    const skip =
      (pageNumber - 1) * pageSize;

    // BASE FILTER
    let filter = {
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

    /**
     * SEARCH FILTER
     */

    if (search.trim()) {
      filter.$or = [
        {
          first_name: {
            $regex: search,
            $options: "i",
          },
        },

        {
          last_name: {
            $regex: search,
            $options: "i",
          },
        },

        {
          email: {
            $regex: search,
            $options: "i",
          },
        },

        {
          phone_number: {
            $regex: search,
            $options: "i",
          },
        },
      ];
    }

    // FETCH CUSTOMERS
    const customers =
      await Customer.find(filter)
        .select(
          "_id first_name last_name phone_number email location"
        )
        .sort({
          createdAt: -1,
        })
        .skip(skip)
        .limit(pageSize);

    // TOTAL COUNT
    const total =
      await Customer.countDocuments(
        filter
      );

    // HAS MORE
    const hasMore =
      skip + customers.length < total;

    res.status(200).json({
      success: true,
      page: pageNumber,
      limit: pageSize,
      total,
      hasMore,
      count: customers.length,
      data: customers,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

module.exports = {
  createCustomer,
  getCustomers,
  getCustomerById,
  updateCustomer,
  deleteCustomer,
  searchCustomers,
};