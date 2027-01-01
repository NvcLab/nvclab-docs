# syntax=docker/dockerfile:1.19
# check=error=true

FROM --platform=$BUILDPLATFORM node:24-bookworm-slim@sha256:57701ab7c5e907b8a28c043c4ae5dad66156fc2016bc05602f07d688cf2c0202 AS docs-build
WORKDIR /src
ENV NPM_CONFIG_AUDIT=false \
    NPM_CONFIG_FUND=false \
    NPM_CONFIG_UPDATE_NOTIFIER=false

COPY package.json package-lock.json ./
RUN --mount=type=cache,target=/root/.npm \
    npm ci --no-audit --no-fund

COPY astro.config.mjs ec.config.mjs tsconfig.json ./
COPY public ./public
COPY scripts ./scripts
COPY src ./src
RUN npm run check && npm run build

FROM --platform=$BUILDPLATFORM golang:1.24-bookworm@sha256:1a6d4452c65dea36aac2e2d606b01b4a029ec90cc1ae53890540ce6173ea77ac AS server-build
ARG TARGETOS
ARG TARGETARCH
WORKDIR /src/server
COPY server/go.mod ./
COPY server/main.go ./
RUN --mount=type=cache,target=/root/.cache/go-build \
    CGO_ENABLED=0 GOOS=${TARGETOS:-linux} GOARCH=${TARGETARCH:-amd64} \
    go build -trimpath -ldflags="-s -w" -o /out/server .

FROM gcr.io/distroless/static-debian13:nonroot@sha256:8ce6dd87e9823c5b48dcfb2c8604714ccb351ce59607327bcc4957448da279b5 AS runtime
LABEL org.opencontainers.image.title="NvcLab Docs" \
      org.opencontainers.image.description="Unified versioned documentation portal for NvcLab projects (docs.nvclab.com)" \
      org.opencontainers.image.source="https://github.com/NvcLab/nvclab-docs" \
      org.opencontainers.image.licenses="MIT"

WORKDIR /srv
COPY --from=server-build --chown=65532:65532 /out/server /server
COPY --from=docs-build --chown=65532:65532 /src/dist /srv/www

EXPOSE 8080
STOPSIGNAL SIGTERM
USER 65532:65532

HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
    CMD ["/server", "-healthcheck"]

ENTRYPOINT ["/server"]
