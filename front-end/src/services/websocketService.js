import { Client } from "@stomp/stompjs";
import SockJS from "sockjs-client/dist/sockjs";

const WS_ENDPOINT =
  import.meta.env.VITE_WS_URL || "https://seasidemiseajour2-0.onrender.com/api/ws";

const RECONNECT_DELAY_MS = 5000;

const parseMessageBody = (body) => {
  if (!body) return null;

  try {
    return JSON.parse(body);
  } catch {
    return body;
  }
};

class WebSocketService {
  constructor() {
    this.client = null;
    this.token = null;
    this.connected = false;
    this.connecting = false;
    this.error = null;
    this.manualDisconnect = false;
    this.subscriptionId = 0;
    this.topicSubscriptions = new Map();
    this.stateListeners = new Set();
  }

  getState() {
    return {
      connected: this.connected,
      connecting: this.connecting,
      reconnecting: this.connecting && !this.connected,
      error: this.error,
    };
  }

  notifyStateListeners() {
    const state = this.getState();

    this.stateListeners.forEach((listener) => {
      try {
        listener(state);
      } catch (error) {
        console.error("[WebSocket] State listener failed", error);
      }
    });
  }

  onStateChange(listener) {
    if (typeof listener !== "function") return () => {};

    this.stateListeners.add(listener);
    listener(this.getState());

    return () => {
      this.stateListeners.delete(listener);
    };
  }

  setState(nextState) {
    this.connected = nextState.connected ?? this.connected;
    this.connecting = nextState.connecting ?? this.connecting;
    this.error = nextState.error === undefined ? this.error : nextState.error;
    this.notifyStateListeners();
  }

  connect(token) {
    if (!token) {
      this.disconnect();
      return;
    }

    if (this.client?.active && this.token === token) {
      return;
    }

    if (this.client?.active && this.token !== token) {
      this.disconnect({ keepSubscriptions: true });
    }

    this.token = token;
    this.manualDisconnect = false;
    this.setState({ connected: false, connecting: true, error: null });

    this.client = new Client({
      webSocketFactory: () => new SockJS(WS_ENDPOINT),
      connectHeaders: {
        Authorization: `Bearer ${token}`,
      },
      reconnectDelay: RECONNECT_DELAY_MS,
      heartbeatIncoming: 10000,
      heartbeatOutgoing: 10000,
      debug: import.meta.env.DEV ? (message) => console.debug("[STOMP]", message) : () => {},
      onConnect: () => {
        this.setState({ connected: true, connecting: false, error: null });
        this.restoreSubscriptions();
      },
      onDisconnect: () => {
        this.setState({ connected: false, connecting: false });
      },
      onStompError: (frame) => {
        const message = frame.headers?.message || "Erreur STOMP";
        console.error("[WebSocket] STOMP error", message, frame.body);
        this.setState({ connected: false, connecting: this.client?.active ?? false, error: message });
      },
      onWebSocketClose: () => {
        const shouldReconnect = !this.manualDisconnect && (this.client?.active ?? false);
        this.setState({ connected: false, connecting: shouldReconnect });
      },
      onWebSocketError: (event) => {
        console.error("[WebSocket] Network error", event);
        this.setState({
          connected: false,
          connecting: !this.manualDisconnect,
          error: "Connexion WebSocket impossible",
        });
      },
    });

    this.client.activate();
  }

  async disconnect(options = {}) {
    const { keepSubscriptions = false } = options;
    this.manualDisconnect = true;

    this.topicSubscriptions.forEach((entry) => {
      this.unsubscribePhysical(entry);
    });

    if (!keepSubscriptions) {
      this.topicSubscriptions.clear();
    }

    if (this.client) {
      const client = this.client;
      this.client = null;
      await client.deactivate();
    }

    this.setState({ connected: false, connecting: false, error: null });
  }

  subscribe(topic, callback) {
    if (!topic || typeof callback !== "function") {
      return { unsubscribe: () => {} };
    }

    const callbackId = `sub-${++this.subscriptionId}`;
    const entry = this.getOrCreateTopicEntry(topic);

    entry.callbacks.set(callbackId, callback);

    if (this.connected && this.client?.connected && !entry.stompSubscription) {
      this.subscribePhysical(topic, entry);
    }

    return {
      unsubscribe: () => this.unsubscribe(topic, callbackId),
    };
  }

  unsubscribe(topic, callbackId) {
    const entry = this.topicSubscriptions.get(topic);
    if (!entry) return;

    if (callbackId) {
      entry.callbacks.delete(callbackId);
    } else {
      entry.callbacks.clear();
    }

    if (entry.callbacks.size === 0) {
      this.unsubscribePhysical(entry);
      this.topicSubscriptions.delete(topic);
    }
  }

  getOrCreateTopicEntry(topic) {
    if (!this.topicSubscriptions.has(topic)) {
      this.topicSubscriptions.set(topic, {
        callbacks: new Map(),
        stompSubscription: null,
      });
    }

    return this.topicSubscriptions.get(topic);
  }

  subscribePhysical(topic, entry) {
    if (!this.client?.connected || entry.stompSubscription) return;

    entry.stompSubscription = this.client.subscribe(topic, (message) => {
      const payload = parseMessageBody(message.body);

      entry.callbacks.forEach((callback) => {
        try {
          callback(payload, message);
        } catch (error) {
          console.error(`[WebSocket] Message handler failed for ${topic}`, error);
        }
      });
    });
  }

  unsubscribePhysical(entry) {
    if (!entry?.stompSubscription) return;

    try {
      entry.stompSubscription.unsubscribe();
    } catch (error) {
      console.warn("[WebSocket] Unsubscribe failed", error);
    } finally {
      entry.stompSubscription = null;
    }
  }

  restoreSubscriptions() {
    this.topicSubscriptions.forEach((entry, topic) => {
      this.unsubscribePhysical(entry);
      this.subscribePhysical(topic, entry);
    });
  }
}

const websocketService = new WebSocketService();

export default websocketService;
