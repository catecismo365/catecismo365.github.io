# Catecismo 365 — Catecismo da Igreja Católica em 1 Ano (Edição Oficial)

> **Autoria & Realização:** **Missão Católica Reavivamento**

Aplicação web 100% estática (PWA offline-first para **GitHub Pages** e `file://`) e aplicativo nativo **Android (`.apk` e `.aab` para Google Play Store)** idealizado e desenvolvido pela **Missão Católica Reavivamento**, com design editorial inspirado na **capa amarela clássica do Catecismo da Igreja Católica** (**Lombada Ouro Vaticano · Marfim Luminoso · Rubrica Romana Carmim** + **Brasão Oficial da Cidade do Vaticano**), **texto integral oficial em português da Santa Sé (`vatican.va`)**, **Leitura em Voz Humanizada com IA Neural HD (`Faber HD`)**, **Gamificação Catequética completa (Dias de Ofensiva, 8 Níveis & XP, Faixa de 7 Dias e 12 Medalhas)**, **Plano de Leitura separado em 12 Meses** e **Login com Conta Google**.

## Destaques
- **Design Editorial de Luxo (Capa Oficial do Catecismo) & Acessibilidade (WCAG AAA):**
  - Lombada lateral dourada com moldura dupla clássica e o **Brasão Oficial da Cidade do Vaticano**, contrastada com palco de leitura em marfim-velino luminoso (`#FAF5E8`), folha de livro impressa (`.catechism-sheet`), tipografia clássica romana (`Cinzel` + `Crimson Pro` + `Plus Jakarta Sans` com fallback offline) e 3 temas: **Capa Oficial (Ouro)**, **Velino Monástico** e **Vigília Noturna OLED**.
- **Gamificação Catequética Completa:**
  - **Dias de Ofensiva** com tolerância configurável (`0`, `1` ou `2` dias), ícones vetoriais próprios em SVG e **Faixa Semanal de Chamas (últimos 7 dias)**.
  - **8 Níveis Catequéticos & XP** (*Catecúmeno* → *Doctor Fidei · Coroa 365*), **12 Medalhas desbloqueáveis** em central de rolagem única e **Celebração Motivacional** ao concluir cada dia.
- **Leitura em Voz Humanizada com IA Neural (`Faber HD`):**
  - Motor VITS ONNX WebAssembly (`✦ IA Neural: Faber HD (Português Brasil)` · `IA Neural HD (Offline após 1º uso)`) com cache persistente local, estilos *Leitura Pausada*, *Narrativa Natural* e *Estudo Fluido*, lendo **exclusivamente o texto substantivo do Catecismo** (omitindo notas finais e referências numéricas).
- **Aba `Plano de Leitura` por 12 Meses & Dia Inicial Inteligente:**
  - 365 dias separados nos 12 meses e nos 4 Pilares; visitantes começam sempre no **Dia 1** e usuários conectados com **Conta Google** retomam no seu **dia atual de leitura**.
- **Aba `Ajustes` Enxuta:**
  - Focada apenas no essencial para o leitor: Conta Google, Aparência/Tipografia e Ritmo da Ofensiva Diária (toda a verificação de integridade e segurança OIDC RS256 opera de forma silenciosa em segundo plano).

## Comandos Locais (Node.js 20+)

```bash
npm run fetch-vatican   # Atualiza os 2.865 parágrafos oficiais do Vaticano
npm run assets          # Regenera SVG, PNGs e favicon.ico do Brasão do Vaticano
npm run bundle          # Recompila bundles zero-CORS (plan, corpus e app)
npm run build           # Valida tudo + executa os 12 testes automatizados
npm run serve           # Preview local em http://127.0.0.1:4365/
```
