# Multi-stage Dockerfile for Daily-Verse-Bot

# 1) Builder - install deps and build client + server bundle
FROM node:20-bullseye AS builder
WORKDIR /app

# copy package files first for npm ci caching
COPY package.json package-lock.json ./

# copy everything
COPY . .

# install dependencies and build
RUN npm ci --legacy-peer-deps && npm run build

# 2) Production image - slim runtime with necessary libs for puppeteer
FROM node:20-bullseye-slim

# required packages for puppeteer / chromium
RUN apt-get update \
  && apt-get install -y --no-install-recommends \
    ca-certificates \
    fonts-liberation \
    libasound2 \
    libatk1.0-0 \
    libc6 \
    libcairo2 \
    libcups2 \
    libdbus-1-3 \
    libexpat1 \
    libfontconfig1 \
    libgconf-2-4 \
    libgdk-pixbuf2.0-0 \
    libglib2.0-0 \
    libgtk-3-0 \
    libnspr4 \
    libnss3 \
    libpango-1.0-0 \
    libx11-6 \
    libx11-xcb1 \
    libxcb1 \
    libxcomposite1 \
    libxcursor1 \
    libxdamage1 \
    libxext6 \
    libxfixes3 \
    libxi6 \
    libxrandr2 \
    libxrender1 \
    libxss1 \
    libxtst6 \
    wget \
    gnupg \
  && rm -rf /var/lib/apt/lists/*

WORKDIR /app

# copy built artifacts from builder
COPY --from=builder /app/dist ./dist
COPY --from=builder /app/package.json ./package.json
# copy production node_modules from builder to avoid reinstalling
COPY --from=builder /app/node_modules ./node_modules

ENV NODE_ENV=production
ENV PORT=5050

EXPOSE 5050

CMD ["node", "dist/index.cjs"]
