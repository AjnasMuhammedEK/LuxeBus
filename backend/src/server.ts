
import "reflect-metadata";
import express from "express";
import dotenv from "dotenv";
import cors from "cors";
import { createServer } from "http";
import cookieParser from "cookie-parser";

import connectDB from "./config/db";
import redisclient from "./config/redis";
import logger from "./config/logger";
import { initializeSocket } from "./socket/socket";

import authRoutes from "./routes/authRoutes";
import adminRoutes from "./routes/adminRoutes";
import operatorRoutes from "./routes/operatorRoutes";
import userRoutes from "./routes/userRoutes";
import staffRoutes from "./routes/staffRoutes";

import { errorHandler } from "./middleware/errorHandler";

import { container } from "./DI/container";
import { TYPES } from "./DI/types";
import { RefundPollingService } from "./services/userService/payment/implementation/RefundPollingService";

dotenv.config();

const app = express();

app.use(express.json());
app.use(cookieParser());

app.use(
  cors({
    origin: process.env.FRONTEND_URL,
    credentials: true,
  }),
);

app.use("/api/auth", authRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/operator", operatorRoutes);
app.use("/api/user", userRoutes);
app.use("/api/staff", staffRoutes);

app.use(errorHandler);

const PORT = process.env.PORT;

const httpServer = createServer(app);

initializeSocket(httpServer);

const startServer = async () => {
  try {
 
    await connectDB();

   
    await redisclient.connect();

 
    const refundPollingService =
      container.get<RefundPollingService>(
        TYPES.RefundPollingService,
      );

 
    refundPollingService.start();
 
    httpServer.listen(PORT, () => {
      logger.info(`Server Started at ${PORT}`);
    });
    
  } catch (error) {
    console.log("Server Failed:", error);
  }
};

startServer();
