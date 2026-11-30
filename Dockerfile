FROM node:22-trixie-slim AS build

WORKDIR /app

COPY package.json package-lock.json ./
COPY client/package.json ./client/package.json
COPY server/package.json ./server/package.json
COPY shared/package.json ./shared/package.json
RUN npm ci

COPY . .
RUN npm run build

FROM node:22-trixie-slim AS backend

WORKDIR /app
ENV NODE_ENV=development
ENV PORT=3001

COPY package.json package-lock.json ./
COPY client/package.json ./client/package.json
COPY server/package.json ./server/package.json
COPY shared/package.json ./shared/package.json
RUN npm ci --omit=dev --workspace=@nammafix/server --workspace=@nammafix/shared --include-workspace-root=false \
    && npm cache clean --force

COPY --from=build /app/server/dist ./server/dist
COPY --from=build /app/shared/dist ./shared/dist
COPY --from=build /app/server/src/db/migrations ./server/dist/db/migrations

USER node
EXPOSE 3001
CMD ["node", "server/dist/index.js"]

FROM nginx:stable AS frontend

COPY deploy/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/client/dist /usr/share/nginx/html

EXPOSE 80
