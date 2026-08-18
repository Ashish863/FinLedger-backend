import { Schema,model } from "mongoose";
import ApiError from "../utils/ApiError.js";
const ledgerSchema=new Schema({
    account:{
        type:Schema.Types.ObjectId,
        ref:"account",
        required:[true,"ledger must be assosiated with an account"],
        index:true,
        immutable:true
    },
    amount:{
        type:Number,
        required:[true,"amount is required for creating a ledger entry"],
        immutable:true
    },
    transaction:{
        type:Schema.Types.ObjectId,
        ref:"transaction",
        required:[true,"Ledger must be assosiated with a transcation"],
        index:true,
        immutable:true
    },
    type:{
        type:String,
        enum:{
            values:["CREDIT","DEBIT"],
            message:"Type can be either CREDIT or DEBIT"
        },
        required:[true,"Ledger type is required"],
        immutable:true
    }
})

ledgerSchema.index({ account: 1, type: 1, amount: 1 });

ledgerSchema.pre('save', function () {
  if (!this.isNew) {
    throw new ApiError(400, 'Ledger entries are immutable and cannot be updated');
  }
});

function preventLedgerModification(){
    throw new ApiError(400,"Ledger entries are immutable and cannot be modified or delete");
}

const modificationHooks = [
    'updateOne', 
    'updateMany', 
    'findOneAndUpdate', 
    'findByIdAndUpdate',
    'deleteOne', 
    'deleteMany', 
    'findOneAndDelete', 
    'findByIdAndDelete'
];

modificationHooks.forEach((hook) => {
    ledgerSchema.pre(hook, preventLedgerModification);
});
export const ledger=model("ledger",ledgerSchema)