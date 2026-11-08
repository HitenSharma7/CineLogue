
import { env } from "./config/env";
import { prisma } from "./config/prisma";
import app from "./app";
import type { Server } from "node:http";

const HOST = "0.0.0.0";

let server: Server | undefined;
let isShuttingDown = false;

async function startServer(): Promise<void> {
  try {
    await prisma.$connect();
    console.log("[DATABASE] Connected to PostgreSQL successfully.");

    server = app.listen(env.PORT, HOST, () => {
      console.log("========================================");
      console.log("        CineLogue API Server");
      console.log("========================================");
      console.log(`Environment : ${env.NODE_ENV}`);
      console.log(`Host        : ${HOST}`);
      console.log(`Port        : ${env.PORT}`);
      console.log(`Health      : http://localhost:${env.PORT}/health`);
      console.log(`Readiness   : http://localhost:${env.PORT}/ready`);
      console.log(`API         : http://localhost:${env.PORT}/api/v1`);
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

      void shutdown("server error", 1);
    });
  } catch (error) {
    console.error(
      "[STARTUP ERROR] Failed to connect to PostgreSQL or start server:",
      error,
    );

    try {
      await prisma.$disconnect();
    } catch (disconnectError) {
      console.error("[DATABASE ERROR] Prisma disconnect failed:", disconnectError);
    }

    process.exitCode = 1;
  }
}

/* =========================================================
   Graceful shutdown
========================================================= */

async function shutdown(
  signal: string,
  exitCode = 0,
): Promise<void> {
  if (isShuttingDown) {
    return;
  }

  isShuttingDown = true;

  console.log(`\n[SHUTDOWN] Received ${signal}`);

  const forceShutdownTimer = setTimeout(() => {
    console.error("[SHUTDOWN] Graceful shutdown timed out.");
    process.exit(1);
  }, 10_000);

  forceShutdownTimer.unref();

  try {
    if (server) {
      console.log("[SHUTDOWN] Closing HTTP server...");

      await new Promise<void>((resolve, reject) => {
        server!.close((error) => {
          if (error) {
            reject(error);
          } else {
            resolve();
          }
        });

        server!.closeIdleConnections?.();
      });

      console.log("[SHUTDOWN] HTTP server closed successfully.");
    }

    await prisma.$disconnect();
    console.log("[SHUTDOWN] PostgreSQL connection closed successfully.");

    clearTimeout(forceShutdownTimer);
    process.exitCode = exitCode;
  } catch (error) {
    clearTimeout(forceShutdownTimer);
    console.error("[SHUTDOWN ERROR]", error);
    process.exitCode = 1;
  }
}

/* =========================================================
   Process signals
========================================================= */

process.once("SIGTERM", () => {
  void shutdown("SIGTERM");
});

process.once("SIGINT", () => {
  void shutdown("SIGINT");
});

/* =========================================================
   Unexpected process-level errors
========================================================= */

process.on("unhandledRejection", (reason) => {
  console.error("[UNHANDLED REJECTION]", reason);
  void shutdown("unhandledRejection", 1);
});

process.on("uncaughtException", (error) => {
  console.error("[UNCAUGHT EXCEPTION]", error);
  void shutdown("uncaughtException", 1);
});

export { server };

void startServer();
