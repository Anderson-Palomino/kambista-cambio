import { pedir } from '@/shared/api/cliente';

export interface Usuario {
  id: string;
  nombre: string;
  email: string;
  rol: 'user' | 'admin';
}

export interface DatosRegistro {
  nombre: string;
  email: string;
  password: string;
}

export const registrarUsuario = (datos: DatosRegistro) =>
  pedir<Usuario>('/auth/register', { metodo: 'POST', cuerpo: datos });

export const iniciarSesion = (email: string, password: string) =>
  pedir<{ access_token: string; usuario: Usuario }>('/auth/login', {
    metodo: 'POST',
    cuerpo: { email, password },
  });
