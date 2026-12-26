FROM node:22-alpine

LABEL io.modelcontextprotocol.server.name="com.pubbias/mcp" \
      org.opencontainers.image.title="PubBias Clinical Trial Denominator Audit MCP Bridge" \
      org.opencontainers.image.description="Keyless non-root stdio <-> Streamable HTTP MCP bridge for PubBias (https://pubbias.com)" \
      org.opencontainers.image.url="https://pubbias.com" \
      org.opencontainers.image.source="https://github.com/pubbias/pubbias-agent-starter" \
      org.opencontainers.image.version="1.2.0" \
      org.opencontainers.image.licenses="MIT"

WORKDIR /app

COPY --chown=node:node package.json ./package.json
COPY --chown=node:node bin/pubbias-mcp.mjs ./bin/pubbias-mcp.mjs

RUN chmod 0755 /app/bin/pubbias-mcp.mjs

ENV NODE_ENV=production \
    PUBBIAS_MCP_URL=https://pubbias.com/mcp

USER node

ENTRYPOINT ["node", "/app/bin/pubbias-mcp.mjs"]
