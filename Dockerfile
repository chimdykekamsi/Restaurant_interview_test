# ---- Base image ----
FROM node:18-alpine

# ---- Set working directory ----
WORKDIR /app

# ---- Install dependencies ----
COPY package*.json ./
RUN npm install

# ---- Copy source ----
COPY . .

# ---- Generate Prisma client ----
RUN npx prisma generate

# ---- Build TypeScript ----
RUN npm run build

# ---- Expose port ----
EXPOSE 3000

# ---- Start server ----
CMD ["node", "dist/server.js"]
