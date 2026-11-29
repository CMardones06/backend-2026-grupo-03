import { EstadoSalud } from './planta.domain';

export class RegistroRiegoDomain {
  constructor(
    public readonly id: number | null,
    public planta_id: number,
    public cantidad_ml: number,
    public fecha_riego: Date = new Date(),
    public observaciones: string | null = null,
    public planta: any = null,
  ) {
    this.validarReglas();
  }

  private validarReglas(): void {
    if (!this.cantidad_ml || this.cantidad_ml <= 0) {
      throw new Error('La cantidad de agua (ml) debe ser mayor a 0');
    }
    if (this.fecha_riego > new Date()) {
      throw new Error(
        'La fecha de riego no puede ser posterior a la fecha y hora actual',
      );
    }
  }

  static validarPlantaAptaParaRiego(estadoSalud?: string): void {
    const estado = String(estadoSalud || '').toUpperCase();
    if (
      estadoSalud === EstadoSalud.MUERTA ||
      estado === 'MUERTA' ||
      estado === 'MUERTO'
    ) {
      throw new Error(
        'No se puede registrar o asociar un riego a una planta en estado muerta',
      );
    }
  }

  actualizarDatos(cambios: {
    planta_id?: number;
    planta?: any;
    cantidad_ml?: number;
    fecha_riego?: Date;
    observaciones?: string | null;
  }): void {
    if (cambios.planta_id !== undefined) this.planta_id = cambios.planta_id;
    if (cambios.planta !== undefined) this.planta = cambios.planta;
    if (cambios.cantidad_ml !== undefined)
      this.cantidad_ml = cambios.cantidad_ml;
    if (cambios.fecha_riego !== undefined)
      this.fecha_riego = cambios.fecha_riego;
    if (cambios.observaciones !== undefined)
      this.observaciones = cambios.observaciones;

    this.validarReglas();
  }
}
