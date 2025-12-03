# Multi-stage Dockerfile for Next.js Frontend
# Supports both development and production builds

FROM node:20-alpine AS base

# Install dependencies only when needed
FROM base AS deps
RUN apk add --no-cache libc6-compat
WORKDIR /app

# Copy package files
COPY package.json package-lock.json* ./
RUN npm ci

# Development stage (for hot reload)
FROM base AS development

# Create non-root user for development
# Use UID/GID 1000 which is common for first user on Linux systems
# This can be overridden with build args if needed
ARG USER_ID=1000
ARG GROUP_ID=1000

# Create group and user with specified UID/GID
# Use a simpler approach: create if doesn't exist, ignore errors
RUN addgroup -g ${GROUP_ID} -S nodejs 2>/dev/null || \
    (getent group ${GROUP_ID} >/dev/null 2>&1 && echo "Group exists") || true
RUN adduser -u ${USER_ID} -S nextjs -G nodejs 2>/dev/null || \
    (getent passwd ${USER_ID} >/dev/null 2>&1 && echo "User exists") || \
    adduser -S nextjs -G nodejs

WORKDIR /app

# Copy package files and install dependencies
COPY --from=deps /app/node_modules ./node_modules

# Copy source code
COPY . .

# Create entrypoint script for permission fixes
# This script runs as root to fix permissions, then switches to nextjs user
RUN echo '#!/bin/sh' > /usr/local/bin/docker-entrypoint.sh && \
    echo 'set -e' >> /usr/local/bin/docker-entrypoint.sh && \
    echo '' >> /usr/local/bin/docker-entrypoint.sh && \
    echo '# Fix permissions for .next directory if it exists (from volume mount)' >> /usr/local/bin/docker-entrypoint.sh && \
    echo 'if [ -d "/app/.next" ]; then' >> /usr/local/bin/docker-entrypoint.sh && \
    echo '  chown -R nextjs:nodejs /app/.next 2>/dev/null || true' >> /usr/local/bin/docker-entrypoint.sh && \
    echo 'fi' >> /usr/local/bin/docker-entrypoint.sh && \
    echo '' >> /usr/local/bin/docker-entrypoint.sh && \
    echo '# Ensure we can write to .next directory' >> /usr/local/bin/docker-entrypoint.sh && \
    echo 'mkdir -p /app/.next' >> /usr/local/bin/docker-entrypoint.sh && \
    echo 'chown -R nextjs:nodejs /app/.next 2>/dev/null || true' >> /usr/local/bin/docker-entrypoint.sh && \
    echo '' >> /usr/local/bin/docker-entrypoint.sh && \
    echo '# Fix ownership of app directory (in case of volume mounts)' >> /usr/local/bin/docker-entrypoint.sh && \
    echo 'chown -R nextjs:nodejs /app 2>/dev/null || true' >> /usr/local/bin/docker-entrypoint.sh && \
    echo '' >> /usr/local/bin/docker-entrypoint.sh && \
    echo '# Switch to nextjs user and execute the command' >> /usr/local/bin/docker-entrypoint.sh && \
    echo 'exec su-exec nextjs "$@"' >> /usr/local/bin/docker-entrypoint.sh && \
    chmod +x /usr/local/bin/docker-entrypoint.sh

# Install su-exec for user switching in entrypoint
RUN apk add --no-cache su-exec

# Set ownership of app directory (for files copied during build)
# Be tolerant if the user/group doesn't exist in some environments.
RUN chown -R nextjs:nodejs /app 2>/dev/null || true

# Note: We stay as root so entrypoint can fix permissions
# The entrypoint will switch to nextjs user before running the command

EXPOSE 3000

ENTRYPOINT ["docker-entrypoint.sh"]
CMD ["npm", "run", "dev"]

# Rebuild the source code only when needed
FROM base AS builder

WORKDIR /app

# Copy dependencies
COPY --from=deps /app/node_modules ./node_modules

# Copy source code
COPY . .

# Build as root (simpler for now, we'll switch to non-root in production stage)

# Set build-time environment variables
ARG NEXT_PUBLIC_API_BASE_URL
ARG NEXT_PUBLIC_AUTH_ONLY_MODE=false
ENV NEXT_PUBLIC_API_BASE_URL=${NEXT_PUBLIC_API_BASE_URL:-http://localhost:3002/api}
ENV NEXT_PUBLIC_AUTH_ONLY_MODE=${NEXT_PUBLIC_AUTH_ONLY_MODE}

# Build Next.js application
RUN npm run build

# Production image, copy all the files and run next
FROM base AS runner
WORKDIR /app

ARG NEXT_PUBLIC_AUTH_ONLY_MODE=false

ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
ENV NEXT_PUBLIC_AUTH_ONLY_MODE=${NEXT_PUBLIC_AUTH_ONLY_MODE}

RUN addgroup --system --gid 1001 nodejs
RUN adduser --system --uid 1001 nextjs

# Copy necessary files
COPY --from=builder /app/public ./public
COPY --from=builder /app/.next/standalone ./
COPY --from=builder /app/.next/static ./.next/static

USER nextjs

EXPOSE 3000

ENV PORT=3000
ENV HOSTNAME="0.0.0.0"

CMD ["node", "server.js"]

