import mongoose from "mongoose";
import { initSystemUser } from "../controller/seedTreasury.controller.js";

const dbConnection=async function(){
    try{
        const connectionInstance= await mongoose.connect(process.env.MONGO_URI);
        console.log("db connected successfully",connectionInstance.connection.host);
        await initSystemUser()
    }
    catch(error){
        console.log("something went wrong during connecting db",error)
        process.exit(1)
    }
}

export default dbConnection