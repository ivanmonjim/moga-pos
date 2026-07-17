import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import * as bcrypt from 'bcryptjs';
import { PrismaService } from '../../prisma/prisma.service';
import { AuditService } from '../../audit/audit.service';
import { CreateEmpresaDto } from './dto/create-empresa.dto';
import { UpdateEmpresaDto } from './dto/update-empresa.dto';
import { UpdateEstadoEmpresaDto } from './dto/update-estado-empresa.dto';

@Injectable()
export class EmpresasService {
  constructor(private prisma: PrismaService, private audit: AuditService) {}

  async list() {
    return this.prisma.empresa.findMany({
      include: { sucursales: true, suscripcion: { include: { plan: true } } },
      orderBy: { createdAt: 'desc' },
    });
  }

  async getById(id: string) {
    const empresa = await this.prisma.empresa.findUnique({
      where: { id },
      include: { sucursales: true, suscripcion: { include: { plan: true } }, usuarios: { include: { rol: true } } },
    });
    if (!empresa) throw new NotFoundException('Empresa no encontrada.');
    return empresa;
  }

  async create(dto: CreateEmpresaDto, creadaPorId: string) {
    const plan = await this.prisma.plan.findUnique({ where: { id: dto.comercial.planId } });
    if (!plan) throw new BadRequestException('El plan seleccionado no existe.');

    const rolPropietario = await this.prisma.rol.findFirst({
      where: { clave: 'PROPIETARIO', empresaId: null },
    });
    if (!rolPropietario) {
      throw new BadRequestException('Falta el rol base PROPIETARIO. Corre el seed antes de crear empresas.');
    }

    const existeUsuario = await this.prisma.usuarioEmpresa.findFirst({ where: { email: dto.propietario.email } });
    if (existeUsuario) throw new BadRequestException('Ya existe un usuario con ese correo.');

    const passwordHash = await bcrypt.hash(dto.propietario.passwordTemporal, 10);

    const resultado = await this.prisma.$transaction(async (tx) => {
      const empresa = await tx.empresa.create({
        data: {
          nombreComercial: dto.empresa.nombreComercial,
          razonSocial: dto.empresa.razonSocial,
          giro: dto.empresa.giro,
          telefono: dto.empresa.telefono,
          email: dto.empresa.email,
          direccion: dto.empresa.direccion,
          ciudad: dto.empresa.ciudad,
          estadoGeo: dto.empresa.estadoGeo,
          pais: dto.empresa.pais ?? 'México',
          zonaHoraria: dto.empresa.zonaHoraria ?? 'America/Mexico_City',
          moneda: dto.empresa.moneda ?? 'MXN',
          logoUrl: dto.empresa.logoUrl,
          estado: (dto.empresa.estado as any) ?? 'PRUEBA',
          observacionesInternas: dto.comercial.observacionesInternas,
          creadaPorId,
        },
      });

      const sucursal = await tx.sucursal.create({
        data: { empresaId: empresa.id, nombre: 'Sucursal Principal' },
      });

      const propietario = await tx.usuarioEmpresa.create({
        data: {
          empresaId: empresa.id,
          sucursalId: sucursal.id,
          nombre: dto.propietario.nombre,
          email: dto.propietario.email,
          passwordHash,
          rolId: rolPropietario.id,
        },
      });

      const suscripcion = await tx.suscripcion.create({
        data: {
          empresaId: empresa.id,
          planId: plan.id,
          precioAcordado: dto.comercial.precioMensual,
          fechaInicio: new Date(dto.comercial.fechaInicio),
          fechaProximaRenovacion: new Date(dto.comercial.fechaProximaRenovacion),
        },
      });

      return { empresa, sucursal, propietario, suscripcion };
    });

    await this.audit.log({
      empresaId: resultado.empresa.id,
      usuarioId: creadaPorId,
      accion: 'empresa.creada',
      entidad: 'Empresa',
      entidadId: resultado.empresa.id,
      valorNuevo: { nombreComercial: resultado.empresa.nombreComercial, estado: resultado.empresa.estado },
    });

    return {
      empresa: resultado.empresa,
      sucursal: resultado.sucursal,
      propietario: {
        id: resultado.propietario.id,
        email: resultado.propietario.email,
        passwordTemporal: dto.propietario.passwordTemporal,
      },
    };
  }

  async update(id: string, dto: UpdateEmpresaDto, actorId: string) {
    const anterior = await this.prisma.empresa.findUniqueOrThrow({ where: { id } });
    const empresa = await this.prisma.empresa.update({ where: { id }, data: dto });

    await this.audit.log({
      empresaId: id,
      usuarioId: actorId,
      accion: 'empresa.editada',
      entidad: 'Empresa',
      entidadId: id,
      valorAnterior: { ...anterior },
      valorNuevo: { ...empresa },
    });

    return empresa;
  }

  async cambiarEstado(id: string, dto: UpdateEstadoEmpresaDto, actorId: string) {
    const anterior = await this.getById(id);
    const empresa = await this.prisma.empresa.update({
      where: { id },
      data: { estado: dto.estado },
    });

    await this.audit.log({
      empresaId: id,
      usuarioId: actorId,
      accion: 'empresa.cambio_estado',
      entidad: 'Empresa',
      entidadId: id,
      valorAnterior: { estado: anterior.estado },
      valorNuevo: { estado: empresa.estado },
      motivo: dto.motivo,
    });

    return empresa;
  }

  async crearSucursal(empresaId: string, nombre: string, actorId: string) {
    const empresa = await this.prisma.empresa.findUnique({
      where: { id: empresaId },
      include: { sucursales: true, suscripcion: { include: { plan: true } } },
    });
    if (!empresa) throw new NotFoundException('Empresa no encontrada.');

    const maxSucursales = empresa.suscripcion?.plan.maxSucursales ?? 1;
    if (empresa.sucursales.length >= maxSucursales) {
      throw new BadRequestException(`El plan de esta empresa permite máximo ${maxSucursales} sucursal(es).`);
    }

    const sucursal = await this.prisma.sucursal.create({ data: { empresaId, nombre } });

    await this.audit.log({
      empresaId,
      usuarioId: actorId,
      accion: 'sucursal.creada',
      entidad: 'Sucursal',
      entidadId: sucursal.id,
      valorNuevo: { nombre },
    });

    return sucursal;
  }

  async resetPassword(empresaId: string, usuarioId: string, actorId: string) {
    const usuario = await this.prisma.usuarioEmpresa.findUnique({ where: { id: usuarioId } });
    if (!usuario || usuario.empresaId !== empresaId) throw new NotFoundException('Usuario no encontrado en esta empresa.');

    const passwordTemporal = Math.random().toString(36).slice(-8) + 'A1!';
    const passwordHash = await bcrypt.hash(passwordTemporal, 10);
    await this.prisma.usuarioEmpresa.update({ where: { id: usuarioId }, data: { passwordHash } });

    await this.audit.log({
      empresaId,
      usuarioId: actorId,
      accion: 'usuario.password_restablecida',
      entidad: 'UsuarioEmpresa',
      entidadId: usuarioId,
      motivo: 'Restablecimiento manual desde el panel MOGA',
    });

    return { email: usuario.email, passwordTemporal };
  }
}
