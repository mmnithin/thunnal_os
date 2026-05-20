const Customer = require("../models/Customer");

// CREATE CUSTOMER
const createCustomer = async (req, res) => {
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
      });

    if (existingCustomer) {
      return res.status(400).json({
        message:
          "Customer already exists with this phone number",
      });
    }

    const customer = await Customer.create({
      first_name,
      last_name,
      phone_number,
      email,
      location,
      notes,
      createdBy: req.user._id,
      store: req.user.store,
    });

    res.status(201).json(customer);
  } catch (error) {
    res.status(500).json({
      message: error.message,
    });
  }
};

// GET ALL CUSTOMERS
const getCustomers = async (req, res) => {
  try {
    const customers = await Customer.find({
      isActive: true,
    }).sort({
      createdAt: -1,
    });

    res.json(customers);
  } catch (error) {
    res.status(500).json({
      message: error.message,
    });
  }
};

// GET SINGLE CUSTOMER
const getCustomerById = async (
  req,
  res
) => {
  try {
    const customer =
      await Customer.findById(req.params.id);

    if (!customer) {
      return res.status(404).json({
        message: "Customer not found",
      });
    }

    res.json(customer);
  } catch (error) {
    res.status(500).json({
      message: error.message,
    });
  }
};

// UPDATE CUSTOMER
const updateCustomer = async (
  req,
  res
) => {
  try {
    const customer =
      await Customer.findByIdAndUpdate(
        req.params.id,
        req.body,
        {
          new: true,
        }
      );

    if (!customer) {
      return res.status(404).json({
        message: "Customer not found",
      });
    }

    res.json(customer);
  } catch (error) {
    res.status(500).json({
      message: error.message,
    });
  }
};

// DELETE CUSTOMER (SOFT DELETE)
const deleteCustomer = async (
  req,
  res
) => {
  try {
    const customer =
      await Customer.findByIdAndUpdate(
        req.params.id,
        {
          isActive: false,
        },
        {
          new: true,
        }
      );

    if (!customer) {
      return res.status(404).json({
        message: "Customer not found",
      });
    }

    res.json({
      message:
        "Customer deleted successfully",
    });
  } catch (error) {
    res.status(500).json({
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
};