import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { TenantDbContext } from '../../../common/tenant-db/tenant-db.context';
import { CreateProductoDto } from './dto/create-producto.dto';
import { UpdateProductoDto } from './dto/update-producto.dto';

@Injectable()
export class ProductosService {
  constructor(private ctx: TenantDbContext) {}
  private get prisma() {
    return this.ctx.db;
  }

  list(empresaId: string, sucursalId: string | null) {
    return this.prisma.producto.findMany({
      where: {
        empresaId,
        activo: true,
        OR: [{ sucursalId: null }, { sucursalId: sucursalId ?? undefined }],
      },
      include: { variantes: true, extras: true, categoria: true },
      orderBy: { orden: 'asc' },
    });
  }

  create(empresaId: string, sucursalId: string | null, dto: CreateProductoDto) {
    return this.prisma.producto.create({
      data: {
        empresaId,
        sucursalId,
        categoriaId: dto.categoriaId,
        nombre: dto.nombre,
        descripcion: dto.descripcion,
        imagenUrl: dto.imagenUrl,
        precio: dto.precio,
        impuestoPct: dto.impuestoPct ?? 0,
        codigoInterno: dto.codigoInterno,
        tiempoPrepMin: dto.tiempoPrepMin,
        variantes: dto.variantes ? { create: dto.variantes } : undefined,
        extras: dto.extras ? { create: dto.extras } : undefined,
      },
      include: { variantes: true, extras: true },
    });
  }

  async update(empresaId: string, id: string, dto: UpdateProductoDto) {
    const producto = await this.prisma.producto.findUnique({ where: { id } });
    if (!producto) throw new NotFoundException('Producto no encontrado.');
    if (producto.empresaId !== empresaId) throw new ForbiddenException('No puedes modificar productos de otra empresa.');

    // Productos con ventas asociadas nunca se eliminan físicamente — solo se
    // desactivan. Este endpoint jamás emite un DELETE, únicamente PATCH.
    return this.prisma.producto.update({ where: { id }, data: dto });
  }
}
