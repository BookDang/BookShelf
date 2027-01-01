# Build từ thư mục gốc: docker build -f .docker/api.Dockerfile .

FROM node:26-slim AS build
WORKDIR /repo
# Node 26 không kèm pnpm, phiên bản phải khớp packageManager trong package.json
RUN npm install -g pnpm@11.22.0

# Chép file khai báo trước để dùng lại cache khi chỉ sửa code
COPY package.json pnpm-workspace.yaml pnpm-lock.yaml ./
COPY apps/api/package.json apps/api/
RUN pnpm install --frozen-lockfile --filter api

COPY apps/api apps/api
RUN pnpm --filter api build
# Gom riêng dependency cần khi chạy vào /out
RUN pnpm --filter api deploy --prod --legacy /out

FROM node:26-slim
ENV NODE_ENV=production
WORKDIR /app
COPY --from=build /out/node_modules ./node_modules
COPY --from=build /repo/apps/api/package.json ./
COPY --from=build /repo/apps/api/dist ./dist
USER node
EXPOSE 3001
CMD ["node", "dist/main.js"]
