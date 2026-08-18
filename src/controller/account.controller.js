import asyncHandler from "../utils/asynchandler.js";
import ApiError from "../utils/ApiError.js";
import accountModel from "../model/account.model.js";
import ApiResponse from "../utils/ApiResponse.js";
import { User } from "../model/user.model.js";
import mongoose from "mongoose";
export const createAccount = asyncHandler(async function (req, res) {
  const user = req.user;
 

  const { currency = "INR" } = req.body;

  if (typeof currency !== "string" || currency.trim() === "") {
    throw new ApiError(400, "Invalid currency specified");
  }

  const normalizedCurrency = currency.trim().toUpperCase();

  const existingAccount = await accountModel.findOne({
    user: user._id,
    currency: normalizedCurrency,
    status: "ACTIVE",
  });

  if (existingAccount) {
    throw new ApiError(409, `You already have an active ${normalizedCurrency} account`);
  }

  const newAccount = await accountModel.create({
    user: user._id,
    currency: normalizedCurrency,
  });

  return res.status(201).json(
    new ApiResponse(201, newAccount, "Bank account created successfully")
  );
});

export const getUserAcoounts=asyncHandler(async function(req,res){
    const id=req.user._id
    const allAcounts=await accountModel.find({user:id})
    return res.status(200).json(
        new ApiResponse(200,allAcounts,"User Accounts retrieve Successfully")
    )
})

export const getAccountBalance=asyncHandler(async function(req,res){
    const {accountId}=req.params
    const account=await accountModel.findOne({
      _id:accountId,
      user:req.user._id
    })
    if(!account){
      throw new ApiError(400,"invalid account")
    }
    const balance=await account.getBalance()
    return res.status(200).json(
      new ApiResponse(200,{
      accountId:account._id,
      currency:account.currency,
      status:account.status,
      balance
    },"Account balance fetched Successfully")
    )
})
 

export const previewAccountOwner = asyncHandler(async function (req, res) {
  const { accountId } = req.params;

  // 1. Structural Validation Check
  if (!mongoose.Types.ObjectId.isValid(accountId)) {
    throw new ApiError(400, "Invalid Account string format");
  }

  // 2. Locate account and populate only the public name string field
  const account = await accountModel.findById(accountId).populate("user", "name");
  if (!account) {
    throw new ApiError(404, "Target destination account does not exist");
  }

  return res.status(200).json(
    new ApiResponse(200, { name: account.user.name }, "Recipient identity mapped successfully")
  );
});
