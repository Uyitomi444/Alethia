import { PrismaClient } from '@prisma/client';

const globalForPrisma = global as unknown as { prisma: PrismaClient };

// Initialize standard client
const basePrisma = globalForPrisma.prisma || new PrismaClient();

if (process.env.NODE_ENV !== 'production') globalForPrisma.prisma = basePrisma;

// Apply the Immutability Extension for the AuditLog table
export const prisma = basePrisma.$extends({
  query: {
    auditLog: {
      async update({ args, query }) {
        throw new Error("SECURITY VIOLATION: Audit logs are immutable and cannot be updated.");
      },
      async updateMany({ args, query }) {
        throw new Error("SECURITY VIOLATION: Audit logs are immutable and cannot be updated.");
      },
      async delete({ args, query }) {
        throw new Error("SECURITY VIOLATION: Audit logs are immutable and cannot be deleted.");
      },
      async deleteMany({ args, query }) {
        throw new Error("SECURITY VIOLATION: Audit logs are immutable and cannot be deleted.");
      }
    }
  }
});
