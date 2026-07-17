import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import * as bcrypt from 'bcryptjs';
import { TenantDbContext } from '../../common/tenant-db/tenant-db.context';
import { AuditService } from '../../audit/audit.service';
import { CreateUsuarioDto } from './dto/create-usuario.dto';
import { UpdateUsuarioDto } from './dto/update-usuario.dto';

@Injectable()
export class UsuariosService {
  constructor(private ctx: TenantDbContext, private audit: AuditService) {}
  private get prisma() {
    return this.ctx.db;
  }

  list(empresaId: string) {
    return this.prisma.usuarioEmpresa.findMany({
      where: { empresaId },
      include: { rol: true, sucursal: true },
      orderBy: { createdAt: 'asc' },
    });
  }

  async create(empresaId: string, actorId: string, dto: CreateUsuarioDto) {
    const empresa = await this.prisma.empresa.findUnique({
      where: { id: empresaId },
      include: { suscripcion: { include: { plan: true } }, usuarios: true },
    });
    if (!empresa) throw new NotFoundException('Empresa no encontrada.');

    const maxUsuarios = empresa.suscripcion?.plan.maxUsuarios ?? 5;
    if (empresa.usuarios.length >= maxUsuarios) {
      throw new BadRequestException(`El plan de tu empresa permite máximo ${maxUsuarios} usuarios.`);
    }

    const rol = await this.prisma.rol.findUnique({ where: { id: dto.rolId } });
    if (!rol || (rol.empresaId !== null && rol.empresaId !== empresaId)) {
      throw new BadRequestException('Rol inválido para esta empresa.');
    }

    const existe = await this.prisma.usuarioEmpresa.findFirst({ where: { email: dto.email } });
    if (existe) throw new BadRequestException('Ya existe un usuario con ese correo.');

    if (dto.sucursalId) {
      const sucursal = await this.prisma.sucursal.findUnique({ where: { id: dto.sucursalId } });
      if (!sucursal || sucursal.empresaId !== empresaId) throw new BadRequestException('Sucursal inválida.');
    }

    const passwordHash = await bcrypt.hash(dto.password, 10);
    const pinHash = dto.pin ? await bcrypt.hash(dto.pin, 10) : null;

    const usuario = await this.prisma.usuarioEmpresa.create({
      data: {
        empresaId,
        sucursalId: dto.sucursalId,
        nombre: dto.nombre,
        email: dto.email,
        passwordHash,
        pinHash,
        rolId: dto.rolId,
      },
      include: { rol: true, sucursal: true },
    });

    await this.audit.log({
      empresaId,
      usuarioId: actorId,
      accion: 'usuario.creado',
      entidad: 'UsuarioEmpresa',
      entidadId: usuario.id,
      valorNuevo: { nombre: usuario.nombre, email: usuario.email, rol: rol.nombre },
    });

    return usuario;
  }

  async update(empresaId: string, id: string, actorId: string, dto: UpdateUsuarioDto) {
    const usuario = await this.prisma.usuarioEmpresa.findUnique({ where: { id } });
    if (!usuario || usuario.empresaId !== empresaId) throw new NotFoundException('Usuario no encontrado.');

    if (dto.rolId) {
      const rol = await this.prisma.rol.findUnique({ where: { id: dto.rolId } });
      if (!rol || (rol.empresaId !== null && rol.empresaId !== empresaId)) {
        throw new ForbiddenException('Rol inválido para esta empresa.');
      }
    }

    const actualizado = await this.prisma.usuarioEmpresa.update({
      where: { id },
      data: dto,
      include: { rol: true, sucursal: true },
    });

    await this.audit.log({
      empresaId,
      usuarioId: actorId,
      accion: 'usuario.editado',
      entidad: 'UsuarioEmpresa',
      entidadId: id,
      valorAnterior: { activo: usuario.activo },
      valorNuevo: { activo: actualizado.activo },
    });

    return actualizado;
  }
}
