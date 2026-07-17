-- Cierra la ventana de carrera de la Fase 0: la aplicación ya validaba "un
-- turno ABIERTO por caja" antes de crear uno nuevo, pero dos peticiones
-- concurrentes podían pasar esa validación al mismo tiempo. Este índice
-- único parcial hace que la propia base de datos rechace la segunda
-- apertura simultánea con una violación de restricción única.
CREATE UNIQUE INDEX "turnos_caja_caja_abierto_unique"
  ON "turnos_caja" ("cajaId")
  WHERE "estado" = 'ABIERTO';
