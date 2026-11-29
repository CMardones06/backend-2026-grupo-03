export enum RolUsuario {
  ADMIN = 'admin',
  USER = 'user',
}

export class UsuarioDomain {
  public email: string;

  constructor(
    public readonly id: number | null,
    public nombre: string,
    email: string,
    public rol: RolUsuario | string = RolUsuario.USER,
    public activo: boolean = true,
    public password_hash: string | null = null,
    public token_version: number = 1,
    public plantas: any[] = [],
  ) {
    this.email = email.trim().toLowerCase();
    this.validarReglas();
  }

  private validarReglas(): void {
    if (!this.nombre || this.nombre.trim().length < 2) {
      throw new Error('El nombre del usuario debe tener al menos 2 caracteres');
    }
    if (!this.email || !this.email.includes('@')) {
      throw new Error('El correo electrónico no es válido');
    }
  }

  puedeIniciarSesion(): boolean {
    return this.activo === true && this.password_hash !== null;
  }

  actualizarDatos(cambios: {
    nombre?: string;
    email?: string;
    rol?: string;
    activo?: boolean;
  }): void {
    if (cambios.nombre !== undefined) this.nombre = cambios.nombre;
    if (cambios.email !== undefined)
      this.email = cambios.email.trim().toLowerCase();
    if (cambios.rol !== undefined) this.rol = cambios.rol;
    if (cambios.activo !== undefined) this.activo = cambios.activo;
    this.validarReglas();
  }

  cambiarPasswordEInvalidarSesiones(nuevoPasswordHash: string): void {
    this.password_hash = nuevoPasswordHash;
    this.token_version += 1;
  }
}
