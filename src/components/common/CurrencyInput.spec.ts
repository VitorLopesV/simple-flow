import { mount, type VueWrapper } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'

import CurrencyInput from '@/components/common/CurrencyInput.vue'

type Props = InstanceType<typeof CurrencyInput>['$props']

/** Monta o componente já ligado como `v-model`: o valor emitido volta como prop, como num formulário real. */
function mountComponent(props: Partial<Props> = {}, attrs: Record<string, unknown> = {}) {
  const wrapper: VueWrapper = mount(CurrencyInput, {
    props: {
      modelValue: 0,
      'onUpdate:modelValue': (amount: number) => wrapper.setProps({ modelValue: amount }),
      ...props,
    } as Props,
    attrs,
  })
  return wrapper
}

const field = (wrapper: VueWrapper) => wrapper.get('input')
const fieldValue = (wrapper: VueWrapper) => (field(wrapper).element as HTMLInputElement).value
const emittedValues = (wrapper: VueWrapper) =>
  (wrapper.emitted('update:modelValue') ?? []).map(([amount]) => amount as number)
const lastEmitted = (wrapper: VueWrapper) => emittedValues(wrapper).at(-1)

describe('exibição do valor', () => {
  it('modelo numérico aparece formatado em pt-BR', () => {
    expect(fieldValue(mountComponent({ modelValue: 1234.5 }))).toBe('1.234,50')
  })

  it('sempre com 2 casas decimais', () => {
    expect(fieldValue(mountComponent({ modelValue: 10 }))).toBe('10,00')
    expect(fieldValue(mountComponent({ modelValue: 0.5 }))).toBe('0,50')
  })

  it('modelo 0 deixa o campo vazio', () => {
    expect(fieldValue(mountComponent({ modelValue: 0 }))).toBe('')
  })

  it('sem modelo informado usa 0 e o campo fica vazio', () => {
    const wrapper = mount(CurrencyInput)

    expect(fieldValue(wrapper)).toBe('')
  })

  it('atualiza o texto quando o valor muda por fora (modo edição)', async () => {
    const wrapper = mountComponent({ modelValue: 0 })

    await wrapper.setProps({ modelValue: 99.9 })
    expect(fieldValue(wrapper)).toBe('99,90')

    await wrapper.setProps({ modelValue: 0 })
    expect(fieldValue(wrapper)).toBe('')
  })
})

describe('máscara ao digitar (estilo caixa eletrônico)', () => {
  /** Simula o usuário digitando tecla a tecla: cada tecla acrescenta um caractere ao texto atual. */
  async function type(wrapper: VueWrapper, keys: string) {
    for (const key of keys) await field(wrapper).setValue(fieldValue(wrapper) + key)
  }

  it('os dígitos entram pelos centavos: 1, 12, 123, 123456', async () => {
    const wrapper = mountComponent()
    const shown: string[] = []

    for (const key of '123456') {
      await type(wrapper, key)
      shown.push(fieldValue(wrapper))
    }

    expect(shown).toEqual(['0,01', '0,12', '1,23', '12,34', '123,45', '1.234,56'])
    expect(lastEmitted(wrapper)).toBe(1234.56)
  })

  it('emite número, nunca texto', async () => {
    const wrapper = mountComponent()

    await type(wrapper, '505')

    expect(typeof lastEmitted(wrapper)).toBe('number')
    expect(lastEmitted(wrapper)).toBe(5.05)
  })

  it('teclas que não são dígitos são ignoradas', async () => {
    const wrapper = mountComponent()
    await type(wrapper, '12')

    await type(wrapper, 'a')
    await type(wrapper, '-')
    await type(wrapper, ',')

    expect(fieldValue(wrapper)).toBe('0,12')
    expect(lastEmitted(wrapper)).toBe(0.12)
  })

  it('Backspace remove o último dígito', async () => {
    const wrapper = mountComponent()
    await type(wrapper, '123456')

    await field(wrapper).setValue('1.234,5')
    expect(fieldValue(wrapper)).toBe('123,45')
    await field(wrapper).setValue('123,4')
    expect(fieldValue(wrapper)).toBe('12,34')
    expect(lastEmitted(wrapper)).toBe(12.34)
  })

  it('apagar o último dígito deixa o campo vazio e emite 0', async () => {
    const wrapper = mountComponent()
    await type(wrapper, '5')

    await field(wrapper).setValue('0,0')

    expect(fieldValue(wrapper)).toBe('')
    expect(lastEmitted(wrapper)).toBe(0)
  })

  it('apagar o campo emite 0 (o modelo é sempre número, nunca null)', async () => {
    const wrapper = mountComponent({ modelValue: 1234.5 })

    await field(wrapper).setValue('')

    expect(lastEmitted(wrapper)).toBe(0)
  })

  it('digitar sobre um valor já formatado continua pelos centavos', async () => {
    const wrapper = mountComponent({ modelValue: 1234.5 })

    await type(wrapper, '9')

    expect(fieldValue(wrapper)).toBe('12.345,09')
  })

  it.each(['abc', '-', ',', '.', 'R$', '   ', '--5'])('entrada inválida %j emite um número finito', async (typed) => {
    const wrapper = mountComponent({ modelValue: 10 })

    await field(wrapper).setValue(typed)

    expect(Number.isFinite(lastEmitted(wrapper))).toBe(true)
  })

  it('limita a quantidade de dígitos para o valor continuar seguro', async () => {
    const wrapper = mountComponent()

    await field(wrapper).setValue('9'.repeat(30))

    expect(Number.isSafeInteger(lastEmitted(wrapper)! * 100)).toBe(true)
  })

  it('o cursor fica sempre no fim do campo', async () => {
    const wrapper = mountComponent({}, {})
    const input = field(wrapper).element as HTMLInputElement

    await type(wrapper, '123456')

    expect(input.selectionStart).toBe(input.value.length)
  })
})

describe('cursor fora do fim do campo', () => {
  /** Posiciona o cursor e pressiona a tecla; devolve se o navegador foi impedido de inserir sozinho. */
  async function press(wrapper: VueWrapper, key: string, caret: number) {
    const input = field(wrapper).element as HTMLInputElement
    input.setSelectionRange(caret, caret)
    const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true })
    input.dispatchEvent(event)
    await wrapper.vm.$nextTick()
    return event
  }

  it('dígito com o cursor no início entra pelos centavos (7.500,00 + 9 = 75.000,09)', async () => {
    const wrapper = mountComponent({ modelValue: 7500 })

    const event = await press(wrapper, '9', 0)

    expect(event.defaultPrevented).toBe(true)
    expect(fieldValue(wrapper)).toBe('75.000,09')
    expect(lastEmitted(wrapper)).toBe(75000.09)
  })

  it('dígito com o cursor no meio também entra pelos centavos', async () => {
    const wrapper = mountComponent({ modelValue: 7500 })

    await press(wrapper, '9', 2)

    expect(fieldValue(wrapper)).toBe('75.000,09')
  })

  it('Backspace com o cursor no início remove o último dígito', async () => {
    const wrapper = mountComponent({ modelValue: 1234.56 })

    await press(wrapper, 'Backspace', 0)

    expect(fieldValue(wrapper)).toBe('123,45')
    expect(lastEmitted(wrapper)).toBe(123.45)
  })

  it('Delete com o cursor no meio também remove o último dígito', async () => {
    const wrapper = mountComponent({ modelValue: 1234.56 })

    await press(wrapper, 'Delete', 3)

    expect(fieldValue(wrapper)).toBe('123,45')
  })

  it('o cursor volta para o fim depois de digitar', async () => {
    const wrapper = mountComponent({ modelValue: 7500 })
    const input = field(wrapper).element as HTMLInputElement

    await press(wrapper, '9', 0)

    expect(input.selectionStart).toBe(input.value.length)
  })

  it('clicar e focar levam o cursor para o fim', async () => {
    const wrapper = mountComponent({ modelValue: 7500 })
    const input = field(wrapper).element as HTMLInputElement

    for (const type of ['click', 'focus'] as const) {
      input.setSelectionRange(0, 0)
      await field(wrapper).trigger(type)
      expect(input.selectionStart).toBe(input.value.length)
    }
  })

  it('com o texto todo selecionado, o dígito substitui o valor', async () => {
    const wrapper = mountComponent({ modelValue: 7500 })
    const input = field(wrapper).element as HTMLInputElement
    input.setSelectionRange(0, input.value.length)

    input.dispatchEvent(new KeyboardEvent('keydown', { key: '5', bubbles: true, cancelable: true }))
    await wrapper.vm.$nextTick()

    expect(fieldValue(wrapper)).toBe('0,05')
  })

  it('atalhos com Ctrl não são interceptados', async () => {
    const wrapper = mountComponent({ modelValue: 7500 })
    const event = new KeyboardEvent('keydown', { key: 'a', ctrlKey: true, bubbles: true, cancelable: true })

    field(wrapper).element.dispatchEvent(event)

    expect(event.defaultPrevented).toBe(false)
  })
})

describe('colar valor', () => {
  async function paste(wrapper: VueWrapper, text: string) {
    const event = new Event('paste', { bubbles: true, cancelable: true }) as Event & {
      clipboardData: { getData: () => string }
    }
    event.clipboardData = { getData: () => text }
    field(wrapper).element.dispatchEvent(event)
    await wrapper.vm.$nextTick()
    return event
  }

  it.each(['1.234,56', '1234,56', '1234.56', 'R$ 1.234,56'])('"%s" vira 1.234,56', async (pasted) => {
    const wrapper = mountComponent()

    const event = await paste(wrapper, pasted)

    expect(event.defaultPrevented).toBe(true)
    expect(fieldValue(wrapper)).toBe('1.234,56')
    expect(lastEmitted(wrapper)).toBe(1234.56)
  })

  it('substitui o valor que já estava no campo', async () => {
    const wrapper = mountComponent({ modelValue: 99 })

    await paste(wrapper, '5,5')

    expect(fieldValue(wrapper)).toBe('5,50')
    expect(lastEmitted(wrapper)).toBe(5.5)
  })

  it('texto sem número deixa o campo vazio', async () => {
    const wrapper = mountComponent({ modelValue: 10 })

    await paste(wrapper, 'abc')

    expect(fieldValue(wrapper)).toBe('')
    expect(lastEmitted(wrapper)).toBe(0)
  })
})

describe('texto no blur', () => {
  it('o texto já fica formatado durante a digitação e o blur o mantém', async () => {
    const wrapper = mountComponent()
    await field(wrapper).setValue('12345')

    await field(wrapper).trigger('blur')

    expect(fieldValue(wrapper)).toBe('123,45')
  })

  it('no blur com texto inválido ou vazio o campo fica vazio', async () => {
    const wrapper = mountComponent({ modelValue: 10 })
    await field(wrapper).setValue('abc')

    await field(wrapper).trigger('blur')

    expect(fieldValue(wrapper)).toBe('')
  })

  it('emite blur para quem usa o componente', async () => {
    const wrapper = mountComponent()

    await field(wrapper).trigger('blur')

    expect(wrapper.emitted('blur')).toHaveLength(1)
  })

  it('o blur não altera o valor numérico emitido', async () => {
    const wrapper = mountComponent()
    await field(wrapper).setValue('12345')
    const before = lastEmitted(wrapper)

    await field(wrapper).trigger('blur')

    expect(lastEmitted(wrapper)).toBe(before)
  })
})

describe('campo e rótulo', () => {
  it('prefixo R$, teclado numérico, alinhamento à direita e placeholder padrão', () => {
    const wrapper = mountComponent()

    expect(wrapper.text()).toContain('R$')
    expect(field(wrapper).attributes('inputmode')).toBe('numeric')
    expect(field(wrapper).attributes('placeholder')).toBe('0,00')
    expect(field(wrapper).classes()).toContain('text-right')
  })

  it('rótulo padrão "Valor", associado ao campo', () => {
    const wrapper = mountComponent()
    const label = wrapper.get('label')

    expect(label.text()).toContain('Valor')
    expect(label.attributes('for')).toBe(field(wrapper).attributes('id'))
  })

  it('aceita rótulo e placeholder customizados', () => {
    const wrapper = mountComponent({ label: 'Limite total', placeholder: '1.000,00' })

    expect(wrapper.get('label').text()).toContain('Limite total')
    expect(field(wrapper).attributes('placeholder')).toBe('1.000,00')
  })

  it('obrigatorio marca o campo como required', () => {
    expect(field(mountComponent({ required: true })).attributes('required')).toBeDefined()
    expect(field(mountComponent()).attributes('required')).toBeUndefined()
  })

  it('mostra a dica quando não há erro', () => {
    const wrapper = mountComponent({ hint: 'Use ponto ou vírgula' })

    expect(wrapper.text()).toContain('Use ponto ou vírgula')
  })
})

describe('erro e atributos repassados ao <input>', () => {
  it('erro marca o campo como inválido e o liga à mensagem', () => {
    const wrapper = mountComponent({ error: 'Valor deve ser maior que zero.' })
    const message = wrapper.get('[role="alert"]')

    expect(message.text()).toBe('Valor deve ser maior que zero.')
    expect(field(wrapper).attributes('aria-invalid')).toBe('true')
    expect(field(wrapper).attributes('aria-describedby')).toBe(message.attributes('id'))
  })

  it('sem erro não há aria-invalid nem mensagem', () => {
    const wrapper = mountComponent()

    expect(field(wrapper).attributes('aria-invalid')).toBeUndefined()
    expect(wrapper.find('[role="alert"]').exists()).toBe(false)
  })

  it('repassa id, name e data-* ao <input> nativo', () => {
    const wrapper = mountComponent({}, { id: 'campo-valor', name: 'amount', 'data-testid': 'amount' })

    expect(field(wrapper).attributes('id')).toBe('campo-valor')
    expect(field(wrapper).attributes('name')).toBe('amount')
    expect(field(wrapper).attributes('data-testid')).toBe('amount')
  })

  it('não repassa atributos ao wrapper externo', () => {
    const wrapper = mountComponent({}, { 'data-testid': 'amount' })

    expect(wrapper.attributes('data-testid')).toBeUndefined()
  })

  // Comportamento atual, registrado de propósito: `BaseInput` redefine `aria-invalid` depois do
  // `v-bind="$attrs"`, então esse atributo avulso não chega ao <input> (o estado inválido é
  // expresso pela prop `error`, teste acima). Já `disabled` tem o mesmo nome da prop do
  // `BaseInput` e chega a ele como prop, desabilitando o campo.
  it('(comportamento atual) `aria-invalid` avulso não chega ao <input>; `disabled` desabilita', () => {
    const wrapper = mountComponent({}, { disabled: true, 'aria-invalid': 'true' })

    expect(field(wrapper).attributes('disabled')).toBeDefined()
    expect(field(wrapper).attributes('aria-invalid')).toBeUndefined()
  })
})
