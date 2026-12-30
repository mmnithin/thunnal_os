const express = require("express");
const cors = require("cors");
const dotenv = require("dotenv");
const connectDB = require("./config/db");
const passport = require("passport");

dotenv.config();
connectDB();

const app = express();

app.use(cors());
app.use(express.json({ limit: "25mb" }));

// Passport middleware
app.use(passport.initialize());
require("./config/passport")(passport);

app.get("/", (req, res) => {
    res.send("API running with Passport JWT");
});

const authRoutes = require("./routes/authRoutes");
const userRoutes = require("./routes/userRoutes");
const storeRoutes = require("./routes/storeRoutes");
const categoryRoutes = require("./routes/categoryRoutes");
const subCategoryRoutes = require("./routes/subCategoryRoutes");
const customerRoutes = require("./routes/customerRoutes");
const fabricRoutes = require("./routes/fabricRoutes");
const measurementRoutes = require(
  "./routes/measurementRoutes"
);
const styleTagRoutes = require("./routes/styleTagRoutes");
const orderRoutes = require("./routes/orderRoutes");
const dashboardRoutes = require("./routes/dashboardRoutes");
const faqRoutes = require("./routes/faqRoutes");


app.use("/api/auth", authRoutes);
app.use(
    "/api/users",
    passport.authenticate("jwt", { session: false }),
    userRoutes
);
app.use("/api/stores", storeRoutes);
app.use("/uploads", express.static("uploads"));
app.use("/api/categories", categoryRoutes);
app.use("/api/subcategories", subCategoryRoutes);
app.use("/api/customers",customerRoutes);
app.use("/api/fabrics",fabricRoutes);
app.use(
  "/api/measurements",
  measurementRoutes
);
app.use("/api/style-tags", styleTagRoutes);
app.use("/api/orders", orderRoutes);
app.use("/api/dashboard", dashboardRoutes);
app.use("/api/faq-questions", faqRoutes);


const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});