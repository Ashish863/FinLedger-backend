import app from "./app.js";
import dbConnection from "./db/dbConnection.js";

dbConnection().then(()=>{
    app.listen(process.env.PORT,()=>{
        console.log("server is running on port :",process.env.PORT)
    })
}).catch(err=>{
    console.log("something went wrong during server start",err)
})