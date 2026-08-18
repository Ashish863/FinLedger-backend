import asyncHandler from "../utils/asynchandler.js";
import ApiError from "../utils/ApiError.js";
import { User } from "../model/user.model.js";
import ApiResponse from "../utils/ApiResponse.js";
const userLogin=asyncHandler(async function(req,res){
    const{name,email,password}=req.body
   if (!password || password.trim() === "") {
        throw new ApiError(400, "Password field is required");
    }
   const conditions = [];
  if (email && typeof email === "string" && email.trim() !== "") {
    conditions.push({ email: email.trim().toLowerCase() });
  }
  if (name && typeof name === "string" && name.trim() !== "") {
    conditions.push({ name: name.trim().toLowerCase() });
  }

  if (conditions.length === 0) {
    throw new ApiError(400, "Either Username or Email must be provided to log in");
  }
    const validUser=await User.findOne({
        $or:conditions
    }).select("+password")
    if(!validUser){
        throw new ApiError(404,"user not found")
    }
    const isCorrect=await validUser.isCorrectPassword(password);
    if(!isCorrect){
        throw new ApiError(401,"unAuthorized user")
    }
    const userObject=validUser.toObject()
    delete userObject.password
    const token=await validUser.generateTokens();
    return res.status(200).cookie("token",token,{
        httpOnly:true,
        sameSite:"none",
        secure:true
    }).json(
        new ApiResponse(200,userObject,"user login successfully")
    )
})
export default userLogin