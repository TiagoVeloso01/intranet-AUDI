import { Directive, HostListener } from '@angular/core';

/** Aceita somente dígitos no campo, inclusive ao colar. */
@Directive({ selector: 'input[soNumeros]' })
export class SomenteNumerosDirective {
  @HostListener('input', ['$event'])
  aoDigitar(evento: Event) {
    const campo = evento.target as HTMLInputElement;
    const limpo = campo.value.replace(/\D/g, '');
    if (limpo !== campo.value) {
      campo.value = limpo;
      // Avisa o formulário do valor já limpo
      campo.dispatchEvent(new Event('input'));
    }
  }
}
