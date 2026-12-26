
import { Server } from "socket.io";
import type { Server as HttpServer } from "http";

import { verifyAccessToken } from "../utils/jwt";

interface AuthenticatedSocketUser {
  id: string;
  role: string;
}

let io: Server | null = null;

export const initializeSocket = (
  httpServer: HttpServer,
): Server => {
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
    } catch (error) {
      console.error("Socket authentication error:", error);
      next(new Error("Socket authentication failed"));
    }
  });

  io.on("connection", (socket) => {
    const user = socket.data.user as AuthenticatedSocketUser;

    if (!user?.id || !user?.role) {
      console.error("Socket connected without valid user information");
      socket.disconnect(true);
      return;
    }

    const role = user.role.toLowerCase();

    console.log(
      `Socket connected: ${socket.id}, user: ${user.id}, role: ${role}`,
    );

    // Operator notification room
    if (role === "operator") {
      const operatorRoom = `operator:${user.id}`;

      socket.join(operatorRoom);

      console.log("========== OPERATOR SOCKET ==========");
      console.log("Socket ID:", socket.id);
      console.log("JWT User ID:", user.id);
      console.log("JWT Role:", user.role);
      console.log("Joined Room:", operatorRoom);
      console.log("Socket Rooms:", Array.from(socket.rooms));
      console.log("=====================================");
    }

    // Passenger broadcast room
    if (role === "user") {
      const passengerRoom = `passenger:${user.id}`;

      socket.join(passengerRoom);

      console.log(
        `Passenger ${user.id} joined broadcast room: ${passengerRoom}`,
      );
    }

    // Join trip room
    socket.on("trip:join", (tripId: string) => {
      if (
        typeof tripId !== "string" ||
        !/^[a-f\d]{24}$/i.test(tripId)
      ) {
        return;
      }

      const tripRoom = `trip:${tripId}`;

      socket.join(tripRoom);

      console.log(`Socket ${socket.id} joined ${tripRoom}`);
    });

    // Leave trip room
    socket.on("trip:leave", (tripId: string) => {
      if (
        typeof tripId !== "string" ||
        !/^[a-f\d]{24}$/i.test(tripId)
      ) {
        return;
      }

      const tripRoom = `trip:${tripId}`;

      socket.leave(tripRoom);

      console.log(`Socket ${socket.id} left ${tripRoom}`);
    });

    // Socket disconnect
    socket.on("disconnect", (reason) => {
      console.log(
        `Socket disconnected: ${socket.id}, reason: ${reason}`,
      );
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
