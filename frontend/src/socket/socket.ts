
import { io, type Socket } from "socket.io-client";

import env from "@/config/env";
import { store } from "@/redux/store/store";

export const socket: Socket = io(env.SERVER_URL, {
  autoConnect: false,
  withCredentials: true,
  reconnection: true,
  reconnectionAttempts: Infinity,
  reconnectionDelay: 1000,
  reconnectionDelayMax: 5000,

  auth: (callback) => {
    callback({
      token: store.getState().auth.accessToken,
    });
  },
});

let currentSocketToken: string | null = null;

export const connectSocket = (accessToken?: string): void => {
  const token =
    accessToken || store.getState().auth.accessToken;

  if (!token) {
    console.warn("Socket connection skipped: access token not found");
    return;
  }

  if (socket.connected && currentSocketToken === token) {
    return;
  }

  if (currentSocketToken !== token) {
    socket.disconnect();
    socket.auth = { token };
    currentSocketToken = token;
  }

  if (!socket.connected) {
    socket.connect();
  }
};

export const disconnectSocket = (): void => {
  if (socket.connected || socket.active) {
    socket.disconnect();
  }

  currentSocketToken = null;
};

export const reconnectSocket = (accessToken?: string): void => {
  disconnectSocket();
  connectSocket(accessToken);
};
