
import { env } from "./config/env";
import app from "./app";
import type { Server } from "node:http";

const HOST = "0.0.0.0";

const server: Server = app.listen(env.PORT, HOST, () => {
  console.log("========================================");
  console.log("        CineLogue API Server");
  console.log("========================================");
  console.log(`Environment : ${env.NODE_ENV}`);
  console.log(`Host       : ${HOST}`);
  console.log(`Port       : ${env.PORT}`);
  console.log(`Health     : http://localhost:${env.PORT}/health`);
  console.log(`Readiness  : http://localhost:${env.PORT}/ready`);
  console.log(`API        : http://localhost:${env.PORT}/api/v1`);
  console.log("========================================");
});

server.on("error", (error: NodeJS.ErrnoException) => {
  console.error("[SERVER ERROR]", {
    message: error.message,
    code: error.code,
  });

  if (error.code === "EADDRINUSE") {
    console.error(`Port ${env.PORT} is already in use.`);
  }

  if (error.code === "EACCES") {
    console.error(`Permission denied for port ${env.PORT}.`);
  }

  process.exit(1);
});

/* =========================================================
   Graceful shutdown
========================================================= */

let isShuttingDown = false;

const shutdown = (signal: string) => {
  if (isShuttingDown) {
    return;
  }

  isShuttingDown = true;

  console.log(`\n[SHUTDOWN] Received ${signal}`);
  console.log("[SHUTDOWN] Closing HTTP server...");

  /*
    Force shutdown if graceful shutdown takes too long.
    This prevents the process from hanging indefinitely.
  */

  const forceShutdownTimer = setTimeout(() => {
    console.error("[SHUTDOWN] Graceful shutdown timed out.");
    process.exit(1);
  }, 10_000);

  forceShutdownTimer.unref();

  server.close((error) => {
    clearTimeout(forceShutdownTimer);

    if (error) {
      console.error("[SHUTDOWN ERROR]", error);
      process.exit(1);
    }

    console.log("[SHUTDOWN] HTTP server closed successfully.");
    console.log("[SHUTDOWN] Process exiting.");

    process.exit(0);
  });

  /*
    Stop accepting new connections and allow existing requests
    to finish before the server exits.
  */

  server.closeIdleConnections?.();
};

/* =========================================================
   Process signals
========================================================= */

process.on("SIGTERM", () => {
  shutdown("SIGTERM");
});

process.on("SIGINT", () => {
  shutdown("SIGINT");
});

/* =========================================================
   Unexpected process-level errors
========================================================= */

process.on("unhandledRejection", (reason) => {
  console.error("[UNHANDLED REJECTION]", reason);

  shutdown("unhandledRejection");
});

process.on("uncaughtException", (error) => {
  console.error("[UNCAUGHT EXCEPTION]", error);

  /*
    An uncaught exception means the process may be in an
    inconsistent state. Log it and shut down safely.
  */

  shutdown("uncaughtException");
});

export { server };
