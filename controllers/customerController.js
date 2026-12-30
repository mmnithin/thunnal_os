const mongoose = require("mongoose");
const Customer = require("../models/Customer");
const Order = require("../models/Order");
const Measurement = require("../models/Measurement");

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

    // CHECK EXISTING CUSTOMER (global by phone number)
    const existingCustomer =
      await Customer.findOne({
        phone_number,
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

    // OPTIONAL STORE FILTER (customers are global; filter only if ?store= is provided)
    if (req.query.store) {
      filter.store = req.query.store;
    }

    const customers =
      await Customer.find(filter)
        .populate("store", "name location")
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

    const customer =
      await Customer.findOne(filter).populate(
        "store",
        "name location"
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

    const payload = { ...req.body };
    if (payload.email !== undefined && !String(payload.email).trim()) {
      payload.email = null;
    }

    const customer =
      await Customer.findOneAndUpdate(
        filter,
        payload,
        {
          returnDocument: "after",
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
     * GLOBAL CUSTOMER SEARCH
     * Optionally narrow by ?store= (registered home store)
     */
    if (store) {
      filter.store = store;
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
          "_id first_name last_name phone_number email location store"
        )
        .populate("store", "name location")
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

/**
 * CUSTOMER DIRECTORY (global paginated list + aggregated orders/spend/balance/profiles)
 * Accessible only to Super_Admin, Admin, Boutique_Staff
 */
const getCustomerDirectory = async (req, res) => {
  try {
    const { search = "", page = 1, limit = 10, store = "" } = req.query;
    const pageNumber = Math.max(1, parseInt(page, 10) || 1);
    const pageSize = Math.min(100, Math.max(1, parseInt(limit, 10) || 10));
    const skip = (pageNumber - 1) * pageSize;

    const filter = { isActive: true };
    if (store && store !== "all" && mongoose.Types.ObjectId.isValid(store)) {
      filter.store = new mongoose.Types.ObjectId(store);
    }

    if (search.trim()) {
      const escaped = search.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      const regex = new RegExp(escaped, "i");
      filter.$or = [
        { first_name: regex },
        { last_name: regex },
        { phone_number: regex },
        { email: regex },
      ];
    }

    const [customers, total] = await Promise.all([
      Customer.find(filter)
        .populate("store", "name location")
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(pageSize)
        .lean(),
      Customer.countDocuments(filter),
    ]);

    const customerIds = customers.map((c) => c._id);

    const [orderStats, measStats] = await Promise.all([
      customerIds.length
        ? Order.aggregate([
            {
              $match: {
                isActive: true,
                customer: { $in: customerIds },
                order_status: { $ne: "Cancelled" },
              },
            },
            {
              $group: {
                _id: "$customer",
                orders_count: { $sum: 1 },
                total_spend: { $sum: { $ifNull: ["$total_amount", 0] } },
                total_paid: { $sum: { $ifNull: ["$paid_amount", 0] } },
                pending_balance: { $sum: { $ifNull: ["$balance_amount", 0] } },
                last_order_date: { $max: "$createdAt" },
              },
            },
          ])
        : [],
      customerIds.length
        ? Measurement.aggregate([
            {
              $match: {
                isActive: true,
                customer: { $in: customerIds },
              },
            },
            {
              $group: {
                _id: "$customer",
                profiles_count: { $sum: 1 },
              },
            },
          ])
        : [],
    ]);

    const orderMap = new Map(orderStats.map((s) => [String(s._id), s]));
    const measMap = new Map(measStats.map((m) => [String(m._id), m]));

    const enriched = customers.map((c) => {
      const oStat = orderMap.get(String(c._id));
      const mStat = measMap.get(String(c._id));
      return {
        ...c,
        orders_count: oStat?.orders_count || 0,
        total_spend: oStat?.total_spend || 0,
        total_paid: oStat?.total_paid || 0,
        pending_balance: oStat?.pending_balance || 0,
        last_order_date: oStat?.last_order_date || null,
        profiles_count: mStat?.profiles_count || 0,
      };
    });

    res.status(200).json({
      success: true,
      page: pageNumber,
      limit: pageSize,
      total,
      totalPages: Math.max(1, Math.ceil(total / pageSize)),
      hasMore: skip + customers.length < total,
      data: enriched,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

/**
 * FULL CUSTOMER PROFILE (contact + financial stats + past orders + saved measurement profiles)
 */
const getCustomerProfile = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid customer ID",
      });
    }

    const customer = await Customer.findOne({ _id: id, isActive: true })
      .populate("store", "name location")
      .lean();

    if (!customer) {
      return res.status(404).json({
        success: false,
        message: "Customer not found",
      });
    }

    const [orders, measurements] = await Promise.all([
      Order.find({ customer: id, isActive: true })
        .populate("store", "name location")
        .populate("order_items.category", "category_name")
        .populate("order_items.subcategory", "subcategory_name")
        .sort({ createdAt: -1 })
        .lean(),
      Measurement.find({ customer: id, isActive: true })
        .populate("category", "category_name")
        .populate("subcategory", "subcategory_name")
        .populate("store", "name location")
        .sort({ wearer_relation: 1, updatedAt: -1 })
        .lean(),
    ]);

    const activeOrders = orders.filter((o) => o.order_status !== "Cancelled");
    const summary = {
      orders_count: activeOrders.length,
      total_spend: activeOrders.reduce(
        (sum, o) => sum + (Number(o.total_amount) || 0),
        0
      ),
      total_paid: activeOrders.reduce(
        (sum, o) => sum + (Number(o.paid_amount) || 0),
        0
      ),
      pending_balance: activeOrders.reduce(
        (sum, o) => sum + (Number(o.balance_amount) || 0),
        0
      ),
      profiles_count: measurements.length,
    };

    res.status(200).json({
      success: true,
      customer,
      summary,
      orders,
      measurements,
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
  getCustomerDirectory,
  getCustomerProfile,
  updateCustomer,
  deleteCustomer,
  searchCustomers,
};