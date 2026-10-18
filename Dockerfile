# syntax=docker/dockerfile:1.7
# Build context: this repository's root.  docker build -t stayledger-web .
FROM node:24.22.0-bookworm-slim AS build
ENV PNPM_HOME=/pnpm PATH=/pnpm:$PATH COREPACK_ENABLE_DOWNLOAD_PROMPT=0 NG_CLI_ANALYTICS=false
RUN corepack enable pnpm
WORKDIR /repo
COPY pnpm-workspace.yaml pnpm-lock.yaml package.json ./
COPY contracts/package.json contracts/
RUN pnpm install --frozen-lockfile
COPY . .
RUN pnpm build

FROM nginx:1.31.2
# Rendered at start-up with envsubst; only variables set in the environment are replaced.
ENV API_UPSTREAM=http://api:3000
COPY nginx.conf.template /etc/nginx/templates/default.conf.template
COPY --from=build /repo/dist/web/browser /usr/share/nginx/html
EXPOSE 80
