const mongoose = require("mongoose");
const FaqQuestion = require("../models/FaqQuestion");

const ALLOWED_CATEGORIES = [
  "Orders",
  "Measurements",
  "Workflow",
  "Settings",
  "Billing",
  "General",
];

const ALLOWED_STATUSES = ["Open", "Answered", "Closed"];

// Submit a new question (any authenticated role)
const createFaqQuestion = async (req, res) => {
  try {
    const subject = String(req.body.subject || "").trim();
    const question = String(req.body.question || "").trim();
    const category = ALLOWED_CATEGORIES.includes(req.body.category)
      ? req.body.category
      : "General";

    if (!subject || !question) {
      return res.status(400).json({
        success: false,
        message: "Subject and question are required",
      });
    }

    const doc = await FaqQuestion.create({
      subject,
      question,
      category,
      status: "Open",
      asked_by: req.user._id,
      asked_by_name: req.user.name || req.user.email || "User",
      asked_by_role: req.user.role || "",
      store: req.user.store || null,
    });

    res.status(201).json({
      success: true,
      message: "Question submitted successfully",
      data: doc,
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: error.message,
    });
  }
};

// Get logged-in user's own submitted questions (any authenticated role)
const getMyFaqQuestions = async (req, res) => {
  try {
    const rows = await FaqQuestion.find({
      isActive: true,
      asked_by: req.user._id,
    })
      .populate("answered_by", "name role")
      .sort({ createdAt: -1 })
      .lean();

    res.status(200).json({
      success: true,
      data: rows,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// Get ALL submitted questions (Super_Admin ONLY)
const getAllFaqQuestions = async (req, res) => {
  try {
    const {
      page = 1,
      limit = 20,
      search = "",
      status = "",
      category = "",
    } = req.query;

    const pageNumber = Math.max(1, parseInt(page, 10) || 1);
    const pageSize = Math.min(100, Math.max(1, parseInt(limit, 10) || 20));
    const skip = (pageNumber - 1) * pageSize;

    const filter = { isActive: true };

    if (status && status !== "all") {
      filter.status = status;
    }

    if (category && category !== "all") {
      filter.category = category;
    }

    if (search.trim()) {
      const escaped = search.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      const regex = new RegExp(escaped, "i");
      filter.$or = [
        { subject: regex },
        { question: regex },
        { answer: regex },
        { asked_by_name: regex },
      ];
    }

    const [rows, total, openCount, answeredCount] = await Promise.all([
      FaqQuestion.find(filter)
        .populate("store", "name location")
        .populate("asked_by", "name email role")
        .populate("answered_by", "name role")
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(pageSize)
        .lean(),
      FaqQuestion.countDocuments(filter),
      FaqQuestion.countDocuments({ isActive: true, status: "Open" }),
      FaqQuestion.countDocuments({ isActive: true, status: "Answered" }),
    ]);

    res.status(200).json({
      success: true,
      page: pageNumber,
      limit: pageSize,
      total,
      totalPages: Math.max(1, Math.ceil(total / pageSize)),
      hasMore: skip + rows.length < total,
      counts: {
        open: openCount,
        answered: answeredCount,
      },
      data: rows,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// Answer / update status of a question (Super_Admin ONLY)
const updateFaqQuestion = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid question ID",
      });
    }

    const { answer, status } = req.body;
    const updates = {};

    if (answer !== undefined) {
      updates.answer = String(answer).trim();
      if (updates.answer) {
        updates.answered_by = req.user._id;
        updates.answered_at = new Date();
      }
    }

    if (status !== undefined) {
      if (!ALLOWED_STATUSES.includes(status)) {
        return res.status(400).json({
          success: false,
          message: `Invalid status. Allowed: ${ALLOWED_STATUSES.join(", ")}`,
        });
      }
      updates.status = status;
    } else if (updates.answer) {
      updates.status = "Answered";
    }

    const updated = await FaqQuestion.findOneAndUpdate(
      { _id: id, isActive: true },
      { $set: updates },
      { returnDocument: "after" }
    )
      .populate("store", "name location")
      .populate("asked_by", "name email role")
      .populate("answered_by", "name role");

    if (!updated) {
      return res.status(404).json({
        success: false,
        message: "Question not found",
      });
    }

    res.status(200).json({
      success: true,
      message: "Question updated",
      data: updated,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

module.exports = {
  createFaqQuestion,
  getMyFaqQuestions,
  getAllFaqQuestions,
  updateFaqQuestion,
};
