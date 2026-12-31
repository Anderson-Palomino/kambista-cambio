import { Body, Controller, Get, Post, Query, UseGuards } from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiCreatedResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { JwtAuthGuard, type UsuarioAutenticado } from '../../auth/interfaces/jwt-auth.guard';
import { UsuarioActual } from '../../auth/interfaces/usuario-actual.decorator';
import { ApiErrores } from '../../shared/interfaces/error.doc';
import { ConsultarHistorial } from '../application/consultar-historial';
import { CrearSolicitudCambio } from '../application/crear-solicitud-cambio';
import type { SolicitudRespuesta } from '../application/solicitud-respuesta';
import { SolicitudDoc } from './transacciones.doc';
import { CrearSolicitudDto, HistorialDto } from './transacciones.dto';

@ApiTags('Transacciones')
@ApiBearerAuth()
@Controller('transactions')
@UseGuards(JwtAuthGuard)
export class TransaccionesController {
  constructor(
    private readonly crearSolicitud: CrearSolicitudCambio,
    private readonly consultarHistorial: ConsultarHistorial,
  ) {}

  @Post()
  @ApiOperation({ summary: 'Cambiar dólares a soles o soles a dólares' })
  @ApiCreatedResponse({ type: SolicitudDoc })
  @ApiErrores({
    400: 'Datos con formato inválido',
    401: 'Token ausente, inválido o vencido',
    422: 'Monedas iguales, monto fuera de límites o resultado de 0.00',
    503: 'Todavía no hay un tipo de cambio registrado',
  })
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
  @ApiOperation({
    summary: 'Consultar el historial',
    description: 'Un user ve solo lo suyo. Un admin puede indicar userId.',
  })
  @ApiOkResponse({ type: [SolicitudDoc] })
  @ApiErrores({
    400: 'Fechas ausentes o inválidas',
    401: 'Token ausente, inválido o vencido',
    404: 'El usuario consultado por el admin no existe',
  })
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
