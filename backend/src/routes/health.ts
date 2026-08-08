import type { FastifyPluginAsync } from "fastify";
import { exec } from "node:child_process";
import { promisify } from "node:util";

const execAsync = promisify(exec);

async function getDiskUsage(): Promise<{ total: number; free: number; used: number } | null> {
  try {
    if (process.platform === "win32") {
      const drive = process.cwd().slice(0, 2) || "C:";
      const { stdout } = await execAsync(
        `wmic logicaldisk where DeviceID='${drive}' get FreeSpace,Size /value`,
        { timeout: 3000 }
      );
      const free = parseInt(stdout.match(/FreeSpace=(\d+)/)?.[1] ?? "0", 10);
      const total = parseInt(stdout.match(/Size=(\d+)/)?.[1] ?? "0", 10);
      return { total, free, used: total - free };
    }

    const { stdout } = await execAsync("df -k . | tail -1", { timeout: 3000 });
    const parts = stdout.trim().split(/\s+/);
    const total = parseInt(parts[1], 10) * 1024;
    const free = parseInt(parts[3], 10) * 1024;
    return { total, free, used: total - free };
  } catch {
    return null;
  }
}

export const healthRoutes: FastifyPluginAsync = async (app) => {
  app.get("/", async () => ({
    status: "ok",
    service: "liquid-api",
    timestamp: new Date().toISOString()
  }));

  app.get("/test", async (request, reply) => {
    request.log.info("GET /health/test - connectivity check");
    return {
      status: "success",
      message: "Бэкенд работает!",
      timestamp: new Date().toISOString()
    };
  });

  app.get("/ready", {
    preHandler: [
      async (request, reply) => {
        try {
          await request.jwtVerify();
        } catch {
          return reply.code(401).send({
            statusCode: 401,
            error: "Unauthorized",
            message: "Требуется авторизация"
          });
        }
        const user = request.user as { role?: string } | undefined;
        if (user?.role !== "ADMIN") {
          return reply.code(403).send({
            statusCode: 403,
            error: "Forbidden",
            message: "Требуются права администратора"
          });
        }
      }
    ]
  }, async () => {
    await app.prisma.$queryRaw`SELECT 1`;

    const mem = process.memoryUsage();
    const cpu = process.cpuUsage();
    const disk = await getDiskUsage();

    return {
      status: "ready",
      database: "connected",
      memory: {
        rss: mem.rss,
        heapUsed: mem.heapUsed,
        heapTotal: mem.heapTotal,
        external: mem.external,
      },
      cpu: {
        user: cpu.user,
        system: cpu.system,
      },
      disk: disk ?? { total: 0, free: 0, used: 0 },
      timestamp: new Date().toISOString()
    };
  });
};
