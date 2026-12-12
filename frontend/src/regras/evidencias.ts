// RN-10: roteiro de evidências para a prestação de contas (lista de itens, sem upload).

export interface ItemEvidencia {
  id: string
  escopo: 'atividade' | 'geral'
  atividade: string | null
  descricao: string
  obrigatorio: boolean
  coletado: boolean
  observacao: string
}

const item = (id: string, escopo: ItemEvidencia['escopo'], atividade: string | null, descricao: string): ItemEvidencia => ({
  id,
  escopo,
  atividade,
  descricao,
  obrigatorio: true,
  coletado: false,
  observacao: '',
})

// Com atividades no orçamento: 3 evidências por atividade + o relatório final.
// Sem orçamento (ex.: a P03): checklist geral.
export function gerarChecklist(atividades: string[]): ItemEvidencia[] {
  if (atividades.length === 0) {
    return [
      item('geral-fotos', 'geral', null, 'Fotos das atividades'),
      item('geral-presenca', 'geral', null, 'Listas de presença'),
      item('geral-comprovantes', 'geral', null, 'Comprovantes de gasto'),
      item('geral-relatorio', 'geral', null, 'Relatório final'),
    ]
  }
  const itens = atividades.flatMap((nome, i) => [
    item(`atv${i + 1}-fotos`, 'atividade', nome, `Fotos da atividade "${nome}"`),
    item(`atv${i + 1}-presenca`, 'atividade', nome, `Lista de presença da atividade "${nome}"`),
    item(`atv${i + 1}-comprovante`, 'atividade', nome, `Comprovante de gasto da atividade "${nome}"`),
  ])
  return [...itens, item('geral-relatorio', 'geral', null, 'Relatório final')]
}

export function itensFaltando(itens: ItemEvidencia[]): ItemEvidencia[] {
  return itens.filter((i) => i.obrigatorio && !i.coletado)
}

export function checklistCompleto(itens: ItemEvidencia[]): boolean {
  return itens.length > 0 && itensFaltando(itens).length === 0
}
