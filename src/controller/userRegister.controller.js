import asyncHandler from "../utils/asynchandler.js";
import ApiError from "../utils/ApiError.js";
import { User } from "../model/user.model.js";
import ApiResponse from "../utils/ApiResponse.js";
import { sendRegistration } from "../utils/emailService.js";
const userRegister=asyncHandler(async (req,res)=>{
    const {name,email,password} = req.body
    if([name,email,password].some(field=>!field || field.trim()==="")){
        throw new ApiError(400,"field must be filled")
    }
    const normalizedName = name.trim();
  const normalizedEmail = email.trim().toLowerCase();

  if (normalizedName === "" || normalizedEmail === "" || password.trim() === "") {
    throw new ApiError(400, "Fields cannot be empty or contain only whitespace");
  }
    const userExist=await User.findOne({
        $or:[{name:normalizedName},{email:normalizedEmail}]
    })
    if(userExist){
        throw new ApiError(400,"user already existed")
    }
    const newUser=await User.create({
        name:normalizedName,
        email:normalizedEmail,
        password
    })
    const userObject=newUser.toObject()
    delete userObject.password
    const token =await newUser.generateTokens()
    if(!token){
        throw new ApiError(400,"something went wrong while generating token")
    }
    try {
        await sendRegistration(newUser.email, newUser.name);
    } catch (emailError) {
        console.error("Registration email failed to send, but user was created:", emailError.message);
    }
    const cookieOptions = {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: process.env.NODE_ENV === "production" ? "none" : "lax"
    };

    return res.status(201).cookie("token",token,cookieOptions).json(
        new ApiResponse(201,userObject,"user Succesfully register")
    )
})

export {userRegister}