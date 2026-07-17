import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { TenantDbContext } from '../../../common/tenant-db/tenant-db.context';

@Injectable()
export class CategoriasService {
  constructor(private ctx: TenantDbContext) {}
  private get prisma() {
    return this.ctx.db;
  }

  list(empresaId: string, sucursalId: string | null) {
    return this.prisma.categoria.findMany({
      where: {
        empresaId,
        activo: true,
        OR: [{ sucursalId: null }, { sucursalId: sucursalId ?? undefined }],
      },
      orderBy: { orden: 'asc' },
    });
  }

  create(empresaId: string, sucursalId: string | null, dto: { nombre: string; icono?: string; imagenUrl?: string }) {
    return this.prisma.categoria.create({
      data: { empresaId, sucursalId, nombre: dto.nombre, icono: dto.icono, imagenUrl: dto.imagenUrl },
    });
  }

  async update(empresaId: string, id: string, dto: Partial<{ nombre: string; icono: string; imagenUrl: string; activo: boolean; orden: number }>) {
    const categoria = await this.prisma.categoria.findUnique({ where: { id } });
    if (!categoria) throw new NotFoundException('Categoría no encontrada.');
    if (categoria.empresaId !== empresaId) throw new ForbiddenException('No puedes modificar categorías de otra empresa.');

    return this.prisma.categoria.update({ where: { id }, data: dto });
  }
}
