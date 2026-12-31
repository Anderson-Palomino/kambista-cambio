import { EmailYaRegistradoError } from '../domain/errores';
import { HasherFalso, UsuariosEnMemoria } from './dobles-prueba';
import { RegistrarUsuario } from './registrar-usuario';

const datos = { nombre: ' Juan Pérez ', email: ' JUAN@Example.com ', password: 'contraseña123' };

describe('RegistrarUsuario', () => {
  let usuarios: UsuariosEnMemoria;
  let registrar: RegistrarUsuario;

  beforeEach(() => {
    usuarios = new UsuariosEnMemoria();
    registrar = new RegistrarUsuario(usuarios, new HasherFalso());
  });

  it('crea un usuario con rol user, email normalizado y sin datos sensibles', async () => {
    expect(await registrar.ejecutar(datos)).toEqual({
      id: 'usuario-1',
      nombre: 'Juan Pérez',
      email: 'juan@example.com',
      rol: 'user',
    });
  });

  it('guarda el hash y no la contraseña', async () => {
    await registrar.ejecutar(datos);
    expect(usuarios.usuarios[0].passwordHash).toBe('hash:contraseña123');
    expect(usuarios.usuarios[0]).not.toHaveProperty('password');
  });

  it('rechaza un email ya registrado aunque cambien las mayúsculas', async () => {
    await registrar.ejecutar(datos);
    await expect(registrar.ejecutar({ ...datos, email: 'juan@EXAMPLE.com' })).rejects.toThrow(
      EmailYaRegistradoError,
    );
  });
});
