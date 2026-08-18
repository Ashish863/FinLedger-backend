import { Schema, model } from "mongoose";

const transactionSchema = new Schema(
  {
    fromAccount: {
      type: Schema.Types.ObjectId,
      ref: "account",
      required: [true, "Sender's account is required"],
      immutable: true,
    },
    toAccount: {
      type: Schema.Types.ObjectId,
      ref: "account",
      required: [true, "Receiver's account is required"],
      immutable: true,
    },
    amount: {
      type: Number,
      required: [true, "Transaction amount is required"],
      min: [0.01, "Transaction amount must be greater than zero"],
      immutable: true,
    },
    idempotencyKey: {
      type: String,
      required: [true, "Idempotency Key is required"],
      unique: true, // Automatically creates a unique index
      trim: true,
      immutable: true,
    },
    status: {
      type: String,
      enum: {
        values: ["PENDING", "COMPLETED", "REVERSED", "FAILED"],
        message: "Status can be either PENDING, COMPLETED, FAILED, or REVERSED",
      },
      default: "PENDING",
    },
  },
  {
    timestamps: true,
  }
);

// Compound indexes (handles both single-field queries and status filters)
transactionSchema.index({ fromAccount: 1, status: 1 });
transactionSchema.index({ toAccount: 1, status: 1 });

export const Transaction = model("Transaction", transactionSchema);