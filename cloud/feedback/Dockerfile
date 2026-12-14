FROM node:22-slim
WORKDIR /app
COPY package*.json ./
RUN npm ci --omit=dev
COPY server.mjs schema.sql ./
USER node
CMD ["node", "server.mjs"]
