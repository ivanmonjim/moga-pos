import { PrismaClient } from '@prisma/client';
import * as bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

const PERMISOS = [
  { clave: 'caja.abrir', descripcion: 'Abrir un turno de caja', categoria: 'caja' },
  { clave: 'caja.cerrar', descripcion: 'Cerrar un turno de caja', categoria: 'caja' },
  { clave: 'comanda.crear', descripcion: 'Crear y modificar comandas', categoria: 'comandas' },
  { clave: 'comanda.cobrar', descripcion: 'Cobrar una comanda', categoria: 'comandas' },
  { clave: 'comanda.autorizar', descripcion: 'Autorizar cancelaciones, descuentos y cortesías', categoria: 'comandas' },
  { clave: 'producto.editar_precio', descripcion: 'Editar precios de productos', categoria: 'catalogo' },
  { clave: 'reporte.ver_financiero', descripcion: 'Ver reportes y estadísticas financieras', categoria: 'reportes' },
  { clave: 'cocina.cambiar_estado', descripcion: 'Cambiar el estado de preparación de un pedido', categoria: 'cocina' },
  { clave: 'administracion.acceder', descripcion: 'Entrar a la sección de Administración', categoria: 'administracion' },
];

const ROLES: Record<string, string[]> = {
  PROPIETARIO: PERMISOS.map((p) => p.clave),
  ADMINISTRADOR: PERMISOS.map((p) => p.clave),
  ENCARGADO: ['caja.abrir', 'caja.cerrar', 'comanda.crear', 'comanda.cobrar', 'comanda.autorizar', 'reporte.ver_financiero', 'cocina.cambiar_estado', 'administracion.acceder'],
  CAJERO: ['caja.abrir', 'caja.cerrar', 'comanda.crear', 'comanda.cobrar'],
  MESERO: ['comanda.crear'],
  COCINA: ['cocina.cambiar_estado'],
};

async function main() {
  console.log('Creando permisos base...');
  for (const permiso of PERMISOS) {
    await prisma.permiso.upsert({ where: { clave: permiso.clave }, update: {}, create: permiso });
  }

  console.log('Creando roles base del sistema...');
  const rolesCreados: Record<string, string> = {};
  for (const [clave, permisos] of Object.entries(ROLES)) {
    let rol = await prisma.rol.findFirst({ where: { clave: clave as any, empresaId: null } });
    if (!rol) {
      rol = await prisma.rol.create({ data: { nombre: clave, clave: clave as any, esSistema: true, empresaId: null } });
    }
    rolesCreados[clave] = rol.id;

    for (const permisoClave of permisos) {
      const permiso = await prisma.permiso.findUniqueOrThrow({ where: { clave: permisoClave } });
      await prisma.rolPermiso.upsert({
        where: { rolId_permisoId: { rolId: rol.id, permisoId: permiso.id } },
        update: {},
        create: { rolId: rol.id, permisoId: permiso.id },
      });
    }
  }

  console.log('Creando métodos de pago...');
  const metodos: Array<{ clave: 'EFECTIVO' | 'TARJETA' | 'TRANSFERENCIA' | 'MIXTO' | 'CORTESIA'; afectaEfectivo: boolean }> = [
    { clave: 'EFECTIVO', afectaEfectivo: true },
    { clave: 'TARJETA', afectaEfectivo: false },
    { clave: 'TRANSFERENCIA', afectaEfectivo: false },
    { clave: 'MIXTO', afectaEfectivo: false },
    { clave: 'CORTESIA', afectaEfectivo: false },
  ];
  for (const m of metodos) {
    await prisma.metodoPago.upsert({ where: { clave: m.clave }, update: {}, create: m });
  }

  console.log('Creando superadmin de MOGA...');
  const superadminEmail = 'admin@moga.mx';
  const superadminPasswordHash = await bcrypt.hash('MogaAdmin123!', 10);
  await prisma.usuarioMoga.upsert({
    where: { email: superadminEmail },
    update: {},
    create: { nombre: 'Superadmin MOGA', email: superadminEmail, passwordHash: superadminPasswordHash, rol: 'SUPERADMIN_MOGA' },
  });

  console.log('Creando planes...');
  const planBasico = await prisma.plan.upsert({
    where: { id: 'plan-basico-seed' },
    update: {},
    create: {
      id: 'plan-basico-seed',
      nombre: 'Básico',
      precioMensual: 799,
      maxSucursales: 1,
      maxUsuarios: 5,
      maxCajas: 1,
      funcionesJson: { pos: true, estadisticasBasicas: true },
    },
  });
  const planProfesional = await prisma.plan.upsert({
    where: { id: 'plan-profesional-seed' },
    update: {},
    create: {
      id: 'plan-profesional-seed',
      nombre: 'Profesional',
      precioMensual: 1499,
      maxSucursales: 3,
      maxUsuarios: 20,
      maxCajas: 5,
      funcionesJson: { pos: true, meseros: true, reportesAvanzados: true, pantallaCocina: true },
    },
  });
  await prisma.plan.upsert({
    where: { id: 'plan-moga-restaurante-seed' },
    update: {},
    create: {
      id: 'plan-moga-restaurante-seed',
      nombre: 'MOGA Restaurante',
      precioMensual: 2499,
      maxSucursales: 10,
      maxUsuarios: 100,
      maxCajas: 20,
      funcionesJson: { pos: true, whatsappIA: true, integraciones: true, automatizaciones: true },
    },
  });

  console.log('Creando empresa demo...');
  const demoOwnerEmail = 'propietario@fogon-demo.mx';
  const existeDemo = await prisma.usuarioEmpresa.findFirst({ where: { email: demoOwnerEmail } });
  if (!existeDemo) {
    const empresa = await prisma.empresa.create({
      data: {
        nombreComercial: 'Taquería El Fogón (demo)',
        giro: 'Taquería',
        telefono: '5555555555',
        email: 'contacto@fogon-demo.mx',
        ciudad: 'Ciudad de México',
        pais: 'México',
        moneda: 'MXN',
        estado: 'ACTIVA',
        observacionesInternas: 'Empresa de demostración generada por el seed.',
      },
    });

    const sucursal = await prisma.sucursal.create({ data: { empresaId: empresa.id, nombre: 'Sucursal Centro' } });

    await prisma.suscripcion.create({
      data: {
        empresaId: empresa.id,
        planId: planProfesional.id,
        precioAcordado: planProfesional.precioMensual,
        fechaInicio: new Date(),
        fechaProximaRenovacion: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
      },
    });

    const passwordHash = await bcrypt.hash('Demo1234!', 10);
    await prisma.usuarioEmpresa.create({
      data: {
        empresaId: empresa.id,
        sucursalId: sucursal.id,
        nombre: 'Propietario Demo',
        email: demoOwnerEmail,
        passwordHash,
        pinHash: await bcrypt.hash('1234', 10),
        rolId: rolesCreados.PROPIETARIO,
      },
    });

    const cajero = await prisma.usuarioEmpresa.create({
      data: {
        empresaId: empresa.id,
        sucursalId: sucursal.id,
        nombre: 'Cajero Demo',
        email: 'cajero@fogon-demo.mx',
        passwordHash: await bcrypt.hash('Demo1234!', 10),
        pinHash: await bcrypt.hash('1234', 10),
        rolId: rolesCreados.CAJERO,
      },
    });

    const catTacos = await prisma.categoria.create({ data: { empresaId: empresa.id, nombre: 'Tacos', orden: 1 } });
    const catBebidas = await prisma.categoria.create({ data: { empresaId: empresa.id, nombre: 'Bebidas', orden: 2 } });

    const tacoPastor = await prisma.producto.create({
      data: {
        empresaId: empresa.id,
        categoriaId: catTacos.id,
        nombre: 'Taco al pastor',
        precio: 18,
        impuestoPct: 16,
        tiempoPrepMin: 5,
      },
    });
    await prisma.productoExtra.create({ data: { productoId: tacoPastor.id, nombre: 'Queso extra', precioExtra: 8 } });

    await prisma.producto.create({
      data: { empresaId: empresa.id, categoriaId: catTacos.id, nombre: 'Taco de bistec', precio: 20, impuestoPct: 16, tiempoPrepMin: 5 },
    });
    await prisma.producto.create({
      data: { empresaId: empresa.id, categoriaId: catBebidas.id, nombre: 'Agua de horchata', precio: 25, impuestoPct: 16, tiempoPrepMin: 1 },
    });

    await prisma.caja.create({ data: { sucursalId: sucursal.id, nombre: 'Caja 1' } });
    await prisma.mesa.create({ data: { sucursalId: sucursal.id, nombre: 'Mesa 1', capacidad: 4 } });
    await prisma.mesa.create({ data: { sucursalId: sucursal.id, nombre: 'Mesa 2', capacidad: 2 } });

    console.log(`Empresa demo creada. Propietario: ${demoOwnerEmail} / Demo1234! · Cajero: cajero@fogon-demo.mx / Demo1234! (PIN 1234)`);
  }

  console.log('Seed completado.');
  console.log(`Superadmin MOGA: ${superadminEmail} / MogaAdmin123!`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
