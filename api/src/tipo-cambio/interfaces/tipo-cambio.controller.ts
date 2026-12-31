import { Controller, Get, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../../auth/interfaces/jwt-auth.guard';
import { ApiErrores } from '../../shared/interfaces/error.doc';
import {
  ConsultarTipoCambio,
  type TipoCambioRespuesta,
} from '../application/consultar-tipo-cambio';
import { TipoCambioDoc } from './tipo-cambio.doc';

@ApiTags('Tipo de cambio')
@ApiBearerAuth()
@Controller('exchange-rate')
@UseGuards(JwtAuthGuard)
export class TipoCambioController {
  constructor(private readonly consultarTipoCambio: ConsultarTipoCambio) {}

  @Get()
  @ApiOperation({
    summary: 'Consultar el tipo de cambio vigente',
    description: 'Permite cotizar antes de operar. El monto definitivo lo calcula la operación.',
  })
  @ApiOkResponse({ type: TipoCambioDoc })
  @ApiErrores({
    401: 'Token ausente, inválido o vencido',
    503: 'Todavía no hay un tipo de cambio registrado',
  })
  consultar(): Promise<TipoCambioRespuesta> {
    return this.consultarTipoCambio.ejecutar();
  }
}
