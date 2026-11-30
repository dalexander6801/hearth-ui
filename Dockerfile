# The Hearth UI, built and served by nginx, which also passes /api and the /hub WebSocket
# through to hearth-services. Build from the repository root:
#   docker build -t hearth-ui .
# Not yet built on a Pi.
FROM node:24-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
RUN npm run build

FROM nginx:1.27-alpine
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 8080
