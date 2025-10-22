import {
  BadRequestException,
  ConflictException,
  Injectable,
  InternalServerErrorException,
  NotFoundException,
  UnprocessableEntityException,
} from '@nestjs/common';
import { DataSource, Repository } from 'typeorm';
import { InjectRepository } from '@nestjs/typeorm';

import { Turnos } from 'src/entities/entities/Turnos.entity';
import { Profesionales } from 'src/entities/entities/Profesionales.entity';

import { DisponibilidadQuery } from './dto/disponibilidad.query';
import { CrearTurnoDto } from './dto/crear-turno.dto';
import { ReprogramarTurnoDto } from './dto/reprogramar-turno.dto';
import { CancelarTurnoDto } from './dto/cancelar-turno.dto';
import { AgendaQuery } from './dto/agenda.query';
import { Recepcionista } from 'src/entities/entities/Recepcionista.entity';
import { Paciente } from 'src/pacientes/entities/paciente.entity';


@Injectable()
export class TurnosService {
  constructor(
    private readonly dataSource: DataSource,
    @InjectRepository(Turnos) private readonly turnoRepo: Repository<Turnos>,
    @InjectRepository(Profesionales) private readonly profRepo: Repository<Profesionales>,
  ) { }


  async getWorkingHours(profesionalId: number) {
    const prof = await this.profRepo.findOne({ where: { idProfesionales: profesionalId } });
    if (!prof) throw new NotFoundException('Profesional no encontrado');
    return {
      start: this.normHM(prof.hora_inicio_laboral ?? '09:00'),
      end: this.normHM(prof.hora_fin_laboral ?? '21:00'),
    };
  }

  // ====== UTIL ======

  private async getDuracionMin(servicioId: number, fallback?: number): Promise<number> {
    // const servicio = await this.servRepo.findOne({ where: { idServicio: servicioId } });
    // if (!servicio) throw new NotFoundException('Servicio no encontrado');
    // @ts-ignore
    const duracion = 30;
    if (!duracion) {
      throw new UnprocessableEntityException('No se conoce la duración del servicio');
    }
    return Number(duracion);
  }

  /** Acepta 'YYYY-MM-DD' o 'YYYY-MM-DDTHH:mm:ss' y devuelve 'YYYY-MM-DD' */
  private onlyDate(v?: string): string | undefined {
    if (!v) return undefined;
    return v.length >= 10 ? v.slice(0, 10) : v;
  }

  /** "9:0" -> "09:00" */
  private normHM(hm: string) {
    const [hStr, mStr = '0'] = hm.split(':');
    const h = Number(hStr);
    const m = Number(mStr);
    const pad = (n: number) => String(n).padStart(2, '0');
    return `${pad(h)}:${pad(m)}`;
  }

  /** "HH:mm" -> minutos (entero) */
  private toMin(hm: string) {
    const [h, m] = hm.split(':').map(Number);
    return h * 60 + m;
  }

  /** "2025-09-25T14:00:00-03:00" -> { fecha: "2025-09-25", hora: "14:00" } */
  private isoToParts(iso: string) {
    const d = new Date(iso);
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    const hh = String(d.getHours()).padStart(2, '0');
    const mm = String(d.getMinutes()).padStart(2, '0');
    return { fecha: `${y}-${m}-${day}`, hora: `${hh}:${mm}` };
  }

  /** "14:00" + 30 -> "14:30" */
  private addMinutesHM(hora: string, min: number) {
    const [hh, mm] = hora.split(':').map(Number);
    const base = new Date(0, 0, 1, hh, mm, 0, 0);
    base.setMinutes(base.getMinutes() + min);
    const H = String(base.getHours()).padStart(2, '0');
    const M = String(base.getMinutes()).padStart(2, '0');
    return `${H}:${M}`;
  }

  /** Trae el turno por id o lanza 404 */
  private async getTurnoOrThrow(id: number) {
    const turno = await this.turnoRepo.findOne({
      where: { idTurno: id },
      relations: ['idProfesional'],
    });
    if (!turno) throw new NotFoundException('Turno no encontrado');
    return turno;
  }

  private getProfesionalId(turno: Turnos): number {
    return (turno.idProfesional as any)?.idProfesionales ?? (turno as any).idProfesional;
  }

  // ====== HU-4: DISPONIBILIDAD ======
  async disponibilidad(q: DisponibilidadQuery) {
    const duracionMin = await this.getDuracionMin(q.servicioId, q.duracionMin);

    if (!q.fecha) {
      throw new UnprocessableEntityException('Para este modelo usá ?fecha=YYYY-MM-DD');
    }

    // profesionales candidatos
    let profesionalesIds: number[] = [];
    if (q.profesionalId) {
      profesionalesIds = [q.profesionalId];
    }

    // (lógica de slots ocupados/commentado)
  }




  // ====== HU-5: CREAR ======
  async crear(dto: CrearTurnoDto) {
    const { fecha, hora: horaInicio } = this.isoToParts(dto.inicio);
    const queryRunner = this.dataSource.createQueryRunner();

    try {
      await queryRunner.connect();
      await queryRunner.startTransaction();

      const { pacienteId, observacion, profesionalId, recepcionistaId } = dto;

      const profesional = await queryRunner.manager.findOneBy(Profesionales, { idProfesionales: profesionalId });
      const recepcionista = await queryRunner.manager.findOneBy(Recepcionista, { idRecepcionista: recepcionistaId });
      const paciente = await queryRunner.manager.findOneBy(Paciente, { id_paciente: pacienteId });

      if (!profesional) {
        throw new NotFoundException('Profesional no encontrado');
      }

      // 1) duración (fija por ahora o tomada del servicio)
      const DURACION_MIN = 60; // o await this.getDuracionMin(dto.servicioId, 60);

      // 2) normalizar inicio y calcular fin del NUEVO turno
      const hInicioNorm = this.normHM(horaInicio);
      const hFinNorm = this.addMinutesHM(hInicioNorm, DURACION_MIN);

      // 2.a) obtener jornada laboral del profesional
      const jornadaIni = this.normHM(profesional.hora_inicio_laboral ?? '09:00');
      const jornadaFin = this.normHM(profesional.hora_fin_laboral ?? '21:00');

      // 2.b) validar que el nuevo turno esté dentro de la jornada laboral
      if (this.toMin(hInicioNorm) < this.toMin(jornadaIni) || this.toMin(hFinNorm) > this.toMin(jornadaFin)) {
        throw new UnprocessableEntityException(
          `El horario (${hInicioNorm}-${hFinNorm}) está fuera de la jornada laboral del profesional (${jornadaIni}-${jornadaFin}).`
        );
      }

      // 3) traer turnos del mismo día/profesional (no cancelados)
      const existentes = await queryRunner.manager
        .getRepository(Turnos)
        .createQueryBuilder('t')
        .where('t.id_profesional = :pid', { pid: profesionalId })
        .andWhere('t.fecha = :f', { f: fecha })
        .andWhere('t.estado != :cancel', { cancel: 'CANCELADO' })
        .getMany();

      // 4) chequeo de solape en minutos (no strings)
      const bStart = this.toMin(hInicioNorm);
      const bEnd = this.toMin(hFinNorm);

      const seSolapa = existentes.some((t) => {
        const ini = this.normHM(t.horaInicio);
        const fin = (t as any).horaFin ? this.normHM((t as any).horaFin) : this.addMinutesHM(ini, DURACION_MIN);
        const aStart = this.toMin(ini);
        const aEnd = this.toMin(fin);
        return aStart < bEnd && aEnd > bStart; // overlap
      });

      if (seSolapa) {
        throw new ConflictException('El horario ya está ocupado');
      }

      // 5) crear y guardar (guardar hora normalizada)
      const turno = queryRunner.manager.create(Turnos, {
        idRecepcionista: recepcionista!,
        idPaciente: paciente!,
        idProfesional: profesional!,
        estado: 'PENDIENTE',
        observacion,
        fecha,
        horaInicio: hInicioNorm, // "HH:mm" consistente
        // horaFin: hFinNorm,     // si agregás la columna
        fechaAlta: fecha,
        fechaUltUpd: '-',
      });

      await queryRunner.manager.save(turno);
      await queryRunner.commitTransaction();
      return turno;
    } catch (error) {
      await queryRunner.rollbackTransaction();
      if (error instanceof ConflictException || error instanceof UnprocessableEntityException) throw error;
      throw new InternalServerErrorException(error);
    } finally {
      await queryRunner.release();
    }
  }



  // ====== HU-6a: CANCELAR ======
  async cancelar(id: number, dto: CancelarTurnoDto) {
    const turno = await this.getTurnoOrThrow(id);
    if (turno.estado === 'CANCELADO') return turno;
    turno.estado = 'CANCELADO';
    return await this.turnoRepo.save(turno);
  }

  async completar(id: number) {
    const turno = await this.getTurnoOrThrow(id);

    if (turno.estado === 'COMPLETADO') {
      return turno; // Ya está completado
    }

    if (turno.estado === 'CANCELADO') {
      throw new ConflictException('No se puede completar un turno cancelado');
    }

    turno.estado = 'COMPLETADO';
    turno.fechaUltUpd = new Date().toISOString().slice(0, 10); // Fecha actual

    return await this.turnoRepo.save(turno);
  }

  async agenda(q: { profesionalId?: number; desde?: string; hasta?: string; estado?: string }) {
    const qb = this.turnoRepo.createQueryBuilder('t')
      .leftJoinAndSelect('t.idPaciente', 'paciente')
      .leftJoinAndSelect('t.idProfesional', 'profesional')
      .leftJoinAndSelect('t.idRecepcionista', 'recep');

    if (q.profesionalId != null) {
      qb.andWhere('t.id_profesional = :pid', { pid: q.profesionalId });
    }

    const d = this.onlyDate(q.desde);
    if (d) qb.andWhere('t.fecha >= :d', { d });

    const h = this.onlyDate(q.hasta);
    if (h) qb.andWhere('t.fecha <= :h', { h });

    if (q.estado) {
      qb.andWhere('t.estado = :e', { e: q.estado });
    } else {
      qb.andWhere('t.estado != :cancel', { cancel: 'CANCELADO' });
    }

    qb.orderBy('t.fecha', 'ASC').addOrderBy('t.horaInicio', 'ASC');

    const rows = await qb.getMany();

    console.log(`Agenda query - profesional: ${q.profesionalId}, fecha: ${d}, encontrados: ${rows.length} turnos`);

    return rows;
  }
  async listar(q: { pacienteId?: number; estado?: string }) {
    const qb = this.turnoRepo
      .createQueryBuilder('t')
      .leftJoinAndSelect('t.idPaciente', 'paciente')
      .leftJoinAndSelect('t.idProfesional', 'profesional')
      .leftJoinAndSelect('t.idRecepcionista', 'recep');

    if (q.pacienteId) {
      qb.andWhere('paciente.id_paciente = :pid', { pid: q.pacienteId });
    }
    if (q.estado) {
      qb.andWhere('t.estado = :e', { e: q.estado });
    }

    qb.orderBy('t.fecha', 'ASC').addOrderBy('t.horaInicio', 'ASC');
    return qb.getMany();
  }

  public async getById(id: number) {
    return this.getTurnoOrThrow(id);
  }

async obtenerEstadisticas(
  period: '6semanas' | '6meses' | '1año' = '6meses',
  fechaDesdeParam?: string,
  fechaHastaParam?: string
) {
  const queryRunner = this.dataSource.createQueryRunner();
  await queryRunner.connect();

  try {
    let fechaDesde: Date;
    let fechaHasta: Date;
    const ahora = new Date();

    // 🔥 LÓGICA DE FECHAS: Usar parámetros personalizados o período por defecto
    if (fechaDesdeParam && fechaHastaParam) {
      // ✅ Modo rango personalizado
      fechaDesde = new Date(fechaDesdeParam);
      fechaHasta = new Date(fechaHastaParam);
      // Asegurar que incluya todo el día final
      fechaHasta.setHours(23, 59, 59, 999);
    } else {
      // ✅ Modo por período (comportamiento original)
      fechaHasta = new Date(ahora);
      fechaDesde = new Date(ahora);

      switch (period) {
        case '6semanas':
          fechaDesde.setDate(fechaDesde.getDate() - 42);
          break;
        case '6meses':
          fechaDesde.setMonth(fechaDesde.getMonth() - 6);
          break;
        case '1año':
          fechaDesde.setFullYear(fechaDesde.getFullYear() - 1);
          break;
      }
    }

    const fechaDesdeFmt = fechaDesde.toISOString().slice(0, 10);
    const fechaHastaFmt = fechaHasta.toISOString().slice(0, 10);
    const mesActual = ahora.toISOString().slice(0, 7);
    const FK_PAC = `"idPacienteIdPaciente"`;

    console.log(`📊 Obteniendo estadísticas desde ${fechaDesdeFmt} hasta ${fechaHastaFmt}`);

    // 🔥 METADATOS DEL FILTRO (nuevo)
    const diasEnRango = Math.ceil((fechaHasta.getTime() - fechaDesde.getTime()) / (1000 * 60 * 60 * 24));
    const filtroInfo = {
      tipo: fechaDesdeParam && fechaHastaParam ? 'rango_fechas' as const : 'periodo' as const,
      fechaDesde: fechaDesdeFmt,
      fechaHasta: fechaHastaFmt,
      period: period,
      diasIncluidos: diasEnRango
    };

    // 🔥 QUERY 1: Turnos por mes (adaptada con rango de fechas)
    const turnosPorMes = await queryRunner.query(
      `
      WITH meses_serie AS (
        SELECT 
          generate_series(
            date_trunc('month', $1::date),
            date_trunc('month', $2::date),
            '1 month'::interval
          )::date AS mes_fecha
      ),
      turnos_agrupados AS (
        SELECT 
          date_trunc('month', to_date(fecha, 'YYYY-MM-DD'))::date AS mes_fecha,
          COUNT(*)::int AS total
        FROM turnos
        WHERE estado != 'CANCELADO'
          AND fecha ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$'
          AND to_date(fecha, 'YYYY-MM-DD') BETWEEN $1::date AND $2::date
        GROUP BY mes_fecha
      )
      SELECT 
        TO_CHAR(m.mes_fecha, 'TMMonth') AS mes,
        EXTRACT(MONTH FROM m.mes_fecha)::int AS mes_num,
        COALESCE(t.total, 0)::int AS total
      FROM meses_serie m
      LEFT JOIN turnos_agrupados t ON m.mes_fecha = t.mes_fecha
      ORDER BY m.mes_fecha;
      `,
      [fechaDesdeFmt, fechaHastaFmt]
    );

    // 🔥 QUERY 2: Total turnos en el rango (reemplaza turnosMesActual)
    const turnosTotalRango = await queryRunner.query(
      `
      SELECT COUNT(*)::int AS total
      FROM turnos
      WHERE estado != 'CANCELADO'
        AND fecha ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$'
        AND to_date(fecha, 'YYYY-MM-DD') BETWEEN $1::date AND $2::date;
      `,
      [fechaDesdeFmt, fechaHastaFmt]
    );

    // 🔥 QUERY 3: Turnos por estado (filtrado por rango)
    const turnosPorEstado = await queryRunner.query(`
      SELECT estado, COUNT(*)::int AS total
      FROM turnos
      WHERE fecha ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$'
        AND to_date(fecha, 'YYYY-MM-DD') BETWEEN $1::date AND $2::date
      GROUP BY estado;
    `, [fechaDesdeFmt, fechaHastaFmt]);

    // 🔥 QUERY 4: Turnos por hora (filtrado por rango)
    const turnosPorHora = await queryRunner.query(`
      SELECT hora_inicio AS hora, COUNT(*)::int AS total
      FROM turnos
      WHERE estado != 'CANCELADO'
        AND hora_inicio ~ '^[0-9]{2}:[0-9]{2}$'
        AND fecha ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$'
        AND to_date(fecha, 'YYYY-MM-DD') BETWEEN $1::date AND $2::date
      GROUP BY hora_inicio
      ORDER BY hora_inicio;
    `, [fechaDesdeFmt, fechaHastaFmt]);

    // 🔥 QUERY 5: Turnos por especialidad (filtrado por rango)
    const turnosPorEspecialidad = await queryRunner.query(`
      SELECT 
        COALESCE(p.servicio, 'Sin especialidad') AS especialidad,
        COUNT(*)::int AS total,
        ROUND(COUNT(*) * 100.0 / SUM(COUNT(*)) OVER (), 2) AS porcentaje
      FROM turnos t
      LEFT JOIN profesionales p ON t.id_profesional = p.id_profesionales
      WHERE t.estado != 'CANCELADO'
        AND t.fecha ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$'
        AND to_date(t.fecha, 'YYYY-MM-DD') BETWEEN $1::date AND $2::date
      GROUP BY p.servicio
      ORDER BY total DESC;
    `, [fechaDesdeFmt, fechaHastaFmt]);

    // 🔥 QUERY 6: Turnos por profesional (filtrado por rango)
    const turnosPorProfesional = await queryRunner.query(`
      SELECT 
        p.id_profesionales,
        CONCAT(p.nombre_profesional, ' ', p.apellido_profesional) AS nombre_completo,
        p.nombre_profesional,
        p.apellido_profesional,
        p.servicio,
        p.email,
        p.telefono,
        p.estado AS activo,
        COUNT(t.id_turno)::int AS total_turnos,
        COUNT(CASE WHEN t.estado = 'CONFIRMADO' THEN 1 END)::int AS turnos_confirmados,
        COUNT(CASE WHEN t.estado = 'PENDIENTE' THEN 1 END)::int AS turnos_pendientes,
        COUNT(CASE WHEN t.estado = 'CANCELADO' THEN 1 END)::int AS turnos_cancelados,
        COUNT(CASE WHEN t.estado = 'COMPLETADO' THEN 1 END)::int AS turnos_completados,
        ROUND(
          COUNT(t.id_turno) * 100.0 / NULLIF(SUM(COUNT(t.id_turno)) OVER (), 0), 2
        ) AS porcentaje_participacion,
        ROUND(
          COUNT(t.id_turno) / NULLIF(
            COUNT(DISTINCT DATE_TRUNC('month', to_date(t.fecha, 'YYYY-MM-DD'))), 0
          ), 2
        ) AS promedio_turnos_mes
      FROM profesionales p
      LEFT JOIN turnos t ON p.id_profesionales = t.id_profesional 
        AND t.fecha ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$'
        AND to_date(t.fecha, 'YYYY-MM-DD') BETWEEN $1::date AND $2::date
      WHERE p.estado = true
      GROUP BY 
        p.id_profesionales, 
        p.nombre_profesional, 
        p.apellido_profesional, 
        p.servicio, 
        p.email, 
        p.telefono,
        p.estado
      ORDER BY total_turnos DESC;
    `, [fechaDesdeFmt, fechaHastaFmt]);

    // 🔥 QUERY 7: Evolución turnos por profesional (filtrado por rango)
    const evolucionTurnosProfesional = await queryRunner.query(`
      WITH meses_serie AS (
        SELECT 
          generate_series(
            date_trunc('month', $1::date),
            date_trunc('month', $2::date),
            '1 month'::interval
          )::date AS mes_fecha
      ),
      profesionales_activos AS (
        SELECT DISTINCT 
          p.id_profesionales,
          CONCAT(p.nombre_profesional, ' ', p.apellido_profesional) AS nombre_completo,
          p.servicio
        FROM profesionales p
        WHERE p.estado = true
      ),
      turnos_por_mes_profesional AS (
        SELECT 
          p.id_profesionales,
          date_trunc('month', to_date(t.fecha, 'YYYY-MM-DD'))::date AS mes_fecha,
          COUNT(*)::int AS turnos
        FROM turnos t
        INNER JOIN profesionales p ON t.id_profesional = p.id_profesionales
        WHERE t.estado != 'CANCELADO'
          AND t.fecha ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$'
          AND to_date(t.fecha, 'YYYY-MM-DD') BETWEEN $1::date AND $2::date
          AND p.estado = true
        GROUP BY p.id_profesionales, mes_fecha
      )
      SELECT 
        pa.id_profesionales,
        pa.nombre_completo,
        pa.servicio,
        TO_CHAR(m.mes_fecha, 'TMMonth') AS mes,
        EXTRACT(MONTH FROM m.mes_fecha)::int AS mes_num,
        EXTRACT(YEAR FROM m.mes_fecha)::int AS year,
        COALESCE(tmp.turnos, 0)::int AS turnos
      FROM meses_serie m
      CROSS JOIN profesionales_activos pa
      LEFT JOIN turnos_por_mes_profesional tmp ON m.mes_fecha = tmp.mes_fecha 
        AND pa.id_profesionales = tmp.id_profesionales
      ORDER BY pa.nombre_completo, m.mes_fecha;
    `, [fechaDesdeFmt, fechaHastaFmt]);

    // 🔥 QUERY 8: Profesional top del período (adaptada)
    const profesionalTopMes = await queryRunner.query(`
      SELECT 
        p.id_profesionales,
        CONCAT(p.nombre_profesional, ' ', p.apellido_profesional) AS nombre_completo,
        p.servicio,
        COUNT(t.id_turno)::int AS turnos_mes
      FROM profesionales p
      INNER JOIN turnos t ON p.id_profesionales = t.id_profesional
      WHERE t.estado != 'CANCELADO'
        AND t.fecha ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$'
        AND to_date(t.fecha, 'YYYY-MM-DD') BETWEEN $1::date AND $2::date
        AND p.estado = true
      GROUP BY p.id_profesionales, p.nombre_profesional, p.apellido_profesional, p.servicio
      ORDER BY turnos_mes DESC
      LIMIT 1;
    `, [fechaDesdeFmt, fechaHastaFmt]);

    // 🔥 QUERY 9: Pacientes por obra social (sin cambios - no depende de fechas)
    const pacientesPorObraSocial = await queryRunner.query(`
      SELECT 
        COALESCE(os.nombre, 'Sin obra social') AS nombre_obra_social,
        COUNT(p.id_paciente)::int AS cantidad_pacientes,
        ROUND(COUNT(p.id_paciente) * 100.0 / SUM(COUNT(p.id_paciente)) OVER (), 2) AS porcentaje_participacion,
        os.id_os,
        os.fecha_alta
      FROM paciente p
      LEFT JOIN "obra_social" os ON p."obraSocialIdOs" = os.id_os
      WHERE p.estado = true
      GROUP BY os.id_os, os.nombre, os.fecha_alta
      ORDER BY cantidad_pacientes DESC;
    `);

    // 🔥 QUERY 10: Turnos por obra social (filtrado por rango)
    const turnosPorObraSocial = await queryRunner.query(`
      SELECT 
        COALESCE(os.nombre, 'Sin obra social') AS nombre_obra_social,
        COUNT(t.id_turno)::int AS cantidad_turnos,
        COUNT(DISTINCT p.id_paciente)::int AS pacientes_unicos,
        ROUND(AVG(CASE WHEN t.estado = 'COMPLETADO' THEN 1.0 ELSE 0.0 END) * 100, 2) AS tasa_completacion,
        os.id_os
      FROM turnos t
      INNER JOIN paciente p ON t.${FK_PAC} = p.id_paciente
      LEFT JOIN "obra_social" os ON p."obraSocialIdOs" = os.id_os
      WHERE t.estado != 'CANCELADO'
        AND t.fecha ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$'
        AND to_date(t.fecha, 'YYYY-MM-DD') BETWEEN $1::date AND $2::date
      GROUP BY os.id_os, os.nombre
      ORDER BY cantidad_turnos DESC;
    `, [fechaDesdeFmt, fechaHastaFmt]);

    // Pacientes (usando filtros de fecha para actividad)
    const pacientes = await queryRunner.query(`
      SELECT 
        COUNT(DISTINCT CASE WHEN t.fecha ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$' 
                            AND to_date(t.fecha, 'YYYY-MM-DD') BETWEEN $1::date AND $2::date 
                            THEN p.id_paciente END)::int AS activos,
        COUNT(DISTINCT CASE WHEN NOT EXISTS (
          SELECT 1 FROM turnos t2 
          WHERE t2.${FK_PAC} = p.id_paciente 
            AND t2.fecha ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$'
            AND to_date(t2.fecha, 'YYYY-MM-DD') BETWEEN $1::date AND $2::date
        ) THEN p.id_paciente END)::int AS inactivos,
        COUNT(DISTINCT p.id_paciente)::int AS total
      FROM paciente p
      LEFT JOIN turnos t ON t.${FK_PAC} = p.id_paciente
      WHERE p.estado = true;
    `, [fechaDesdeFmt, fechaHastaFmt]);

    // Pacientes por mes (con filtro de fechas)
    const pacientesPorMes = await queryRunner.query(`
      WITH meses_serie AS (
        SELECT 
          generate_series(
            date_trunc('month', $1::date),
            date_trunc('month', $2::date),
            '1 month'::interval
          )::date AS mes_fecha
      ),
      pacientes_nuevos AS (
        SELECT 
          date_trunc('month', to_date(t.fecha, 'YYYY-MM-DD'))::date AS mes_fecha,
          COUNT(DISTINCT t.${FK_PAC})::int AS nuevos
        FROM turnos t
        WHERE t.fecha ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$'
          AND to_date(t.fecha, 'YYYY-MM-DD') BETWEEN $1::date AND $2::date
        GROUP BY mes_fecha
      )
      SELECT 
        TO_CHAR(m.mes_fecha, 'TMMonth') AS mes,
        EXTRACT(MONTH FROM m.mes_fecha)::int AS mes_num,
        EXTRACT(YEAR FROM m.mes_fecha)::int AS year,
        COALESCE(pn.nuevos, 0)::int AS nuevos
      FROM meses_serie m
      LEFT JOIN pacientes_nuevos pn ON m.mes_fecha = pn.mes_fecha
      ORDER BY m.mes_fecha;
    `, [fechaDesdeFmt, fechaHastaFmt]);

    // Pacientes activos por mes (con filtro de fechas)
    const pacientesActivosPorMes = await queryRunner.query(`
      WITH meses_serie AS (
        SELECT 
          generate_series(
            date_trunc('month', $1::date),
            date_trunc('month', $2::date),
            '1 month'::interval
          )::date AS mes_fecha
      ),
      pacientes_activos AS (
        SELECT 
          date_trunc('month', to_date(t.fecha, 'YYYY-MM-DD'))::date AS mes_fecha,
          COUNT(DISTINCT t.${FK_PAC})::int AS activos
        FROM turnos t
        WHERE t.estado != 'CANCELADO'
          AND t.fecha ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$'
          AND to_date(t.fecha, 'YYYY-MM-DD') BETWEEN $1::date AND $2::date
        GROUP BY mes_fecha
      )
      SELECT 
        TO_CHAR(m.mes_fecha, 'TMMonth') AS mes,
        EXTRACT(MONTH FROM m.mes_fecha)::int AS mes_num,
        EXTRACT(YEAR FROM m.mes_fecha)::int AS year,
        COALESCE(pa.activos, 0)::int AS activos
      FROM meses_serie m
      LEFT JOIN pacientes_activos pa ON m.mes_fecha = pa.mes_fecha
      ORDER BY m.mes_fecha;
    `, [fechaDesdeFmt, fechaHastaFmt]);

    // 🔥 DEMOGRAFÍA DE PACIENTES (usando datos de todos los pacientes para mejor análisis)
    const demografiaPacientes = await queryRunner.query(`
      WITH edades_calculadas AS (
        SELECT 
          p.id_paciente,
          p.fecha_nacimiento,
          p.genero,
          CASE 
            WHEN p.fecha_nacimiento IS NOT NULL AND p.fecha_nacimiento ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$'
            THEN EXTRACT(YEAR FROM AGE(CURRENT_DATE, to_date(p.fecha_nacimiento, 'YYYY-MM-DD')))
            ELSE NULL
          END AS edad
        FROM paciente p
        WHERE p.estado = true
      ),
      rangos_edad AS (
        SELECT 
          CASE 
            WHEN edad IS NULL THEN 'Sin datos'
            WHEN edad < 18 THEN '0-17'
            WHEN edad >= 18 AND edad <= 30 THEN '18-30'
            WHEN edad >= 31 AND edad <= 45 THEN '31-45'
            WHEN edad >= 46 AND edad <= 60 THEN '46-60'
            WHEN edad > 60 THEN '61+'
            ELSE 'Sin datos'
          END AS rango,
          COUNT(*)::int AS cantidad,
          ROUND(AVG(edad), 1) AS edad_promedio_rango
        FROM edades_calculadas
        WHERE edad IS NOT NULL
        GROUP BY 
          CASE 
            WHEN edad IS NULL THEN 'Sin datos'
            WHEN edad < 18 THEN '0-17'
            WHEN edad >= 18 AND edad <= 30 THEN '18-30'
            WHEN edad >= 31 AND edad <= 45 THEN '31-45'
            WHEN edad >= 46 AND edad <= 60 THEN '46-60'
            WHEN edad > 60 THEN '61+'
            ELSE 'Sin datos'
          END
      )
      SELECT 
        rango,
        cantidad,
        edad_promedio_rango,
        ROUND(cantidad * 100.0 / SUM(cantidad) OVER (), 1) AS porcentaje,
        CASE rango
          WHEN '0-17' THEN 1
          WHEN '18-30' THEN 2
          WHEN '31-45' THEN 3
          WHEN '46-60' THEN 4
          WHEN '61+' THEN 5
          ELSE 6
        END AS orden
      FROM rangos_edad
      ORDER BY orden;
    `, []);

    // 🔥 ESTADÍSTICAS GENERALES DE EDAD
    const estadisticasEdad = await queryRunner.query(`
      WITH edades_calculadas AS (
        SELECT 
          CASE 
            WHEN p.fecha_nacimiento IS NOT NULL AND p.fecha_nacimiento ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$'
            THEN EXTRACT(YEAR FROM AGE(CURRENT_DATE, to_date(p.fecha_nacimiento, 'YYYY-MM-DD')))
            ELSE NULL
          END AS edad
        FROM paciente p
        WHERE p.estado = true
          AND p.fecha_nacimiento IS NOT NULL
      )
      SELECT 
        COUNT(*)::int AS total_pacientes_con_edad,
        ROUND(AVG(edad), 1) AS edad_promedio,
        MIN(edad)::int AS edad_minima,
        MAX(edad)::int AS edad_maxima,
        PERCENTILE_CONT(0.5) WITHIN GROUP (ORDER BY edad)::int AS mediana_edad,
        (
          SELECT 
            CASE 
              WHEN edad < 18 THEN '0-17'
              WHEN edad >= 18 AND edad <= 30 THEN '18-30'
              WHEN edad >= 31 AND edad <= 45 THEN '31-45'
              WHEN edad >= 46 AND edad <= 60 THEN '46-60'
              WHEN edad > 60 THEN '61+'
            END as rango_moda
          FROM edades_calculadas
          WHERE edad IS NOT NULL
          GROUP BY 
            CASE 
              WHEN edad < 18 THEN '0-17'
              WHEN edad >= 18 AND edad <= 30 THEN '18-30'
              WHEN edad >= 31 AND edad <= 45 THEN '31-45'
              WHEN edad >= 46 AND edad <= 60 THEN '46-60'
              WHEN edad > 60 THEN '61+'
            END
          ORDER BY COUNT(*) DESC
          LIMIT 1
        ) AS rango_mas_comun
      FROM edades_calculadas
      WHERE edad IS NOT NULL;
    `, []);

    // 🔥 DISTRIBUCIÓN POR GÉNERO Y EDAD
    const distribucionGeneroEdad = await queryRunner.query(`
      WITH edades_calculadas AS (
        SELECT 
          p.genero,
          CASE 
            WHEN p.fecha_nacimiento IS NOT NULL AND p.fecha_nacimiento ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$'
            THEN EXTRACT(YEAR FROM AGE(CURRENT_DATE, to_date(p.fecha_nacimiento, 'YYYY-MM-DD')))
            ELSE NULL
          END AS edad
        FROM paciente p
        WHERE p.estado = true
      )
      SELECT 
        COALESCE(genero, 'Sin especificar') as genero,
        CASE 
          WHEN edad IS NULL THEN 'Sin datos'
          WHEN edad < 18 THEN '0-17'
          WHEN edad >= 18 AND edad <= 30 THEN '18-30'
          WHEN edad >= 31 AND edad <= 45 THEN '31-45'
          WHEN edad >= 46 AND edad <= 60 THEN '46-60'
          WHEN edad > 60 THEN '61+'
          ELSE 'Sin datos'
        END AS rango_edad,
        COUNT(*)::int AS cantidad,
        ROUND(COUNT(*) * 100.0 / SUM(COUNT(*)) OVER (), 1) AS porcentaje
      FROM edades_calculadas
      GROUP BY genero, 
        CASE 
          WHEN edad IS NULL THEN 'Sin datos'
          WHEN edad < 18 THEN '0-17'
          WHEN edad >= 18 AND edad <= 30 THEN '18-30'
          WHEN edad >= 31 AND edad <= 45 THEN '31-45'
          WHEN edad >= 46 AND edad <= 60 THEN '46-60'
          WHEN edad > 60 THEN '61+'
          ELSE 'Sin datos'
        END
      ORDER BY genero, rango_edad;
    `, []);

    // 🔥 EVOLUCIÓN MENSUAL DE EDADES
    const evolucionEdadMensual = await queryRunner.query(`
      WITH meses_base AS (
        SELECT 
          generate_series(
            date_trunc('month', $1::date),
            date_trunc('month', $2::date),
            '1 month'::interval
          )::date AS mes_fecha
      )
      SELECT 
        TO_CHAR(m.mes_fecha, 'TMMonth') AS mes,
        EXTRACT(MONTH FROM m.mes_fecha)::int AS mes_num,
        EXTRACT(YEAR FROM m.mes_fecha)::int AS year,
        0::int AS rango_0_17,
        0::int AS rango_18_30,
        0::int AS rango_31_45,
        0::int AS rango_46_60,
        0::int AS rango_61_mas
      FROM meses_base m
      ORDER BY m.mes_fecha;
    `, [fechaDesdeFmt, fechaHastaFmt]);

    // ===== SECCIÓN CAPACIDAD VS USO =====

    // Query: Capacidad vs uso por profesional
    const capacidadVsUso = await queryRunner.query(`
      SELECT 
        p.id_profesionales,
        CONCAT(p.nombre_profesional, ' ', p.apellido_profesional) AS nombre_completo,
        p.servicio,
        COALESCE(p.hora_inicio_laboral::text, '09:00') AS hora_inicio_laboral,
        COALESCE(p.hora_fin_laboral::text, '17:00') AS hora_fin_laboral,
        -- Calcular horas por día (asumiendo TIME format)
        CASE 
          WHEN p.hora_inicio_laboral IS NOT NULL AND p.hora_fin_laboral IS NOT NULL 
          THEN EXTRACT(HOUR FROM (p.hora_fin_laboral::time - p.hora_inicio_laboral::time))::int
          ELSE 8  -- Default 8 horas por día
        END AS horas_por_dia,
        -- Capacidad total en el período (días * horas)
        CASE 
          WHEN p.hora_inicio_laboral IS NOT NULL AND p.hora_fin_laboral IS NOT NULL 
          THEN ($2::date - $1::date + 1) * EXTRACT(HOUR FROM (p.hora_fin_laboral::time - p.hora_inicio_laboral::time))
          ELSE ($2::date - $1::date + 1) * 8  -- Default 8 horas
        END::int AS capacidad_total,
        -- Turnos utilizados en el período
        COUNT(t.id_turno)::int AS turnos_utilizados,
        -- Turnos disponibles
        CASE 
          WHEN p.hora_inicio_laboral IS NOT NULL AND p.hora_fin_laboral IS NOT NULL 
          THEN (($2::date - $1::date + 1) * EXTRACT(HOUR FROM (p.hora_fin_laboral::time - p.hora_inicio_laboral::time))) - COUNT(t.id_turno)
          ELSE (($2::date - $1::date + 1) * 8) - COUNT(t.id_turno)
        END::int AS turnos_disponibles,
        -- Porcentaje de uso
        CASE 
          WHEN p.hora_inicio_laboral IS NOT NULL AND p.hora_fin_laboral IS NOT NULL 
          THEN ROUND(COUNT(t.id_turno) * 100.0 / NULLIF((($2::date - $1::date + 1) * EXTRACT(HOUR FROM (p.hora_fin_laboral::time - p.hora_inicio_laboral::time))), 0), 2)
          ELSE ROUND(COUNT(t.id_turno) * 100.0 / NULLIF((($2::date - $1::date + 1) * 8), 0), 2)
        END AS porcentaje_uso
      FROM profesionales p
      LEFT JOIN turnos t ON p.id_profesionales = t.id_profesional 
        AND t.fecha ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$'
        AND to_date(t.fecha, 'YYYY-MM-DD') BETWEEN $1::date AND $2::date
        AND t.estado != 'CANCELADO'
      WHERE p.estado = true
      GROUP BY p.id_profesionales, p.nombre_profesional, p.apellido_profesional, p.servicio, p.hora_inicio_laboral, p.hora_fin_laboral
      ORDER BY porcentaje_uso DESC;
    `, [fechaDesdeFmt, fechaHastaFmt]);

    // Query: Estadísticas generales de capacidad
    const estadisticasCapacidad = await queryRunner.query(`
      SELECT 
        -- Capacidad total del sistema
        SUM(
          CASE 
            WHEN p.hora_inicio_laboral IS NOT NULL AND p.hora_fin_laboral IS NOT NULL 
            THEN ($2::date - $1::date + 1) * EXTRACT(HOUR FROM (p.hora_fin_laboral::time - p.hora_inicio_laboral::time))
            ELSE ($2::date - $1::date + 1) * 8
          END
        )::int AS capacidad_total_sistema,
        -- Turnos utilizados del sistema
        COUNT(t.id_turno)::int AS turnos_utilizados_sistema,
        -- Turnos disponibles del sistema
        (SUM(
          CASE 
            WHEN p.hora_inicio_laboral IS NOT NULL AND p.hora_fin_laboral IS NOT NULL 
            THEN ($2::date - $1::date + 1) * EXTRACT(HOUR FROM (p.hora_fin_laboral::time - p.hora_inicio_laboral::time))
            ELSE ($2::date - $1::date + 1) * 8
          END
        ) - COUNT(t.id_turno))::int AS turnos_disponibles_sistema,
        -- Uso promedio del sistema
        ROUND(COUNT(t.id_turno) * 100.0 / NULLIF(SUM(
          CASE 
            WHEN p.hora_inicio_laboral IS NOT NULL AND p.hora_fin_laboral IS NOT NULL 
            THEN ($2::date - $1::date + 1) * EXTRACT(HOUR FROM (p.hora_fin_laboral::time - p.hora_inicio_laboral::time))
            ELSE ($2::date - $1::date + 1) * 8
          END
        ), 0), 2) AS uso_promedio_sistema
      FROM profesionales p
      LEFT JOIN turnos t ON p.id_profesionales = t.id_profesional 
        AND t.fecha ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$'
        AND to_date(t.fecha, 'YYYY-MM-DD') BETWEEN $1::date AND $2::date
        AND t.estado != 'CANCELADO'
      WHERE p.estado = true;
    `, [fechaDesdeFmt, fechaHastaFmt]);

    // Query: Profesional con mejor utilización
    const profesionalMejor = await queryRunner.query(`
      SELECT 
        CONCAT(p.nombre_profesional, ' ', p.apellido_profesional) AS nombre_completo,
        p.servicio,
        CASE 
          WHEN p.hora_inicio_laboral IS NOT NULL AND p.hora_fin_laboral IS NOT NULL 
          THEN ($2::date - $1::date + 1) * EXTRACT(HOUR FROM (p.hora_fin_laboral::time - p.hora_inicio_laboral::time))
          ELSE ($2::date - $1::date + 1) * 8
        END::int AS capacidad_total,
        COUNT(t.id_turno)::int AS turnos_utilizados,
        CASE 
          WHEN p.hora_inicio_laboral IS NOT NULL AND p.hora_fin_laboral IS NOT NULL 
          THEN ROUND(COUNT(t.id_turno) * 100.0 / NULLIF((($2::date - $1::date + 1) * EXTRACT(HOUR FROM (p.hora_fin_laboral::time - p.hora_inicio_laboral::time))), 0), 2)
          ELSE ROUND(COUNT(t.id_turno) * 100.0 / NULLIF((($2::date - $1::date + 1) * 8), 0), 2)
        END AS porcentaje_uso
      FROM profesionales p
      LEFT JOIN turnos t ON p.id_profesionales = t.id_profesional 
        AND t.fecha ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$'
        AND to_date(t.fecha, 'YYYY-MM-DD') BETWEEN $1::date AND $2::date
        AND t.estado != 'CANCELADO'
      WHERE p.estado = true
      GROUP BY p.id_profesionales, p.nombre_profesional, p.apellido_profesional, p.servicio, p.hora_inicio_laboral, p.hora_fin_laboral
      HAVING COUNT(t.id_turno) > 0
      ORDER BY porcentaje_uso DESC
      LIMIT 1;
    `, [fechaDesdeFmt, fechaHastaFmt]);

    // Query: Profesional con peor utilización
    const profesionalPeor = await queryRunner.query(`
      SELECT 
        CONCAT(p.nombre_profesional, ' ', p.apellido_profesional) AS nombre_completo,
        p.servicio,
        CASE 
          WHEN p.hora_inicio_laboral IS NOT NULL AND p.hora_fin_laboral IS NOT NULL 
          THEN ($2::date - $1::date + 1) * EXTRACT(HOUR FROM (p.hora_fin_laboral::time - p.hora_inicio_laboral::time))
          ELSE ($2::date - $1::date + 1) * 8
        END::int AS capacidad_total,
        COUNT(t.id_turno)::int AS turnos_utilizados,
        CASE 
          WHEN p.hora_inicio_laboral IS NOT NULL AND p.hora_fin_laboral IS NOT NULL 
          THEN ROUND(COUNT(t.id_turno) * 100.0 / NULLIF((($2::date - $1::date + 1) * EXTRACT(HOUR FROM (p.hora_fin_laboral::time - p.hora_inicio_laboral::time))), 0), 2)
          ELSE ROUND(COUNT(t.id_turno) * 100.0 / NULLIF((($2::date - $1::date + 1) * 8), 0), 2)
        END AS porcentaje_uso
      FROM profesionales p
      LEFT JOIN turnos t ON p.id_profesionales = t.id_profesional 
        AND t.fecha ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$'
        AND to_date(t.fecha, 'YYYY-MM-DD') BETWEEN $1::date AND $2::date
        AND t.estado != 'CANCELADO'
      WHERE p.estado = true
      GROUP BY p.id_profesionales, p.nombre_profesional, p.apellido_profesional, p.servicio, p.hora_inicio_laboral, p.hora_fin_laboral
      HAVING COUNT(t.id_turno) > 0
      ORDER BY porcentaje_uso ASC
      LIMIT 1;
    `, [fechaDesdeFmt, fechaHastaFmt]);

    // ===== SECCIÓN DIAGNÓSTICOS CIE-10 =====

    // Query: Distribución de diagnósticos CIE-10
    const diagnosticosCIE10 = await queryRunner.query(`
      SELECT 
        d.codigo_cie AS codigo_cie,
        d.sintomas_principales,
        COUNT(*)::int AS cantidad,
        ROUND(COUNT(*) * 100.0 / SUM(COUNT(*)) OVER (), 2) AS porcentaje,
        ROW_NUMBER() OVER (ORDER BY COUNT(*) DESC) AS ranking
      FROM diagnosticos d
      WHERE d.fecha ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$'
        AND to_date(d.fecha, 'YYYY-MM-DD') BETWEEN $1::date AND $2::date
        AND d.estado = 'ACTIVO'
        AND d.codigo_cie IS NOT NULL
        AND d.codigo_cie != ''
      GROUP BY d.codigo_cie, d.sintomas_principales
      ORDER BY cantidad DESC;
    `, [fechaDesdeFmt, fechaHastaFmt]);

    // Query: Estadísticas generales de diagnósticos
    const estadisticasDiagnosticos = await queryRunner.query(`
      SELECT 
        COUNT(*)::int AS total_diagnosticos,
        COUNT(DISTINCT d.codigo_cie)::int AS codigos_unicos,
        (
          SELECT d.codigo_cie 
          FROM diagnosticos d 
          WHERE d.fecha ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$'
            AND to_date(d.fecha, 'YYYY-MM-DD') BETWEEN $1::date AND $2::date
            AND d.estado = 'ACTIVO'
            AND d.codigo_cie IS NOT NULL
            AND d.codigo_cie != ''
          GROUP BY d.codigo_cie 
          ORDER BY COUNT(*) DESC 
          LIMIT 1
        ) AS diagnostico_principal_codigo,
        (
          SELECT d.sintomas_principales 
          FROM diagnosticos d 
          WHERE d.fecha ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$'
            AND to_date(d.fecha, 'YYYY-MM-DD') BETWEEN $1::date AND $2::date
            AND d.estado = 'ACTIVO'
            AND d.codigo_cie IS NOT NULL
            AND d.codigo_cie != ''
          GROUP BY d.codigo_cie, d.sintomas_principales
          ORDER BY COUNT(*) DESC 
          LIMIT 1
        ) AS diagnostico_principal_descripcion
      FROM diagnosticos d
      WHERE d.fecha ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$'
        AND to_date(d.fecha, 'YYYY-MM-DD') BETWEEN $1::date AND $2::date
        AND d.estado = 'ACTIVO'
        AND d.codigo_cie IS NOT NULL
        AND d.codigo_cie != '';
    `, [fechaDesdeFmt, fechaHastaFmt]);

    // Query: Evolución temporal de diagnósticos
    const evolucionDiagnosticos = await queryRunner.query(`
      WITH meses_serie AS (
        SELECT 
          generate_series(
            date_trunc('month', $1::date),
            date_trunc('month', $2::date),
            '1 month'::interval
          )::date AS mes_fecha
      ),
      diagnosticos_por_mes AS (
        SELECT 
          date_trunc('month', to_date(d.fecha, 'YYYY-MM-DD'))::date AS mes_fecha,
          COUNT(d.id_diagnostico)::int AS total_diagnosticos
        FROM diagnosticos d
        WHERE d.fecha ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$'
          AND to_date(d.fecha, 'YYYY-MM-DD') BETWEEN $1::date AND $2::date
          AND d.estado = 'ACTIVO'
          AND d.codigo_cie IS NOT NULL
          AND d.codigo_cie != ''
        GROUP BY mes_fecha
      )
      SELECT 
        TO_CHAR(m.mes_fecha, 'TMMonth') AS mes,
        EXTRACT(MONTH FROM m.mes_fecha)::int AS mes_num,
        EXTRACT(YEAR FROM m.mes_fecha)::int AS year,
        COALESCE(dm.total_diagnosticos, 0)::int AS total_diagnosticos
      FROM meses_serie m
      LEFT JOIN diagnosticos_por_mes dm ON m.mes_fecha = dm.mes_fecha
      ORDER BY m.mes_fecha;
    `, [fechaDesdeFmt, fechaHastaFmt]);

    // Query: Top 5 diagnósticos
    const top5Diagnosticos = await queryRunner.query(`
      SELECT 
        d.codigo_cie AS codigo_cie,
        d.sintomas_principales,
        COUNT(*)::int AS cantidad,
        ROUND(COUNT(*) * 100.0 / (
          SELECT COUNT(*) 
          FROM diagnosticos d2 
          WHERE d2.fecha ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$'
            AND to_date(d2.fecha, 'YYYY-MM-DD') BETWEEN $1::date AND $2::date
            AND d2.estado = 'ACTIVO'
            AND d2.codigo_cie IS NOT NULL
            AND d2.codigo_cie != ''
        ), 2) AS porcentaje
      FROM diagnosticos d
      WHERE d.fecha ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$'
        AND to_date(d.fecha, 'YYYY-MM-DD') BETWEEN $1::date AND $2::date
        AND d.estado = 'ACTIVO'
        AND d.codigo_cie IS NOT NULL
        AND d.codigo_cie != ''
      GROUP BY d.codigo_cie, d.sintomas_principales
      ORDER BY cantidad DESC
      LIMIT 5;
    `, [fechaDesdeFmt, fechaHastaFmt]);

    // Query: Diagnósticos por profesional
    const diagnosticosPorProfesional = await queryRunner.query(`
      SELECT 
        p.id_profesionales,
        CONCAT(p.nombre_profesional, ' ', p.apellido_profesional) AS nombre_completo,
        p.servicio,
        COUNT(d.id_diagnostico)::int AS total_diagnosticos,
        COUNT(DISTINCT d.codigo_cie)::int AS codigos_diferentes,
        STRING_AGG(DISTINCT d.codigo_cie, ', ' ORDER BY d.codigo_cie) AS principales_diagnosticos
      FROM profesionales p
      INNER JOIN diagnosticos d ON p.id_profesionales = d.id_profesional
      WHERE d.fecha ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$'
        AND to_date(d.fecha, 'YYYY-MM-DD') BETWEEN $1::date AND $2::date
        AND d.estado = 'ACTIVO'
        AND d.codigo_cie IS NOT NULL
        AND d.codigo_cie != ''
        AND p.estado = true
      GROUP BY p.id_profesionales, p.nombre_profesional, p.apellido_profesional, p.servicio
      ORDER BY total_diagnosticos DESC;
    `, [fechaDesdeFmt, fechaHastaFmt]);

    // Query: Categorías CIE-10
    const categoriasCIE10 = await queryRunner.query(`
      SELECT 
        LEFT(d.codigo_cie, 1) AS categoria,
        CASE LEFT(d.codigo_cie, 1)
          WHEN 'A' THEN 'Enfermedades infecciosas y parasitarias'
          WHEN 'B' THEN 'Enfermedades infecciosas y parasitarias'
          WHEN 'C' THEN 'Neoplasias malignas'
          WHEN 'D' THEN 'Neoplasias benignas'
          WHEN 'E' THEN 'Enfermedades endocrinas'
          WHEN 'F' THEN 'Trastornos mentales y del comportamiento'
          WHEN 'G' THEN 'Enfermedades del sistema nervioso'
          WHEN 'H' THEN 'Enfermedades del ojo y oído'
          WHEN 'I' THEN 'Enfermedades del sistema circulatorio'
          WHEN 'J' THEN 'Enfermedades del sistema respiratorio'
          WHEN 'K' THEN 'Enfermedades del sistema digestivo'
          WHEN 'L' THEN 'Enfermedades de la piel'
          WHEN 'M' THEN 'Enfermedades del sistema musculoesquelético'
          WHEN 'N' THEN 'Enfermedades del sistema genitourinario'
          WHEN 'O' THEN 'Embarazo, parto y puerperio'
          WHEN 'P' THEN 'Afecciones originadas en período perinatal'
          WHEN 'Q' THEN 'Malformaciones congénitas'
          WHEN 'R' THEN 'Síntomas y signos'
          WHEN 'S' THEN 'Traumatismos y envenenamientos'
          WHEN 'T' THEN 'Traumatismos y envenenamientos'
          WHEN 'V' THEN 'Causas externas'
          WHEN 'W' THEN 'Causas externas'
          WHEN 'X' THEN 'Causas externas'
          WHEN 'Y' THEN 'Causas externas'
          WHEN 'Z' THEN 'Factores que influyen en el estado de salud'
          ELSE 'Otros'
        END AS descripcion_categoria,
        COUNT(*)::int AS cantidad,
        ROUND(COUNT(*) * 100.0 / SUM(COUNT(*)) OVER (), 2) AS porcentaje
      FROM diagnosticos d
      WHERE d.fecha ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$'
        AND to_date(d.fecha, 'YYYY-MM-DD') BETWEEN $1::date AND $2::date
        AND d.estado = 'ACTIVO'
        AND d.codigo_cie IS NOT NULL
        AND d.codigo_cie != ''
      GROUP BY LEFT(d.codigo_cie, 1)
      ORDER BY cantidad DESC;
    `, [fechaDesdeFmt, fechaHastaFmt]);

    // Variables calculadas
    const totalMesActual = Number(turnosTotalRango[0]?.total || 0);
    const incrementoPacientes = pacientesPorMes.reduce((sum, item) => sum + Number(item.nuevos), 0);
    
    // Promedios basados en el rango de fechas
    const semanasEnRango = Math.ceil(diasEnRango / 7);
    const mesesEnRango = Math.ceil(diasEnRango / 30);
    const promedioSemanal = Math.round(totalMesActual / semanasEnRango);
    const promedioMensual = Math.round(totalMesActual / mesesEnRango);
    const crecimiento = 0; // Se puede calcular comparando períodos

    // Hora pico
    const horaPico = turnosPorHora.length > 0 
      ? turnosPorHora.reduce((max: any, curr: any) => 
          Number(curr.total) > Number(max.total) ? curr : max
        )
      : { hora: '09:00', total: 0 };

    // Especialidad top
    const especialidadTop = turnosPorEspecialidad[0] || { 
      especialidad: 'N/A', 
      total: 0, 
      porcentaje: 0 
    };

    // Profesional top
    const profesionalTop = profesionalTopMes[0] || {
      id_profesionales: 0,
      nombre_completo: 'N/A',
      servicio: 'N/A',
      turnos_mes: 0
    };

    // Obra social top
    const obraSocialTopData = turnosPorObraSocial[0] || {
      nombre_obra_social: 'N/A',
      cantidad_turnos: 0,
      pacientes_unicos: 0,
      tasa_completacion: 0
    };

    return {
      // 🔥 NUEVO: Metadatos del filtro
      filtro: filtroInfo,
      
      kpis: {
        totalTurnos: totalMesActual,
        pacientesActivos: {
          cantidad: Number(pacientes[0]?.activos || 0),
          incremento: incrementoPacientes,
        },
        horaPico: {
          hora: horaPico.hora,
          promedio: Number(horaPico.total),
        },
        especialidadTop: {
          nombre: especialidadTop.especialidad,
          porcentaje: Number(especialidadTop.porcentaje),
        },
        profesionalTop: {
          nombre: profesionalTop.nombre_completo,
          especialidad: profesionalTop.servicio,
          turnos: Number(profesionalTop.turnos_mes)
        },
        servicioPrincipal: {
          nombre: 'Sesión Regular',
          cantidad: 156,
        },
      },
      turnos: {
        porMes: turnosPorMes,
        porEstado: turnosPorEstado,
        porHora: turnosPorHora,
        promedioSemanal,
        promedioMensual,
        crecimiento,
      },
      pacientes: {
        activos: Number(pacientes[0]?.activos || 0),
        inactivos: Number(pacientes[0]?.inactivos || 0),
        total: Number(pacientes[0]?.total || 0),
        porMes: pacientesPorMes,
        activosPorMes: pacientesActivosPorMes,
        nuevosMes: incrementoPacientes,
        
        demografia: {
          distribucionEdad: demografiaPacientes,
          estadisticasEdad: estadisticasEdad[0] || {
            total_pacientes_con_edad: 0,
            edad_promedio: 0,
            edad_minima: 0,
            edad_maxima: 0,
            mediana_edad: 0,
            rango_mas_comun: 'N/A'
          },
          distribucionGeneroEdad: distribucionGeneroEdad,
          evolucionMensual: evolucionEdadMensual
        }
      },
      profesionales: {
        resumen: turnosPorProfesional,
        evolucionTemporal: evolucionTurnosProfesional,
        topDelMes: profesionalTop,
        totalActivos: turnosPorProfesional.length
      },
      obrasSociales: {
        resumen: pacientesPorObraSocial,
        turnosPorObraSocial: turnosPorObraSocial,
        obraSocialTop: obraSocialTopData,
      },
      especialidades: turnosPorEspecialidad,
      horarios: {
        distribucion: turnosPorHora,
        pico: horaPico.hora,
        tranquilo: turnosPorHora.length > 0
          ? turnosPorHora.reduce((min: any, curr: any) =>
              Number(curr.total) < Number(min.total) ? curr : min
            ).hora
          : '13:00',
      },
      
      capacidadVsUso: {
        resumenProfesionales: capacidadVsUso,
        estadisticasGenerales: estadisticasCapacidad[0] || {
          capacidad_total_sistema: 0,
          turnos_utilizados_sistema: 0,
          turnos_disponibles_sistema: 0,
          uso_promedio_sistema: 0
        },
        evolucionTemporal: [],
        extremosUtilizacion: {
          mejor: profesionalMejor[0] || null,
          peor: profesionalPeor[0] || null
        }
      },

      diagnosticos: {
        distribucion: diagnosticosCIE10,
        estadisticasGenerales: estadisticasDiagnosticos[0] || {
          total_diagnosticos: 0,
          codigos_unicos: 0,
          diagnostico_principal_codigo: 'N/A',
          diagnostico_principal_descripcion: 'N/A'
        },
        evolucionTemporal: evolucionDiagnosticos,
        top5: top5Diagnosticos,
        porProfesional: diagnosticosPorProfesional,
        categorias: categoriasCIE10
      }
    };
  } catch (error) {
    console.error('Error obteniendo estadísticas:', error);
    throw error;
  } finally {
    await queryRunner.release();
  }
}
  async reprogramar(id: number, dto: ReprogramarTurnoDto) {
    if (!dto.nuevoInicio) {
      throw new BadRequestException('Nuevo inicio es requerido (ISO-8601)');
    }

    // 1) Traer turno y validar estado actual
    const turno = await this.getTurnoOrThrow(id);
    if (turno.estado === 'CANCELADO') {
      throw new ConflictException('No se puede reprogramar un turno cancelado');
    }
    if (turno.estado === 'COMPLETADO') {
      throw new ConflictException('No se puede reprogramar un turno completado');
    }

    // 2) Parsear nueva fecha/hora
    const { fecha, hora } = this.isoToParts(dto.nuevoInicio);       // Usamos: {fecha:"YYYY-MM-DD", hora:"HH:mm"}
    const hInicioNorm = this.normHM(hora);

    // 3) Definir duración efectiva para chequeo de solape
    // (60 min).
    const DURACION_MIN = 60;
    const hFinNorm = this.addMinutesHM(hInicioNorm, DURACION_MIN);

    // 4) Chequear conflictos en el mismo profesional/día, excluyendo este turno y los cancelados
    const profesionalId = this.getProfesionalId(turno);
    const existentes = await this.turnoRepo
      .createQueryBuilder('t')
      .where('t.id_turno <> :id', { id })
      .andWhere('t.id_profesional = :pid', { pid: profesionalId })
      .andWhere('t.fecha = :f', { f: fecha })
      .andWhere('t.estado <> :cancel', { cancel: 'CANCELADO' })
      .getMany();

    const bStart = this.toMin(hInicioNorm);
    const bEnd = this.toMin(hFinNorm);

    const solapa = existentes.some((t) => {
      const ini = this.normHM(t.horaInicio);
      const fin = this.addMinutesHM(ini, DURACION_MIN); // derivado por duración fija
      const aStart = this.toMin(ini);
      const aEnd = this.toMin(fin);
      return aStart < bEnd && aEnd > bStart;
    });

    if (solapa) {
      throw new ConflictException('El horario ya está ocupado para el profesional');
    }

    // 5) Actualizar y guardar
    turno.fecha = fecha;                   // "YYYY-MM-DD"
    turno.horaInicio = hInicioNorm;        // "HH:mm"
    turno.fechaUltUpd = new Date().toISOString().slice(0, 10);

    return await this.turnoRepo.save(turno);
  }


}
