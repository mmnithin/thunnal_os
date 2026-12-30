/**
 * Single source of truth for item-level workflow stages,
 * order-level auto-rollup, and next-step transitions.
 */

const ORDER_ITEM_STATUSES = [
  "Pending",
  "Design Pending",
  "Design Approved",
  "Cutting",
  "Stitching",
  "Handwork",
  "Finishing",
  "Quality Check",
  "Ready",
  "Delivered",
  "On Hold",
];

const PRIORITIES = ["Low", "Medium", "High", "Urgent"];

const PRIORITY_RANK = {
  Urgent: 0,
  High: 1,
  Medium: 2,
  Low: 3,
};

const SUB_STATUS_PRESETS = [
  "Waiting for fabric",
  "Aari / Embroidery",
  "Piping / Hooks",
  "Trial Needed",
  "Button / Finish",
  "Customer Confirm",
];

/**
 * Computes order_status automatically from its order_items.
 * Never overwrites a manually Cancelled order.
 */
function computeOrderStatus(items, currentOrderStatus = "Pending") {
  if (currentOrderStatus === "Cancelled") return "Cancelled";
  if (!Array.isArray(items) || items.length === 0) return "Pending";

  const statuses = items.map((i) => i.item_status || "Pending");

  if (statuses.every((s) => s === "Delivered")) {
    return "Delivered";
  }

  if (statuses.every((s) => s === "Ready" || s === "Delivered")) {
    return "Ready";
  }

  const allWaiting = statuses.every(
    (s) => s === "Pending" || s === "Design Pending"
  );
  if (allWaiting) {
    return "Pending";
  }

  return "In Progress";
}

/**
 * Returns a UTC day key (YYYY-MM-DD) or null for date comparison.
 */
function getDayStart(date) {
  const d = new Date(date);
  if (Number.isNaN(d.getTime())) return null;
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
}

/**
 * Classifies a due date relative to today:
 * "overdue" | "today" | "tomorrow" | "upcoming" | "none"
 */
function classifyDueDate(dueDate, itemStatus) {
  if (!dueDate || itemStatus === "Ready" || itemStatus === "Delivered") {
    return "none";
  }
  const due = getDayStart(dueDate);
  if (!due) return "none";
  const today = getDayStart(new Date());
  const diffDays = Math.round((due.getTime() - today.getTime()) / 86400000);

  if (diffDays < 0) return "overdue";
  if (diffDays === 0) return "today";
  if (diffDays === 1) return "tomorrow";
  return "upcoming";
}

module.exports = {
  ORDER_ITEM_STATUSES,
  PRIORITIES,
  PRIORITY_RANK,
  SUB_STATUS_PRESETS,
  computeOrderStatus,
  getDayStart,
  classifyDueDate,
};
