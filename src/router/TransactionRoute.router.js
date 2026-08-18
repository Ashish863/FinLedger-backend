import userVerify from "../middleware/jwtVerification.js";
import {createTransaction,transactionHistory} from "../controller/transaction.controller.js";
import { Router } from "express";

const transactionRouter=Router();

transactionRouter.use(userVerify)
transactionRouter.route("/pay").post(createTransaction)
transactionRouter.route("/:accountId/history").get(transactionHistory)
export default transactionRouter