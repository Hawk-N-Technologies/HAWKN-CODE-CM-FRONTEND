# ---------- BUILD STAGE ----------
FROM node:20-alpine AS builder

WORKDIR /src

# Copy source from build context (can be either root or HuskLedger)
COPY . /src

# Automatically select HuskLedger directory if running from root context
WORKDIR /app
RUN if [ -d "/src/HuskLedger" ]; then \
      echo "Building from root directory context -> copying HuskLedger files..."; \
      cp -r /src/HuskLedger/. /app/; \
    else \
      echo "Building from inside HuskLedger context..."; \
      cp -r /src/. /app/; \
    fi && \
    rm -rf /src /app/node_modules /app/dist

WORKDIR /app

# Install dependencies and build production SPA
RUN npm ci || npm install
RUN npm run build

# ---------- NGINX STAGE ----------
FROM nginx:stable-alpine

WORKDIR /usr/share/nginx/html

RUN rm -f /etc/nginx/conf.d/default.conf

# Copy production nginx configuration from builder stage
COPY --from=builder /app/deploy/nginx.docker.conf /etc/nginx/conf.d/default.conf

# Copy build output from builder stage
COPY --from=builder /app/dist ./

EXPOSE 32450

CMD ["nginx", "-g", "daemon off;"]
