-- Capta Certo: interruptor "Usar IA" (RNF-09). Desligado, o rascunho sai só pelo modelo de texto
-- e nenhuma chamada externa é feita. Ligado por padrão; a usuária muda na tela de perfil.
alter table public.perfil_osc
  add column usar_ia boolean not null default true;
grant update (usar_ia) on public.perfil_osc to authenticated;
