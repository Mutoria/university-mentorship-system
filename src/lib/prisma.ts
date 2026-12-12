import { PrismaClient } from "@prisma/client";

const RETRY_CODES = ["P1001", "P1002", "P1008", "P1017", "P2024"];

function createClient() {
  const base = new PrismaClient({ log: ["error", "warn"] });
  return base.$extends({
    query: {
      $allModels: {
        async $allOperations({ args, query }) {
          for (let attempt = 0; ; attempt++) {
            try {
              return await query(args);
            } catch (e) {
              const err = e as { code?: string; errorCode?: string; message?: string };
              const code = err.code ?? err.errorCode ?? "";
              const dropped =
                RETRY_CODES.includes(code) ||
                /ConnectionReset|forcibly closed|Closed|Timed out fetching|connection pool/i.test(
                  err.message ?? ""
                );
              if (!dropped || attempt >= 2) throw e;
              await new Promise((r) => setTimeout(r, 1500 * (attempt + 1)));
            }
          }
        },
      },
    },
  });
}

type ExtendedClient = ReturnType<typeof createClient>;
const globalForPrisma = globalThis as unknown as { prisma?: ExtendedClient };

export const prisma = globalForPrisma.prisma ?? createClient();

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;
