import { CredencialesInvalidasError, DemasiadosIntentosError } from '../domain/errores';
import { LimitadorIntentosMemoria } from '../infrastructure/limitador-intentos-memoria';
import { RelojFijo } from '../../shared/application/dobles-prueba';
import { HasherFalso, TokensFalsos, UsuariosEnMemoria } from './dobles-prueba';
import { IniciarSesion } from './iniciar-sesion';

const ip = '10.0.0.1';
const correcto = { email: 'juan@example.com', password: 'contraseña123', ip };
const errado = { ...correcto, password: 'otra-clave' };

describe('IniciarSesion', () => {
  let hasher: HasherFalso;
  let reloj: RelojFijo;
  let iniciar: IniciarSesion;

  beforeEach(async () => {
    const usuarios = new UsuariosEnMemoria();
    hasher = new HasherFalso();
    reloj = new RelojFijo();
    await usuarios.crear({
      nombre: 'Juan Pérez',
      email: 'juan@example.com',
      passwordHash: 'hash:contraseña123',
      rol: 'user',
    });
    iniciar = new IniciarSesion(
      usuarios,
      hasher,
      new TokensFalsos(),
      new LimitadorIntentosMemoria(reloj),
    );
  });

  it('devuelve el token y los datos públicos del usuario', async () => {
    expect(await iniciar.ejecutar({ ...correcto, email: 'JUAN@example.com' })).toEqual({
      access_token: 'usuario-1.user',
      usuario: { id: 'usuario-1', nombre: 'Juan Pérez', email: 'juan@example.com', rol: 'user' },
    });
  });

  it('responde igual si falla el email o la contraseña, y compara en ambos casos', async () => {
    const porClave = await iniciar.ejecutar(errado).catch((e: Error) => e);
    const porEmail = await iniciar
      .ejecutar({ ...correcto, email: 'nadie@example.com' })
      .catch((e: Error) => e);
    expect(porClave).toBeInstanceOf(CredencialesInvalidasError);
    expect(porEmail).toEqual(porClave);
    expect(hasher.comparaciones).toBe(2);
  });

  it('bloquea el sexto intento aunque lleguen todos en paralelo', async () => {
    const errores = await Promise.all(
      Array.from({ length: 6 }, () => iniciar.ejecutar(errado).catch((e: Error) => e)),
    );
    expect(errores.filter((e) => e instanceof CredencialesInvalidasError)).toHaveLength(5);
    const bloqueo = errores.find((e) => e instanceof DemasiadosIntentosError);
    expect(bloqueo).toMatchObject({ reintentarEnSegundos: 900 });
  });

  it('permite volver a intentar después de 15 minutos', async () => {
    for (let i = 0; i < 6; i++) await iniciar.ejecutar(errado).catch(() => undefined);
    await expect(iniciar.ejecutar(correcto)).rejects.toThrow(DemasiadosIntentosError);
    reloj.avanzarMinutos(15);
    await expect(iniciar.ejecutar(correcto)).resolves.toHaveProperty('access_token');
  });

  it('reinicia el contador después de un ingreso correcto', async () => {
    for (let i = 0; i < 4; i++) await iniciar.ejecutar(errado).catch(() => undefined);
    await iniciar.ejecutar(correcto);
    await expect(iniciar.ejecutar(errado)).rejects.toThrow(CredencialesInvalidasError);
    await expect(iniciar.ejecutar(errado)).rejects.toThrow(CredencialesInvalidasError);
  });

  it('no bloquea a la misma cuenta desde otra IP', async () => {
    for (let i = 0; i < 6; i++) await iniciar.ejecutar(errado).catch(() => undefined);
    await expect(iniciar.ejecutar({ ...correcto, ip: '10.0.0.2' })).resolves.toBeDefined();
  });
});
