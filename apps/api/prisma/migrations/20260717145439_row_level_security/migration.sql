-- =========================================================
-- Row-Level Security: segunda capa de aislamiento multiempresa
-- =========================================================
-- Hasta ahora el aislamiento entre empresas vivía solo en el código de la
-- aplicación (cada servicio filtra por empresaId/sucursalId derivado del
-- JWT). Esta migración añade una capa de defensa a nivel de base de datos:
-- un rol de PostgreSQL de bajo privilegio ("tenant_app"), sin permiso para
-- saltarse RLS, que solo puede ver/escribir las filas de la empresa activa
-- en la sesión (variable "app.empresa_id", fijada por el backend en cada
-- request vía SET LOCAL dentro de una transacción).
--
-- El rol dueño de las tablas ("moga", usado por migraciones, el panel MOGA
-- y el seed) sigue viendo todo sin restricción: en PostgreSQL, el dueño de
-- una tabla omite RLS automáticamente salvo que se use FORCE ROW LEVEL
-- SECURITY, que deliberadamente NO se activa aquí — el panel MOGA necesita
-- consultar todas las empresas.

-- ---------------------------------------------------------
-- 1. Rol de aplicación para las rutas de empresa (/app/*)
-- ---------------------------------------------------------
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'tenant_app') THEN
    CREATE ROLE tenant_app WITH LOGIN PASSWORD 'tenant_app_dev_password' NOBYPASSRLS;
  END IF;
END
$$;

GRANT USAGE ON SCHEMA public TO tenant_app;

-- Catálogos globales, sin RLS: no son secretos por empresa.
GRANT SELECT ON permisos TO tenant_app;
GRANT SELECT ON rol_permisos TO tenant_app;
GRANT SELECT ON metodos_pago TO tenant_app;
GRANT SELECT ON planes TO tenant_app;

-- Tablas con aislamiento por empresa: acceso completo, sujeto a las
-- políticas de abajo.
GRANT SELECT, INSERT, UPDATE, DELETE ON
  empresas,
  sucursales,
  suscripciones,
  usuarios_empresa,
  roles,
  categorias,
  productos,
  producto_variantes,
  producto_extras,
  mesas,
  cajas,
  turnos_caja,
  movimientos_caja,
  comandas,
  detalle_comandas,
  observaciones_producto,
  pagos_venta,
  descuentos,
  cancelaciones,
  devoluciones,
  auditoria,
  notificaciones,
  configuracion_empresa,
  configuracion_sucursal
TO tenant_app;

-- tenant_app nunca debe tocar: usuarios_moga, pagos_suscripcion,
-- sesiones_soporte — esas siguen siendo exclusivas del rol dueño (moga).

-- ---------------------------------------------------------
-- 2. Habilitar RLS y políticas
-- ---------------------------------------------------------
-- Empresa (raíz del aislamiento)
ALTER TABLE empresas ENABLE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation ON empresas
  USING (id = current_setting('app.empresa_id', true))
  WITH CHECK (id = current_setting('app.empresa_id', true));

ALTER TABLE sucursales ENABLE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation ON sucursales
  USING ("empresaId" = current_setting('app.empresa_id', true))
  WITH CHECK ("empresaId" = current_setting('app.empresa_id', true));

ALTER TABLE suscripciones ENABLE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation ON suscripciones
  USING ("empresaId" = current_setting('app.empresa_id', true))
  WITH CHECK ("empresaId" = current_setting('app.empresa_id', true));

ALTER TABLE usuarios_empresa ENABLE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation ON usuarios_empresa
  USING ("empresaId" = current_setting('app.empresa_id', true))
  WITH CHECK ("empresaId" = current_setting('app.empresa_id', true));

-- Roles: los "empresaId IS NULL" son las plantillas globales del sistema
-- (PROPIETARIO, CAJERO, etc.) — deben seguir siendo visibles para todos.
ALTER TABLE roles ENABLE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation ON roles
  USING ("empresaId" IS NULL OR "empresaId" = current_setting('app.empresa_id', true))
  WITH CHECK ("empresaId" IS NULL OR "empresaId" = current_setting('app.empresa_id', true));

ALTER TABLE categorias ENABLE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation ON categorias
  USING ("empresaId" = current_setting('app.empresa_id', true))
  WITH CHECK ("empresaId" = current_setting('app.empresa_id', true));

ALTER TABLE productos ENABLE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation ON productos
  USING ("empresaId" = current_setting('app.empresa_id', true))
  WITH CHECK ("empresaId" = current_setting('app.empresa_id', true));

ALTER TABLE producto_variantes ENABLE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation ON producto_variantes
  USING ("productoId" IN (SELECT id FROM productos WHERE "empresaId" = current_setting('app.empresa_id', true)))
  WITH CHECK ("productoId" IN (SELECT id FROM productos WHERE "empresaId" = current_setting('app.empresa_id', true)));

ALTER TABLE producto_extras ENABLE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation ON producto_extras
  USING ("productoId" IN (SELECT id FROM productos WHERE "empresaId" = current_setting('app.empresa_id', true)))
  WITH CHECK ("productoId" IN (SELECT id FROM productos WHERE "empresaId" = current_setting('app.empresa_id', true)));

ALTER TABLE mesas ENABLE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation ON mesas
  USING ("sucursalId" IN (SELECT id FROM sucursales WHERE "empresaId" = current_setting('app.empresa_id', true)))
  WITH CHECK ("sucursalId" IN (SELECT id FROM sucursales WHERE "empresaId" = current_setting('app.empresa_id', true)));

ALTER TABLE cajas ENABLE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation ON cajas
  USING ("sucursalId" IN (SELECT id FROM sucursales WHERE "empresaId" = current_setting('app.empresa_id', true)))
  WITH CHECK ("sucursalId" IN (SELECT id FROM sucursales WHERE "empresaId" = current_setting('app.empresa_id', true)));

ALTER TABLE turnos_caja ENABLE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation ON turnos_caja
  USING ("cajaId" IN (
    SELECT id FROM cajas WHERE "sucursalId" IN (
      SELECT id FROM sucursales WHERE "empresaId" = current_setting('app.empresa_id', true)
    )
  ))
  WITH CHECK ("cajaId" IN (
    SELECT id FROM cajas WHERE "sucursalId" IN (
      SELECT id FROM sucursales WHERE "empresaId" = current_setting('app.empresa_id', true)
    )
  ));

ALTER TABLE movimientos_caja ENABLE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation ON movimientos_caja
  USING ("turnoId" IN (
    SELECT id FROM turnos_caja WHERE "cajaId" IN (
      SELECT id FROM cajas WHERE "sucursalId" IN (
        SELECT id FROM sucursales WHERE "empresaId" = current_setting('app.empresa_id', true)
      )
    )
  ))
  WITH CHECK ("turnoId" IN (
    SELECT id FROM turnos_caja WHERE "cajaId" IN (
      SELECT id FROM cajas WHERE "sucursalId" IN (
        SELECT id FROM sucursales WHERE "empresaId" = current_setting('app.empresa_id', true)
      )
    )
  ));

ALTER TABLE comandas ENABLE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation ON comandas
  USING ("sucursalId" IN (SELECT id FROM sucursales WHERE "empresaId" = current_setting('app.empresa_id', true)))
  WITH CHECK ("sucursalId" IN (SELECT id FROM sucursales WHERE "empresaId" = current_setting('app.empresa_id', true)));

ALTER TABLE detalle_comandas ENABLE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation ON detalle_comandas
  USING ("comandaId" IN (
    SELECT id FROM comandas WHERE "sucursalId" IN (
      SELECT id FROM sucursales WHERE "empresaId" = current_setting('app.empresa_id', true)
    )
  ))
  WITH CHECK ("comandaId" IN (
    SELECT id FROM comandas WHERE "sucursalId" IN (
      SELECT id FROM sucursales WHERE "empresaId" = current_setting('app.empresa_id', true)
    )
  ));

ALTER TABLE observaciones_producto ENABLE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation ON observaciones_producto
  USING ("detalleComandaId" IN (
    SELECT id FROM detalle_comandas WHERE "comandaId" IN (
      SELECT id FROM comandas WHERE "sucursalId" IN (
        SELECT id FROM sucursales WHERE "empresaId" = current_setting('app.empresa_id', true)
      )
    )
  ))
  WITH CHECK ("detalleComandaId" IN (
    SELECT id FROM detalle_comandas WHERE "comandaId" IN (
      SELECT id FROM comandas WHERE "sucursalId" IN (
        SELECT id FROM sucursales WHERE "empresaId" = current_setting('app.empresa_id', true)
      )
    )
  ));

ALTER TABLE pagos_venta ENABLE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation ON pagos_venta
  USING ("comandaId" IN (
    SELECT id FROM comandas WHERE "sucursalId" IN (
      SELECT id FROM sucursales WHERE "empresaId" = current_setting('app.empresa_id', true)
    )
  ))
  WITH CHECK ("comandaId" IN (
    SELECT id FROM comandas WHERE "sucursalId" IN (
      SELECT id FROM sucursales WHERE "empresaId" = current_setting('app.empresa_id', true)
    )
  ));

ALTER TABLE descuentos ENABLE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation ON descuentos
  USING ("comandaId" IN (
    SELECT id FROM comandas WHERE "sucursalId" IN (
      SELECT id FROM sucursales WHERE "empresaId" = current_setting('app.empresa_id', true)
    )
  ))
  WITH CHECK ("comandaId" IN (
    SELECT id FROM comandas WHERE "sucursalId" IN (
      SELECT id FROM sucursales WHERE "empresaId" = current_setting('app.empresa_id', true)
    )
  ));

-- Cancelacion sí trae empresaId propio (columna directa).
ALTER TABLE cancelaciones ENABLE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation ON cancelaciones
  USING ("empresaId" = current_setting('app.empresa_id', true))
  WITH CHECK ("empresaId" = current_setting('app.empresa_id', true));

ALTER TABLE devoluciones ENABLE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation ON devoluciones
  USING ("pagoVentaId" IN (
    SELECT id FROM pagos_venta WHERE "comandaId" IN (
      SELECT id FROM comandas WHERE "sucursalId" IN (
        SELECT id FROM sucursales WHERE "empresaId" = current_setting('app.empresa_id', true)
      )
    )
  ))
  WITH CHECK ("pagoVentaId" IN (
    SELECT id FROM pagos_venta WHERE "comandaId" IN (
      SELECT id FROM comandas WHERE "sucursalId" IN (
        SELECT id FROM sucursales WHERE "empresaId" = current_setting('app.empresa_id', true)
      )
    )
  ));

-- Auditoria: las filas con empresaId NULL son eventos de plataforma (login
-- de MOGA, etc.) y no las escribe/lee tenant_app en la práctica, pero se
-- deja pasar por si acaso en vez de bloquear silenciosamente.
ALTER TABLE auditoria ENABLE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation ON auditoria
  USING ("empresaId" IS NULL OR "empresaId" = current_setting('app.empresa_id', true))
  WITH CHECK ("empresaId" IS NULL OR "empresaId" = current_setting('app.empresa_id', true));

ALTER TABLE notificaciones ENABLE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation ON notificaciones
  USING ("empresaId" = current_setting('app.empresa_id', true))
  WITH CHECK ("empresaId" = current_setting('app.empresa_id', true));

ALTER TABLE configuracion_empresa ENABLE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation ON configuracion_empresa
  USING ("empresaId" = current_setting('app.empresa_id', true))
  WITH CHECK ("empresaId" = current_setting('app.empresa_id', true));

ALTER TABLE configuracion_sucursal ENABLE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation ON configuracion_sucursal
  USING ("sucursalId" IN (SELECT id FROM sucursales WHERE "empresaId" = current_setting('app.empresa_id', true)))
  WITH CHECK ("sucursalId" IN (SELECT id FROM sucursales WHERE "empresaId" = current_setting('app.empresa_id', true)));
