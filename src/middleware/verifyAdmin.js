import ApiError from "../utils/ApiError.js";
import asyncHandler from "../utils/asynchandler.js";

export const verifyAdmin = asyncHandler(async (req, res, next) => {
  if (!req.user || req.user.role !== "ADMIN") {
    throw new ApiError(403, "Forbidden: Access restricted to administrators only");
  }
  next();
});