import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

export interface AuditEntry {
  empresaId?: string | null;
  sucursalId?: string | null;
  usuarioId?: string | null;
  rol?: string | null;
  accion: string;
  entidad: string;
  entidadId?: string | null;
  valorAnterior?: unknown;
  valorNuevo?: unknown;
  motivo?: string | null;
  ip?: string | null;
}

/**
 * Every sensitive action writes here explicitly from the service that
 * performs it — an interceptor can't reliably know "motivo" or who
 * authorized what, so we log at the point that information exists.
 */
@Injectable()
export class AuditService {
  constructor(private prisma: PrismaService) {}

  async log(entry: AuditEntry) {
    await this.prisma.auditoria.create({
      data: {
        empresaId: entry.empresaId ?? null,
        sucursalId: entry.sucursalId ?? null,
        usuarioId: entry.usuarioId ?? null,
        rol: entry.rol ?? null,
        accion: entry.accion,
        entidad: entry.entidad,
        entidadId: entry.entidadId ?? null,
        valorAnteriorJson: (entry.valorAnterior ?? null) as any,
        valorNuevoJson: (entry.valorNuevo ?? null) as any,
        motivo: entry.motivo ?? null,
        ip: entry.ip ?? null,
      },
    });
  }
}
