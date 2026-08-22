import express from "express"
import cors from "cors"
import cookieparser from "cookie-parser"
import helmet from "helmet";
import rateLimit from "express-rate-limit";

const app=express();

const allowedOrigins = [
  "http://localhost",
  "http://localhost:5173",
  "https://fin-ledger-frontend.vercel.app",
  process.env.CORS_ORIGIN,
].filter(Boolean);

app.use(
  cors({
    origin: function (origin, callback) {
      if (!origin) return callback(null, true);

      if (allowedOrigins.indexOf(origin) !== -1 || origin.endsWith(".vercel.app")) {
        return callback(null, true);
      }

      return callback(new Error("CORS policy violation"), false);
    },
    credentials: true,
  })
);
app.use(cookieparser());
app.use(express.json({ limit: "16kb"}));
app.use(express.urlencoded({extended:true,limit: "16kb"}))

app.use(helmet({
    crossOriginResourcePolicy: { policy: "cross-origin" },
  }));

// 2. Global Rate Limiter (Prevents DDoS)
const globalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // Limit each IP to 100 requests per window
  message: "Too many requests from this IP, please try again after 15 minutes",
});
app.use("/api", globalLimiter);

// 3. Sensitive Endpoint Rate Limiter (Login, Transfers, Deposits)
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10, // Max 10 attempts
  message: "Too many login/transaction attempts. Please try again later.",
});
app.use("/api/v1/users/login", authLimiter);
app.use("/api/v1/transactions/pay", authLimiter);

// import routes
import userRoute from "./router/UserRoute.router.js";
import accountRoute from "./router/AccountRoute.router.js";
import transactionRouter from "./router/TransactionRoute.router.js";
import adminRoute from "./router/adminRoute.router.js";
app.use("/api/v1/users", userRoute);
app.use("/api/v1/accounts", accountRoute);
app.use("/api/v1/transactions", transactionRouter);
app.use("/api/v1/admin", adminRoute);
export default app;