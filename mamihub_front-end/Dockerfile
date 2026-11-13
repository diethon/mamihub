FROM node:22.22.3-bookworm-slim AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
ARG VITE_GOOGLE_CLIENT_ID
ARG VITE_FACEBOOK_URL=""
ARG VITE_TIKTOK_URL=""
ARG VITE_TERMS_URL=""
ARG VITE_PRIVACY_URL=""
ARG VITE_CONTACT_URL=""
ARG VITE_SUPPORT_EMAIL=""
ARG VITE_API_URL=/api
ARG VITE_SITE_URL=https://app.mamihub.shop
ENV VITE_API_URL=${VITE_API_URL}
ENV VITE_FACEBOOK_URL=${VITE_FACEBOOK_URL}
ENV VITE_TIKTOK_URL=${VITE_TIKTOK_URL}
RUN npm run build

FROM caddy:2.11.2-alpine AS runtime
COPY Caddyfile /etc/caddy/Caddyfile
COPY --from=build /app/dist /srv
EXPOSE 80 443 443/udp
