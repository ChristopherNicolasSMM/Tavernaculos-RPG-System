# 📹 Jitsi Meet self-hosted — Guia de configuração

Este diretório não contém código do Tavernaculos — é o guia para você subir **sua própria** instância do Jitsi Meet, que o `JitsiCall.tsx` do app vai usar em vez do servidor público `meet.jit.si`.

## Por que uma stack Docker separada?

O Jitsi Meet completo tem 4 componentes (web, Prosody/XMPP, Jicofo, JVB — o roteador de vídeo) e o **JVB precisa de uma porta UDP dedicada acessível publicamente** para rotear mídia entre 3+ participantes. Isso tem requisitos de rede diferentes do resto do app (que só precisa de HTTP/HTTPS por trás de um proxy comum), então faz mais sentido rodar como uma stack independente — no mesmo servidor ou em outro, o que for melhor pra sua infra.

Em vez de eu reescrever esses containers à mão aqui (a configuração envolve geração de senhas internas e vários diretórios de config que o próprio projeto gerencia), usamos o **repositório oficial** `jitsi/docker-jitsi-meet`, que já resolve isso de forma testada.

## Pré-requisitos

*   Um servidor (VM/VPS) com **IP público real** — não funciona bem atrás de NAT sem configuração extra de `JVB_ADVERTISE_IPS`.
*   Um subdomínio seu apontando (registro DNS tipo `A`) pra esse servidor — ex: `meet.suatavernaculos.com.br`.
*   Docker e Docker Compose instalados nesse servidor.
*   Portas liberadas no firewall (ver seção abaixo).

## Passo a passo

```bash
# 1. Clone o repositório oficial (numa pasta separada do Tavernaculos)
git clone --depth 1 https://github.com/jitsi/docker-jitsi-meet
cd docker-jitsi-meet

# 2. Copie o template de variáveis de ambiente
cp env.example .env

# 3. Gere as senhas internas (XMPP entre os componentes — não é a senha da sua sala)
./gen-passwords.sh

# 4. Crie os diretórios de configuração persistente
mkdir -p ~/.jitsi-meet-cfg/{web/letsencrypt,transcripts,prosody,jicofo,jvb}
```

Edite o `.env` gerado no passo 2 e ajuste pelo menos:

```bash
# Domínio público da sua instância — o mesmo que você vai colocar como
# VITE_JITSI_DOMAIN no .env do Tavernaculos
PUBLIC_URL=https://meet.suatavernaculos.com.br

# Certificado HTTPS automático via Let's Encrypt (recomendado)
ENABLE_LETSENCRYPT=1
LETSENCRYPT_DOMAIN=meet.suatavernaculos.com.br
LETSENCRYPT_EMAIL=seu-email@dominio.com

# IP público do servidor — essencial para o roteamento de mídia funcionar
# com 3 ou mais participantes na chamada
JVB_ADVERTISE_IPS=SEU.IP.PUBLICO.AQUI
```

```bash
# 5. Suba a stack
docker compose up -d
```

## Portas a liberar no firewall

| Porta       | Protocolo | Uso                                          |
|-------------|-----------|-----------------------------------------------|
| 80          | TCP       | Redirecionamento HTTP → HTTPS / Let's Encrypt |
| 443         | TCP       | Interface web / sinalização                   |
| 10000       | UDP       | Mídia (áudio/vídeo) roteada pelo JVB          |

> Sem a porta **10000/UDP** aberta e `JVB_ADVERTISE_IPS` correto, chamadas com **2 pessoas** costumam funcionar (o Jitsi usa conexão direta P2P nesse caso), mas com **3 ou mais** — o caso comum de uma mesa de RPG — a chamada falha ou trava, porque nesse cenário o tráfego passa a ser roteado pelo JVB.

## Conectando ao Tavernaculos

No `.env` do **projeto principal** (não deste), defina:

```bash
VITE_JITSI_DOMAIN=meet.suatavernaculos.com.br
```

Como essa variável é lida em **tempo de build** (ver seção 8 do `MANUAL_TECNICO.md`), rode `docker compose up --build` (ou `npm run build`) de novo depois de definir/alterar ela.

Se `VITE_JITSI_DOMAIN` não estiver definida, o app cai de volta automaticamente no servidor público `meet.jit.si` — então dá pra fazer essa migração com calma, sem quebrar o recurso de chamada enquanto você configura o seu servidor.

## Recursos de hardware (estimativa)

*   **RAM**: ~1 GB ocioso, 2–4 GB com chamadas ativas (escala com número de participantes simultâneos).
*   **CPU**: 2 vCPUs cobrem mesas pequenas (3–6 jogadores); para 10+ participantes simultâneos, considere 4+ vCPUs e ativar `START_VIDEO_MUTED=1` no `.env` do Jitsi para reduzir a carga inicial.

## Problemas comuns

*   **Funciona com 2 pessoas, quebra com 3+**: verifique a porta `10000/UDP` no firewall e se `JVB_ADVERTISE_IPS` está com o IP público correto.
*   **Erro de certificado HTTPS**: confirme que as portas 80 e 443 estão livres (sem outro serviço usando-as) e que `LETSENCRYPT_DOMAIN` bate exatamente com o registro DNS.
*   **Mudei o `.env` mas nada mudou**: a configuração dos containers não é regenerada automaticamente — remova os diretórios em `~/.jitsi-meet-cfg/` e rode `docker compose up -d` novamente.

## Referência oficial

Documentação completa: https://jitsi.github.io/handbook/docs/devops-guide/devops-guide-docker/
