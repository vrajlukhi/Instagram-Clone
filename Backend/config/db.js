import mongoose from "mongoose";

const connect=async()=>{
    try {
        await mongoose.connect(process.env.SERVER)
        console.log("MongoDB successfully connected");
    } catch (error) {
        console.log(error);        
    }
}
export default connect