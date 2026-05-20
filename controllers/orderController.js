const Order = require("../models/Order");

const Payment = require(
  "../models/Payment"
);

const StitchingJob = require(
  "../models/StitchingJob"
);

// CREATE ORDER
const createOrder = async (
  req,
  res
) => {
  try {
    const {
      customer,
      order_items,
      payments,
      delivery_date,
      trial_date,
      notes,
    } = req.body;

    // CALCULATE TOTAL
    let total_amount = 0;

    order_items.forEach((item) => {
      total_amount += item.total_price;
    });

    // CALCULATE PAID
    let paid_amount = 0;

    if (
      payments &&
      payments.length > 0
    ) {
      payments.forEach((payment) => {
        paid_amount +=
          payment.amount_paid;
      });
    }

    const balance_amount =
      total_amount - paid_amount;

    // PAYMENT STATUS
    let payment_status = "Pending";

    if (
      paid_amount > 0 &&
      balance_amount > 0
    ) {
      payment_status = "Partial";
    }

    if (balance_amount <= 0) {
      payment_status = "Paid";
    }

    // CREATE ORDER
    const order = await Order.create({
      order_number:
        "ORD-" + Date.now(),

      customer,

      order_items,

      total_amount,

      paid_amount,

      balance_amount,

      payment_status,

      delivery_date,

      trial_date,

      notes,

      createdBy: req.user._id,

      store: req.user.store,
    });

    // CREATE PAYMENTS
    if (
      payments &&
      payments.length > 0
    ) {
      for (const payment of payments) {
        await Payment.create({
          order: order._id,

          customer,

          payment_method:
            payment.payment_method,

          payment_type:
            payment.payment_type,

          transaction_reference:
            payment.transaction_reference,

          amount_paid:
            payment.amount_paid,

          notes: payment.notes,

          received_by:
            req.user._id,

          createdBy:
            req.user._id,

          store: req.user.store,
        });
      }
    }

    // CREATE STITCHING JOBS
    for (const item of order.order_items) {
      if (item.tailor) {
        await StitchingJob.create({
          order: order._id,

          order_item_id: item._id,

          tailor: item.tailor,

          assigned_by:
            req.user._id,

          expected_delivery:
            item.expected_delivery,

          notes: item.notes,

          createdBy:
            req.user._id,

          store: req.user.store,
        });
      }
    }

    // FINAL RESPONSE
    const finalOrder =
      await Order.findById(order._id)
        .populate(
          "customer",
          "first_name last_name"
        )
        .populate(
          "order_items.category",
          "category_name"
        )
        .populate(
          "order_items.subcategory",
          "subcategory_name"
        );

    res.status(201).json({
      message:
        "Order created successfully",

      order: finalOrder,
    });
  } catch (error) {
    res.status(500).json({
      message: error.message,
    });
  }
};

module.exports = {
  createOrder,
};