import { useContext } from "react";
import WebSocketContext from "../context/WebSocketProvider";

export const useWebSocket = () => {
  const context = useContext(WebSocketContext);

  if (!context) {
    throw new Error("useWebSocket must be used inside WebSocketProvider");
  }

  return context;
};

export default useWebSocket;
