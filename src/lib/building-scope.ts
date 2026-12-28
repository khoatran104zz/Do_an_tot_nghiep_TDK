import { prisma } from '@/lib/prisma';

/**
 * Single-complex architecture: returns the primary apartment complex building ID.
 */
export async function getDefaultBuildingId(prismaClient: any = prisma): Promise<string | null> {
  const building = await prismaClient.building.findFirst({
    orderBy: { createdAt: 'asc' },
    select: { id: true },
  });
  return building?.id || null;
}

/**
 * Legacy helper kept for compatibility — in single-building mode returns all building IDs (typically 1).
 */
export async function getUserAssignedBuildingIds(
  _userId: string,
  prismaClient: any = prisma
): Promise<string[]> {
  const buildings = await prismaClient.building.findMany({
    select: { id: true },
    orderBy: { createdAt: 'asc' },
  });
  return buildings.map((b: { id: string }) => b.id);
}

export async function getManagerAssignedBuildingIds(
  _managerId: string,
  prismaClient: any = prisma
): Promise<string[]> {
  return getUserAssignedBuildingIds(_managerId, prismaClient);
}
