export class EspecieDomain {
  constructor(
    public readonly id: number | null,
    public nombre_comun: string,
    public nombre_cientifico: string,
    public origen: string,
    public descripcion: string | null = null,
    public plantas: any[] = [],
  ) {
    this.validarReglas();
  }

  private validarReglas(): void {
    if (!this.nombre_comun || this.nombre_comun.trim().length < 3) {
      throw new Error('El nombre común debe tener al menos 3 caracteres');
    }
    if (!this.nombre_cientifico || this.nombre_cientifico.trim().length === 0) {
      throw new Error('El nombre científico es obligatorio');
    }
  }

  actualizarDatos(cambios: {
    nombre_comun?: string;
    nombre_cientifico?: string;
    origen?: string;
    descripcion?: string | null;
  }): void {
    if (cambios.nombre_comun !== undefined)
      this.nombre_comun = cambios.nombre_comun;
    if (cambios.nombre_cientifico !== undefined)
      this.nombre_cientifico = cambios.nombre_cientifico;
    if (cambios.origen !== undefined) this.origen = cambios.origen;
    if (cambios.descripcion !== undefined)
      this.descripcion = cambios.descripcion;
    this.validarReglas();
  }
}
