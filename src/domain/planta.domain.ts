export enum EstadoSalud {
  EXCELENTE = 'Excelente',
  SALUDABLE = 'Saludable',
  ENFERMA = 'Enferma',
  CRITICA = 'Crítica',
  MUERTA = 'Muerta',
}

export class PlantaDomain {
  constructor(
    public readonly id: number | null,
    public apodo: string,
    public ubicacion: string,
    public estado_salud: EstadoSalud | string = EstadoSalud.SALUDABLE,
    public fecha_adquisicion: string | null = null,
    public especie_id: number | null = null,
    public usuario_id: number | null = null,
    public especie: any = null,
    public usuario: any = null,
    public riegos?: any[],
  ) {
    this.validarReglas();
  }

  private validarReglas(): void {
    if (!this.apodo || this.apodo.trim().length < 2) {
      throw new Error('El apodo de la planta debe tener al menos 2 caracteres');
    }
    if (!this.ubicacion || this.ubicacion.trim().length === 0) {
      throw new Error('La ubicación de la planta es obligatoria');
    }
    const estadosValidos = Object.values(EstadoSalud) as string[];
    if (!estadosValidos.includes(this.estado_salud)) {
      throw new Error(`Estado de salud inválido: ${this.estado_salud}`);
    }
  }

  actualizarDatos(cambios: {
    apodo?: string;
    ubicacion?: string;
    estado_salud?: EstadoSalud | string;
    fecha_adquisicion?: string | null;
    especie_id?: number | null;
    usuario_id?: number | null;
    especie?: any;
    usuario?: any;
  }): void {
    if (cambios.apodo !== undefined) this.apodo = cambios.apodo;
    if (cambios.ubicacion !== undefined) this.ubicacion = cambios.ubicacion;
    if (cambios.estado_salud !== undefined)
      this.estado_salud = cambios.estado_salud;
    if (cambios.fecha_adquisicion !== undefined)
      this.fecha_adquisicion = cambios.fecha_adquisicion;
    if (cambios.especie_id !== undefined) this.especie_id = cambios.especie_id;
    if (cambios.usuario_id !== undefined) this.usuario_id = cambios.usuario_id;
    if (cambios.especie !== undefined) this.especie = cambios.especie;
    if (cambios.usuario !== undefined) this.usuario = cambios.usuario;

    this.validarReglas();
  }
}
