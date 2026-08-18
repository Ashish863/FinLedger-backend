import { Router } from "express";
import userVerify from "../middleware/jwtVerification.js";
import { verifyAdmin } from "../middleware/verifyAdmin.js";
import { fundSystemTreasury, adminDepositToUser } from "../controller/admin.controller.js";

const adminRoute = Router();



// Admin-Only Financial Actions
adminRoute.route("/treasury/fund").post(userVerify,verifyAdmin,fundSystemTreasury); 
adminRoute.route("/deposit").post(userVerify,verifyAdmin, adminDepositToUser);      

export default adminRoute;