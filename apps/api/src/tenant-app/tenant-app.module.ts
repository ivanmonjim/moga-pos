import { Module } from '@nestjs/common';
import { CategoriasController } from './catalogo/categorias/categorias.controller';
import { CategoriasService } from './catalogo/categorias/categorias.service';
import { ProductosController } from './catalogo/productos/productos.controller';
import { ProductosService } from './catalogo/productos/productos.service';
import { MesasController } from './mesas/mesas.controller';
import { CajasController } from './caja/cajas.controller';
import { TurnosController } from './caja/turnos/turnos.controller';
import { TurnosService } from './caja/turnos/turnos.service';
import { MovimientosController } from './caja/movimientos/movimientos.controller';
import { ComandasController } from './comandas/comandas.controller';
import { ComandasService } from './comandas/comandas.service';
import { EstadisticasController } from './estadisticas/estadisticas.controller';
import { EstadisticasService } from './estadisticas/estadisticas.service';
import { RolesController } from './roles/roles.controller';
import { UsuariosController } from './usuarios/usuarios.controller';
import { UsuariosService } from './usuarios/usuarios.service';
import { VentasController } from './ventas/ventas.controller';
import { CocinaController } from './cocina/cocina.controller';

@Module({
  controllers: [
    CategoriasController,
    ProductosController,
    MesasController,
    CajasController,
    TurnosController,
    MovimientosController,
    ComandasController,
    EstadisticasController,
    RolesController,
    UsuariosController,
    VentasController,
    CocinaController,
  ],
  providers: [CategoriasService, ProductosService, TurnosService, ComandasService, UsuariosService, EstadisticasService],
})
export class TenantAppModule {}
