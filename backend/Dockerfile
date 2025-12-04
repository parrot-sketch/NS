# Multi-stage Dockerfile for BKG-Stock Backend
# Supports both development and production builds

FROM node:20-alpine AS base

# Install dependencies for Prisma, native modules, and system libraries
# Python3, make, and g++ are required for compiling native modules like bcrypt
RUN apk add --no-cache \
    python3 \
    make \
    g++ \
    libc6-compat \
    openssl \
    postgresql-client \
    && ln -sf python3 /usr/bin/python

WORKDIR /app

# ================================
# Dependencies Stage
# ================================
FROM base AS deps

COPY package.json package-lock.json* ./
RUN npm ci

# Rebuild native modules to ensure they're compiled for the correct architecture
RUN npm rebuild bcrypt --build-from-source || echo "Warning: bcrypt rebuild failed, using pre-built version"

# ================================
# Builder Stage
# ================================
FROM base AS builder

WORKDIR /app

# Copy dependencies
COPY --from=deps /app/node_modules ./node_modules

# Copy source code
COPY . .

# Generate Prisma Client
RUN npx prisma generate

# Build application
RUN npm run build

# Compile seed file for production use
RUN npx tsc prisma/seed.ts --outDir dist/prisma --esModuleInterop --skipLibCheck --module commonjs --target ES2020 --moduleResolution node --resolveJsonModule || echo "Seed compilation skipped"

# ================================
# Development Stage
# ================================
FROM base AS development

WORKDIR /app

# Install development dependencies
COPY package.json package-lock.json* ./
RUN npm ci

# Copy TypeScript and NestJS config files
COPY tsconfig.json ./
COPY nest-cli.json ./

# Copy Prisma schema
COPY prisma ./prisma

# Generate Prisma Client
RUN npx prisma generate

# Create entrypoint script
COPY docker-entrypoint.sh /usr/local/bin/
RUN chmod +x /usr/local/bin/docker-entrypoint.sh

# Expose port
EXPOSE 3001

# Use entrypoint for migrations
ENTRYPOINT ["docker-entrypoint.sh"]

# Default command
CMD ["npm", "run", "start:dev"]

# ================================
# Production Stage
# ================================
FROM base AS production

WORKDIR /app

ENV NODE_ENV=production

# Create non-root user
RUN addgroup --system --gid 1001 nodejs && \
    adduser --system --uid 1001 nestjs

# Copy built application
COPY --from=builder --chown=nestjs:nodejs /app/dist ./dist
COPY --from=builder --chown=nestjs:nodejs /app/node_modules ./node_modules
COPY --from=builder --chown=nestjs:nodejs /app/package.json ./package.json
COPY --from=builder --chown=nestjs:nodejs /app/prisma ./prisma
COPY --from=builder --chown=nestjs:nodejs /app/scripts ./scripts

# Verify native modules are present and can be used
# This catches segfault issues during build time
RUN node -e " \
  const bcrypt = require('bcrypt'); \
  console.log('✓ bcrypt module loaded'); \
  bcrypt.hashSync('test', 10); \
  console.log('✓ bcrypt.hashSync works'); \
  console.log('✅ bcrypt module verified'); \
" || (echo "ERROR: bcrypt module verification failed - this will cause segfaults!" && exit 1)

# Install tsx for running TypeScript seed file in production
RUN npm install -g tsx

# Create entrypoint script
COPY docker-entrypoint.sh /usr/local/bin/
RUN chmod +x /usr/local/bin/docker-entrypoint.sh

# Switch to non-root user
USER nestjs

# Expose port
EXPOSE 3001

ENV PORT=3001
# Set Node.js options to prevent memory issues and improve stability
ENV NODE_OPTIONS="--max-old-space-size=512 --enable-source-maps"

# Health check
HEALTHCHECK --interval=30s --timeout=10s --start-period=40s --retries=3 \
  CMD wget --no-verbose --tries=1 --spider http://localhost:3001/health || exit 1

# Use entrypoint for migrations
ENTRYPOINT ["docker-entrypoint.sh"]

# Start application
CMD ["node", "dist/src/main"]
