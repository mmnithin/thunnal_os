const mongoose = require("mongoose");
const Order = require("../models/Order");
const OrderStatusHistory = require("../models/OrderStatusHistory");
const Customer = require("../models/Customer");
const Category = require("../models/Category");
const Store = require("../models/Store");
const Measurement = require("../models/Measurement");
const User = require("../models/User");
const FaqQuestion = require("../models/FaqQuestion");
const {
  PRIORITY_RANK,
  classifyDueDate,
  getDayStart,
} = require("../utils/orderWorkflow");

const isSuperAdmin = (role) => role === "Super_Admin";

const getDashboardSummary = async (req, res) => {
  try {
    const orderFilter = { isActive: true };
    const categoryFilter = { isActive: true };
    const measurementFilter = { isActive: true };
    const staffFilter = { isActive: true, store: { $ne: null } };

    let selectedStoreId = null;

    if (isSuperAdmin(req.user.role)) {
      if (req.query.store && req.query.store !== "all") {
        if (!mongoose.Types.ObjectId.isValid(req.query.store)) {
          return res.status(400).json({
            success: false,
            message: "Invalid store ID",
          });
        }
        selectedStoreId = new mongoose.Types.ObjectId(req.query.store);
        orderFilter.store = selectedStoreId;
        categoryFilter.store = selectedStoreId;
        measurementFilter.store = selectedStoreId;
        staffFilter.store = selectedStoreId;
      }
    } else if (req.user.store) {
      selectedStoreId = new mongoose.Types.ObjectId(req.user.store);
      orderFilter.store = selectedStoreId;
      categoryFilter.store = selectedStoreId;
      measurementFilter.store = selectedStoreId;
      staffFilter.store = selectedStoreId;
    }

    const [
      orders,
      totalCustomers,
      activeCategories,
      totalMeasurements,
      totalStaff,
      stores,
    ] = await Promise.all([
      Order.find(orderFilter)
        .populate("customer", "first_name last_name phone_number")
        .populate("order_items.category", "category_name")
        .populate("order_items.tailor", "name")
        .populate("order_items.designer", "name")
        .populate("store", "name location")
        .sort({ createdAt: -1 }),
      Customer.countDocuments({ isActive: true }),
      Category.countDocuments(categoryFilter),
      Measurement.countDocuments(measurementFilter),
      User.countDocuments(staffFilter),
      isSuperAdmin(req.user.role)
        ? Store.find({ isActive: true }).select("name location")
        : req.user.store
        ? Store.find({ _id: req.user.store }).select("name location")
        : [],
    ]);

    // Aggregate KPIs & breakdowns
    let totalRevenue = 0;
    let totalPaid = 0;
    let totalBalance = 0;
    let totalPieces = 0;
    let stitchingCount = 0;
    let alterationCount = 0;

    const statusCounts = {
      Pending: 0,
      "In Progress": 0,
      Ready: 0,
      Delivered: 0,
      Cancelled: 0,
    };

    const paymentCounts = {
      Pending: 0,
      Partial: 0,
      Paid: 0,
    };

    const storeMap = {};
    for (const s of stores) {
      storeMap[String(s._id)] = {
        _id: s._id,
        name: s.name,
        location: s.location,
        orders: 0,
        revenue: 0,
        paid: 0,
        balance: 0,
        pieces: 0,
      };
    }

    const categoryStatsMap = {};
    const monthlyMap = {};

    for (const order of orders) {
      const amt = Number(order.total_amount) || 0;
      const paid = Number(order.paid_amount) || 0;
      const bal = Number(order.balance_amount) || 0;

      totalRevenue += amt;
      totalPaid += paid;
      totalBalance += bal;

      if (statusCounts[order.order_status] !== undefined) {
        statusCounts[order.order_status] += 1;
      }

      if (paymentCounts[order.payment_status] !== undefined) {
        paymentCounts[order.payment_status] += 1;
      }

      const sid = order.store?._id ? String(order.store._id) : null;
      if (sid && storeMap[sid]) {
        storeMap[sid].orders += 1;
        storeMap[sid].revenue += amt;
        storeMap[sid].paid += paid;
        storeMap[sid].balance += bal;
      }

      // Monthly bucket (YYYY-MM)
      const created = new Date(order.createdAt);
      if (!Number.isNaN(created.getTime())) {
        const key = created.toLocaleString("en-US", {
          month: "short",
        });
        monthlyMap[key] = (monthlyMap[key] || 0) + 1;
      }

      for (const item of order.order_items || []) {
        const qty = Number(item.quantity) || 1;
        totalPieces += qty;
        if (sid && storeMap[sid]) storeMap[sid].pieces += qty;

        if (item.service_type === "Alteration") {
          alterationCount += qty;
        } else {
          stitchingCount += qty;
        }

        const catName = item.category?.category_name || "Other";
        categoryStatsMap[catName] = (categoryStatsMap[catName] || 0) + qty;
      }
    }

    const topCategories = Object.entries(categoryStatsMap)
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 6);

    const recentOrders = orders.slice(0, 5).map((o) => ({
      _id: o._id,
      order_number: o.order_number,
      customer_name: o.customer
        ? `${o.customer.first_name || ""} ${o.customer.last_name || ""}`.trim()
        : "Customer",
      customer_phone: o.customer?.phone_number || "",
      store_name: o.store?.name || "",
      store_location: o.store?.location || "",
      items_count: o.order_items?.length || 0,
      pieces_count: (o.order_items || []).reduce(
        (sum, item) => sum + (Number(item.quantity) || 1),
        0
      ),
      service_mix: [
        ...new Set((o.order_items || []).map((i) => i.service_type || "Stitching")),
      ],
      total_amount: Number(o.total_amount) || 0,
      paid_amount: Number(o.paid_amount) || 0,
      balance_amount: Number(o.balance_amount) || 0,
      payment_status: o.payment_status,
      order_status: o.order_status,
      order_type: o.order_type || "Regular",
      trial_date: o.trial_date || null,
      createdAt: o.createdAt,
    }));

    // Active workshop items (sorted: Overdue -> Due Today -> Tomorrow -> Priority -> Due Date)
    const todayStart = getDayStart(new Date());
    const nextWeekEnd = new Date(todayStart.getTime() + 7 * 86400000);
    const trialsThisWeek = orders.filter((o) => {
      if (!o.trial_date) return false;
      if (o.order_status === "Delivered" || o.order_status === "Cancelled") {
        return false;
      }
      const td = getDayStart(o.trial_date);
      return td && td >= todayStart && td < nextWeekEnd;
    }).length;

    const historyTodayFilter = {
      to_status: { $in: ["Ready", "Delivered"] },
      createdAt: { $gte: todayStart },
    };
    if (selectedStoreId) historyTodayFilter.store = selectedStoreId;
    if (req.user.role === "Tailor") historyTodayFilter.changed_by = req.user._id;

    const completedTodayCount = await OrderStatusHistory.countDocuments(
      historyTodayFilter
    );

    const dueCounts = {
      overdue: 0,
      due_today: 0,
      in_progress: 0,
      completed_today: completedTodayCount,
      design_pending: 0,
    };

    const userIdStr = String(req.user._id || "");
    const userRole = req.user.role;

    const DUE_RANK = {
      overdue: 0,
      today: 1,
      tomorrow: 2,
      upcoming: 3,
      none: 4,
    };

    const allQueueItems = orders.flatMap((o) =>
      (o.order_items || []).map((item) => {
        const status = item.item_status || "Pending";
        const dueDate = item.expected_delivery || o.delivery_date || null;
        const dueBucket = classifyDueDate(dueDate, status);

        const tailorId = item.tailor?._id
          ? String(item.tailor._id)
          : item.tailor
          ? String(item.tailor)
          : null;

        const visibleToTailor =
          userRole !== "Tailor" || !tailorId || tailorId === userIdStr;

        if (visibleToTailor && status !== "Delivered") {
          if (dueBucket === "overdue") dueCounts.overdue += 1;
          if (dueBucket === "today") dueCounts.due_today += 1;
          if (status === "Design Pending") dueCounts.design_pending += 1;
          if (
            [
              "Design Approved",
              "Cutting",
              "Stitching",
              "Handwork",
              "Finishing",
              "Quality Check",
              "On Hold",
            ].includes(status)
          ) {
            dueCounts.in_progress += 1;
          }
        }

        return {
          id: `${o._id}-${item._id}`,
          order_id: o._id,
          item_id: item._id,
          order_number: o.order_number,
          customer_name: o.customer
            ? `${o.customer.first_name || ""} ${o.customer.last_name || ""}`.trim()
            : "Customer",
          category_name: item.category?.category_name || "Garment",
          service_type: item.service_type || "Stitching",
          target_group: item.target_group || "",
          quantity: item.quantity || 1,
          item_status: status,
          sub_status: item.sub_status || "",
          hold_reason: item.hold_reason || "",
          priority: item.priority || "Medium",
          tailor_id: tailorId,
          tailor_name: item.tailor?.name || "",
          designer_name: item.designer?.name || "",
          delivery_date: dueDate,
          due_bucket: dueBucket,
          visibleToTailor,
        };
      })
    );

    const workshopQueue = allQueueItems
      .filter((item) => {
        if (item.item_status === "Delivered") return false;
        if (userRole === "Tailor") {
          return (
            item.visibleToTailor && item.item_status !== "Design Pending"
          );
        }
        if (userRole === "Fashion_Designer") {
          return item.item_status === "Design Pending" || item.item_status === "Design Approved";
        }
        return true;
      })
      .sort((a, b) => {
        const dA = DUE_RANK[a.due_bucket] ?? 4;
        const dB = DUE_RANK[b.due_bucket] ?? 4;
        if (dA !== dB) return dA - dB;
        const pA = PRIORITY_RANK[a.priority] ?? 2;
        const pB = PRIORITY_RANK[b.priority] ?? 2;
        if (pA !== pB) return pA - pB;
        const tA = a.delivery_date ? new Date(a.delivery_date).getTime() : Infinity;
        const tB = b.delivery_date ? new Date(b.delivery_date).getTime() : Infinity;
        return tA - tB;
      })
      .slice(0, 12)
      .map(({ visibleToTailor, ...rest }) => rest);

    // Super_Admin ONLY: FAQ question counts
    let faqCounts;
    if (isSuperAdmin(req.user.role)) {
      const [faqTotal, faqOpen, faqAnswered] = await Promise.all([
        FaqQuestion.countDocuments({ isActive: true }),
        FaqQuestion.countDocuments({ isActive: true, status: "Open" }),
        FaqQuestion.countDocuments({ isActive: true, status: "Answered" }),
      ]);
      faqCounts = {
        total: faqTotal,
        open: faqOpen,
        answered: faqAnswered,
      };
    }

    res.status(200).json({
      success: true,
      role: req.user.role,
      selected_store: selectedStoreId ? String(selectedStoreId) : "all",
      stores,
      kpis: {
        total_orders: orders.length,
        total_revenue: totalRevenue,
        total_paid: totalPaid,
        total_balance: totalBalance,
        total_pieces: totalPieces,
        total_customers: totalCustomers,
        active_categories: activeCategories,
        total_measurements: totalMeasurements,
        total_staff: totalStaff,
        trials_this_week: trialsThisWeek,
      },
      due_counts: dueCounts,
      ...(faqCounts ? { faq_counts: faqCounts } : {}),
      service_split: {
        stitching: stitchingCount,
        alteration: alterationCount,
      },
      status_counts: statusCounts,
      payment_counts: paymentCounts,
      store_breakdown: Object.values(storeMap),
      top_categories: topCategories,
      monthly_orders: Object.entries(monthlyMap).map(([month, count]) => ({
        month,
        count,
      })),
      recent_orders: recentOrders,
      workshop_queue: workshopQueue,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

module.exports = {
  getDashboardSummary,
};
