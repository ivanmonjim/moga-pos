-- DropForeignKey
ALTER TABLE "observaciones_producto" DROP CONSTRAINT "observaciones_producto_detalleComandaId_fkey";

-- AddForeignKey
ALTER TABLE "observaciones_producto" ADD CONSTRAINT "observaciones_producto_detalleComandaId_fkey" FOREIGN KEY ("detalleComandaId") REFERENCES "detalle_comandas"("id") ON DELETE CASCADE ON UPDATE CASCADE;
