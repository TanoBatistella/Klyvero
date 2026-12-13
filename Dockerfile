FROM node:22-alpine AS web
WORKDIR /app/frontend
COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci
COPY frontend/ ./
RUN npm run build

FROM node:22-alpine
ENV NODE_ENV=production
WORKDIR /app
COPY backend/package.json backend/package-lock.json ./backend/
RUN npm ci --prefix backend --omit=dev
COPY backend/src ./backend/src
COPY backend/scripts ./backend/scripts
COPY db ./db
COPY --from=web /app/frontend/dist ./frontend/dist
USER node
EXPOSE 4000
CMD ["node", "backend/src/server.js"]
