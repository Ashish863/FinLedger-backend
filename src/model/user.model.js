import {Schema,model} from "mongoose"
import bcrypt from "bcrypt"
import jwt from "jsonwebtoken"
const UserModel = new Schema({
    name:{
        type:String,
        required:[true,"name must be filled"],
        trim:true,
        index:true,
        unique:true,
        match: [/^[a-zA-Z0-9]([a-zA-Z0-9._-]{1,18})[a-zA-Z0-9]$/, 'Please use a valid username']
    },
    email:{
        type:String,
        required:[true,"email must required"],
        match:[/[a-z0-9!#$%&'*+/=?^_`{|}~-]+(?:\.[a-z0-9!#$%&'*+/=?^_`{|}~-]+)*@(?:[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)+[a-z0-9](?:[a-z0-9-]*[a-z0-9])?/g,'please use a valid email'],
        unique:true,
        index:true
    },
    password:{
        type:String,
        reuired:[true,"password require"],
        select:false
    },
    role: {
      type: String,
      enum: ["USER", "ADMIN"],
      default: "USER",
    },
})

UserModel.pre('save',async function(){
    if(!this.isModified("password"))return
    this.password=await bcrypt.hash(this.password,10)

})
UserModel.methods.isCorrectPassword=async function(password) {
    return await bcrypt.compare(password,this.password)
}
UserModel.methods.generateTokens=async function(){
    return jwt.sign({
        _id:this._id,
        name:this.name
    },
    process.env.SECRET_KEY,
    {
        expiresIn:"3d"
    }
)
}

export const User=model("User",UserModel);