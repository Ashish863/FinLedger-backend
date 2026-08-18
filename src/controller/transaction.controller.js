import mongoose from "mongoose";
import accountModel from "../model/account.model.js";
import { Transaction } from "../model/transaction.model.js";
import { ledger as Ledger } from "../model/ledger.model.js";
import ApiError from "../utils/ApiError.js";
import ApiResponse from "../utils/ApiResponse.js";
import asyncHandler from "../utils/asynchandler.js";
import { sendCreditNotification,sendDebitNotification } from "../utils/emailService.js";
import { User } from "../model/user.model.js";
export const createTransaction = asyncHandler(async function (req, res) {
  const { fromAccount, toAccount, amount, idempotencyKey } = req.body;
  const user = req.user;

  // 1. Inputs presence & type validation
  if (!fromAccount || !toAccount || !amount || !idempotencyKey) {
    throw new ApiError(400, "fromAccount, toAccount, amount, and idempotencyKey are required");
  }

  if (typeof amount !== "number" || amount <= 0) {
    throw new ApiError(400, "Transaction amount must be a positive number");
  }

  // 2. Idempotency Check: Return processed transactions directly
  const existingTx = await Transaction.findOne({ idempotencyKey });
  if (existingTx) {
    const statusCode = existingTx.status === "COMPLETED" ? 200 : 409;
    return res.status(statusCode).json(
      new ApiResponse(
        statusCode,
        existingTx,
        `Transaction already processed with status: ${existingTx.status}`
      )
    );
  }

  // 3. Fetch Accounts
  const sourceAccount = await accountModel.findById(fromAccount);
  const destAccount = await accountModel.findById(toAccount);
 if (!sourceAccount || !destAccount) {
    throw new ApiError(404, "Source or destination account not found");
  }

 

  // 5. Account status and currency validation
  if (sourceAccount.status !== "ACTIVE" || destAccount.status !== "ACTIVE") {
    throw new ApiError(400, "Both sender and receiver accounts must be ACTIVE");
  }
if(user._id.toString()!==sourceAccount.user.toString()){
  throw new ApiError(400,"Source Account does not belongs to you")
}
  if (sourceAccount.currency !== destAccount.currency) {
    throw new ApiError(
      400,
      `Currency mismatch: Source is ${sourceAccount.currency} and Destination is ${destAccount.currency}`
    );
  }

  // 6. Execute Transfer inside MongoDB ACID Transaction
  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    // Check balance INSIDE transaction session to block race conditions
    const currentBalance = await sourceAccount.getBalance(session);
    if (currentBalance < amount) {
      throw new ApiError(400, `Insufficient funds. Current balance: ${currentBalance}`);
    }

    // Create Pending Transaction record (Note the array syntax for session)
    const [newTransaction] = await Transaction.create(
      [
        {
          fromAccount,
          toAccount,
          amount,
          idempotencyKey,
          status: "PENDING",
        },
      ],
      { session }
    );

    // Create Debit & Credit Ledger Entries
    await Ledger.create(
      [
        {
          account: fromAccount,
          amount,
          transaction: newTransaction._id,
          type: "DEBIT",
        },
        {
          account: toAccount,
          amount,
          transaction: newTransaction._id,
          type: "CREDIT",
        },
      ],
      { session ,ordered: true}
    );

    // Mark Transaction as COMPLETED
    newTransaction.status = "COMPLETED";
    await newTransaction.save({ session });

    // Commit Transaction
    await session.commitTransaction();
try {
  
  const balanceAfter=await sourceAccount.getBalance()
  
  await sendDebitNotification(user.email,user.name,amount,balanceAfter,newTransaction._id)
  
} catch (error) {
  console.error("email failed to send, but fund debited:", error.message);

}

try {
  const reciever=await User.findById(destAccount.user)

  const recieverBalance=await destAccount.getBalance()
 
  await sendCreditNotification(reciever.email,reciever.name,amount,recieverBalance,newTransaction._id)
} catch (error) {
  console.error("email failed to send, but fund credited:", error.message);
}
    return res
      .status(201)
      .json(new ApiResponse(201, newTransaction, "Money transferred successfully"));
  } catch (error) {
    await session.abortTransaction();

    // Re-throw ApiError exceptions (e.g. Insufficient Balance) directly
    if (error instanceof ApiError) {
      throw error;
    }

    throw new ApiError(500, `Transaction aborted: ${error.message}`);
  } finally {
    await session.endSession();
  }
});

export const transactionHistory=asyncHandler(async function(req,res){
  const {accountId}=req.params
  const account=await accountModel.findOne({_id:accountId,user:req.user._id,})
 if (!account) {
    throw new ApiError(404, "Account not found or access denied");
  }
  const history=await Transaction.find({
    $or:[{fromAccount:accountId},{toAccount:accountId}]
  }).sort({createdAt:-1})
  return res.status(200).json(
    new ApiResponse(200,history,"Transaction History Retrieved successfully")
  )
})
