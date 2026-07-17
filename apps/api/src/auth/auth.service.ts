import { ForbiddenException, Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcryptjs';
import { PrismaService } from '../prisma/prisma.service';
import { AuditService } from '../audit/audit.service';
import { JwtPayload } from '../common/types/auth-context';

interface Tokens {
  accessToken: string;
  refreshToken: string;
}

@Injectable()
export class AuthService {
  constructor(
    private prisma: PrismaService,
    private jwt: JwtService,
    private config: ConfigService,
    private audit: AuditService,
  ) {}

  private signTokens(payload: JwtPayload): Tokens {
    const accessToken = this.jwt.sign(payload, {
      secret: this.config.get<string>('JWT_ACCESS_SECRET'),
      expiresIn: '15m',
    });
    const refreshToken = this.jwt.sign(payload, {
      secret: this.config.get<string>('JWT_REFRESH_SECRET'),
      expiresIn: '7d',
    });
    return { accessToken, refreshToken };
  }

  async loginMoga(email: string, password: string, ip?: string) {
    const usuario = await this.prisma.usuarioMoga.findUnique({ where: { email } });
    if (!usuario || !usuario.activo) throw new UnauthorizedException('Credenciales inválidas.');

    const valid = await bcrypt.compare(password, usuario.passwordHash);
    if (!valid) throw new UnauthorizedException('Credenciales inválidas.');

    const payload: JwtPayload = { sub: usuario.id, tipo: 'moga', rol: usuario.rol as 'SUPERADMIN_MOGA' | 'SOPORTE_MOGA' };
    const tokens = this.signTokens(payload);

    await this.audit.log({
      usuarioId: usuario.id,
      rol: usuario.rol,
      accion: 'login',
      entidad: 'UsuarioMoga',
      entidadId: usuario.id,
      ip,
    });

    return { tokens, usuario: { id: usuario.id, nombre: usuario.nombre, email: usuario.email, rol: usuario.rol } };
  }

  async loginEmpresa(email: string, password: string, ip?: string) {
    // NOTE (MVP simplification): email is unique per empresa, not globally.
    // If the same email is reused across two different companies, this
    // resolves to the first active match. A production rollout should
    // disambiguate with a company code/subdomain before this lookup.
    const usuario = await this.prisma.usuarioEmpresa.findFirst({
      where: { email, activo: true },
      include: { rol: { include: { permisos: { include: { permiso: true } } } }, empresa: true, sucursal: true },
    });
    if (!usuario) throw new UnauthorizedException('Credenciales inválidas.');

    const valid = await bcrypt.compare(password, usuario.passwordHash);
    if (!valid) throw new UnauthorizedException('Credenciales inválidas.');

    if (usuario.empresa.estado !== 'ACTIVA') {
      throw new ForbiddenException('Tu empresa no está activa. Contacta a MOGA.');
    }
    if (usuario.sucursal && !usuario.sucursal.activo) {
      throw new ForbiddenException('Tu sucursal no está activa.');
    }

    const permisos = usuario.rol.permisos.map((rp) => rp.permiso.clave);
    const payload: JwtPayload = {
      sub: usuario.id,
      tipo: 'empresa',
      empresaId: usuario.empresaId,
      sucursalId: usuario.sucursalId,
      rolId: usuario.rolId,
      rolClave: usuario.rol.clave,
      permisos,
    };
    const tokens = this.signTokens(payload);

    await this.audit.log({
      empresaId: usuario.empresaId,
      sucursalId: usuario.sucursalId,
      usuarioId: usuario.id,
      rol: usuario.rol.clave ?? usuario.rol.nombre,
      accion: 'login',
      entidad: 'UsuarioEmpresa',
      entidadId: usuario.id,
      ip,
    });

    return {
      tokens,
      usuario: {
        id: usuario.id,
        nombre: usuario.nombre,
        email: usuario.email,
        rol: usuario.rol.clave ?? usuario.rol.nombre,
        permisos,
        empresa: { id: usuario.empresa.id, nombre: usuario.empresa.nombreComercial },
        sucursal: usuario.sucursal ? { id: usuario.sucursal.id, nombre: usuario.sucursal.nombre } : null,
      },
    };
  }

  async refresh(refreshToken: string) {
    let payload: JwtPayload;
    try {
      payload = this.jwt.verify(refreshToken, { secret: this.config.get<string>('JWT_REFRESH_SECRET') });
    } catch {
      throw new UnauthorizedException('Sesión expirada, inicia sesión de nuevo.');
    }
    // Re-fetch fresh permisos/estado instead of trusting the old payload verbatim.
    if (payload.tipo === 'moga') {
      const usuario = await this.prisma.usuarioMoga.findUnique({ where: { id: payload.sub } });
      if (!usuario || !usuario.activo) throw new UnauthorizedException('Sesión inválida.');
      return this.signTokens({ sub: usuario.id, tipo: 'moga', rol: usuario.rol as 'SUPERADMIN_MOGA' | 'SOPORTE_MOGA' });
    }

    const usuario = await this.prisma.usuarioEmpresa.findUnique({
      where: { id: payload.sub },
      include: { rol: { include: { permisos: { include: { permiso: true } } } } },
    });
    if (!usuario || !usuario.activo) throw new UnauthorizedException('Sesión inválida.');

    const permisos = usuario.rol.permisos.map((rp) => rp.permiso.clave);
    return this.signTokens({
      sub: usuario.id,
      tipo: 'empresa',
      empresaId: usuario.empresaId,
      sucursalId: usuario.sucursalId,
      rolId: usuario.rolId,
      rolClave: usuario.rol.clave,
      permisos,
    });
  }

  async meMoga(userId: string) {
    const usuario = await this.prisma.usuarioMoga.findUnique({ where: { id: userId } });
    if (!usuario || !usuario.activo) throw new UnauthorizedException();
    return { id: usuario.id, nombre: usuario.nombre, email: usuario.email, rol: usuario.rol };
  }

  async meEmpresa(userId: string) {
    const usuario = await this.prisma.usuarioEmpresa.findUnique({
      where: { id: userId },
      include: { rol: { include: { permisos: { include: { permiso: true } } } }, empresa: true, sucursal: true },
    });
    if (!usuario || !usuario.activo) throw new UnauthorizedException();
    return {
      id: usuario.id,
      nombre: usuario.nombre,
      email: usuario.email,
      rol: usuario.rol.clave ?? usuario.rol.nombre,
      permisos: usuario.rol.permisos.map((rp) => rp.permiso.clave),
      empresa: { id: usuario.empresa.id, nombre: usuario.empresa.nombreComercial, estado: usuario.empresa.estado },
      sucursal: usuario.sucursal ? { id: usuario.sucursal.id, nombre: usuario.sucursal.nombre } : null,
    };
  }

  async verifyAdmin(userId: string, input: { password?: string; pin?: string }) {
    const usuario = await this.prisma.usuarioEmpresa.findUnique({ where: { id: userId } });
    if (!usuario) throw new UnauthorizedException();

    if (input.pin && usuario.pinHash) {
      return bcrypt.compare(input.pin, usuario.pinHash);
    }
    if (input.password) {
      return bcrypt.compare(input.password, usuario.passwordHash);
    }
    return false;
  }
}
