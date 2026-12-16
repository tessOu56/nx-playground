# Production image for Nest event-stack API (Cloud Run). Build from repo root:
#   docker build -f apps/api-server/Dockerfile -t nx-event-stack-api .
# syntax=docker/dockerfile:1

ARG NODE_VERSION=24
FROM node:${NODE_VERSION}-alpine AS base
RUN apk add --no-cache libc6-compat openssl
ENV HUSKY=0
ENV COREPACK_ENABLE_DOWNLOAD_PROMPT=0
ARG PNPM_VERSION=11.28.8
RUN corepack enable && corepack prepare "pnpm@${PNPM_VERSION}" --activate
WORKDIR /app

FROM base AS builder
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml nx.json tsconfig.base.json ./
COPY apps/api-server/package.json ./apps/api-server/
COPY apps/*/package.json ./apps/
COPY libs/*/package.json ./libs/
RUN pnpm install --frozen-lockfile --ignore-scripts
COPY . .
RUN pnpm exec prisma generate --schema=apps/api-server/prisma/schema.prisma
RUN pnpm exec nx build @nx-playground/api-server --configuration=production

FROM node:${NODE_VERSION}-alpine AS runner
RUN apk add --no-cache libc6-compat openssl
WORKDIR /app
RUN addgroup -g 1001 -S nodejs && adduser -S nestjs -u 1001 -G nodejs

COPY apps/api-server/docker/package.json ./package.json
RUN npm install --omit=dev --omit=optional && npm cache clean --force
ENV NODE_ENV=production
ENV HOST=0.0.0.0
ENV PORT=8080
COPY --from=builder /app/node_modules/.prisma ./node_modules/.prisma
COPY --from=builder /app/dist/apps/api-server ./dist/apps/api-server
COPY apps/api-server/prisma ./apps/api-server/prisma
RUN npx prisma generate --schema=apps/api-server/prisma/schema.prisma

COPY apps/api-server/docker/entrypoint.sh /entrypoint.sh
RUN chmod 0555 /entrypoint.sh && chown -R nestjs:nodejs /app

USER nestjs
EXPOSE 8080
ENTRYPOINT ["/entrypoint.sh"]