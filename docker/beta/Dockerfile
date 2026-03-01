# Multi-stage build for NestJS + Puppeteer
# Hỗ trợ cross-platform build từ Mac M1/M2 cho server AMD64

###################
# BUILD FOR LOCAL DEVELOPMENT
###################
FROM node:18-slim AS development

# Set timezone
ENV TZ=Asia/Ho_Chi_Minh
RUN ln -snf /usr/share/zoneinfo/$TZ /etc/localtime && echo $TZ > /etc/timezone

# Install system dependencies cho Puppeteer và Chrome
RUN apt-get update && apt-get install -y \
    # Build tools
    libssl-dev \
    make \
    g++ \
    python3 \
    # Chrome dependencies cho Puppeteer
    wget \
    gnupg \
    ca-certificates \
    fonts-liberation \
    libasound2 \
    libatk-bridge2.0-0 \
    libatk1.0-0 \
    libc6 \
    libcairo-gobject2 \
    libcairo2 \
    libcups2 \
    libdbus-1-3 \
    libexpat1 \
    libfontconfig1 \
    libgbm1 \
    libgcc1 \
    libglib2.0-0 \
    libgtk-3-0 \
    libnspr4 \
    libnss3 \
    libpango-1.0-0 \
    libpangocairo-1.0-0 \
    libstdc++6 \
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
    lsb-release \
    xdg-utils \
    --no-install-recommends \
    && rm -rf /var/lib/apt/lists/*

# Install Chrome stable cho Puppeteer
RUN wget -q -O - https://dl.google.com/linux/linux_signing_key.pub | apt-key add - \
    && sh -c 'echo "deb [arch=amd64] http://dl.google.com/linux/chrome/deb/ stable main" >> /etc/apt/sources.list.d/google.list' \
    && apt-get update \
    && apt-get install -y google-chrome-stable \
    && rm -rf /var/lib/apt/lists/*

# Create app directory
WORKDIR /usr/src/app

# Tạo thư mục logs và cấp quyền cho user node
RUN mkdir -p /usr/src/app/logs \
    && chown -R node:node /usr/src/app

# Copy package.json only (không cần package-lock.json)
COPY --chown=node:node package.json ./

# Set npm config cho performance tốt hơn
RUN npm config set fund false \
    && npm config set audit false \
    && npm config set optional false

# Install dependencies với npm install (không dùng npm ci)
# Sử dụng --legacy-peer-deps nếu có conflict
RUN npm install --production=false

# Copy source code
COPY --chown=node:node . .

# Generate Prisma client
RUN npx prisma generate

# Set Puppeteer config
ENV PUPPETEER_SKIP_CHROMIUM_DOWNLOAD=true
ENV PUPPETEER_EXECUTABLE_PATH=/usr/bin/google-chrome-stable

# Expose port
EXPOSE 9000

# Use node user
USER node

# Default command cho development
CMD ["npm", "run", "start:dev"]

###################
# BUILD FOR PRODUCTION
###################
FROM node:18-slim AS build

# Cài build tools đầy đủ để tránh lỗi native modules
RUN apt-get update && apt-get install -y \
    build-essential \
    python3 \
    pkg-config \
    libssl-dev \
    make \
    g++ \
    --no-install-recommends \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /usr/src/app

# Copy package files
COPY --chown=node:node package*.json ./
COPY --chown=node:node tsconfig*.json ./

# Cài dependencies (bao gồm dev để build)
RUN npm install

# Copy toàn bộ source
COPY --chown=node:node . .

# Generate Prisma client
RUN npx prisma generate

# Build ứng dụng
RUN npm run build

# Xoá devDependencies + source code không cần thiết
RUN npm prune --omit=dev && \
    rm -rf src/ test/ *.md

USER node

###################
# PRODUCTION IMAGE
###################
FROM node:18-slim AS production

# Install runtime dependencies cho Puppeteer
RUN apt-get update && apt-get install -y \
    wget \
    gnupg \
    ca-certificates \
    fonts-liberation \
    libasound2 \
    libatk-bridge2.0-0 \
    libatk1.0-0 \
    libc6 \
    libcairo-gobject2 \
    libcairo2 \
    libcups2 \
    libdbus-1-3 \
    libexpat1 \
    libfontconfig1 \
    libgbm1 \
    libgcc1 \
    libglib2.0-0 \
    libgtk-3-0 \
    libnspr4 \
    libnss3 \
    libpango-1.0-0 \
    libpangocairo-1.0-0 \
    libstdc++6 \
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
    lsb-release \
    xdg-utils \
    --no-install-recommends \
    && rm -rf /var/lib/apt/lists/*

# Install Chrome
RUN wget -q -O - https://dl.google.com/linux/linux_signing_key.pub | apt-key add - \
    && sh -c 'echo "deb [arch=amd64] http://dl.google.com/linux/chrome/deb/ stable main" >> /etc/apt/sources.list.d/google.list' \
    && apt-get update \
    && apt-get install -y google-chrome-stable \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /usr/src/app

# Tạo thư mục logs và cấp quyền cho user node (QUAN TRỌNG - thêm dòng này)
RUN mkdir -p /usr/src/app/logs \
    && chown -R node:node /usr/src/app

# Copy built application từ build stage
COPY --chown=node:node --from=build /usr/src/app/node_modules ./node_modules
COPY --chown=node:node --from=build /usr/src/app/dist ./dist
COPY --chown=node:node --from=build /usr/src/app/package.json ./
COPY --chown=node:node --from=build /usr/src/app/prisma ./prisma
COPY --chown=node:node --from=build /usr/src/app/certificates ./certificates

# Set Puppeteer environment
ENV PUPPETEER_SKIP_CHROMIUM_DOWNLOAD=true
ENV PUPPETEER_EXECUTABLE_PATH=/usr/bin/google-chrome-stable
ENV NODE_ENV=production

EXPOSE 9000

USER node

CMD ["node", "dist/main.js"]