
import { Server } from "socket.io";
import type { Server as HttpServer } from "http";
import { verifyAccessToken } from "../utils/jwt";

interface AuthenticatedSocketUser {
  id: string;
  role: string;
}

let io: Server;

export const initializeSocket = (httpServer: HttpServer): Server => {
  io = new Server(httpServer, {
    cors: {
      origin: process.env.FRONTEND_URL,
      credentials: true,
    },
  });

  io.use((socket, next) => {
    try {
      const token = socket.handshake.auth?.token;

      if (!token || typeof token !== "string") {
        return next(new Error("Access token not provided"));
      }

      const decoded = verifyAccessToken(token);

      if (!decoded) {
        return next(new Error("Invalid or expired access token"));
      }

      socket.data.user = decoded;

      next();
    } catch {
      next(new Error("Socket authentication failed"));
    }
  });

  io.on("connection", (socket) => {
    console.log(`Socket connected: ${socket.id}`);

    const user = socket.data.user as AuthenticatedSocketUser;

    if (user.role.toLowerCase() === "operator") {
      const operatorRoom = `operator:${user.id}`;

      socket.join(operatorRoom);

      console.log(
        `Operator ${user.id} joined notification room: ${operatorRoom}`,
      );
    }

    socket.on("trip:join", (tripId: string) => {
      if (
        typeof tripId !== "string" ||
        !/^[a-f\d]{24}$/i.test(tripId)
      ) {
        return;
      }

      socket.join(`trip:${tripId}`);

      console.log(`Socket ${socket.id} joined trip:${tripId}`);
    });

    socket.on("trip:leave", (tripId: string) => {
      if (
        typeof tripId !== "string" ||
        !/^[a-f\d]{24}$/i.test(tripId)
      ) {
        return;
      }

      socket.leave(`trip:${tripId}`);
    });

    socket.on("disconnect", () => {
      console.log(`Socket disconnected: ${socket.id}`);
    });
  });

  return io;
};

export const getIO = (): Server => {
  if (!io) {
    throw new Error("Socket.IO has not been initialized");
  }

  return io;
};
