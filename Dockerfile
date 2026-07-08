FROM node:12.22-alpine

RUN apk update && apk add --no-cache bash git openssh tzdata

WORKDIR /app

COPY etc etc
COPY lib lib
COPY package*.json ./
COPY serve.js serve.js
COPY app.js app.js

RUN mkdir scenarios
RUN npm ci --production

# solution for core-js postinstall script hang up
# https://github.com/zloirock/core-js/issues/673#issuecomment-550199917
RUN npm config set unsafe-perm true

# Increase the default V8 heap for scenario workloads that spawn many child processes.
# Can be overridden at runtime via docker-compose.
ENV NODE_OPTIONS="--max-old-space-size=8192"

CMD npm start
