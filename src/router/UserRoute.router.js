import { Router } from "express";
import { userRegister } from "../controller/userRegister.controller.js";
import { getCurrentUser,userLogout } from "../controller/user.controller.js";
import userLogin from "../controller/userLogin.controller.js";
import userVerify from "../middleware/jwtVerification.js";
const userRoute=Router()

userRoute.route("/register").post(userRegister)
userRoute.route("/login").post(userLogin)

userRoute.route("/logout").post(userVerify,userLogout)
userRoute.route("/me").get(userVerify,getCurrentUser)
export default userRoute

