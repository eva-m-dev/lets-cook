FROM node:24-alpine AS build

WORKDIR /app

COPY package.json package-lock.json ./
RUN HUSKY=0 npm ci

COPY index.html vite.config.ts tsconfig.json tsconfig.app.json tsconfig.node.json postcss.config.js tailwind.config.js ./
COPY public/ ./public/
COPY src/ ./src/
RUN VITE_API_MODE=demo VITE_AI_MODE=mock VITE_BASE_PATH=/ npm run build

FROM nginxinc/nginx-unprivileged:stable-alpine

COPY --from=build /app/dist/ /usr/share/nginx/html/
EXPOSE 8080
