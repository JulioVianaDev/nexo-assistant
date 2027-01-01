# Run from the monorepo root (see docker-compose.prod.yaml)

# dist/ is platform-independent: build natively, without emulating the target architecture
FROM --platform=$BUILDPLATFORM node:22.17.0-alpine AS builder

WORKDIR /app

COPY package.json package-lock.json .npmrc ./
COPY apps/backend/package.json ./apps/backend/
COPY packages/types/package.json ./packages/types/

RUN npm ci --no-audit --no-fund

COPY packages/types ./packages/types
COPY apps/backend ./apps/backend

RUN npm run build -w @nexo/types \
 && npm run build -w @nexo/backend

FROM node:22.17.0-alpine AS production

WORKDIR /app

ENV NODE_ENV=production

COPY package.json package-lock.json .npmrc ./
COPY apps/backend/package.json ./apps/backend/
COPY packages/types/package.json ./packages/types/

RUN npm ci --omit=dev --no-audit --no-fund && npm cache clean --force

COPY --from=builder /app/packages/types/dist ./packages/types/dist
COPY --from=builder /app/apps/backend/dist ./apps/backend/dist
COPY --chmod=755 apps/backend/entrypoint.sh ./entrypoint.sh

USER node
WORKDIR /app/apps/backend

EXPOSE 8080

CMD ["/app/entrypoint.sh"]
