FROM oven/bun:1.4.5

WORKDIR /app
COPY . .
RUN bun install --frozen-lockfile

WORKDIR /app/systems/topology
EXPOSE 3000
CMD ["bun", "run", "start"]
