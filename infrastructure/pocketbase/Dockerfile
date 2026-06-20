FROM alpine:3.21
ARG PB_VERSION=0.36.7

RUN apk add --no-cache ca-certificates unzip wget

RUN wget -q "https://github.com/pocketbase/pocketbase/releases/download/v${PB_VERSION}/pocketbase_${PB_VERSION}_linux_amd64.zip" \
    && unzip "pocketbase_${PB_VERSION}_linux_amd64.zip" -d /pb/ \
    && rm "pocketbase_${PB_VERSION}_linux_amd64.zip"

COPY pb_migrations/ /pb/pb_migrations/
COPY pb_hooks/ /pb/pb_hooks/

# Run as an unprivileged user (defense-in-depth)
RUN addgroup -S pb && adduser -S -G pb pb \
    && mkdir -p /pb/pb_data && chown -R pb:pb /pb
USER pb

EXPOSE 8090

CMD ["/pb/pocketbase", "serve", "--http=0.0.0.0:8090"]
