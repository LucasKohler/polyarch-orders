# Multi-stage for Catalog Service (Node 26 + NestJS 11)
# Hexagonal + Mongoose + kafkajs + Outbox

FROM node:26-alpine AS base
WORKDIR /app
EXPOSE 3000

FROM node:26-alpine AS deps
WORKDIR /app
COPY package*.json ./
RUN npm install --production && npm cache clean --force

FROM node:26-alpine AS build
WORKDIR /app
COPY package*.json ./
RUN npm install
COPY . .
RUN npm run build

FROM base AS production
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY --from=build /app/dist ./dist
COPY package*.json ./
# For dev hot reload in compose we can override, but prod:
CMD ["node", "dist/main.js"]
