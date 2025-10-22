// src/modules/turnos/turnos.controller.ts
import { Controller, Get, Post, Patch, Body, Param, Query, ParseIntPipe } from '@nestjs/common';
import { TurnosService } from './turnos.service';
import { CrearTurnoDto } from './dto/crear-turno.dto';
import { ReprogramarTurnoDto } from './dto/reprogramar-turno.dto';
import { CancelarTurnoDto } from './dto/cancelar-turno.dto';
import { DisponibilidadQuery } from './dto/disponibilidad.query';
import { AgendaQuery } from './dto/agenda.query';
import { ApiOkResponse } from '@nestjs/swagger';
import { Turnos } from 'src/entities/entities/Turnos.entity';
import { validRoles } from 'src/auth/interfaces/validRoles';
import { Auth } from 'src/auth/decorators/auth.decorator';

@Controller('turnos')
export class TurnosController {
  constructor(private readonly turnosService: TurnosService) { }

  // 🔥 ENDPOINT DE ESTADÍSTICAS ACTUALIZADO CON FILTROS DE FECHA
  @Get('estadisticas')
  getEstadisticas(
    @Query('period') period?: string,
    @Query('fechaDesde') fechaDesde?: string,
    @Query('fechaHasta') fechaHasta?: string,
  ) {
    return this.turnosService.obtenerEstadisticas(
      period as '6semanas' | '6meses' | '1año',
      fechaDesde,
      fechaHasta
    );
  }

  // HU-4: disponibilidad
  @Get('disponibles')
  getDisponibles(@Query() q: DisponibilidadQuery) {
    return this.turnosService.disponibilidad(q);
  }

  @Get('working-hours')
  workingHours(@Query('profesionalId', ParseIntPipe) profesionalId: number) {
    return this.turnosService.getWorkingHours(profesionalId);
  }

  @Auth(validRoles.medico, validRoles.recepcionista, validRoles.gerente)
  @Patch(':id/reprogramar')
  reprogramar( @Param('id', ParseIntPipe) id: number, @Body() dto: ReprogramarTurnoDto,) { 
    return this.turnosService.reprogramar(id, dto);
  }

  // HU-5: crear (registrar turno)
  // Agenda (calendario)
  @Get('agenda')
  agenda(@Query() q: AgendaQuery) {
    return this.turnosService.agenda(q);
  }

  @Auth(validRoles.medico, validRoles.recepcionista, validRoles.gerente)
  @Get()
  @ApiOkResponse({ type: Turnos, isArray: true })
  listar(@Query('pacienteId') pacienteId?: string, @Query('estado') estado?: string) {
    return this.turnosService.listar({
      pacienteId: pacienteId ? Number(pacienteId) : undefined,
      estado: estado || undefined,
    });
  }

  @Auth(validRoles.medico, validRoles.recepcionista, validRoles.gerente)
  @Post()
  @ApiOkResponse({ description: "Devuelve turno creado", type: Turnos })
  crear(@Body() dto: CrearTurnoDto) {
    return this.turnosService.crear(dto);
  }

  @Auth(validRoles.medico, validRoles.recepcionista, validRoles.gerente)
  // HU-6a: cancelar
  @Patch(':id/cancelar')
  cancelar(@Param('id', ParseIntPipe) id: number, @Body() dto: CancelarTurnoDto) {
    return this.turnosService.cancelar(id, dto);
  }

  // Utilidades de lectura
  @Auth(validRoles.medico, validRoles.recepcionista, validRoles.gerente)
  @Patch(':id/completar')
  completar(@Param('id', ParseIntPipe) id: number) {
    return this.turnosService.completar(id);
  }
  
  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.turnosService.getById(id);
  }
}