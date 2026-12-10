import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import { env } from "./config/env";
import { requestLogger } from "./middleware/logging.middleware";
import strategyRoutes from "./routes/strategies";
import snipeRoutes from "./routes/snipes";
import userRoutes from "./routes/users";
import authRoutes from "./routes/auth";

const app = express();


// the client sends the refresh cookie, so the origin must be named and credentials allowed
app.use(cors({origin: env.clientOrigin, credentials: true}));
app.use(express.json());
app.use(cookieParser());
app.use(requestLogger);

app.get("/", (_req, res) => {
  res.send("SniperLab API is running");
});

// all resources live under /api/v1
app.use("/api/v1/auth", authRoutes);
app.use("/api/v1/strategies", strategyRoutes);
app.use("/api/v1/snipes", snipeRoutes);
app.use("/api/v1/users", userRoutes);

export default app;
