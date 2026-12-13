// Chat client core logic (React + TypeScript).
// Replace WSS_URL with the WebSocket URL from API Gateway after deployment:
// wss://<api-id>.execute-api.<region>.amazonaws.com/production

const WSS_URL = "wss://YOUR_API_ID.execute-api.ap-south-1.amazonaws.com/production";

export type ChatMessage = {
  type: "public" | "private" | "system" | "members";
  from?: string;
  message?: string;
  members?: string[];
};

export function connectChat(
  myName: string,
  onMessage: (msg: ChatMessage) => void,
  onStatus: (connected: boolean) => void
) {
  const socket = new WebSocket(WSS_URL);

  socket.onopen = () => {
    onStatus(true);
    socket.send(JSON.stringify({ action: "setName", name: myName }));
  };

  socket.onclose = () => onStatus(false);

  socket.onmessage = (event) => {
    onMessage(JSON.parse(event.data) as ChatMessage);
  };

  return {
    sendPublic: (message: string) =>
      socket.send(JSON.stringify({ action: "sendPublic", message })),
    sendPrivate: (to: string, message: string) =>
      socket.send(JSON.stringify({ action: "sendPrivate", to, message })),
    disconnect: () => socket.close(),
  };
}
