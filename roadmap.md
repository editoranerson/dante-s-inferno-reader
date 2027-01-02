# Roadmap

## Mural da Fama
- [ ] Criar a página pública com Melhor do Ano, Personagem do Mês e galeria por capítulos em blocos de 40.
- [ ] Adicionar aba única no ADMIN para cadastrar, editar, filtrar e excluir destaques, reutilizando os personagens.
- [ ] Testar regras de blocos, navegação e telas em celular e computador.
- [ ] Validar cadastro real com sessão ADMIN no Supabase externo.

## Abertura de pacotes de cartas
- [x] Exibir a abertura fora do contêiner animado do álbum, centralizada na tela visível.
- [x] Travar a rolagem do fundo e restaurar a posição e os estilos anteriores ao fechar.
- [x] Validar em computador e celular com álbum longo e dados simulados: abrir, rasgar, revelar, guardar e fechar sem compra real.

## Campanhas de créditos temporários
- [ ] Criar campanhas e saldos individuais com entrega única e consumo protegido.
- [ ] Adicionar gerenciamento no ADMIN e saldo com validade no chat.
- [ ] Testar prioridade, prazo, público e proteção contra duplicidade; publicar o chat atualizado.
- [ ] Validar com conta real: depende de sessão autenticada no Supabase externo.

## Restaurar contagem da virada de 2027
- [x] Recolocar o card na Home e a página /ano-novo com o cronômetro acima da imagem original.
- [x] Conferir horário de Brasília, imagem local para Vercel e navegação em celular e computador; três testes passaram, imagem carregou e cronômetro atualizou sem erros.

## Check-in diário de 7 dias
- [x] Criar configurações gerais e por usuário, progresso diário e baú com entrega atômica.
- [ ] Usar 2 Dantes nos dias 1 a 6 como padrão inicial, com todos os valores editáveis no ADMIN.
- [ ] Substituir a página de tarefas manuais pelo calendário e pela abertura do baú.
- [ ] Substituir Tarefas no ADMIN pelo gerenciador de check-in e remover a aba Respostas.
- [ ] Testar cotas diárias, sequência, regras do baú e interface em celular e computador.
- [ ] Validar resgate com conta real no Supabase externo.

## Loja com pagamento e pacotes híbridos
- [ ] Permitir dinheiro, Dantes ou escolha entre ambos; cadastrar pacotes de Dantes, créditos e combos no ADMIN.
- [ ] Integrar pedidos da loja à InfinitePay com reserva de estoque e entrega única dos dois saldos.
- [ ] Testar regras, resgates e interface.
- [ ] Validar compra real: depende de conta autenticada e pagamento na InfinitePay.

## Checkout InfinitePay
- [ ] Trocar a compra dos planos por checkout hospedado, sem renovação automática, válido por 30 dias.
- [ ] Registrar pedidos e confirmar pagamentos com entrega atômica e sem duplicidade.
- [ ] Atualizar retorno da compra e testar regras de pagamento.
- [ ] Validar pagamento real: requer comprador autenticado e pagamento na InfinitePay.

## Cotas diárias e mensais do Dante
- [x] Aplicar limites Free 10/50, Plus 12/60, Premium 15/75 e Premium+ 20/100 (dia/mês), com ADMIN ilimitado.
- [x] Renovar o ciclo de assinantes na data do plano e o Free no dia 1º; impedir consumo após o teto mensal.
- [x] Bloquear novas mensagens no chat e exibir banner para upgrade ou compra de créditos.
- [x] Mostrar consumo diário e mensal no card de assinatura do perfil.
- [x] Testar 15 regras, publicar a função e validar a página pública de Planos no navegador.
- [ ] Validar com conta real: o Supabase externo não fornece sessão autenticada neste ambiente.

## Correção do acesso ilimitado do ADMIN
- [x] Repassar a identidade autenticada à verificação protegida de administrador, sem alterar créditos ou permissões.
- [x] Testar ADMIN com saldo zero e usuário comum sem privilégio; publicar a função corrigida.
- [ ] Validar conversa real do ADMIN: Supabase externo não permite gerar sessão neste ambiente.

## Power do Dante
- [x] Bloquear no servidor mensagens de não-ADMIN quando o Power estiver desligado, sem IA, créditos ou gravação.
- [x] Atualizar o Power no chat aberto a cada 30 segundos e revalidar antes de cada envio.
- [x] Testar ADMIN e usuário comum, publicar a função e confirmar a compilação da interface.
- [ ] Validar com uma conta real não-ADMIN: o ambiente não fornece essa sessão autenticada.

## Gestão de denúncias
- [x] Separar origem, vincular mensagens exatas e preservar denúncias antigas sem adivinhar a origem.
- [x] Implementar ações administrativas auditadas: excluir mensagem, advertir, suspender, desbloquear, imunizar e resolver.
- [x] Exibir advertências ao usuário e integrar denúncias automáticas do Dante.
- [x] Testes das novas regras passam; 30 testes antigos de cafeína/afeto já falhavam antes desta mudança.
- [ ] Validar fluxo autenticado real: Supabase externo não permite gerar sessão neste ambiente.

## Sessões de chat
- [x] Montar gaveta de sessões ativas e arquivadas com menus e cotas independentes.
- [x] Separar histórico, envio de mensagens, doações e denúncias de usuários pela sessão selecionada.
- [x] Manter arquivo somente para leitura e exclusão via RPC com trava de denúncia.
- [x] Testar regras e verificar o fluxo com dados simulados em celular e computador.
- [ ] Validar com conta real: Supabase externo não fornece sessão autenticada neste ambiente.

## Limpeza das telas — Dante 3.5
- [x] Retirar cafeína, garrafa, notas e recusa do perfil, cardápio e recibos.
- [x] Retirar consumo de energia e horário enviado pelo chat; preservar markdown e bloqueios.
- [x] Retirar diagnóstico de afinidade das telas administrativas.
- [x] Validar recibos antigos e novos, 11 testes e telas em celular e computador com dados simulados.

## Plano aprovado: Café e Chat do Dante
- [x] Blindar o aceite das notas 8 a 10 e avaliar separadamente os cafés de lotes mistos.
- [x] Atualizar recibos imediatamente com recusa carmim e mostrar “Avaliando café...” durante a avaliação.
- [x] Testar e publicar a função atualizada do Dante.
- [x] Publicar a Edge Function `chat-dante` com validação real da doação e agradecimento sem consumo de créditos.
- [x] Chamar a Edge Function após cada doação e exibir somente o agradecimento retornado pelo Dante.
- [x] Renderizar o recibo de café estilizado imediatamente e ao recarregar o histórico.
- [x] Permitir que usuários comuns denunciem respostas do Dante com os quatro motivos previstos.
- [x] Validar 25 testes, tipos, lint, build e fluxo visual móvel das três melhorias.
- [ ] Confirmar o fluxo com uma conta real no Supabase externo: não há sessão de teste disponível neste ambiente.

## Doação isolada e diagnóstico de afeto
- [x] Enviar ao modelo somente a doação atual, sem histórico, horário, conhecimento adicional ou modo de cafeína, com resposta curta.
- [x] Conectar diagnóstico de afeto às últimas 20 mensagens, exclusivo para ADMIN, com atualização imediata do perfil.
- [x] Executar 52 testes de regressão e verificar a interface com dados simulados em computador e celular.
- [x] Publicar a função chat-dante; ferramenta confirmou envio da versão atualizada.
- Diagnóstico de afeto removido das telas no Dante 3.5; validação autenticada de doações permanece no item acima.

## Vignette Monetag e visitas recompensadas
- [ ] Aplicar a zona 12615073 em páginas de conteúdo para Free/deslogados com consentimento, sem interferir no chat e nas compras.
- [ ] Criar campanhas editáveis em Anúncios e visitas com entrega atômica, tempo mínimo e limites/recorrência.
- [ ] Exibir campanhas e recompensa automática ao retornar em Tarefas, com recuperação após recarregar.
- [ ] Testar regras, segurança e telas em computador e celular.
- [ ] Validar anúncio real e resgate com conta real: depende de publicação e sessão do Supabase externo.
