# Stage 1 — build the Vite assets
FROM node:20-alpine AS build
WORKDIR /app

COPY package.json package-lock.json* ./
RUN npm install

COPY . .
RUN npm run build

# Stage 2 — serve static assets with Nginx + reverse proxy /api → backend
FROM nginx:1.27-alpine

# Replace default site config with our Keep SPA + API proxy config
COPY nginx.conf /etc/nginx/conf.d/default.conf

# Copy built assets from stage 1
COPY --from=build /app/dist /usr/share/nginx/html

EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]
