# Caddy serves the React app (built on your machine by deploy.sh) and proxies /api to Spring Boot.
FROM caddy:2-alpine
COPY build/dist /srv
