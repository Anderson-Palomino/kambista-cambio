import { AsegurarAdmin } from './asegurar-admin';
import { HasherFalso, UsuariosEnMemoria } from './dobles-prueba';

const datos = { nombre: 'Admin', email: 'Admin@Example.com', password: 'clave-admin' };

describe('AsegurarAdmin', () => {
  let usuarios: UsuariosEnMemoria;
  let asegurar: AsegurarAdmin;

  beforeEach(() => {
    usuarios = new UsuariosEnMemoria();
    asegurar = new AsegurarAdmin(usuarios, new HasherFalso());
  });

  it('crea el administrador si no existe', async () => {
    expect(await asegurar.ejecutar(datos)).toBe('creado');
    expect(usuarios.usuarios[0]).toMatchObject({ email: 'admin@example.com', rol: 'admin' });
  });

  it('promueve a un usuario existente sin cambiar su contraseña', async () => {
    await usuarios.crear({
      nombre: 'Ana',
      email: 'admin@example.com',
      passwordHash: 'hash:original',
      rol: 'user',
    });
    expect(await asegurar.ejecutar(datos)).toBe('promovido');
    expect(usuarios.usuarios).toHaveLength(1);
    expect(usuarios.usuarios[0]).toMatchObject({ passwordHash: 'hash:original', rol: 'admin' });
  });

  it('no cambia nada si ya es administrador', async () => {
    await asegurar.ejecutar(datos);
    expect(await asegurar.ejecutar({ ...datos, password: 'otra' })).toBe('sin_cambios');
    expect(usuarios.usuarios[0].passwordHash).toBe('hash:clave-admin');
  });
});
