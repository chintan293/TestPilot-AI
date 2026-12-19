import mongoose from "mongoose";

const connectDB = async () => {
    try {
        const connection = await mongoose.connect(
            process.env.MONGODB_URI,
            {
                serverSelectionTimeoutMS: 10000
            }
        );

        console.log(
            `MONGODB Connected: ${connection.connection.host}`
        );
    } catch (error) {
        console.log("MongoDB connection failed:" , error.message);
        throw error;
    }
};

export default connectDB;