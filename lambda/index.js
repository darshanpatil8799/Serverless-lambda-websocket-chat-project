// Real-time chat backend — AWS Lambda (Node.js) behind API Gateway WebSocket API.
// Routes: $connect, $disconnect, $default, setName, sendPublic, sendPrivate
// Route selection expression: $request.body.action
//
// NOTE: users are kept in an in-memory map for this demo. In production,
// store connectionId -> username in DynamoDB instead.

const {
  ApiGatewayManagementApiClient,
  PostToConnectionCommand,
} = require("@aws-sdk/client-apigatewaymanagementapi");

const users = {}; // connectionId -> username

exports.handler = async (event) => {
  const route = event.requestContext.routeKey;
  const connId = event.requestContext.connectionId;
  const domain = event.requestContext.domainName;
  const stage = event.requestContext.stage;

  const client = new ApiGatewayManagementApiClient({
    endpoint: `https://${domain}/${stage}`,
  });

  const body = event.body ? JSON.parse(event.body) : {};

  const sendTo = async (id, payload) => {
    try {
      await client.send(
        new PostToConnectionCommand({
          ConnectionId: id,
          Data: Buffer.from(JSON.stringify(payload)),
        })
      );
    } catch (e) {
      if (e.statusCode === 410) delete users[id]; // stale connection
    }
  };

  const broadcast = async (payload) => {
    for (const id of Object.keys(users)) {
      await sendTo(id, payload);
    }
  };

  const sendMembers = () =>
    broadcast({ type: "members", members: Object.values(users) });

  switch (route) {
    case "$connect":
      return { statusCode: 200, body: "Connected" };

    case "$disconnect": {
      const name = users[connId];
      delete users[connId];
      if (name) {
        await broadcast({ type: "system", message: `${name} left the chat` });
        await sendMembers();
      }
      return { statusCode: 200, body: "Disconnected" };
    }

    case "setName":
      users[connId] = body.name;
      await broadcast({ type: "system", message: `${body.name} joined the chat` });
      await sendMembers();
      return { statusCode: 200, body: "Name set" };

    case "sendPublic":
      await broadcast({
        type: "public",
        from: users[connId] || "Unknown",
        message: body.message,
      });
      return { statusCode: 200, body: "Sent" };

    case "sendPrivate": {
      const targetId = Object.keys(users).find((id) => users[id] === body.to);
      if (targetId) {
        await sendTo(targetId, {
          type: "private",
          from: users[connId] || "Unknown",
          message: body.message,
        });
      }
      return { statusCode: 200, body: "Sent" };
    }

    default:
      return { statusCode: 200, body: "Unknown route" };
  }
};
