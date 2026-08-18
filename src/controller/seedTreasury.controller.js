import accountModel from "../model/account.model.js";
import { User } from "../model/user.model.js";

import { SYSTEM_USER_EMAIL } from "../constant.js";
import { SYSTEM_USER_NAME } from "../constant.js";

export const initSystemUser=async ()=>{
    try{
        let systemUser=await User.findOne({email:SYSTEM_USER_EMAIL})
        if(!systemUser){
            systemUser=await User.create({
                name:SYSTEM_USER_NAME,
                email:SYSTEM_USER_EMAIL,
                password:process.env.SYSTEM_USER_PASSWORD,
                role:"ADMIN",
            })
            console.log("System User Created")
        }
        let systemAccount=await accountModel.findOne({
            user:systemUser._id,
            currency:"INR"
        })
        if(!systemAccount){
            systemAccount=await accountModel.create({
                user:systemUser._id,
                status:"ACTIVE",
                currency:"INR"
            })
            console.log("System Treasury Account Initialized")
        }
        const treasuryAccountId = systemAccount._id
        process.env.SYSTEM_TREASURY_ACCOUNT_ID = treasuryAccountId;
        console.log(`System Treasure AccountId :${treasuryAccountId}`)
        return treasuryAccountId;
    }
    catch(err){
        console.error(" Failed to initialize System Treasury Account:", error.message);
    throw error;
    }
}