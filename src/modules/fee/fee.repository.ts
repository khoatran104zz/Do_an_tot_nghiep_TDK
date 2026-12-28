import { prisma } from '@/lib/prisma';
import { CreateFeeCategoryDto, UpdateFeeCategoryDto } from './fee.types';

export class FeeCategoryRepository {
  async findAll() {
    return prisma.feeCategory.findMany({
      orderBy: { createdAt: 'asc' },
    });
  }

  async findById(id: string) {
    return prisma.feeCategory.findUnique({
      where: { id },
    });
  }

  async findByCode(code: string) {
    const normalizedCode = code.trim().toUpperCase();
    return prisma.feeCategory.findUnique({
      where: { code: normalizedCode },
    });
  }

  async create(data: CreateFeeCategoryDto) {
    const { tenantId: _unused, ...rest } = data as CreateFeeCategoryDto & { tenantId?: string | null };
    return prisma.feeCategory.create({
      data: {
        ...rest,
        code: data.code.trim().toUpperCase(),
      },
    });
  }

  async update(id: string, data: UpdateFeeCategoryDto) {
    const { tenantId: _unused, ...rest } = data as UpdateFeeCategoryDto & { tenantId?: string | null };
    return prisma.feeCategory.update({
      where: { id },
      data: {
        ...rest,
        ...(data.code && { code: data.code.trim().toUpperCase() }),
      },
    });
  }

  async delete(id: string) {
    return prisma.feeCategory.delete({
      where: { id },
    });
  }
}

export const feeCategoryRepository = new FeeCategoryRepository();
