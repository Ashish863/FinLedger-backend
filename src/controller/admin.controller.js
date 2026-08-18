import mongoose from "mongoose";
import accountModel from "../model/account.model.js";
import { Transaction } from "../model/transaction.model.js";
import { ledger as Ledger } from "../model/ledger.model.js";
import ApiError from "../utils/ApiError.js";
import ApiResponse from "../utils/ApiResponse.js";
import asyncHandler from "../utils/asynchandler.js";
import { sendCreditNotification } from "../utils/emailService.js";
import { User } from "../model/user.model.js";
export const fundSystemTreasury = asyncHandler(async (req, res) => {
  const { amount, idempotencyKey, note } = req.body;
  const systemTreasuryId = process.env.SYSTEM_TREASURY_ACCOUNT_ID;
  // 1. Inputs validation
  if (!amount ||  amount <= 0) {
    throw new ApiError(400, "A positive funding amount is required");
  }

  if (!idempotencyKey) {
    throw new ApiError(400, "idempotencyKey is required");
  }

  const existingTx = await Transaction.findOne({ idempotencyKey });
  if (existingTx) {
    return res
      .status(200)
      .json(new ApiResponse(200, existingTx, "Treasury funding already processed"));
  }

  const treasuryAccount = await accountModel.findById(systemTreasuryId);
  if (!treasuryAccount) {
    throw new ApiError(404, "System Treasury Account not found. Run seedTreasury first.");
  }

  // 4. ACID Transaction Session
  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    // Self-referenced transaction representing external capital injection
    const [fundingTx] = await Transaction.create(
      [
        {
          fromAccount: systemTreasuryId,
          toAccount: systemTreasuryId,
          amount,
          idempotencyKey,
          status: "COMPLETED",
        },
      ],
      { session }
    );

    // Create CREDIT ledger entry directly on Treasury Account
    await Ledger.create(
      [
        {
          account: systemTreasuryId,
          amount,
          transaction: fundingTx._id,
          type: "CREDIT",
        },
      ],
      { session }
    );

    await session.commitTransaction();

    // Calculate new total treasury reserve
    const newTreasuryBalance = await treasuryAccount.getBalance();

    return res.status(200).json(
      new ApiResponse(
        200,
        {
          transactionId: fundingTx._id,
          treasuryAccountId: systemTreasuryId,
          fundedAmount: amount,
          totalTreasuryReserve: newTreasuryBalance,
          note: note || "Capital Reserve Injection",
        },
        "System Treasury successfully funded"
      )
    );
  } catch (error) {
    await session.abortTransaction();
    console.error("EXACT ERROR STACK TRACE:", error);
    if (error instanceof ApiError) throw error;
    throw new ApiError(500, `Failed to fund System Treasury: ${error.message}`);
  } finally {
    await session.endSession();
  }
});

export const adminDepositToUser = asyncHandler(async (req, res) => {
  const { toAccountId, amount, idempotencyKey, referenceNote } = req.body;
  const systemTreasuryId = process.env.SYSTEM_TREASURY_ACCOUNT_ID;

  // 1. Validation
  if (!toAccountId || !amount || !idempotencyKey) {
    throw new ApiError(400, "toAccountId, amount, and idempotencyKey are required");
  }

  if (typeof amount !== "number" || amount <= 0) {
    throw new ApiError(400, "Deposit amount must be greater than zero");
  }

  // 2. Idempotency Check
  const existingTx = await Transaction.findOne({ idempotencyKey });
  if (existingTx) {
    return res
      .status(200)
      .json(new ApiResponse(200, existingTx, "Deposit already processed"));
  }

  // 3. Check Target User Account
  const targetAccount = await accountModel.findById(toAccountId);
  if (!targetAccount) {
    throw new ApiError(404, "Target user account not found");
  }

  if (targetAccount.status !== "ACTIVE") {
    throw new ApiError(400, "Cannot deposit into an inactive account");
  }

  // 4. Execute Double-Entry inside ACID Session
  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    // Check if System Treasury has enough reserve liquidity to allocate
    const treasuryAccount = await accountModel.findById(systemTreasuryId);
    const treasuryBalance = await treasuryAccount.getBalance(session);

    if (treasuryBalance < amount) {
      throw new ApiError(
        400,
        `System Treasury has insufficient capital reserves. Current Reserve: ${treasuryBalance}`
      );
    }

    // Transaction Record: Treasury -> Target Account
    const [depositTx] = await Transaction.create(
      [
        {
          fromAccount: systemTreasuryId,
          toAccount: toAccountId,
          amount,
          idempotencyKey,
          status: "COMPLETED",
        },
      ],
      { session }
    );

    // Double-Entry Ledger Writes
    await Ledger.create(
      [
        // Debit System Treasury
        {
          account: systemTreasuryId,
          amount,
          transaction: depositTx._id,
          type: "DEBIT",
        },
        // Credit Target User Account
        {
          account: toAccountId,
          amount,
          transaction: depositTx._id,
          type: "CREDIT",
        },
      ],
      { session,ordered: true }
    );

    await session.commitTransaction();

    const newTargetBalance = await targetAccount.getBalance();
    try {
      const reciever=await User.findById(targetAccount.user)
      await sendCreditNotification(reciever.email,reciever.name,amount,newTargetBalance,depositTx._id)
    } catch (error) {
       console.error("email failed to send, but fund credited:", error.message);
    }
    return res.status(200).json(
      new ApiResponse(
        200,
        {
          transactionId: depositTx._id,
          targetAccountId: toAccountId,
          amount,
          newTargetBalance,
          referenceNote: referenceNote || "Admin Manual Deposit",
        },
        "Deposit executed successfully by Admin"
      )
    );
  } catch (error) {
    await session.abortTransaction();
    if (error instanceof ApiError) throw error;
    throw new ApiError(500, `Admin deposit failed: ${error.message}`);
  } finally {
    await session.endSession();
  }
});