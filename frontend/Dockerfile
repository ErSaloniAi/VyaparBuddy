# Stage 1: Build Vite React application
FROM node:20-alpine AS build-stage

ARG VITE_API_BASE_URL
ENV VITE_API_BASE_URL=$VITE_API_BASE_URL

WORKDIR /app

# Enable layer caching for npm packages
COPY package*.json ./
RUN --mount=type=cache,target=/root/.npm npm ci

COPY . .
RUN npm run build

# Stage 2: Serve static production assets via Nginx Unprivileged
FROM nginxinc/nginx-unprivileged:1.27-alpine AS production-stage

# Copy built assets from build stage
COPY --from=build-stage /app/dist /usr/share/nginx/html

# Copy customized Nginx server block configuration
COPY nginx.conf /etc/nginx/conf.d/default.conf

EXPOSE 8080

# Container healthcheck targeting Nginx health path (wget is pre-installed in BusyBox/Alpine)
HEALTHCHECK --interval=10s --timeout=5s --start-period=5s --retries=3 \
  CMD wget --quiet --tries=1 --spider http://127.0.0.1:8080/health || exit 1

CMD ["nginx", "-g", "daemon off;"]
