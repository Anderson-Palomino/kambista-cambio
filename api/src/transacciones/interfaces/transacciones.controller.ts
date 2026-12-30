import { Body, Controller, Get, Post, Query, UseGuards } from '@nestjs/common';
import { JwtAuthGuard, type UsuarioAutenticado } from '../../auth/interfaces/jwt-auth.guard';
import { UsuarioActual } from '../../auth/interfaces/usuario-actual.decorator';
import { ConsultarHistorial } from '../application/consultar-historial';
import { CrearSolicitudCambio } from '../application/crear-solicitud-cambio';
import type { SolicitudRespuesta } from '../application/solicitud-respuesta';
import { CrearSolicitudDto, HistorialDto } from './transacciones.dto';

@Controller('transactions')
@UseGuards(JwtAuthGuard)
export class TransaccionesController {
  constructor(
    private readonly crearSolicitud: CrearSolicitudCambio,
    private readonly consultarHistorial: ConsultarHistorial,
  ) {}

  @Post()
  crear(
    @Body() dto: CrearSolicitudDto,
    @UsuarioActual() usuario: UsuarioAutenticado,
  ): Promise<SolicitudRespuesta> {
    return this.crearSolicitud.ejecutar({
      usuarioId: usuario.id,
      monedaOrigen: dto.monedaOrigen,
      monedaDestino: dto.monedaDestino,
      monto: dto.monto,
    });
  }

  @Get('history')
  historial(
    @Query() dto: HistorialDto,
    @UsuarioActual() usuario: UsuarioAutenticado,
  ): Promise<SolicitudRespuesta[]> {
    return this.consultarHistorial.ejecutar({
      solicitante: usuario,
      userId: dto.userId,
      startDate: dto.startDate,
      endDate: dto.endDate,
    });
  }
}
