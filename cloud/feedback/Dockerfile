FROM node:22-slim
WORKDIR /app
COPY package*.json ./
RUN npm ci --omit=dev
COPY server.mjs admin.mjs schema.sql clauses.mjs catalog.mjs ./
USER node
CMD ["node", "server.mjs"]
