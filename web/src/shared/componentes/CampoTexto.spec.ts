import { mount } from '@vue/test-utils';
import { describe, expect, it } from 'vitest';
import CampoTexto from './CampoTexto.vue';

describe('CampoTexto', () => {
  it('une la etiqueta con su campo', () => {
    const campo = mount(CampoTexto, { props: { etiqueta: 'Email', modelValue: '' } });
    expect(campo.get('label').attributes('for')).toBe(campo.get('input').attributes('id'));
    expect(campo.get('input').attributes('aria-invalid')).toBe('false');
  });

  it('asocia el error al campo para los lectores de pantalla', () => {
    const campo = mount(CampoTexto, {
      props: { etiqueta: 'Email', modelValue: '', error: 'Ingresa tu email' },
    });
    const input = campo.get('input');
    expect(input.attributes('aria-invalid')).toBe('true');
    expect(campo.get(`[id="${input.attributes('aria-describedby')}"]`).text()).toBe(
      'Ingresa tu email',
    );
  });

  it('emite lo que se escribe', async () => {
    const campo = mount(CampoTexto, { props: { etiqueta: 'Email', modelValue: '' } });
    await campo.get('input').setValue('a@b.com');
    expect(campo.emitted('update:modelValue')).toEqual([['a@b.com']]);
  });
});
