# Kit Completo de Publicação — Catecismo 365 (Missão Católica Reavivamento · Android APK & Google Play Store)

## 1. Arquivos Prontos para Uso (`releases/` e `play-store/`)

| Artefato | Arquivo | Para que serve |
|---|---|---|
| **APK Assinado (Instalação Direta)** | `releases/catecismo-365-v1.0.0.apk` | Copie para o celular Android e instale diretamente (ideal para uso imediato e testes). |
| **Android App Bundle (Google Play)** | `releases/catecismo-365-v1.0.0-playstore.aab` | Envie diretamente no **Google Play Console** (formato obrigatório da Play Store). |
| **Ícone da Loja (512×512 PNG)** | `play-store/icon-512x512.png` | Campo *Ícone do app* no Google Play Console (PNG 32 bits sem transparência). |
| **Imagem de Recurso (1024×500 PNG)** | `play-store/feature-graphic-1024x500.png` | Campo *Imagem de recurso* (banner principal da ficha na Play Store). |
| **Digital Asset Links** | `.well-known/assetlinks.json` | Publicar em `https://catecismo365.github.io/.well-known/assetlinks.json` para Android App Links. |

> **ATENÇÃO DE SEGURANÇA (GUARDE EM BACKUP SEGURO):**
> A chave de assinatura **RSA 4096-bit** foi gerada localmente em `android/keystore/catecismo365-upload.jks` com credenciais em `android/keystore.properties`. Ambos estão protegidos no `.gitignore` para **nunca irem ao GitHub**. Faça um backup criptografado/pessoal dessa pasta (`android/keystore/` + `android/keystore.properties`), pois você precisará da mesma chave para publicar futuras atualizações na Play Store.

---

## 2. Como Instalar o `.apk` Diretamente no Celular Android

1. Transfira `releases/catecismo-365-v1.0.0.apk` para o seu celular Android (por cabo USB, Google Drive ou WhatsApp para si mesmo).
2. Toque no arquivo `.apk` no aplicativo *Meus Arquivos / Files*.
3. Se o Android pedir, autorize *"Instalar apps desconhecidos"* para o gerenciador de arquivos e toque em **Instalar**.
4. O aplicativo abre imediatamente **100% offline** com todos os **2.865 parágrafos oficiais do Vaticano** já embutidos, além de voz nativa offline e IA Neural `Faber HD`.

---

## 3. Ficha Pronta para Copiar e Colar no Google Play Console

### Identificação Técnica
- **Autoria / Desenvolvedor (Google Play):** `Missão Católica Reavivamento`
- **ID do Pacote (`applicationId`):** `io.github.catecismo365`
- **Versão:** `1.0.0` (`versionCode: 1`)
- **SDK Mínimo / Alvo:** Android 8.0 (API 26) → **Android 15 (API 35)** *(em conformidade com a exigência atual da Google Play Store)*
- **Categoria:** `Livros e referências` (*Books & Reference*)
- **Idioma padrão:** `Português (Brasil)`
- **Política de Privacidade (URL pública obrigatória):**
  `https://catecismo365.github.io/privacidade.html`

### Nome do app (máx. 30 caracteres)
```text
Catecismo 365
```

### Breve descrição (máx. 80 caracteres — 76 caracteres)
```text
Leia o Catecismo da Igreja Católica em 1 ano: 365 dias, §§ 1–2865 e voz IA.
```

### Descrição completa
```text
Uma iniciativa de evangelização e formação católica da Missão Católica Reavivamento.

Acompanhe o plano completo de leitura do Catecismo da Igreja Católica em 1 ano (365 dias) com o texto oficial integral em português da Santa Sé (§§ 1–2865, Constituição Apostólica Fidei Depositum e Carta Apostólica Laetamur Magnopere) — 100% funcional offline desde a primeira abertura.

PRINCIPAIS RECURSOS
• Plano guiado de 365 dias: organizado nos 12 meses do ano e nos 4 Pilares do Catecismo (Profissão de Fé, Celebração do Mistério Cristão, Vida em Cristo e Oração Cristã).
• Fluxo diário sereno em 4 etapas: Oração inicial, leitura oficial do Catecismo, reflexão guiada com anotações pessoais e conclusão.
• Leitura em Voz Humanizada: inclui voz com IA Neural HD (Faber HD em Português Brasil, com cache offline após o 1º uso) e voz nativa offline do Android, lendo apenas o texto substantivo do Catecismo (sem notas bibliográficas de rodapé).
• Ofensiva Diária, Níveis e Medalhas: acompanhe sua constância diária com tolerância configurável (0, 1 ou 2 dias), faixa dos últimos 7 dias, 8 níveis catequéticos e 12 conquistas.
• Busca integral instantânea: pesquise por número do parágrafo (§ 1 a § 2865), dia do plano, tema ou qualquer palavra no texto oficial.
• Conforto editorial de leitura: 3 temas com contraste WCAG AAA (Capa Oficial Ouro, Velino Monástico e Vigília Noturna OLED), controle de fonte, espaçamento de linha e capitular iluminada.
• Conta Google opcional: vincule sua Conta Google via Android Credential Manager para associar progresso, favoritos e anotações ao seu perfil local.

PRIVACIDADE, AUTORIA E SEGURANÇA
• Desenvolvido pela Missão Católica Reavivamento (o texto oficial do Catecismo da Igreja Católica pertence à © Libreria Editrice Vaticana).
• Sem anúncios, sem rastreadores publicitários e sem venda de dados.
• Permissão mínima (apenas acesso HTTPS à internet para download opcional da voz neural, verificação da Conta Google e consulta ao Vatican.va).
• Texto oficial verificado por assinatura criptográfica SHA-256.
```

---

## 4. Respostas Exatas para os Formulários da Google Play Console

### A. Segurança dos Dados (*Data Safety*)
- **O app coleta ou compartilha algum tipo de dado de usuário necessário?**
  - Se mantiver o Login Google opcional: marque **Sim** → **Apenas coleta (NÃO compartilha com terceiros)** → selecione:
    - *Informações pessoais → Nome* e *Endereço de e-mail* (Finalidade: **Funcionalidade do app / Gerenciamento de conta**, Coleta **Opcional**, dados armazenados apenas localmente no dispositivo após validação OIDC RS256).
  - **Os dados são criptografados em trânsito?** **Sim** (`usesCleartextTraffic="false"` — 100% HTTPS).
  - **Você oferece uma maneira de os usuários solicitarem a exclusão dos dados?** **Sim** — o usuário pode sair da conta e apagar definitivamente todo o progresso local em *Ajustes → Reiniciar progresso de leitura* (também documentado em `https://catecismo365.github.io/privacidade.html`).

### B. Classificação Indicativa (*Content Rating — IARC*)
- **Categoria:** *Referência, notícias ou educacional*
- **Violência / Sexualidade / Linguagem imprópria / Drogas / Jogos de azar / Interação entre usuários / Compartilhamento de localização / Compras digitais:** **Não** para todas.
- Resultado esperado: **Livre (L / Everyone)**.

### C. Declarações Obrigatórias
- **Anúncios:** *Não, meu app não contém anúncios.*
- **ID de publicidade (Advertising ID):** *Não.*
- **Acesso a recursos restritos / Aplicativo governamental:** *Não.*
- **Público-alvo:** *13 anos ou mais* (ou *Todas as idades*, seguindo a política de Famílias caso deseje marcar crianças < 13).

---

## 5. Ativar o Login Nativo com Conta Google no App Android (1 minuto)

Para que o Bottom Sheet nativo do **Google Credential Manager** autentique no aplicativo Android (tanto no `.apk` local quanto no `.aab` da Play Store), cadastre a impressão digital **SHA-1** no mesmo projeto do Google Cloud Console onde você criou o Client ID Web (`1027811097352-p73f9tio9bb8f9mo2nl0u1d51k81m05h.apps.googleusercontent.com`):

1. Acesse [Google Cloud Console — Clientes OAuth](https://console.cloud.google.com/auth/clients).
2. Clique em **Criar cliente** → Tipo: **Android**.
3. Preencha:
   - **Nome:** `Catecismo 365 Android (Upload Key)`
   - **Nome do pacote:** `io.github.catecismo365`
   - **Impressão digital do certificado SHA-1 (chave local atual):**
     ```text
     0F:61:8D:C7:52:EC:C6:FB:27:48:10:C3:88:3E:C8:2D:E2:87:97:1A
     ```
4. Clique em **Criar** (você **não** precisa alterar o `config.js`, que continua usando o Client ID Web `1027811097352-p73f9tio9bb8f9mo2nl0u1d51k81m05h.apps.googleusercontent.com` como `serverClientId`).
5. **Após enviar o `.aab` ao Google Play Console:** vá em *Configuração → Integridade do app → Assinatura de apps do Google Play*, copie também o **SHA-1** e o **SHA-256** da *Chave de assinatura do app* gerada pelo Google Play:
   - Crie um 2º cliente OAuth Android (`io.github.catecismo365`) com o **SHA-1 do Google Play**.
   - Adicione o **SHA-256 do Google Play** na lista `sha256_cert_fingerprints` de `.well-known/assetlinks.json` no GitHub Pages.

---

## 6. Passo a Passo Resumido no Google Play Console

1. Acesse [Google Play Console](https://play.google.com/console/) e clique em **Criar app** (*Catecismo 365*, *App*, *Gratuito*).
2. Complete os itens do painel *Configurar seu app* usando a Seção 4 acima (Política de privacidade, Acesso ao app, Anúncios, Classificação indicativa, Público-alvo e Segurança dos dados).
3. Em **Detalhes do app na loja principal**, preencha os textos da Seção 3 e suba `play-store/icon-512x512.png`, `play-store/feature-graphic-1024x500.png` e pelo menos 2 capturas de tela do celular.
4. Em **Teste interno** (ou **Produção**) → **Criar nova versão**, faça upload de **`releases/catecismo-365-v1.0.0-playstore.aab`**.
5. Revise e clique em **Iniciar lançamento**.
