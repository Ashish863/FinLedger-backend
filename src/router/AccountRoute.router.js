import { Router } from "express";
import userVerify from "../middleware/jwtVerification.js";
import {createAccount,getAccountBalance,getUserAcoounts,previewAccountOwner} from "../controller/account.controller.js";
import { withdrawlMoney } from "../controller/withdrawl.controller.js";
const accountRoute = Router();

accountRoute.use(userVerify)
accountRoute.route("/create-account").post(createAccount)
accountRoute.route("/").get(getUserAcoounts)
accountRoute.route("/:accountId/balance").get(getAccountBalance)
accountRoute.route("/withdraw").post(withdrawlMoney)
accountRoute.route("/:accountId/preview-owner").get(previewAccountOwner);

export default accountRoute