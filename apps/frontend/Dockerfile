# Build stage: run from the monorepo root (see docker-compose.prod.yaml)
# The build output is platform-independent: build natively, without emulating ARM
FROM --platform=$BUILDPLATFORM node:22.17.0-alpine AS builder

WORKDIR /app

COPY package.json package-lock.json .npmrc ./
COPY apps/frontend/package.json ./apps/frontend/
COPY packages/types/package.json ./packages/types/

RUN npm ci --no-audit --no-fund

COPY packages/types ./packages/types
COPY apps/frontend ./apps/frontend

# Same domain for the site and the API: nginx.conf forwards /v1 and /ws/socket.io
ENV VITE_NESTJS_URL=/v1

RUN npm run build -w @nexo/types \
 && npm run build -w @nexo/frontend

FROM nginx:alpine

COPY apps/frontend/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=builder /app/apps/frontend/build /usr/share/nginx/html

EXPOSE 80
