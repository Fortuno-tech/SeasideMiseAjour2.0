/* eslint-disable react-refresh/only-export-components */
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import AuthContext from "./AuthProvider";
import websocketService from "../services/websocketService";

export const WebSocketContext = createContext(null);

const initialState = {
  connected: false,
  isConnected: false,
  connecting: false,
  reconnecting: false,
  error: null,
};

export const WebSocketProvider = ({ children }) => {
  const { auth } = useContext(AuthContext);
  const [connectionState, setConnectionState] = useState(initialState);

  useEffect(() => {
    const unsubscribeState = websocketService.onStateChange((state) => {
      setConnectionState({
        connected: state.connected,
        isConnected: state.connected,
        connecting: state.connecting,
        reconnecting: state.reconnecting,
        error: state.error,
      });
    });

    return unsubscribeState;
  }, []);

  useEffect(() => {
    const token = auth?.accessToken;

    if (!token) {
      websocketService.disconnect();
      return;
    }

    websocketService.connect(token);
  }, [auth?.accessToken]);

  useEffect(() => {
    return () => {
      websocketService.disconnect();
    };
  }, []);

  const subscribe = useCallback((topic, callback) => {
    return websocketService.subscribe(topic, callback);
  }, []);

  const unsubscribe = useCallback((topic) => {
    websocketService.unsubscribe(topic);
  }, []);

  const value = useMemo(
    () => ({
      ...connectionState,
      subscribe,
      unsubscribe,
      connect: (token) => websocketService.connect(token),
      disconnect: () => websocketService.disconnect(),
    }),
    [connectionState, subscribe, unsubscribe]
  );

  return <WebSocketContext.Provider value={value}>{children}</WebSocketContext.Provider>;
};

export default WebSocketContext;
