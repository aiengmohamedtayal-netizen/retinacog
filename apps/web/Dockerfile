FROM node:22-alpine AS build
RUN corepack enable
WORKDIR /repo
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY apps/web/package.json apps/web/package.json
RUN pnpm install --frozen-lockfile --filter @retinacog/web...
COPY apps/web apps/web
ARG VITE_API_BASE_URL=http://localhost:8000
ENV VITE_ANALYSIS_MODE=http \
    VITE_API_BASE_URL=${VITE_API_BASE_URL}
RUN pnpm --filter @retinacog/web build

FROM nginx:1.27-alpine
COPY apps/web/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /repo/apps/web/dist /usr/share/nginx/html
EXPOSE 80
