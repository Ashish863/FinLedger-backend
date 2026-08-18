import asyncHandler from "../utils/asynchandler.js";
import ApiError from "../utils/ApiError.js";
import ApiResponse from "../utils/ApiResponse.js";

export const getCurrentUser=asyncHandler(async function(req,res){
    return res.status(200).json(
        new ApiResponse(200,req.user,"Current user fetched successfully")
    )
})

export const userLogout=asyncHandler(async function(req,res){
    const cookieOptions = {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: process.env.NODE_ENV === "production" ? "none" : "lax",
  };
  return res.status(200).clearCookie("token",cookieOptions).json(
    new ApiResponse(200,{},"User LoggedOut Succesfully")
  )
})