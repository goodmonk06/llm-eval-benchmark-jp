# Build stage
FROM node:20-alpine AS builder

WORKDIR /app

# Copy package files
COPY package*.json ./
COPY tsconfig.json ./

# Install dependencies
RUN npm ci

# Copy source code
COPY src ./src
COPY tests ./tests

# Build TypeScript
RUN npm run build

# Production stage
FROM node:20-alpine

WORKDIR /app

# Copy package files
COPY package*.json ./

# Install production dependencies only
RUN npm ci --only=production

# Copy built files from builder
COPY --from=builder /app/dist ./dist
COPY --from=builder /app/tests ./tests

# Create results directory
RUN mkdir -p /app/results

# Set environment
ENV NODE_ENV=production

# Run as non-root user
USER node

# Default command
ENTRYPOINT ["node", "dist/cli.js"]
CMD ["--help"]
