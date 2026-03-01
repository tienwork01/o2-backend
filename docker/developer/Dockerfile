###################
# BUILD FOR LOCAL DEVELOPMENT
###################
FROM node:18-slim
RUN apt-get update && apt-get install libssl-dev -y --no-install-recommends && apt-get install make

RUN apt-get update && apt-get install -y --no-install-recommends \
  fonts-liberation \
  libasound2 \
  libatk-bridge2.0-0 \
  libatk1.0-0 \
  libcups2 \
  libdrm2 \
  libgbm1 \
  libgtk-3-0 \
  libnspr4 \
  libnss3 \
  libx11-xcb1 \
  libxcomposite1 \
  libxdamage1 \
  libxrandr2 \
  xdg-utils \
  libu2f-udev \
  libxshmfence1 \
  libglu1-mesa \
  chromium \
  && apt-get clean \
  && rm -rf /var/lib/apt/lists/*

# Create app directory in container
# WORKDIR /home/node/app

# Copy application dependency manifests to the container image.
# A wildcard is used to ensure copying both package.json AND package-lock.json (when available).
# Copying this first prevents re-running npm install on every code change.
COPY --chown=node:node package*.json ./

# Install app dependencies using the `npm ci` command instead of `npm install`
# RUN npm ci
RUN npm install 

# Bundle app source
COPY --chown=node:node . .
RUN  npx prisma generate

# Expose port 9000
EXPOSE 9000

ENV PUPPETEER_SKIP_CHROMIUM_DOWNLOAD=true
ENV PUPPETEER_EXECUTABLE_PATH="/usr/bin/chromium"

# Use the node user from the image (instead of the root user)
USER node

# ENTRYPOINT [ "npm", "run", "start:dev" ]