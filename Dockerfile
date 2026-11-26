# Conteneur de la maquette (Azure Container Apps ou App Service pour conteneurs).
FROM node:22-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
ARG VITE_MODE_DONNEES=demo
ARG VITE_URL_PUBLIQUE=https://bento.interne/consulter
RUN npm test && npm run build

FROM nginx:1.27-alpine
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 8080
