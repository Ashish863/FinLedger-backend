import {Schema,model} from 'mongoose'
import { ledger } from './ledger.model.js'

const accountSchema= new Schema({
    user:{
        type : Schema.Types.ObjectId,
        ref:"User",
        required:[true,"Account must be assosiated with user"],
    },
    status:{
        type : String,
        enum:{
            values:["ACTIVE","FROZEN","CLOSED"],
            message:"status can be either ACTIVE,FROZEN or CLOSED"
        },
        default:"ACTIVE"
    },
    currency:{
        type:String,
        required:[true,"Currency is required for creating an account"],
        default:"INR",
        uppercase:true,
        trim:true
    }
},{
    timestamps:true
})

accountSchema.index({user:1 ,status:1})
accountSchema.methods.getBalance= async function(session=null){
    const aggregateQuery = ledger.aggregate([
        {$match:{account:this._id}},{
            $group:{
                _id:null,
                totalDebit:{
                    $sum:{
                        $cond:[
                            {$eq:["$type","DEBIT"]},
                            "$amount",
                            0
                        ]
                    }
                },
                 totalCredit:{
                    $sum:{
                        $cond:[
                            {$eq:["$type","CREDIT"]},
                            "$amount",
                            0
                        ]
                    }
                }
            }
        },{
            $project:{
                _id:0,
                balance:{$subtract:["$totalCredit","$totalDebit"]}
            }
        }
    ])
    if (session) {
    aggregateQuery.session(session);
  }
  const balanceData = await aggregateQuery

    if(balanceData.length===0){
        return 0
    }
    return balanceData[0].balance
}
const accountModel = model("account",accountSchema)

export default accountModel