export interface Gerente {
  id: number;
  nombre: string;
  apellido: string;
  email: string;
  telefono?: string;
  dni?: string;
  activo: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export type CreateGerenteDto = {
  nombre: string;
  apellido: string;
  email: string;
  telefono?: string;
  dni?: string;
  activo?: boolean;
};

export type UpdateGerenteDto = Partial<CreateGerenteDto>;
