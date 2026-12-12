// Lê o texto de um CSV (UTF-8, separador vírgula) e devolve as linhas como objetos.

import Papa from 'papaparse'
import type { LinhaBruta } from './normalizacao.ts'

export function lerCsv(texto: string): LinhaBruta[] {
  const limpo = texto.replace(/^﻿/, '')
  const resultado = Papa.parse<LinhaBruta>(limpo, { header: true, skipEmptyLines: true })
  return resultado.data
}
