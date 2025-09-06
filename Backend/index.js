import express, { urlencoded } from "express";
import cors from "cors";
import cookieparser from "cookie-parser";
import dotenv from "dotenv";
import connect from "./config/db.js";
import userRoute from "./routes/user.route.js";
import postRoute from "./routes/post.route.js";
import messageRoute from "./routes/message.route.js";

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000

app.use(express.json());
app.use(cookieparser());
app.use(urlencoded({ extended: true }));

const corsoptions = {
    origin: 'http://localhost:5173',
    credentials: true
};
app.use(cors(corsoptions));

app.get("/", (req, res) => {
    try {
        return res.status(200).json("Hello world");
    } catch (error) {
        console.log(error);
        res.status(500).json({ message: error.message });
    }
});

app.use("/api/v1/user",userRoute)
app.use("/api/v1/post",postRoute)
app.use("/api/v1/message",messageRoute)

// Fix the typo in process.env.POPRT
app.listen(PORT, () => {
    console.log(`Server listening at port ${process.env.PORT}`);
    connect()
});
