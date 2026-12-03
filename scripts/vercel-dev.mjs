import { createServer } from "vite";

const port = Number.parseInt(process.env.PORT ?? "", 10);

if (!Number.isInteger(port) || port < 1 || port > 65_535) {
  throw new Error("Vercel did not provide a valid PORT for the Vite dev server.");
}

const server = await createServer({
  server: {
    host: "127.0.0.1",
    port,
    strictPort: true,
  },
});

await server.listen();
server.printUrls();

let isClosing = false;

async function closeServer() {
  if (isClosing) return;
  isClosing = true;
  await server.close();
}

process.once("SIGINT", closeServer);
process.once("SIGTERM", closeServer);
