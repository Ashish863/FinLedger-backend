import asyncHandler from "../utils/asynchandler.js";
import ApiError from "../utils/ApiError.js";
import ApiResponse from "../utils/ApiResponse.js";
import accountModel from "../model/account.model.js";
import { Transaction} from "../model/transaction.model.js";
import { ledger as Ledger } from "../model/ledger.model.js";
import { sendDebitNotification } from "../utils/emailService.js";
import mongoose from "mongoose";


export const withdrawlMoney= asyncHandler(async function(req,res){
  const SYSTEM_TREASURY_ID = process.env.SYSTEM_TREASURY_ACCOUNT_ID;
    const {amount,accountId,IdempotencyKey}=req.body
    const user=req.user
    if(!amount||!accountId||!IdempotencyKey){
        throw new ApiError(400,"AMOUNT ACCOUNTID AND IDEMPOTENCYKEY must required")
    }
    const isExist=await Transaction.findOne({idempotencyKey:IdempotencyKey})
    if(isExist){
     return res.status(200).json(
        new ApiResponse(200,isExist,"Withdrawl Already Processed")
     )
    }
    const account = await accountModel.findOne({
      _id:accountId,
      user:req.user._id
    })
    if(!account){
        throw new ApiError(400,"Account Not Found")
    }
    if(account.status!=="ACTIVE"){
        throw new ApiError(400, "Cannot Withdrawl to an inactive account");
    }
    const session = await mongoose.startSession();
  session.startTransaction();
    try {
        const balance=await account.getBalance()
        if(balance<amount){
            throw new ApiError(400,"Insufficient Balance")
        }
    // Transaction record: System Treasury -> User Account
    const [withdrawalTx] = await Transaction.create(
      [
        {
          fromAccount:accountId, 
          toAccount: SYSTEM_TREASURY_ID,        
          amount,
          idempotencyKey:IdempotencyKey,
          status: "COMPLETED",
        },
      ],
      { session }
    );

    // Single Ledger Entry: CREDIT entry for the user account
    await Ledger.create(
      [
        {
          account: accountId,
          amount,
          transaction: withdrawalTx._id,
          type: "DEBIT",
        },
        {
          account: SYSTEM_TREASURY_ID,
          amount,
          transaction: withdrawalTx._id,
          type: "CREDIT",
        },
      ],
      { session,ordered:true }
    );

    await session.commitTransaction();

    const updatedBalance = await account.getBalance(session);
    try {
      await sendDebitNotification(user.email,user.name,amount,updatedBalance,withdrawalTx._id)
    } catch (error) {
       console.error("email failed to send, but fund debited:", error.message);
    }
    return res.status(200).json(
      new ApiResponse(
        200,
        {
          transactionId: withdrawalTx._id,
          accountId: account._id,
          amount,
          newBalance: updatedBalance,
        },
        "Withdrawl completed successfully"
      )
    );
  } catch (error) {
    await session.abortTransaction();
    if (error instanceof ApiError) throw error;
    throw new ApiError(500, `Withdrawl failed: ${error.message}`);
  } finally {
    await session.endSession();
  }
})