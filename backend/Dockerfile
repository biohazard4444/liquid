FROM node:20-alpine AS base

# Install dependencies only
FROM base AS deps
WORKDIR /app
COPY backend/package.json backend/package-lock.json ./
COPY backend/prisma ./prisma/
RUN npm ci

# Generate Prisma client
RUN npx prisma generate

# Build
FROM base AS builder
WORKDIR /app/backend
COPY --from=deps /app/node_modules ./node_modules
COPY backend/ ./
COPY shared/ ../shared/
# Keep the repository layout intact so backend imports from ../shared resolve
# during compilation and in the compiled output.
RUN sed -i 's/"rootDir": "."/"rootDir": ".."/' tsconfig.json && \
    sed -i 's#"shared/\*\*/\*.ts"#"../shared/**/*.ts"#' tsconfig.json
RUN npm run build

# Production
FROM base AS runner
WORKDIR /app

ENV NODE_ENV=production

RUN addgroup --system --gid 1001 nodejs
RUN adduser --system --uid 1001 liquid

COPY --from=deps /app/node_modules ./node_modules
COPY --from=deps /app/prisma ./prisma
COPY --from=builder /app/backend/dist ./dist
COPY --from=builder /app/backend/package.json ./

# Keep SQLite database directory writable
RUN mkdir -p /app/prisma && chown -R liquid:nodejs /app/prisma

USER liquid

EXPOSE 4000

CMD ["sh", "-c", "npx prisma migrate deploy && if [ ! -f /app/prisma/.seeded ]; then npx prisma db seed && touch /app/prisma/.seeded; fi && node dist/backend/src/server.js"]
