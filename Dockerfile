# Builds the site and serves it, together with the small server for the sync. No secrets, nothing to configure.
# The database lies in /data. Without a volume there, it is gone with every new version.
FROM node:24-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --include=dev --no-audit --no-fund
COPY . .
RUN npm run build

FROM nginx:alpine
# Node alone, without npm. The server needs no packages.
RUN apk add --no-cache libstdc++ && mkdir /data && chown nginx:nginx /data
COPY --from=build /usr/local/bin/node /usr/local/bin/node
COPY server /srv/server
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html
VOLUME /data
EXPOSE 80
STOPSIGNAL SIGTERM
ENTRYPOINT []
CMD ["/srv/server/start.sh"]
HEALTHCHECK --interval=5s --timeout=3s --retries=12 CMD wget -q -O /dev/null http://127.0.0.1/ && wget -q -O /dev/null http://127.0.0.1/api/health
