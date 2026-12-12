// Avisos fixos de privacidade: o sistema só usa dados fictícios e não pode receber nome de pessoa.

export function AvisoDadosFicticios() {
  return (
    <p className="faixa-ficticia" role="note">
      Demonstração com <strong>dados fictícios</strong>. Não use dados reais.
    </p>
  )
}

export function AvisoSemNomes() {
  return (
    <p className="dica" role="note">
      Não digite nome de criança, de família ou de funcionário neste campo.
    </p>
  )
}
