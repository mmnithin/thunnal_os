const fs = require("fs");
const path = require("path");
const mongoose = require("mongoose");
const Order = require("../models/Order");
const OrderStatusHistory = require("../models/OrderStatusHistory");
const Category = require("../models/Category");
const Store = require("../models/Store");
const Payment = require("../models/Payment");
const StitchingJob = require("../models/StitchingJob");
const Measurement = require("../models/Measurement");
const {
  ORDER_ITEM_STATUSES,
  PRIORITIES,
  computeOrderStatus,
  getDayStart,
} = require("../utils/orderWorkflow");

const ORDER_TYPES = ["Regular", "Bridal", "Uniform"];

const round2 = (n) => Math.round((Number(n) + Number.EPSILON) * 100) / 100;

const CM_PER_INCH = 2.54;
const DESIGNS_DIR = path.join(__dirname, "..", "uploads", "designs");

const ensureDesignsDir = () => {
  if (!fs.existsSync(DESIGNS_DIR)) {
    fs.mkdirSync(DESIGNS_DIR, { recursive: true });
  }
};

/**
 * Saves a base64 image data URL (png/jpeg/webp) into /uploads/designs/
 * and returns its public URL path. Returns null if input is not a valid data URL.
 */
const saveDataUrlToFile = (dataUrl, prefix) => {
  if (!dataUrl || typeof dataUrl !== "string") return null;
  const match = dataUrl.match(
    /^data:image\/(png|jpeg|jpg|webp);base64,(.+)$/i
  );
  if (!match) return null;

  ensureDesignsDir();
  const ext = match[1].toLowerCase() === "jpeg" ? "jpg" : match[1].toLowerCase();
  const fileName = `${prefix}-${Date.now()}-${Math.random()
    .toString(36)
    .slice(2, 7)}.${ext}`;
  const filePath = path.join(DESIGNS_DIR, fileName);

  const buffer = Buffer.from(match[2], "base64");
  fs.writeFileSync(filePath, buffer);
  return `/uploads/designs/${fileName}`;
};

/**
 * Convert raw entered measurement map to canonical inches (4 decimal precision).
 */
const toCanonicalInches = (rawMap, enteredUnit) => {
  const result = {};
  if (!rawMap || typeof rawMap !== "object") return result;

  for (const [key, val] of Object.entries(rawMap)) {
    const str = String(val ?? "").trim();
    if (!str) continue;
    const num = Number(str);
    if (Number.isNaN(num)) {
      result[key] = str;
    } else if (enteredUnit === "cm") {
      result[key] = Math.round((num / CM_PER_INCH) * 10000) / 10000;
    } else {
      result[key] = Math.round(num * 10000) / 10000;
    }
  }
  return result;
};

// CREATE ORDER
const createOrder = async (req, res) => {
  try {
    const {
      customer,
      order_items,
      payments,
      total_amount: clientTotalAmount,
      paid_amount: clientPaidAmount,
      order_type: rawOrderType,
      delivery_date,
      trial_date,
      notes,
    } = req.body;

    if (!req.user?.store) {
      return res.status(403).json({
        success: false,
        message: "Only store-assigned users can place orders",
      });
    }

    if (!customer) {
      return res.status(400).json({
        success: false,
        message: "Customer is required",
      });
    }

    if (!mongoose.Types.ObjectId.isValid(customer)) {
      return res.status(400).json({
        success: false,
        message: "Invalid customer ID",
      });
    }

    if (!Array.isArray(order_items) || order_items.length === 0) {
      return res.status(400).json({
        success: false,
        message: "At least one order item is required",
      });
    }

    for (let i = 0; i < order_items.length; i++) {
      const raw = order_items[i];
      if (!raw?.category || !mongoose.Types.ObjectId.isValid(raw.category)) {
        return res.status(400).json({
          success: false,
          message: `Invalid or missing category ID for item #${i + 1}`,
        });
      }
      if (raw.subcategory && !mongoose.Types.ObjectId.isValid(raw.subcategory)) {
        return res.status(400).json({
          success: false,
          message: `Invalid subcategory ID for item #${i + 1}`,
        });
      }
    }

    const uniqueCatIds = [...new Set(order_items.map((item) => String(item.category)))];
    const [categoryDocs, storeDoc] = await Promise.all([
      Category.find({
        _id: { $in: uniqueCatIds },
      }).select("category_name estimated_price alteration_estimated_price"),
      Store.findById(req.user.store).select("settings.enable_fashion_designer"),
    ]);
    const categoryPriceMap = new Map(
      categoryDocs.map((c) => [String(c._id), c])
    );
    const enableDesigner = Boolean(
      storeDoc?.settings?.enable_fashion_designer
    );

    const orderNumber = "ORD-" + Date.now();
    const preparedItems = [];

    for (let i = 0; i < order_items.length; i++) {
      const raw = order_items[i];
      const enteredUnit = raw.entered_unit === "cm" ? "cm" : "in";
      const canonicalValues = toCanonicalInches(raw.measurements, enteredUnit);
      const hasMeasurements = Object.keys(canonicalValues).length > 0;
      const serviceType =
        raw.service_type === "Alteration" ? "Alteration" : "Stitching";

      // Save reusable Measurement profile for Stitching items with entered measurements
      let measurementId = raw.measurement || null;
      const profileName = String(
        raw.profile_name || raw.wearer?.profileName || ""
      ).trim();
      const wearerRelation = String(
        raw.wearer_relation || raw.wearer?.relation || "Self"
      ).trim();

      if (
        !measurementId &&
        serviceType === "Stitching" &&
        hasMeasurements &&
        raw.subcategory &&
        profileName
      ) {
        const savedProfile = await Measurement.create({
          customer,
          category: raw.category,
          subcategory: raw.subcategory,
          profile_name: profileName,
          wearer_relation: wearerRelation || "Self",
          target_group: raw.target_group || null,
          measurements: canonicalValues,
          entered_unit: enteredUnit,
          notes: raw.design_reference?.notes || raw.notes || "",
          isDefault: false,
          isActive: true,
          createdBy: req.user._id,
          store: req.user.store,
        });
        measurementId = savedProfile._id;
      }

      // Persist sketch drawings & reference photos to /uploads/designs/
      const designRefInput = raw.design_reference || {};
      const itemPrefix = `${orderNumber}-item${i + 1}`;

      const frontSketchUrl =
        saveDataUrlToFile(designRefInput.frontDrawing, `${itemPrefix}-front`) ||
        designRefInput.front_sketch_url ||
        null;

      const backSketchUrl =
        saveDataUrlToFile(designRefInput.backDrawing, `${itemPrefix}-back`) ||
        designRefInput.back_sketch_url ||
        null;

      const photoUrls = [];
      if (Array.isArray(designRefInput.referencePhotos)) {
        designRefInput.referencePhotos.forEach((photo, idx) => {
          const url = saveDataUrlToFile(
            photo?.dataUrl || photo,
            `${itemPrefix}-ref${idx + 1}`
          );
          if (url) photoUrls.push(url);
        });
      }

      const quantity = Math.max(1, Number(raw.quantity) || 1);
      const catDoc = categoryPriceMap.get(String(raw.category));
      const defaultUnitPrice =
        serviceType === "Alteration"
          ? Number(catDoc?.alteration_estimated_price) || 0
          : Number(catDoc?.estimated_price) || 0;

      const hasExplicitTotal =
        raw.total_price !== undefined &&
        raw.total_price !== null &&
        raw.total_price !== "" &&
        Number.isFinite(Number(raw.total_price)) &&
        Number(raw.total_price) >= 0;

      const hasExplicitUnit =
        raw.unit_price !== undefined &&
        raw.unit_price !== null &&
        raw.unit_price !== "" &&
        Number.isFinite(Number(raw.unit_price)) &&
        Number(raw.unit_price) >= 0;

      const totalPrice = hasExplicitTotal
        ? round2(raw.total_price)
        : hasExplicitUnit
        ? round2(Number(raw.unit_price) * quantity)
        : round2(defaultUnitPrice * quantity);

      const unitPrice = hasExplicitUnit
        ? round2(raw.unit_price)
        : round2(totalPrice / quantity);

      const initialStatus =
        enableDesigner && serviceType === "Stitching"
          ? "Design Pending"
          : "Pending";
      const validPriority = PRIORITIES.includes(raw.priority)
        ? raw.priority
        : "Medium";

      preparedItems.push({
        category: raw.category,
        subcategory: raw.subcategory || undefined,
        fabric: raw.fabric || undefined,
        measurement: measurementId || undefined,
        measurement_snapshot: {
          profile_name: profileName || undefined,
          wearer_relation: wearerRelation || "Self",
          entered_unit: enteredUnit,
          values: canonicalValues,
        },
        tailor: raw.tailor || null,
        designer: raw.designer || null,
        priority: validPriority,
        quantity,
        unit_price: unitPrice,
        total_price: totalPrice,
        expected_delivery: raw.expected_delivery || delivery_date || undefined,
        notes: raw.notes || "",
        service_type: serviceType,
        target_group: raw.target_group || null,
        alteration_details:
          serviceType === "Alteration" && raw.alteration_details
            ? {
                types: Array.isArray(raw.alteration_details.types)
                  ? raw.alteration_details.types
                  : [],
                adjustment: raw.alteration_details.adjustment || "",
                notes: raw.alteration_details.notes || "",
              }
            : undefined,
        custom_parameters: Array.isArray(raw.custom_parameters)
          ? raw.custom_parameters
          : [],
        design_reference: {
          template_key: designRefInput.template_key || null,
          front_sketch_url: frontSketchUrl,
          back_sketch_url: backSketchUrl,
          style_tags: Array.isArray(designRefInput.styleTags)
            ? designRefInput.styleTags
            : Array.isArray(designRefInput.style_tags)
            ? designRefInput.style_tags
            : [],
          notes: designRefInput.notes || "",
          reference_photos: photoUrls,
          field_pins: Array.isArray(designRefInput.fieldPins)
            ? designRefInput.fieldPins
            : [],
        },
        item_status: initialStatus,
        sub_status: "",
        hold_reason: "",
      });
    }

    // CALCULATE TOTAL (prefer explicit edited total_amount if valid non-negative)
    const itemsSum = round2(
      preparedItems.reduce((sum, item) => sum + item.total_price, 0)
    );
    const hasClientTotal =
      clientTotalAmount !== undefined &&
      clientTotalAmount !== null &&
      clientTotalAmount !== "" &&
      Number.isFinite(Number(clientTotalAmount)) &&
      Number(clientTotalAmount) >= 0;

    const total_amount = hasClientTotal ? round2(clientTotalAmount) : itemsSum;

    // CALCULATE PAID
    let paid_amount = 0;
    if (Array.isArray(payments) && payments.length > 0) {
      payments.forEach((payment) => {
        paid_amount += Number(payment.amount_paid) || 0;
      });
    } else if (
      clientPaidAmount !== undefined &&
      clientPaidAmount !== null &&
      clientPaidAmount !== "" &&
      Number.isFinite(Number(clientPaidAmount)) &&
      Number(clientPaidAmount) >= 0
    ) {
      paid_amount = Number(clientPaidAmount);
    }
    paid_amount = round2(paid_amount);

    const balance_amount = Math.max(0, round2(total_amount - paid_amount));

    // PAYMENT STATUS
    let payment_status = "Pending";
    if (total_amount > 0 && paid_amount > 0 && balance_amount > 0) {
      payment_status = "Partial";
    } else if (total_amount > 0 && balance_amount <= 0) {
      payment_status = "Paid";
    }

    // CREATE ORDER
    const validOrderType = ORDER_TYPES.includes(rawOrderType)
      ? rawOrderType
      : "Regular";

    const order = await Order.create({
      order_number: orderNumber,
      customer,
      order_items: preparedItems,
      order_type: validOrderType,
      total_amount,
      paid_amount,
      balance_amount,
      payment_status,
      delivery_date: delivery_date || undefined,
      trial_date: trial_date || undefined,
      notes: notes || "",
      createdBy: req.user._id,
      store: req.user.store,
    });

    // CREATE PAYMENTS
    if (Array.isArray(payments) && payments.length > 0) {
      for (const payment of payments) {
        await Payment.create({
          order: order._id,
          customer,
          payment_method: payment.payment_method,
          payment_type: payment.payment_type,
          transaction_reference: payment.transaction_reference,
          amount_paid: payment.amount_paid,
          notes: payment.notes,
          received_by: req.user._id,
          createdBy: req.user._id,
          store: req.user.store,
        });
      }
    }

    // CREATE INITIAL ORDER STATUS HISTORY ENTRIES (separate scalable collection)
    if (order.order_items.length > 0) {
      const historyDocs = order.order_items.map((item) => {
        const catDoc = categoryPriceMap.get(String(item.category));
        return {
          order: order._id,
          order_number: order.order_number,
          order_item_id: item._id,
          category_name: catDoc?.category_name || "",
          service_type: item.service_type || "Stitching",
          store: order.store,
          from_status: null,
          to_status: item.item_status || "Pending",
          sub_status: "",
          note:
            item.item_status === "Design Pending"
              ? "Order created — routed to Fashion Designer"
              : "Order created — ready for tailoring queue",
          changed_by: req.user._id,
          role: req.user.role,
        };
      });
      await OrderStatusHistory.insertMany(historyDocs);
    }

    // CREATE STITCHING JOBS
    for (const item of order.order_items) {
      if (item.tailor) {
        await StitchingJob.create({
          order: order._id,
          order_item_id: item._id,
          tailor: item.tailor,
          assigned_by: req.user._id,
          expected_delivery: item.expected_delivery,
          notes: item.notes,
          createdBy: req.user._id,
          store: req.user.store,
        });
      }
    }

    const finalOrder = await Order.findById(order._id)
      .populate("customer", "first_name last_name phone_number")
      .populate("order_items.category", "category_name")
      .populate("order_items.subcategory", "subcategory_name")
      .populate("store", "name location");

    res.status(201).json({
      success: true,
      message: "Order created successfully",
      order: finalOrder,
    });
  } catch (error) {
    const isClientError =
      error.name === "ValidationError" || error.name === "CastError";
    res.status(isClientError ? 400 : 500).json({
      success: false,
      message: error.message,
    });
  }
};

// GET ORDERS (paginated + filterable; store-scoped for normal roles, global for Super_Admin)
const getOrders = async (req, res) => {
  try {
    const {
      page = 1,
      limit = 10,
      search = "",
      status = "",
      payment_status = "",
      order_type = "",
      trial_filter = "",
      store = "",
    } = req.query;

    const pageNumber = Math.max(1, parseInt(page, 10) || 1);
    const pageSize = Math.min(100, Math.max(1, parseInt(limit, 10) || 10));
    const skip = (pageNumber - 1) * pageSize;

    const filter = { isActive: true };
    if (req.user.role !== "Super_Admin") {
      filter.store = req.user.store;
    } else if (store && store !== "all") {
      if (!mongoose.Types.ObjectId.isValid(store)) {
        return res.status(400).json({
          success: false,
          message: "Invalid store ID",
        });
      }
      filter.store = new mongoose.Types.ObjectId(store);
    }

    if (status && status !== "all") {
      filter.order_status = status;
    }

    if (payment_status && payment_status !== "all") {
      filter.payment_status = payment_status;
    }

    if (order_type && order_type !== "all" && ORDER_TYPES.includes(order_type)) {
      filter.order_type = order_type;
    }

    if (trial_filter === "this_week") {
      const today = getDayStart(new Date());
      const nextWeek = new Date(today.getTime() + 7 * 86400000);
      filter.trial_date = { $gte: today, $lt: nextWeek };
      if (!status || status === "all") {
        filter.order_status = { $nin: ["Delivered", "Cancelled"] };
      } else if (status === "Delivered" || status === "Cancelled") {
        filter.order_status = { $in: [] };
      }
    }

    if (search.trim()) {
      const escaped = search.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      const regex = new RegExp(escaped, "i");
      const Customer = require("../models/Customer");
      const matchingCustomers = await Customer.find({
        $or: [
          { first_name: regex },
          { last_name: regex },
          { phone_number: regex },
        ],
      }).select("_id");

      filter.$or = [
        { order_number: regex },
        { customer: { $in: matchingCustomers.map((c) => c._id) } },
      ];
    }

    const [orders, total] = await Promise.all([
      Order.find(filter)
        .populate("customer", "first_name last_name phone_number")
        .populate("order_items.category", "category_name")
        .populate("order_items.subcategory", "subcategory_name")
        .populate("store", "name location")
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(pageSize),
      Order.countDocuments(filter),
    ]);

    const totalPages = Math.max(1, Math.ceil(total / pageSize));

    const safeOrders = orders.map((o) =>
      stripPricingIfNeeded(o, req.user.role)
    );

    res.status(200).json({
      success: true,
      page: pageNumber,
      limit: pageSize,
      total,
      totalPages,
      hasMore: skip + orders.length < total,
      count: safeOrders.length,
      data: safeOrders,
    });
  } catch (error) {
    const isClientError =
      error.name === "ValidationError" || error.name === "CastError";
    res.status(isClientError ? 400 : 500).json({
      success: false,
      message: error.message,
    });
  }
};

// Helper to populate a single order for detail responses
const populateOrderDetail = (query) =>
  query
    .populate("customer", "first_name last_name phone_number email")
    .populate("store", "name location settings")
    .populate("createdBy", "name role")
    .populate("order_items.category", "category_name sketch_template_key")
    .populate("order_items.subcategory", "subcategory_name")
    .populate("order_items.tailor", "name email role")
    .populate("order_items.designer", "name email role");

// Helper to fetch OrderStatusHistory records and attach per item
const attachHistoryToOrder = async (orderDoc) => {
  if (!orderDoc) return null;
  const plain =
    typeof orderDoc.toObject === "function"
      ? orderDoc.toObject({ flattenMaps: true })
      : orderDoc;

  const historyRows = await OrderStatusHistory.find({ order: plain._id })
    .populate("changed_by", "name role")
    .sort({ createdAt: 1 })
    .lean();

  const grouped = new Map();
  for (const row of historyRows) {
    const key = String(row.order_item_id);
    if (!grouped.has(key)) grouped.set(key, []);
    grouped.get(key).push({
      _id: row._id,
      from_status: row.from_status,
      status: row.to_status,
      sub_status: row.sub_status || "",
      note: row.note || "",
      changed_by: row.changed_by || null,
      role: row.role || "",
      changed_at: row.createdAt,
    });
  }

  plain.order_items = (plain.order_items || []).map((item) => ({
    ...item,
    status_history: grouped.get(String(item._id)) || [],
  }));

  return plain;
};

// Helper: hide financial fields from workshop roles (Tailor, Fashion_Designer)
const canRoleViewPricing = (role) =>
  role === "Super_Admin" || role === "Admin" || role === "Boutique_Staff";

const stripPricingIfNeeded = (orderObj, role) => {
  if (!orderObj || canRoleViewPricing(role)) return orderObj;
  const plain =
    typeof orderObj.toObject === "function"
      ? orderObj.toObject({ flattenMaps: true })
      : { ...orderObj };
  delete plain.total_amount;
  delete plain.paid_amount;
  delete plain.balance_amount;
  delete plain.payment_status;
  plain.order_items = (plain.order_items || []).map((item) => {
    const copy = { ...item };
    delete copy.unit_price;
    delete copy.total_price;
    return copy;
  });
  return plain;
};

// GET FULL ORDER STATUS HISTORY (Admin: own store, Super_Admin: all or ?store=)
const getOrderStatusHistory = async (req, res) => {
  try {
    const {
      page = 1,
      limit = 20,
      search = "",
      status = "",
      service_type = "",
      store = "",
      order_id = "",
    } = req.query;

    const pageNumber = Math.max(1, parseInt(page, 10) || 1);
    const pageSize = Math.min(100, Math.max(1, parseInt(limit, 10) || 20));
    const skip = (pageNumber - 1) * pageSize;

    const filter = {};
    if (req.user.role !== "Super_Admin") {
      filter.store = req.user.store;
    } else if (store && store !== "all") {
      if (!mongoose.Types.ObjectId.isValid(store)) {
        return res.status(400).json({
          success: false,
          message: "Invalid store ID",
        });
      }
      filter.store = new mongoose.Types.ObjectId(store);
    }

    if (order_id) {
      if (!mongoose.Types.ObjectId.isValid(order_id)) {
        return res.status(400).json({
          success: false,
          message: "Invalid order ID",
        });
      }
      filter.order = new mongoose.Types.ObjectId(order_id);
    }

    if (status && status !== "all") {
      filter.to_status = status;
    }

    if (service_type && service_type !== "all") {
      filter.service_type = service_type;
    }

    if (search.trim()) {
      const escaped = search.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      const regex = new RegExp(escaped, "i");
      filter.$or = [
        { order_number: regex },
        { category_name: regex },
        { sub_status: regex },
        { note: regex },
      ];
    }

    const [rows, total] = await Promise.all([
      OrderStatusHistory.find(filter)
        .populate("changed_by", "name role email")
        .populate("store", "name location")
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(pageSize)
        .lean(),
      OrderStatusHistory.countDocuments(filter),
    ]);

    res.status(200).json({
      success: true,
      page: pageNumber,
      limit: pageSize,
      total,
      totalPages: Math.max(1, Math.ceil(total / pageSize)),
      hasMore: skip + rows.length < total,
      data: rows,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// GET SINGLE ORDER BY ID
const getOrderById = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid order ID",
      });
    }

    const orderDoc = await populateOrderDetail(
      Order.findOne({ _id: id, isActive: true })
    );

    if (!orderDoc) {
      return res.status(404).json({
        success: false,
        message: "Order not found",
      });
    }

    if (
      req.user.role !== "Super_Admin" &&
      String(orderDoc.store?._id || orderDoc.store) !== String(req.user.store)
    ) {
      return res.status(403).json({
        success: false,
        message: "Access denied for this store's order",
      });
    }

    const order = stripPricingIfNeeded(
      await attachHistoryToOrder(orderDoc),
      req.user.role
    );

    res.status(200).json({
      success: true,
      order,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// ASSIGN TAILOR / DESIGNER / PRIORITY / DUE DATE TO AN ORDER ITEM
const assignOrderItem = async (req, res) => {
  try {
    const { orderId, itemId } = req.params;
    if (
      !mongoose.Types.ObjectId.isValid(orderId) ||
      !mongoose.Types.ObjectId.isValid(itemId)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid order or item ID",
      });
    }

    const order = await Order.findOne({ _id: orderId, isActive: true });
    if (!order) {
      return res.status(404).json({ success: false, message: "Order not found" });
    }

    if (String(order.store) !== String(req.user.store)) {
      return res.status(403).json({
        success: false,
        message: "Access denied for this store's order",
      });
    }

    const item = order.order_items.id(itemId);
    if (!item) {
      return res.status(404).json({
        success: false,
        message: "Order item not found",
      });
    }

    const { tailor, designer, priority, expected_delivery } = req.body;

    if (tailor !== undefined) {
      if (tailor && !mongoose.Types.ObjectId.isValid(tailor)) {
        return res.status(400).json({ success: false, message: "Invalid tailor ID" });
      }
      item.tailor = tailor || null;
    }

    if (designer !== undefined) {
      if (designer && !mongoose.Types.ObjectId.isValid(designer)) {
        return res.status(400).json({ success: false, message: "Invalid designer ID" });
      }
      item.designer = designer || null;
    }

    if (priority !== undefined) {
      if (!PRIORITIES.includes(priority)) {
        return res.status(400).json({
          success: false,
          message: `Invalid priority. Allowed: ${PRIORITIES.join(", ")}`,
        });
      }
      item.priority = priority;
    }

    if (expected_delivery !== undefined) {
      item.expected_delivery = expected_delivery ? new Date(expected_delivery) : null;
    }

    // Keep StitchingJob synced when a tailor is assigned
    if (item.tailor) {
      await StitchingJob.findOneAndUpdate(
        { order: order._id, order_item_id: item._id },
        {
          $set: {
            tailor: item.tailor,
            priority: item.priority,
            expected_delivery: item.expected_delivery || order.delivery_date,
            job_status: item.item_status,
            sub_status: item.sub_status || "",
            hold_reason: item.hold_reason || "",
          },
          $setOnInsert: {
            order: order._id,
            order_item_id: item._id,
            assigned_by: req.user._id,
            createdBy: req.user._id,
            store: order.store,
          },
        },
        { upsert: true, new: true }
      );
    }

    await order.save();
    const updatedDoc = await populateOrderDetail(Order.findById(order._id));
    const updatedOrder = await attachHistoryToOrder(updatedDoc);

    res.status(200).json({
      success: true,
      message: "Item assignment updated",
      order: updatedOrder,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// UPDATE ORDER ITEM WORKFLOW STAGE + SUB-STATUS + HISTORY + AUTO-ROLLUP
const updateOrderItemStatus = async (req, res) => {
  try {
    const { orderId, itemId } = req.params;
    const {
      status,
      sub_status = "",
      note = "",
      hold_reason = "",
    } = req.body;

    if (
      !mongoose.Types.ObjectId.isValid(orderId) ||
      !mongoose.Types.ObjectId.isValid(itemId)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid order or item ID",
      });
    }

    if (!ORDER_ITEM_STATUSES.includes(status)) {
      return res.status(400).json({
        success: false,
        message: `Invalid status. Allowed: ${ORDER_ITEM_STATUSES.join(", ")}`,
      });
    }

    const order = await Order.findOne({ _id: orderId, isActive: true });
    if (!order) {
      return res.status(404).json({ success: false, message: "Order not found" });
    }

    if (String(order.store) !== String(req.user.store)) {
      return res.status(403).json({
        success: false,
        message: "Access denied for this store's order",
      });
    }

    const item = order.order_items.id(itemId);
    if (!item) {
      return res.status(404).json({
        success: false,
        message: "Order item not found",
      });
    }

    // Auto-claim unassigned item when a Tailor or Fashion Designer acts on it
    if (req.user.role === "Tailor" && !item.tailor) {
      item.tailor = req.user._id;
    }
    if (req.user.role === "Fashion_Designer" && !item.designer) {
      item.designer = req.user._id;
    }

    const previousStatus = item.item_status || "Pending";
    item.item_status = status;
    item.sub_status = typeof sub_status === "string" ? sub_status.trim() : "";
    item.hold_reason =
      status === "On Hold"
        ? String(hold_reason || note || "").trim()
        : "";

    // Auto-rollup Order.order_status from all items
    order.order_status = computeOrderStatus(
      order.order_items,
      order.order_status
    );

    await order.save();

    // Record immutable audit entry in OrderStatusHistory collection
    const catDoc = await Category.findById(item.category).select("category_name");
    await OrderStatusHistory.create({
      order: order._id,
      order_number: order.order_number,
      order_item_id: item._id,
      category_name: catDoc?.category_name || "",
      service_type: item.service_type || "Stitching",
      store: order.store,
      from_status: previousStatus,
      to_status: status,
      sub_status: item.sub_status,
      note: String(note || hold_reason || "").trim(),
      changed_by: req.user._id,
      role: req.user.role,
    });

    // Sync StitchingJob if present (or if Tailor claimed it)
    if (item.tailor) {
      const jobUpdate = {
        tailor: item.tailor,
        job_status: status,
        sub_status: item.sub_status,
        hold_reason: item.hold_reason,
      };
      if (status === "Ready" || status === "Delivered") {
        jobUpdate.completed_at = new Date();
      }
      await StitchingJob.findOneAndUpdate(
        { order: order._id, order_item_id: item._id },
        {
          $set: jobUpdate,
          $setOnInsert: {
            order: order._id,
            order_item_id: item._id,
            priority: item.priority || "Medium",
            expected_delivery: item.expected_delivery || order.delivery_date,
            assigned_by: req.user._id,
            createdBy: req.user._id,
            store: order.store,
          },
        },
        { upsert: true }
      );
    }

    const updatedDoc = await populateOrderDetail(Order.findById(order._id));
    const updatedOrder = stripPricingIfNeeded(
      await attachHistoryToOrder(updatedDoc),
      req.user.role
    );

    res.status(200).json({
      success: true,
      message: `Item moved to ${status}`,
      order: updatedOrder,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// UPDATE ORDER META (order_type, trial_date, delivery_date) — Admin / Boutique_Staff
const updateOrderMeta = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, message: "Invalid order ID" });
    }

    const order = await Order.findOne({ _id: id, isActive: true });
    if (!order) {
      return res.status(404).json({ success: false, message: "Order not found" });
    }

    if (String(order.store) !== String(req.user.store)) {
      return res.status(403).json({
        success: false,
        message: "Access denied for this store's order",
      });
    }

    const { order_type, trial_date, delivery_date } = req.body;
    if (order_type !== undefined) {
      if (!ORDER_TYPES.includes(order_type)) {
        return res.status(400).json({
          success: false,
          message: `Invalid order_type. Allowed: ${ORDER_TYPES.join(", ")}`,
        });
      }
      order.order_type = order_type;
    }
    if (trial_date !== undefined) {
      order.trial_date = trial_date ? new Date(trial_date) : null;
    }
    if (delivery_date !== undefined) {
      order.delivery_date = delivery_date ? new Date(delivery_date) : null;
    }

    await order.save();
    const updatedDoc = await populateOrderDetail(Order.findById(order._id));
    const updatedOrder = stripPricingIfNeeded(
      await attachHistoryToOrder(updatedDoc),
      req.user.role
    );

    res.status(200).json({
      success: true,
      message: "Order details updated",
      order: updatedOrder,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

module.exports = {
  createOrder,
  getOrders,
  getOrderStatusHistory,
  getOrderById,
  updateOrderMeta,
  assignOrderItem,
  updateOrderItemStatus,
};
