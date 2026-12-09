import mongoose from "mongoose";
export default async function connectDB() {
  const uri = process.env.MONGO_URI?.trim();
  if (!uri || uri.includes("<db_username>") || uri.includes("<db_password>")) {
    throw new Error(
      "Invalid MONGO_URI in backend/.env: replace <db_username> and <db_password> with your MongoDB Atlas credentials (or set a local URI like mongodb://127.0.0.1:27017/pulseworks_ai)."
    );
  }
  await mongoose.connect(uri, {
    useNewUrlParser: true,
    useUnifiedTopology: true
  });
  console.log("MongoDB connected");
}
