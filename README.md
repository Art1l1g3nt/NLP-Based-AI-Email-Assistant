# NLP based AI Email Assistant

An AI-assisted email workspace that uses natural language processing to help
users review messages, draft replies, interact by voice, and retain preferences.
The project is built with React, TypeScript, and Vite, with Gemini and Gmail
integrations.

## Features

- Natural-language email assistance and reply drafting with Gemini
- Gmail connection and email management
- Voice input and spoken responses
- User preference and writing-style memory

## Local setup

Requirements: Node.js and npm.

```sh
git clone https://github.com/Art1l1g3nt/NLP-Based-AI-Email-Assistant.git
cd NLP-Based-AI-Email-Assistant
npm install
npm run dev
```

Create a production build with `npm run build`.

## Credentials

Do not commit API keys, OAuth client secrets, access tokens, or `.env` files.
Enter your Gemini API key in the app settings; the app stores it in that
browser's local storage. Gmail access requires OAuth configuration. A Google
OAuth client ID is a public identifier, but client secrets must never be
embedded in a browser app or committed to source control. Revoke and replace
any real secret that has been shared.
