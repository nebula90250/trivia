FROM node:24-alpine
WORKDIR /app
COPY data/ ./data/
COPY public/ ./public/
COPY server.js media.js game.js questions.js package.json ./
ENV HOST=0.0.0.0 PORT=3000
USER node
CMD ["node", "server.js"]
