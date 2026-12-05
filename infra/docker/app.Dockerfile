# Development only (ADR-0001): the "full" profile of compose.yaml runs the
# built apps behind nginx, laid out like the VPS. The VPS runs the same build
# without Docker (#18). One image serves the api, web and migrate services.

# Same major version as .nvmrc and the VPS (ADR-0001)
FROM node:26-slim

ENV NEXT_TELEMETRY_DISABLED=1

WORKDIR /repo

# Node 26 no longer ships Corepack: install the pnpm version pinned in
# "packageManager" of package.json, like CI does
COPY package.json ./
RUN npm install --global "pnpm@$(node -p "require('./package.json').packageManager.split('@')[1]")"

COPY . .
RUN pnpm install --frozen-lockfile \
 && pnpm build \
 # Next.js standalone output does not include static files (overview section 13)
 && cp -r apps/web/.next/static apps/web/.next/standalone/apps/web/.next/static \
 && if [ -d apps/web/public ]; then cp -r apps/web/public apps/web/.next/standalone/apps/web/public; fi

USER node
