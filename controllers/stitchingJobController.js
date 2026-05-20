const StitchingJob = require(
  "../models/StitchingJob"
);

// CREATE JOB
const createStitchingJob =
  async (req, res) => {
    try {
      const job =
        await StitchingJob.create({
          ...req.body,
          createdBy: req.user._id,
          assigned_by: req.user._id,
          store: req.user.store,
        });

      res.status(201).json(job);
    } catch (error) {
      res.status(500).json({
        message: error.message,
      });
    }
  };

// GET ALL JOBS
const getStitchingJobs =
  async (req, res) => {
    try {
      const jobs =
        await StitchingJob.find({
          isActive: true,
        })
          .populate(
            "tailor",
            "name email"
          )
          .populate(
            "order",
            "order_number"
          )
          .sort({
            createdAt: -1,
          });

      res.json(jobs);
    } catch (error) {
      res.status(500).json({
        message: error.message,
      });
    }
  };

module.exports = {
  createStitchingJob,
  getStitchingJobs,
};