import ApiError from "../utils/ApiError.js";
import ApiResponse from "../utils/ApiResponse.js";
import { User } from "../model/user.model.js";
import asyncHandler from "../utils/asynchandler.js";
import jwt from "jsonwebtoken"
const userVerify=asyncHandler(async (req,res,next)=>{
    const token =
    req.cookies?.token ||
    req.header("Authorization")?.replace("Bearer ", "");
    if(!token){
        throw new ApiError(401,"unAuthorized User")
    }
        const decode=await jwt.verify(token,process.env.SECRET_KEY)
        const validUser=await User.findById({
            _id:decode._id
        })
    if(!validUser){
        throw new ApiError(401,"unAuthorized User")
    }
    req.user=validUser
    next()
})

export default userVerify