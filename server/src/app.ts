import express from "express";
import cors from "cors";
import syncRoutes from "./routes/sync";

const app = express();

app.use(cors());
app.use(express.json());

app.use("/sync", syncRoutes);

app.get("/", (req, res) => {
    res.send("Server Working");
});

app.listen(5000, () => {
    console.log("Server running on port 5000");
});