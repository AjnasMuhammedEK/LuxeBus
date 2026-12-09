
import { io, type Socket } from "socket.io-client";

import env from "@/config/env";
import { store } from "@/redux/store/store";

export const socket: Socket = io(env.SERVER_URL, {
  autoConnect: false,
  withCredentials: true,

  auth: (callback) => {
    callback({
      token: store.getState().auth.accessToken,
    });
  },
});

export const connectSocket = (): void => {
  const token = store.getState().auth.accessToken;

  if (!token) {
    console.warn("Socket connection skipped: access token not found");
    return;
  }

  if (!socket.connected) {
    socket.connect();
  }
};
