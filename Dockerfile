# ---- Dependencies ----
FROM node:20-alpine AS deps
RUN apk add --no-cache libc6-compat
WORKDIR /app

COPY package.json package-lock.json ./
ENV NODE_ENV=development
RUN npm ci
ENV NODE_ENV=production

# ---- Builder ----
FROM node:20-alpine AS builder
WORKDIR /app

COPY --from=deps /app/node_modules ./node_modules
COPY . .

RUN npm run build

# ---- Runner ----
FROM node:20-alpine AS runner
WORKDIR /app

ENV NODE_ENV=production

# Copy built output
COPY --from=builder /app/dist ./dist
# Copy root public folder (sitemap, robots, etc.)
COPY --from=builder /app/public ./public
# Restaurant configs, picked at runtime with SITE_CONFIG
COPY --from=builder /app/sites ./sites
# Also copy Vite-built public assets to merge both
COPY --from=builder /app/dist/public ./public
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/package.json ./

# Build timestamp for cache busting: 2026-03-09

EXPOSE 5000
ENV PORT=5000
ENV HOSTNAME="0.0.0.0"

CMD ["node", "dist/index.js"]
