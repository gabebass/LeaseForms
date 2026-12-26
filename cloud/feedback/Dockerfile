FROM node:22-slim
WORKDIR /app
COPY package*.json ./
RUN npm ci --omit=dev
COPY decisions.mjs decision-history.json development.mjs taxonomy.json taxonomy.mjs rules.mjs templates.mjs pricing.mjs ai-admin.mjs usage.mjs profiles.mjs documents.mjs leases.mjs interview.mjs field-admin.mjs library-model.mjs server.mjs admin.mjs questions.mjs shared-admin.mjs schema.sql clauses.mjs catalog.mjs ./
COPY import-r107.mjs r107-seed.json r107-hashes.json ./
COPY rekey.mjs clause-ids.json ./
COPY synchronization.mjs deploy-library.mjs release-manifest.json *-release.sql ./
COPY hvac-neglect-release.mjs hvac-filter-release.json shared-building-systems-tenant-damage-v2.json ./
USER node
CMD ["node", "server.mjs"]
