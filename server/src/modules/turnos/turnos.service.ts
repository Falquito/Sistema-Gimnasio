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

  async obtenerEstadisticas(period: '6semanas' | '6meses' | '1año' = '6semanas', fechaDesdeParam?: string,
    fechaHastaParam?: string) {
    
    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();

    try {
      const ahora = new Date();
      const fechaDesde = new Date(ahora);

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

      const fechaDesdeFmt = fechaDesde.toISOString().slice(0, 10);
      const mesActual = ahora.toISOString().slice(0, 7);
      const FK_PAC = `"idPacienteIdPaciente"`;

      const turnosPorMes = await queryRunner.query(
        `
      WITH meses_serie AS (
        SELECT 
          generate_series(
            date_trunc('month', $1::date),
            date_trunc('month', CURRENT_DATE),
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
          AND to_date(fecha, 'YYYY-MM-DD') >= $1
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
        [fechaDesdeFmt]
      );

      const turnosMesActual = await queryRunner.query(
        `
      SELECT COUNT(*)::int AS total
      FROM turnos
      WHERE estado != 'CANCELADO'
        AND fecha LIKE $1 || '%';
      `,
        [mesActual]
      );

      const turnosPorEstado = await queryRunner.query(`
      SELECT estado, COUNT(*)::int AS total
      FROM turnos
      GROUP BY estado;
    `);

      const turnosPorHora = await queryRunner.query(`
      SELECT hora_inicio AS hora, COUNT(*)::int AS total
      FROM turnos
      WHERE estado != 'CANCELADO'
        AND hora_inicio ~ '^[0-9]{2}:[0-9]{2}$'
      GROUP BY hora_inicio
      ORDER BY hora_inicio;
    `);

      const turnosPorEspecialidad = await queryRunner.query(`
      SELECT 
        COALESCE(p.servicio, 'Sin especialidad')                         AS especialidad,
        COUNT(*)::int                                                    AS total,
        ROUND(COUNT(*) * 100.0 / SUM(COUNT(*)) OVER (), 2)               AS porcentaje
      FROM turnos t
      LEFT JOIN profesionales p ON t.id_profesional = p.id_profesionales
      WHERE t.estado != 'CANCELADO'
      GROUP BY p.servicio
      ORDER BY total DESC;
    `);

      // NUEVA QUERY: Turnos por profesional con información completa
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
        AND to_date(t.fecha, 'YYYY-MM-DD') >= $1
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
    `, [fechaDesdeFmt]);

      // NUEVA QUERY: Evolución de turnos por profesional en el tiempo
      const evolucionTurnosProfesional = await queryRunner.query(`
      WITH meses_serie AS (
        SELECT 
          generate_series(
            date_trunc('month', $1::date),
            date_trunc('month', CURRENT_DATE),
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
          AND to_date(t.fecha, 'YYYY-MM-DD') >= $1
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
    `, [fechaDesdeFmt]);

      // NUEVA QUERY: Profesional más activo del mes
      const profesionalTopMes = await queryRunner.query(`
      SELECT 
        p.id_profesionales,
        CONCAT(p.nombre_profesional, ' ', p.apellido_profesional) AS nombre_completo,
        p.servicio,
        COUNT(t.id_turno)::int AS turnos_mes
      FROM profesionales p
      INNER JOIN turnos t ON p.id_profesionales = t.id_profesional
      WHERE t.estado != 'CANCELADO'
        AND t.fecha LIKE $1 || '%'
        AND p.estado = true
      GROUP BY p.id_profesionales, p.nombre_profesional, p.apellido_profesional, p.servicio
      ORDER BY turnos_mes DESC
      LIMIT 1;
    `, [mesActual]);

      // 🔥 NUEVA QUERY: Pacientes por obra social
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

      // 🔥 NUEVA QUERY: Turnos por obra social en el período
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
          AND to_date(t.fecha, 'YYYY-MM-DD') >= $1
        GROUP BY os.id_os, os.nombre
        ORDER BY cantidad_turnos DESC;
      `, [fechaDesdeFmt]);

      // 🔥 NUEVA QUERY: Obra social más utilizada del período
      const obraSocialTop = await queryRunner.query(`
        SELECT 
          COALESCE(os.nombre, 'Sin obra social') AS nombre_obra_social,
          COUNT(DISTINCT p.id_paciente)::int AS pacientes_periodo,
          COUNT(t.id_turno)::int AS turnos_periodo,
          ROUND(COUNT(t.id_turno) / NULLIF(COUNT(DISTINCT p.id_paciente), 0), 2) AS promedio_turnos_paciente
        FROM turnos t
        INNER JOIN paciente p ON t.${FK_PAC} = p.id_paciente
        LEFT JOIN "obra_social" os ON p."obraSocialIdOs" = os.id_os
        WHERE t.estado != 'CANCELADO'
          AND t.fecha ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$'
          AND to_date(t.fecha, 'YYYY-MM-DD') >= $1
        GROUP BY os.id_os, os.nombre
        ORDER BY pacientes_periodo DESC
        LIMIT 1;
      `, [fechaDesdeFmt]);

      // 🔥 NUEVA QUERY: Estadísticas generales de obras sociales
      const estadisticasGeneralesOS = await queryRunner.query(`
        SELECT 
          COUNT(DISTINCT os.id_os) FILTER (WHERE os.id_os IS NOT NULL)::int AS obras_sociales_activas,
          COUNT(DISTINCT p.id_paciente)::int AS total_pacientes,
          COUNT(DISTINCT p.id_paciente) FILTER (WHERE p."obraSocialIdOs" IS NOT NULL)::int AS pacientes_con_obra_social,
          ROUND(
            COUNT(DISTINCT p.id_paciente) FILTER (WHERE p."obraSocialIdOs" IS NOT NULL) * 100.0 
            / NULLIF(COUNT(DISTINCT p.id_paciente), 0), 2
          ) AS porcentaje_cobertura
        FROM paciente p
        LEFT JOIN "obra_social" os ON p."obraSocialIdOs" = os.id_os
        WHERE p.estado = true;
      `);

      const pacientesActivosPorMes = await queryRunner.query(
        `
  WITH meses_serie AS (
    SELECT 
      generate_series(
        date_trunc('month', $1::date),
        date_trunc('month', CURRENT_DATE),
        '1 month'::interval
      )::date AS mes_fecha
  ),
  pacientes_por_mes AS (
    SELECT 
      date_trunc('month', to_date(t.fecha, 'YYYY-MM-DD'))::date AS mes_fecha,
      COUNT(DISTINCT t.${FK_PAC})::int AS activos
    FROM turnos t
    WHERE t.estado != 'CANCELADO'
      AND t.fecha ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$'
      AND to_date(t.fecha, 'YYYY-MM-DD') >= $1
    GROUP BY mes_fecha
  )
  SELECT 
    TO_CHAR(m.mes_fecha, 'TMMonth') AS mes,
    EXTRACT(MONTH FROM m.mes_fecha)::int AS mes_num,
    EXTRACT(YEAR FROM m.mes_fecha)::int AS year,
    COALESCE(p.activos, 0)::int AS activos
  FROM meses_serie m
  LEFT JOIN pacientes_por_mes p ON m.mes_fecha = p.mes_fecha
  ORDER BY m.mes_fecha;
  `,
        [fechaDesdeFmt]
      );

      const pacientesPorMes = await queryRunner.query(
        `
  WITH meses_serie AS (
    SELECT 
      generate_series(
        date_trunc('month', $1::date),
        date_trunc('month', CURRENT_DATE),
        '1 month'::interval
      )::date AS mes_fecha
  ),
  primeras AS (
    SELECT
      ${FK_PAC} AS pac_id,
      date_trunc('month', MIN(to_date(fecha,'YYYY-MM-DD')))::date AS primera_mes
    FROM turnos
    WHERE fecha ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$'
      AND estado != 'CANCELADO'  
    GROUP BY ${FK_PAC}
  ),
  nuevos_por_mes AS (
    SELECT
      primera_mes AS mes_fecha,
      COUNT(*)::int AS nuevos
    FROM primeras
    WHERE primera_mes >= $1::date
    GROUP BY primera_mes
  )
  SELECT
    TO_CHAR(m.mes_fecha, 'TMMonth') AS mes,
    EXTRACT(MONTH FROM m.mes_fecha)::int AS mes_num,
    EXTRACT(YEAR FROM m.mes_fecha)::int AS year,
    COALESCE(n.nuevos, 0)::int AS nuevos
  FROM meses_serie m
  LEFT JOIN nuevos_por_mes n ON m.mes_fecha = n.mes_fecha
  ORDER BY m.mes_fecha;
  `,
        [fechaDesdeFmt]
      );

      // Conteos de pacientes (tabla paciente)
      const pacientes = await queryRunner.query(`
      SELECT
        COUNT(*) FILTER (WHERE estado = true)  ::int AS activos,
        COUNT(*) FILTER (WHERE estado = false) ::int AS inactivos,
        COUNT(*)                               ::int AS total
      FROM paciente;
    `);

      // Pacientes NUEVOS de este mes = primer turno cae en este mes
      const pacientesNuevosMesRow = await queryRunner.query(
        `
      WITH primeras AS (
        SELECT
          ${FK_PAC}                                AS pac_id,
          MIN(to_date(fecha,'YYYY-MM-DD'))         AS primera
        FROM turnos
        WHERE fecha ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$'
        GROUP BY ${FK_PAC}
      )
      SELECT COUNT(*)::int AS total
      FROM primeras
      WHERE TO_CHAR(primera, 'YYYY-MM') = $1;
      `,
        [mesActual]
      );

      const horaPico =
        turnosPorHora.length > 0
          ? turnosPorHora.reduce((max: any, curr: any) =>
            Number(curr.total) > Number(max.total) ? curr : max
          )
          : { hora: '16:00', total: 0 };

      const especialidadTop =
        turnosPorEspecialidad.length > 0
          ? turnosPorEspecialidad[0]
          : { especialidad: 'N/A', porcentaje: 0 };

      const totalTurnos = turnosPorMes.reduce(
        (sum: number, m: any) => sum + Number(m.total),
        0
      );
      const promedioMensual =
        turnosPorMes.length > 0 ? Math.round(totalTurnos / turnosPorMes.length) : 0;
      const promedioSemanal = Math.round(promedioMensual / 4.3);

      const mesAnterior = new Date(ahora);
      mesAnterior.setMonth(mesAnterior.getMonth() - 1);
      const fechaMesAnterior = mesAnterior.toISOString().slice(0, 7);

      const turnosMesAnterior = await queryRunner.query(
        `
      SELECT COUNT(*)::int AS total
      FROM turnos
      WHERE estado != 'CANCELADO'
        AND fecha LIKE $1 || '%';
      `,
        [fechaMesAnterior]
      );

      const totalMesActual = Number(turnosMesActual[0]?.total || 0);
      const totalMesAnt = Number(turnosMesAnterior[0]?.total || 0);
      const crecimiento =
        totalMesAnt > 0
          ? Math.round(((totalMesActual - totalMesAnt) / totalMesAnt) * 100)
          : 0;

      const incrementoPacientes = Number(pacientesNuevosMesRow[0]?.total || 0);

      // Datos del profesional top
      const profesionalTop = profesionalTopMes[0] || {
        nombre_completo: 'N/A',
        servicio: 'N/A',
        turnos_mes: 0
      };

      // 🔥 Datos de la obra social top
      const obraSocialTopData = obraSocialTop[0] || {
        nombre_obra_social: 'N/A',
        pacientes_periodo: 0,
        turnos_periodo: 0,
        promedio_turnos_paciente: 0
      };

      const capacidadVsUso = await queryRunner.query(`
  WITH capacidad_profesionales AS (
    SELECT 
      p.id_profesionales,
      CONCAT(p.nombre_profesional, ' ', p.apellido_profesional) AS nombre_completo,
      p.servicio,
      p.hora_inicio_laboral,
      p.hora_fin_laboral,
      -- Calcular horas trabajadas por día desde campos text
      CASE 
        WHEN p.hora_inicio_laboral IS NOT NULL 
         AND p.hora_fin_laboral IS NOT NULL 
         AND p.hora_inicio_laboral ~ '^[0-9]{1,2}:[0-9]{2}$'
         AND p.hora_fin_laboral ~ '^[0-9]{1,2}:[0-9]{2}$'
        THEN 
          EXTRACT(HOUR FROM (p.hora_fin_laboral::time - p.hora_inicio_laboral::time))
        ELSE 8 -- Valor por defecto de 8 horas
      END AS horas_por_dia,
      -- Capacidad total por período
      CASE 
        WHEN $2 = '6semanas' THEN 
          42 * CASE 
            WHEN p.hora_inicio_laboral IS NOT NULL 
             AND p.hora_fin_laboral IS NOT NULL 
             AND p.hora_inicio_laboral ~ '^[0-9]{1,2}:[0-9]{2}$'
             AND p.hora_fin_laboral ~ '^[0-9]{1,2}:[0-9]{2}$'
            THEN EXTRACT(HOUR FROM (p.hora_fin_laboral::time - p.hora_inicio_laboral::time))
            ELSE 8
          END
        WHEN $2 = '6meses' THEN 
          182 * CASE 
            WHEN p.hora_inicio_laboral IS NOT NULL 
             AND p.hora_fin_laboral IS NOT NULL 
             AND p.hora_inicio_laboral ~ '^[0-9]{1,2}:[0-9]{2}$'
             AND p.hora_fin_laboral ~ '^[0-9]{1,2}:[0-9]{2}$'
            THEN EXTRACT(HOUR FROM (p.hora_fin_laboral::time - p.hora_inicio_laboral::time))
            ELSE 8
          END
        WHEN $2 = '1año' THEN 
          365 * CASE 
            WHEN p.hora_inicio_laboral IS NOT NULL 
             AND p.hora_fin_laboral IS NOT NULL 
             AND p.hora_inicio_laboral ~ '^[0-9]{1,2}:[0-9]{2}$'
             AND p.hora_fin_laboral ~ '^[0-9]{1,2}:[0-9]{2}$'
            THEN EXTRACT(HOUR FROM (p.hora_fin_laboral::time - p.hora_inicio_laboral::time))
            ELSE 8
          END
        ELSE 336 -- Fallback para 6 semanas * 8 horas
      END AS capacidad_total_periodo
    FROM profesionales p
    WHERE p.estado = true
  ),
  turnos_utilizados AS (
    SELECT 
      t.id_profesional,
      COUNT(*)::int AS turnos_utilizados
    FROM turnos t
    WHERE t.estado != 'CANCELADO'
      AND t.fecha ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$'
      AND to_date(t.fecha, 'YYYY-MM-DD') >= $1
    GROUP BY t.id_profesional
  )
  SELECT 
    cp.id_profesionales,
    cp.nombre_completo,
    cp.servicio,
    cp.hora_inicio_laboral,
    cp.hora_fin_laboral,
    cp.horas_por_dia,
    cp.capacidad_total_periodo AS capacidad_total,
    COALESCE(tu.turnos_utilizados, 0) AS turnos_utilizados,
    (cp.capacidad_total_periodo - COALESCE(tu.turnos_utilizados, 0)) AS turnos_disponibles,
    CASE 
      WHEN cp.capacidad_total_periodo > 0 
      THEN ROUND((COALESCE(tu.turnos_utilizados, 0) * 100.0) / cp.capacidad_total_periodo, 2)
      ELSE 0 
    END AS porcentaje_uso
  FROM capacidad_profesionales cp
  LEFT JOIN turnos_utilizados tu ON cp.id_profesionales = tu.id_profesional
  ORDER BY porcentaje_uso DESC;
`, [fechaDesdeFmt, period]);

      // 2. Estadísticas generales de capacidad
      const estadisticasCapacidad = await queryRunner.query(`
  WITH capacidad_total AS (
    SELECT 
      SUM(
        CASE 
          WHEN $2 = '6semanas' THEN 42 * 
            CASE 
              WHEN hora_inicio_laboral IS NOT NULL 
               AND hora_fin_laboral IS NOT NULL 
               AND hora_inicio_laboral ~ '^[0-9]{1,2}:[0-9]{2}$'
               AND hora_fin_laboral ~ '^[0-9]{1,2}:[0-9]{2}$'
              THEN EXTRACT(HOUR FROM (hora_fin_laboral::time - hora_inicio_laboral::time))
              ELSE 8
            END
          WHEN $2 = '6meses' THEN 182 * 
            CASE 
              WHEN hora_inicio_laboral IS NOT NULL 
               AND hora_fin_laboral IS NOT NULL 
               AND hora_inicio_laboral ~ '^[0-9]{1,2}:[0-9]{2}$'
               AND hora_fin_laboral ~ '^[0-9]{1,2}:[0-9]{2}$'
              THEN EXTRACT(HOUR FROM (hora_fin_laboral::time - hora_inicio_laboral::time))
              ELSE 8
            END
          WHEN $2 = '1año' THEN 365 * 
            CASE 
              WHEN hora_inicio_laboral IS NOT NULL 
               AND hora_fin_laboral IS NOT NULL 
               AND hora_inicio_laboral ~ '^[0-9]{1,2}:[0-9]{2}$'
               AND hora_fin_laboral ~ '^[0-9]{1,2}:[0-9]{2}$'
              THEN EXTRACT(HOUR FROM (hora_fin_laboral::time - hora_inicio_laboral::time))
              ELSE 8
            END
        END
      )::int AS capacidad_total_sistema
    FROM profesionales
    WHERE estado = true
  ),
  turnos_total AS (
    SELECT COUNT(*)::int AS turnos_utilizados_sistema
    FROM turnos
    WHERE estado != 'CANCELADO'
      AND fecha ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$'
      AND to_date(fecha, 'YYYY-MM-DD') >= $1
  )
  SELECT 
    ct.capacidad_total_sistema,
    tt.turnos_utilizados_sistema,
    (ct.capacidad_total_sistema - tt.turnos_utilizados_sistema) AS turnos_disponibles_sistema,
    CASE 
      WHEN ct.capacidad_total_sistema > 0 
      THEN ROUND((tt.turnos_utilizados_sistema * 100.0) / ct.capacidad_total_sistema, 2)
      ELSE 0 
    END AS uso_promedio_sistema
  FROM capacidad_total ct, turnos_total tt;
`, [fechaDesdeFmt, period]);

      // 3. Extremos de utilización (separados para evitar UNION ALL)
      const profesionalMejor = await queryRunner.query(`
  WITH utilizacion_profesionales AS (
    SELECT 
      p.id_profesionales,
      CONCAT(p.nombre_profesional, ' ', p.apellido_profesional) AS nombre_completo,
      p.servicio,
      CASE 
        WHEN $2 = '6semanas' THEN 42 * 
          CASE 
            WHEN p.hora_inicio_laboral IS NOT NULL 
             AND p.hora_fin_laboral IS NOT NULL 
             AND p.hora_inicio_laboral ~ '^[0-9]{1,2}:[0-9]{2}$'
             AND p.hora_fin_laboral ~ '^[0-9]{1,2}:[0-9]{2}$'
            THEN EXTRACT(HOUR FROM (p.hora_fin_laboral::time - p.hora_inicio_laboral::time))
            ELSE 8
          END
        WHEN $2 = '6meses' THEN 182 * 
          CASE 
            WHEN p.hora_inicio_laboral IS NOT NULL 
             AND p.hora_fin_laboral IS NOT NULL 
             AND p.hora_inicio_laboral ~ '^[0-9]{1,2}:[0-9]{2}$'
             AND p.hora_fin_laboral ~ '^[0-9]{1,2}:[0-9]{2}$'
            THEN EXTRACT(HOUR FROM (p.hora_fin_laboral::time - p.hora_inicio_laboral::time))
            ELSE 8
          END
        WHEN $2 = '1año' THEN 365 * 
          CASE 
            WHEN p.hora_inicio_laboral IS NOT NULL 
             AND p.hora_fin_laboral IS NOT NULL 
             AND p.hora_inicio_laboral ~ '^[0-9]{1,2}:[0-9]{2}$'
             AND p.hora_fin_laboral ~ '^[0-9]{1,2}:[0-9]{2}$'
            THEN EXTRACT(HOUR FROM (p.hora_fin_laboral::time - p.hora_inicio_laboral::time))
            ELSE 8
          END
      END AS capacidad_total,
      COUNT(t.id_turno) AS turnos_utilizados,
      CASE 
        WHEN CASE 
          WHEN $2 = '6semanas' THEN 42 * 
            CASE 
              WHEN p.hora_inicio_laboral IS NOT NULL 
               AND p.hora_fin_laboral IS NOT NULL 
               AND p.hora_inicio_laboral ~ '^[0-9]{1,2}:[0-9]{2}$'
               AND p.hora_fin_laboral ~ '^[0-9]{1,2}:[0-9]{2}$'
              THEN EXTRACT(HOUR FROM (p.hora_fin_laboral::time - p.hora_inicio_laboral::time))
              ELSE 8
            END
          WHEN $2 = '6meses' THEN 182 * 
            CASE 
              WHEN p.hora_inicio_laboral IS NOT NULL 
               AND p.hora_fin_laboral IS NOT NULL 
               AND p.hora_inicio_laboral ~ '^[0-9]{1,2}:[0-9]{2}$'
               AND p.hora_fin_laboral ~ '^[0-9]{1,2}:[0-9]{2}$'
              THEN EXTRACT(HOUR FROM (p.hora_fin_laboral::time - p.hora_inicio_laboral::time))
              ELSE 8
            END
          WHEN $2 = '1año' THEN 365 * 
            CASE 
              WHEN p.hora_inicio_laboral IS NOT NULL 
               AND p.hora_fin_laboral IS NOT NULL 
               AND p.hora_inicio_laboral ~ '^[0-9]{1,2}:[0-9]{2}$'
               AND p.hora_fin_laboral ~ '^[0-9]{1,2}:[0-9]{2}$'
              THEN EXTRACT(HOUR FROM (p.hora_fin_laboral::time - p.hora_inicio_laboral::time))
              ELSE 8
            END
        END > 0 
        THEN ROUND((COUNT(t.id_turno) * 100.0) / 
          CASE 
            WHEN $2 = '6semanas' THEN 42 * 
              CASE 
                WHEN p.hora_inicio_laboral IS NOT NULL 
                 AND p.hora_fin_laboral IS NOT NULL 
                 AND p.hora_inicio_laboral ~ '^[0-9]{1,2}:[0-9]{2}$'
                 AND p.hora_fin_laboral ~ '^[0-9]{1,2}:[0-9]{2}$'
                THEN EXTRACT(HOUR FROM (p.hora_fin_laboral::time - p.hora_inicio_laboral::time))
                ELSE 8
              END
            WHEN $2 = '6meses' THEN 182 * 
              CASE 
                WHEN p.hora_inicio_laboral IS NOT NULL 
                 AND p.hora_fin_laboral IS NOT NULL 
                 AND p.hora_inicio_laboral ~ '^[0-9]{1,2}:[0-9]{2}$'
                 AND p.hora_fin_laboral ~ '^[0-9]{1,2}:[0-9]{2}$'
                THEN EXTRACT(HOUR FROM (p.hora_fin_laboral::time - p.hora_inicio_laboral::time))
                ELSE 8
              END
            WHEN $2 = '1año' THEN 365 * 
              CASE 
                WHEN p.hora_inicio_laboral IS NOT NULL 
                 AND p.hora_fin_laboral IS NOT NULL 
                 AND p.hora_inicio_laboral ~ '^[0-9]{1,2}:[0-9]{2}$'
                 AND p.hora_fin_laboral ~ '^[0-9]{1,2}:[0-9]{2}$'
                THEN EXTRACT(HOUR FROM (p.hora_fin_laboral::time - p.hora_inicio_laboral::time))
                ELSE 8
              END
          END, 2)
        ELSE 0 
      END AS porcentaje_uso
    FROM profesionales p
    LEFT JOIN turnos t ON p.id_profesionales = t.id_profesional 
      AND t.estado != 'CANCELADO'
      AND t.fecha ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$'
      AND to_date(t.fecha, 'YYYY-MM-DD') >= $1
    WHERE p.estado = true
    GROUP BY p.id_profesionales, p.nombre_profesional, p.apellido_profesional, p.servicio, p.hora_inicio_laboral, p.hora_fin_laboral
  )
  SELECT 
    'mejor' as tipo,
    nombre_completo,
    servicio,
    capacidad_total,
    turnos_utilizados,
    porcentaje_uso
  FROM utilizacion_profesionales
  ORDER BY porcentaje_uso DESC, turnos_utilizados DESC
  LIMIT 1;
`, [fechaDesdeFmt, period]);

      const profesionalPeor = await queryRunner.query(`
  WITH utilizacion_profesionales AS (
    SELECT 
      p.id_profesionales,
      CONCAT(p.nombre_profesional, ' ', p.apellido_profesional) AS nombre_completo,
      p.servicio,
      CASE 
        WHEN $2 = '6semanas' THEN 42 * 
          CASE 
            WHEN p.hora_inicio_laboral IS NOT NULL 
             AND p.hora_fin_laboral IS NOT NULL 
             AND p.hora_inicio_laboral ~ '^[0-9]{1,2}:[0-9]{2}$'
             AND p.hora_fin_laboral ~ '^[0-9]{1,2}:[0-9]{2}$'
            THEN EXTRACT(HOUR FROM (p.hora_fin_laboral::time - p.hora_inicio_laboral::time))
            ELSE 8
          END
        WHEN $2 = '6meses' THEN 182 * 
          CASE 
            WHEN p.hora_inicio_laboral IS NOT NULL 
             AND p.hora_fin_laboral IS NOT NULL 
             AND p.hora_inicio_laboral ~ '^[0-9]{1,2}:[0-9]{2}$'
             AND p.hora_fin_laboral ~ '^[0-9]{1,2}:[0-9]{2}$'
            THEN EXTRACT(HOUR FROM (p.hora_fin_laboral::time - p.hora_inicio_laboral::time))
            ELSE 8
          END
        WHEN $2 = '1año' THEN 365 * 
          CASE 
            WHEN p.hora_inicio_laboral IS NOT NULL 
             AND p.hora_fin_laboral IS NOT NULL 
             AND p.hora_inicio_laboral ~ '^[0-9]{1,2}:[0-9]{2}$'
             AND p.hora_fin_laboral ~ '^[0-9]{1,2}:[0-9]{2}$'
            THEN EXTRACT(HOUR FROM (p.hora_fin_laboral::time - p.hora_inicio_laboral::time))
            ELSE 8
          END
      END AS capacidad_total,
      COUNT(t.id_turno) AS turnos_utilizados,
      CASE 
        WHEN CASE 
          WHEN $2 = '6semanas' THEN 42 * 
            CASE 
              WHEN p.hora_inicio_laboral IS NOT NULL 
               AND p.hora_fin_laboral IS NOT NULL 
               AND p.hora_inicio_laboral ~ '^[0-9]{1,2}:[0-9]{2}$'
               AND p.hora_fin_laboral ~ '^[0-9]{1,2}:[0-9]{2}$'
              THEN EXTRACT(HOUR FROM (p.hora_fin_laboral::time - p.hora_inicio_laboral::time))
              ELSE 8
            END
          WHEN $2 = '6meses' THEN 182 * 
            CASE 
              WHEN p.hora_inicio_laboral IS NOT NULL 
               AND p.hora_fin_laboral IS NOT NULL 
               AND p.hora_inicio_laboral ~ '^[0-9]{1,2}:[0-9]{2}$'
               AND p.hora_fin_laboral ~ '^[0-9]{1,2}:[0-9]{2}$'
              THEN EXTRACT(HOUR FROM (p.hora_fin_laboral::time - p.hora_inicio_laboral::time))
              ELSE 8
            END
          WHEN $2 = '1año' THEN 365 * 
            CASE 
              WHEN p.hora_inicio_laboral IS NOT NULL 
               AND p.hora_fin_laboral IS NOT NULL 
               AND p.hora_inicio_laboral ~ '^[0-9]{1,2}:[0-9]{2}$'
               AND p.hora_fin_laboral ~ '^[0-9]{1,2}:[0-9]{2}$'
              THEN EXTRACT(HOUR FROM (p.hora_fin_laboral::time - p.hora_inicio_laboral::time))
              ELSE 8
            END
        END > 0 
        THEN ROUND((COUNT(t.id_turno) * 100.0) / 
          CASE 
            WHEN $2 = '6semanas' THEN 42 * 
              CASE 
                WHEN p.hora_inicio_laboral IS NOT NULL 
                 AND p.hora_fin_laboral IS NOT NULL 
                 AND p.hora_inicio_laboral ~ '^[0-9]{1,2}:[0-9]{2}$'
                 AND p.hora_fin_laboral ~ '^[0-9]{1,2}:[0-9]{2}$'
                THEN EXTRACT(HOUR FROM (p.hora_fin_laboral::time - p.hora_inicio_laboral::time))
                ELSE 8
              END
            WHEN $2 = '6meses' THEN 182 * 
              CASE 
                WHEN p.hora_inicio_laboral IS NOT NULL 
                 AND p.hora_fin_laboral IS NOT NULL 
                 AND p.hora_inicio_laboral ~ '^[0-9]{1,2}:[0-9]{2}$'
                 AND p.hora_fin_laboral ~ '^[0-9]{1,2}:[0-9]{2}$'
                THEN EXTRACT(HOUR FROM (p.hora_fin_laboral::time - p.hora_inicio_laboral::time))
                ELSE 8
              END
            WHEN $2 = '1año' THEN 365 * 
              CASE 
                WHEN p.hora_inicio_laboral IS NOT NULL 
                 AND p.hora_fin_laboral IS NOT NULL 
                 AND p.hora_inicio_laboral ~ '^[0-9]{1,2}:[0-9]{2}$'
                 AND p.hora_fin_laboral ~ '^[0-9]{1,2}:[0-9]{2}$'
                THEN EXTRACT(HOUR FROM (p.hora_fin_laboral::time - p.hora_inicio_laboral::time))
                ELSE 8
              END
          END, 2)
        ELSE 0 
      END AS porcentaje_uso
    FROM profesionales p
    LEFT JOIN turnos t ON p.id_profesionales = t.id_profesional 
      AND t.estado != 'CANCELADO'
      AND t.fecha ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$'
      AND to_date(t.fecha, 'YYYY-MM-DD') >= $1
    WHERE p.estado = true
    GROUP BY p.id_profesionales, p.nombre_profesional, p.apellido_profesional, p.servicio, p.hora_inicio_laboral, p.hora_fin_laboral
  )
  SELECT 
    'peor' as tipo,
    nombre_completo,
    servicio,
    capacidad_total,
    turnos_utilizados,
    porcentaje_uso
  FROM utilizacion_profesionales
  WHERE porcentaje_uso > 0
  ORDER BY porcentaje_uso ASC, turnos_utilizados ASC
  LIMIT 1;
`, [fechaDesdeFmt, period]);

  const diagnosticosCIE10 = await queryRunner.query(`
  WITH diagnosticos_agrupados AS (
    SELECT 
      d.codigo_cie,
      d.sintomas_principales,
      COUNT(*)::int AS cantidad,
      ROUND(COUNT(*) * 100.0 / SUM(COUNT(*)) OVER (), 2) AS porcentaje
    FROM diagnosticos d
    WHERE d.fecha ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$'
      AND to_date(d.fecha, 'YYYY-MM-DD') >= $1
      AND d.estado = 'ACTIVO'
      AND d.codigo_cie IS NOT NULL
      AND d.codigo_cie != ''
    GROUP BY d.codigo_cie, d.sintomas_principales
  )
  SELECT 
    codigo_cie,
    sintomas_principales,
    cantidad,
    porcentaje,
    ROW_NUMBER() OVER (ORDER BY cantidad DESC) AS ranking
  FROM diagnosticos_agrupados
  ORDER BY cantidad DESC;
`, [fechaDesdeFmt]);

// 🔥 QUERY CORREGIDA: Estadísticas generales de diagnósticos
const estadisticasDiagnosticos = await queryRunner.query(`
  SELECT 
    COUNT(*)::int AS total_diagnosticos,
    COUNT(DISTINCT d.codigo_cie)::int AS codigos_unicos,
    -- Diagnóstico más frecuente
    (
      SELECT d.codigo_cie 
      FROM diagnosticos d 
      WHERE d.fecha ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$'
        AND to_date(d.fecha, 'YYYY-MM-DD') >= $1
        AND d.estado = 'ACTIVO'
        AND d.codigo_cie IS NOT NULL
      GROUP BY d.codigo_cie 
      ORDER BY COUNT(*) DESC 
      LIMIT 1
    ) AS diagnostico_principal_codigo,
    (
      SELECT d.sintomas_principales 
      FROM diagnosticos d 
      WHERE d.codigo_cie = (
        SELECT d2.codigo_cie 
        FROM diagnosticos d2 
        WHERE d2.fecha ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$'
          AND to_date(d2.fecha, 'YYYY-MM-DD') >= $1
          AND d2.estado = 'ACTIVO'
          AND d2.codigo_cie IS NOT NULL
        GROUP BY d2.codigo_cie 
        ORDER BY COUNT(*) DESC 
        LIMIT 1
      )
      AND d.sintomas_principales IS NOT NULL
      LIMIT 1
    ) AS diagnostico_principal_descripcion
  FROM diagnosticos d
  WHERE d.fecha ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$'
    AND to_date(d.fecha, 'YYYY-MM-DD') >= $1
    AND d.estado = 'ACTIVO';
`, [fechaDesdeFmt]);

// 🔥 QUERY CORREGIDA: Evolución temporal de diagnósticos por mes
const evolucionDiagnosticos = await queryRunner.query(`
  WITH meses_serie AS (
    SELECT 
      generate_series(
        date_trunc('month', $1::date),
        date_trunc('month', CURRENT_DATE),
        '1 month'::interval
      )::date AS mes_fecha
  ),
  diagnosticos_por_mes AS (
    SELECT 
      date_trunc('month', to_date(d.fecha, 'YYYY-MM-DD'))::date AS mes_fecha,
      COUNT(*)::int AS total_diagnosticos
    FROM diagnosticos d
    WHERE d.fecha ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$'
      AND to_date(d.fecha, 'YYYY-MM-DD') >= $1
      AND d.estado = 'ACTIVO'
    GROUP BY mes_fecha
  )
  SELECT 
    TO_CHAR(m.mes_fecha, 'TMMonth') AS mes,
    EXTRACT(MONTH FROM m.mes_fecha)::int AS mes_num,
    EXTRACT(YEAR FROM m.mes_fecha)::int AS year,
    COALESCE(dpm.total_diagnosticos, 0)::int AS total_diagnosticos
  FROM meses_serie m
  LEFT JOIN diagnosticos_por_mes dpm ON m.mes_fecha = dpm.mes_fecha
  ORDER BY m.mes_fecha;
`, [fechaDesdeFmt]);

// 🔥 QUERY CORREGIDA: Top 5 diagnósticos más frecuentes
const top5Diagnosticos = await queryRunner.query(`
  SELECT 
    d.codigo_cie,
    d.sintomas_principales,
    COUNT(*)::int AS cantidad,
    ROUND(COUNT(*) * 100.0 / SUM(COUNT(*)) OVER (), 2) AS porcentaje
  FROM diagnosticos d
  WHERE d.fecha ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$'
    AND to_date(d.fecha, 'YYYY-MM-DD') >= $1
    AND d.estado = 'ACTIVO'
    AND d.codigo_cie IS NOT NULL
    AND d.codigo_cie != ''
  GROUP BY d.codigo_cie, d.sintomas_principales
  ORDER BY cantidad DESC
  LIMIT 5;
`, [fechaDesdeFmt]);

// 🔥 QUERY CORREGIDA: Diagnósticos por profesional
const diagnosticosPorProfesional = await queryRunner.query(`
  SELECT 
    p.id_profesionales,
    CONCAT(p.nombre_profesional, ' ', p.apellido_profesional) AS nombre_completo,
    p.servicio,
    COUNT(d.id_diagnostico)::int AS total_diagnosticos,
    COUNT(DISTINCT d.codigo_cie)::int AS codigos_diferentes,
    STRING_AGG(
      DISTINCT d.codigo_cie, 
      ', ' 
      ORDER BY d.codigo_cie
    ) FILTER (WHERE d.codigo_cie IS NOT NULL) AS principales_diagnosticos
  FROM profesionales p
  LEFT JOIN diagnosticos d ON p.id_profesionales = d.id_profesional
    AND d.fecha ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$'
    AND to_date(d.fecha, 'YYYY-MM-DD') >= $1
    AND d.estado = 'ACTIVO'
  WHERE p.estado = true
  GROUP BY p.id_profesionales, p.nombre_profesional, p.apellido_profesional, p.servicio
  ORDER BY total_diagnosticos DESC;
`, [fechaDesdeFmt]);

// 🔥 QUERY CORREGIDA: Análisis de categorías CIE-10
const categoriasCIE10 = await queryRunner.query(`
  WITH categorias AS (
    SELECT 
      LEFT(d.codigo_cie, 1) AS categoria,
      CASE 
        WHEN LEFT(d.codigo_cie, 1) = 'A' OR LEFT(d.codigo_cie, 1) = 'B' THEN 'Infecciosas y parasitarias'
        WHEN LEFT(d.codigo_cie, 1) = 'C' OR LEFT(d.codigo_cie, 1) = 'D' THEN 'Neoplasias'
        WHEN LEFT(d.codigo_cie, 1) = 'E' THEN 'Endocrinas y metabólicas'
        WHEN LEFT(d.codigo_cie, 1) = 'F' THEN 'Trastornos mentales'
        WHEN LEFT(d.codigo_cie, 1) = 'G' THEN 'Sistema nervioso'
        WHEN LEFT(d.codigo_cie, 1) = 'H' THEN 'Ojo/oído y anexos'
        WHEN LEFT(d.codigo_cie, 1) = 'I' THEN 'Sistema circulatorio'
        WHEN LEFT(d.codigo_cie, 1) = 'J' THEN 'Sistema respiratorio'
        WHEN LEFT(d.codigo_cie, 1) = 'K' THEN 'Sistema digestivo'
        WHEN LEFT(d.codigo_cie, 1) = 'L' THEN 'Piel y tejido subcutáneo'
        WHEN LEFT(d.codigo_cie, 1) = 'M' THEN 'Sistema musculoesquelético'
        WHEN LEFT(d.codigo_cie, 1) = 'N' THEN 'Sistema genitourinario'
        WHEN LEFT(d.codigo_cie, 1) = 'O' THEN 'Embarazo y parto'
        WHEN LEFT(d.codigo_cie, 1) = 'P' THEN 'Afecciones perinatales'
        WHEN LEFT(d.codigo_cie, 1) = 'Q' THEN 'Malformaciones congénitas'
        WHEN LEFT(d.codigo_cie, 1) = 'R' THEN 'Síntomas y signos'
        WHEN LEFT(d.codigo_cie, 1) = 'S' OR LEFT(d.codigo_cie, 1) = 'T' THEN 'Traumatismos'
        WHEN LEFT(d.codigo_cie, 1) = 'V' OR LEFT(d.codigo_cie, 1) = 'W' OR LEFT(d.codigo_cie, 1) = 'X' OR LEFT(d.codigo_cie, 1) = 'Y' THEN 'Causas externas'
        WHEN LEFT(d.codigo_cie, 1) = 'Z' THEN 'Factores de salud'
        ELSE 'Otros'
      END AS descripcion_categoria,
      COUNT(*)::int AS cantidad
    FROM diagnosticos d
    WHERE d.fecha ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$'
      AND to_date(d.fecha, 'YYYY-MM-DD') >= $1
      AND d.estado = 'ACTIVO'
      AND d.codigo_cie IS NOT NULL
      AND d.codigo_cie != ''
    GROUP BY LEFT(d.codigo_cie, 1)
  )
  SELECT 
    categoria,
    descripcion_categoria,
    cantidad,
    ROUND(cantidad * 100.0 / SUM(cantidad) OVER (), 2) AS porcentaje
  FROM categorias
  ORDER BY cantidad DESC;
`, [fechaDesdeFmt]);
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

// 🔥 QUERY CORREGIDA: Estadísticas generales de edad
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

// 🔥 QUERY CORREGIDA: Distribución por género y edad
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

// 🔥 QUERY SIMPLIFICADA: Evolución mensual básica (sin fecha de creación)
// Como no tienes campo de fecha de creación, simularé datos básicos por ahora
const evolucionEdadMensual = await queryRunner.query(`
  WITH meses_base AS (
    SELECT 
      generate_series(
        date_trunc('month', CURRENT_DATE - INTERVAL '5 months'),
        date_trunc('month', CURRENT_DATE),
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
`, []);


      const statsGeneralesOS = estadisticasGeneralesOS[0] || {
        obras_sociales_activas: 0,
        total_pacientes: 0,
        pacientes_con_obra_social: 0,
        porcentaje_cobertura: 0
      };

      return {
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
          // NUEVO KPI: Profesional top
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
        // NUEVA SECCIÓN: Profesionales
        profesionales: {
          resumen: turnosPorProfesional,
          evolucionTemporal: evolucionTurnosProfesional,
          topDelMes: profesionalTop,
          totalActivos: turnosPorProfesional.length
        },
        // 🔥 NUEVA SECCIÓN: Obras Sociales
        obrasSociales: {
          resumen: pacientesPorObraSocial,
          turnosPorObraSocial: turnosPorObraSocial,
          obraSocialTop: obraSocialTopData,
          estadisticasGenerales: statsGeneralesOS
        },
        especialidades: turnosPorEspecialidad,
        horarios: {
          distribucion: turnosPorHora,
          pico: horaPico.hora,
          tranquilo:
            turnosPorHora.length > 0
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
          evolucionTemporal: [], // Por ahora vacío, puedes implementarlo después
          extremosUtilizacion: {
            mejor: profesionalMejor[0] || null,
            peor: profesionalPeor[0] || null
          }
        },  diagnosticos: {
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
