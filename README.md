# Real-Time Chat — AWS Lambda + WebSocket API Gateway

A Slack-like real-time chat built with AWS serverless services and deployed
with a single CloudFormation template. Join with a name, see who's online,
send public messages to everyone, or private messages to one person.

## Documentation

- 📄 **Full step-by-step documentation (24 pages, PDF):**
  [`docs/lambda-websocket-chat-documentation.pdf`](docs/lambda-websocket-chat-documentation.pdf)
  — CloudFormation-first walkthrough with console screenshots, including the
  API Gateway → Lambda integration screens and how to explain them.
- 🖼️ **Architecture diagram:** [`assets/architecture-diagram.png`](assets/architecture-diagram.png)
- 🎬 **Explainer video:** [`architecture-explainer.mp4`](architecture-explainer.mp4)
  — narrated walkthrough of the architecture, step by step.

## Architecture

```
Browser (index.html, hosted on GitHub Pages)
        │  wss://
        ▼
API Gateway — WebSocket API (chat-api)
  routes: $connect, $disconnect, $default,
          setName, sendPublic, sendPrivate
  route selection: $request.body.action
        │
        ▼
AWS Lambda (Node.js 20) — chat-handler
        │  postToConnection (execute-api:ManageConnections)
        ▼
   All connected clients
```

## Features

- **Join / leave notifications** — everyone sees who joined or left
- **Live members list** — updated on every join and disconnect
- **Public messages** — broadcast to all connected clients
- **Private messages** — sent to one named user only

## Message format

```jsonc
{"action":"setName","name":"Darshan"}                          // join
{"action":"sendPublic","message":"Hello everyone!"}            // broadcast
{"action":"sendPrivate","to":"Rahul","message":"Hi Rahul"}     // private
```

## Deploy your own (CloudFormation)

Everything — Lambda, WebSocket API, routes, stage and IAM role — is in
[`cloudformation/chat-stack.yaml`](cloudformation/chat-stack.yaml).

1. AWS Console → **CloudFormation** → **Create stack** → With new resources
2. **Upload a template file** → `cloudformation/chat-stack.yaml`
3. Stack name: `lambda-websocket-chat`, acknowledge IAM resources, submit
4. When the stack reaches `CREATE_COMPLETE`, open the **Outputs** tab for
   your WebSocket URL
5. Put that URL in `index.html` (`WSS_URL`) and host the file anywhere
   static (GitHub Pages, S3, Amplify)

To remove everything: delete the stack.

## Test with wscat

```bash
npm install -g wscat
wscat -c wss://<api-id>.execute-api.<region>.amazonaws.com/production
{"action":"setName","name":"Darshan"}
{"action":"sendPublic","message":"Hello everyone!"}
{"action":"sendPrivate","to":"Rahul","message":"Hi Rahul"}
```

## Project structure

```
├── index.html                    # Chat UI (single file, no dependencies)
├── lambda/
│   └── index.js                  # Lambda handler for all 6 routes
├── cloudformation/
│   └── chat-stack.yaml           # Full infrastructure as code
└── frontend/
    ├── chat-test.html            # Same UI, for local testing
    └── chat-client.ts            # TypeScript client for a React app
```

## Notes

- Connected users are kept in a Lambda in-memory map for this demo.
  For production, store `connectionId → username` in DynamoDB so it works
  across Lambda containers.
- Two URLs after deploy: the **WebSocket URL** (`wss://...`) clients
  connect to, and the **connection URL** (`https://...`) Lambda uses to
  push messages via `postToConnection`.

## Author

**Darshan Patil** — DevOps / AWS Cloud Engineer
GitHub: https://github.com/darshanpatil8799 ·
LinkedIn: https://www.linkedin.com/in/darshan-devops

Based on the BiteSize Academy tutorial:
https://www.youtube.com/watch?v=BcWD-M2PJ-8
