---
title: Fournisseurs locaux et de code
---

# Fournisseurs locaux et de code

---

## Ollama {#ollama}

> Executez des LLM localement ou sur une infrastructure auto-hebergee avec Ollama. Prend en charge la vision, l'appel d'outils natif, les modeles de raisonnement et le routage cloud optionnel via Ollama Cloud.

### Prerequis

- [Ollama](https://ollama.com/) installe et en cours d'execution localement, **ou**
- Une instance Ollama distante avec acces reseau

### Configuration rapide

#### 1. Installer Ollama

```bash
# macOS
brew install ollama

# Linux
curl -fsSL https://ollama.com/install.sh | sh

# Start the server
ollama serve
```

#### 2. Telecharger un modele

```bash
ollama pull qwen3
```

#### 3. Configurer

```toml
[default]
provider = "ollama"
model = "qwen3"
```

Aucune cle API n'est requise pour l'utilisation locale.

#### 4. Verifier

```bash
prx doctor models
```

### Modeles disponibles

Tout modele disponible via Ollama peut etre utilise. Choix populaires :

| Modele | Parametres | Vision | Outils | Notes |
|--------|-----------|--------|--------|-------|
| `qwen3` | 8B | Non | Oui | Excellent modele de code multilingue |
| `qwen2.5-coder` | 7B | Non | Oui | Specialise pour le code |
| `llama3.1` | 8B/70B/405B | Non | Oui | Famille de modeles ouverts de Meta |
| `mistral-nemo` | 12B | Non | Oui | Raisonnement efficace |
| `deepseek-r1` | 7B/14B/32B | Non | Oui | Modele de raisonnement |
| `llava` | 7B/13B | Oui | Non | Vision + langage |
| `gemma2` | 9B/27B | Non | Oui | Modele ouvert de Google |
| `codellama` | 7B/13B/34B | Non | Non | Llama specialise code |

Executez `ollama list` pour voir vos modeles installes.

### Reference de la configuration

| Champ | Type | Defaut | Description |
|-------|------|--------|-------------|
| `api_key` | string | optionnel | Cle API pour les instances Ollama distantes/cloud |
| `api_url` | string | `http://localhost:11434` | URL de base du serveur Ollama |
| `model` | string | requis | Nom du modele (ex. `qwen3`, `llama3.1:70b`) |
| `reasoning` | bool | optionnel | Activer le mode `think` pour les modeles de raisonnement |

### Fonctionnalites

#### Zero configuration pour l'utilisation locale

Lors de l'execution locale d'Ollama, aucune cle API ni configuration speciale n'est necessaire. PRX se connecte automatiquement a `http://localhost:11434`.

#### Appel d'outils natif

PRX utilise le support natif d'appel d'outils `/api/chat` d'Ollama. Les definitions d'outils sont envoyees dans le corps de la requete et des `tool_calls` structures sont retournes par les modeles compatibles (qwen2.5, llama3.1, mistral-nemo, etc.).

PRX gere egalement les comportements particuliers des modeles :
- **Appels d'outils imbriques** : `{"name": "tool_call", "arguments": {"name": "shell", ...}}` sont automatiquement desimbriques
- **Noms prefixes** : `tool.shell` est normalise en `shell`
- **Mapping des resultats d'outils** : Les ID d'appels d'outils sont suivis et mappes aux champs `tool_name` dans les messages de resultats d'outils suivants

#### Prise en charge de la vision

Les modeles compatibles vision (ex. LLaVA) recoivent les images via le champ natif `images` d'Ollama. PRX extrait automatiquement les donnees d'image base64 des marqueurs `[IMAGE:...]` et les envoie comme entrees d'images separees.

#### Mode raisonnement

Pour les modeles de raisonnement (QwQ, DeepSeek-R1, etc.), activez le parametre `think` :

```toml
[providers.ollama]
reasoning = true
```

Cela envoie `"think": true` dans la requete, activant le processus de raisonnement interne du modele. Si le modele retourne uniquement un champ `thinking` avec un contenu vide, PRX fournit un message de repli gracieux.

#### Instances distantes et cloud

Pour se connecter a un serveur Ollama distant :

```toml
[providers.ollama]
api_url = "https://my-ollama-server.example.com:11434"
api_key = "${OLLAMA_API_KEY}"
```

L'authentification n'est envoyee que pour les endpoints non locaux (lorsque l'hote n'est pas `localhost`, `127.0.0.1` ou `::1`).

#### Routage cloud

Ajoutez `:cloud` a un nom de modele pour forcer le routage via une instance Ollama distante :

```bash
prx chat --model "qwen3:cloud"
```

Le routage cloud necessite :
- Une `api_url` non locale
- Une `api_key` configuree

#### Timeout etendu

Les requetes Ollama utilisent un timeout de 300 secondes (contre 120 secondes pour les fournisseurs cloud), tenant compte de l'inference potentiellement plus lente sur du materiel local.

### Depannage

#### "Is Ollama running?"

L'erreur la plus courante. Solutions :
- Demarrer le serveur : `ollama serve`
- Verifier si le port est accessible : `curl http://localhost:11434`
- Si vous utilisez un port personnalise, mettez a jour `api_url` dans votre configuration

#### Modele non trouve

Telechargez d'abord le modele :
```bash
ollama pull qwen3
```

#### Reponses vides

Certains modeles de raisonnement peuvent retourner uniquement du contenu `thinking` sans reponse finale. Cela signifie generalement que le modele s'est arrete prematurement. Essayez :
- Renvoyer la requete
- Utiliser un modele different
- Desactiver le mode raisonnement si le modele ne le prend pas bien en charge

#### Les appels d'outils ne fonctionnent pas

Tous les modeles Ollama ne prennent pas en charge l'appel d'outils. Modeles connus pour bien fonctionner :
- `qwen2.5` / `qwen3`
- `llama3.1`
- `mistral-nemo`
- `command-r`

#### Erreurs de routage cloud

- "requested cloud routing, but Ollama endpoint is local" : Definissez `api_url` vers un serveur distant
- "requested cloud routing, but no API key is configured" : Definissez `api_key` ou `OLLAMA_API_KEY`

---

## OpenAI Codex {#openai-codex}

> Accedez aux modeles Codex d'OpenAI via l'API ChatGPT Responses en utilisant le flux d'authentification OAuth2 de GitHub Copilot. Fournit l'acces aux modeles GPT-5.x Codex avec capacites de raisonnement et appel d'outils natif.

### Prerequis

- Un abonnement ChatGPT Plus, Team ou Enterprise
- Un token OAuth2 Codex CLI ou GitHub Copilot existant, **ou** la volonte d'executer le flux `prx auth login`

### Configuration rapide

#### 1. S'authentifier

```bash
prx auth login --provider openai-codex
```

Cela initie le flux de code d'appareil GitHub OAuth et stocke les tokens dans `~/.openprx/`.

#### 2. Configurer

```toml
[default]
provider = "openai-codex"
model = "gpt-5.3-codex"
```

#### 3. Verifier

```bash
prx doctor models
```

### Modeles disponibles

| Modele | Contexte | Vision | Outils | Notes |
|--------|----------|--------|--------|-------|
| `gpt-5.3-codex` | 128K | Oui | Oui | Dernier modele Codex, capacite maximale |
| `gpt-5.2-codex` | 128K | Oui | Oui | Generation precedente Codex |
| `gpt-5.1-codex` | 128K | Oui | Oui | Version stable Codex |
| `gpt-5.1-codex-mini` | 128K | Oui | Oui | Variante Codex plus petite et rapide |
| `gpt-5-codex` | 128K | Oui | Oui | Premiere generation Codex 5 |
| `o3` | 128K | Oui | Oui | Modele de raisonnement OpenAI |
| `o4-mini` | 128K | Oui | Oui | Modele de raisonnement compact |

### Reference de la configuration

| Champ | Type | Defaut | Description |
|-------|------|--------|-------------|
| `model` | string | `gpt-5.3-codex` | Modele Codex par defaut a utiliser |

Aucune cle API n'est necessaire dans la configuration. L'authentification est geree via le flux OAuth stocke dans `~/.openprx/`.

### Fonctionnalites

#### API Responses

Contrairement au fournisseur OpenAI standard qui utilise l'API Chat Completions, le fournisseur Codex utilise la plus recente API Responses (`/codex/responses`) avec :

- Streaming SSE avec evenements de texte delta en temps reel
- Elements de sortie `function_call` structures pour l'utilisation d'outils
- Controle de l'effort de raisonnement (`minimal` / `low` / `medium` / `high` / `xhigh`)
- Resumes de raisonnement dans les metadonnees de reponse

#### Effort de raisonnement automatique

PRX ajuste automatiquement l'effort de raisonnement en fonction du modele :

| Modele | `minimal` | `xhigh` |
|--------|-----------|---------|
| `gpt-5.2-codex` / `gpt-5.3-codex` | Limite a `low` | Autorise |
| `gpt-5.1` | Autorise | Limite a `high` |
| `gpt-5.1-codex-mini` | Limite a `medium` | Limite a `high` |

Remplacez avec la variable d'environnement `ZEROCLAW_CODEX_REASONING_EFFORT`.

#### Appel d'outils natif

Les definitions d'outils sont envoyees au format de l'API Responses avec `type: "function"`, `name`, `description` et `parameters`. Les noms d'outils contenant des points (ex. `email.execute`) sont automatiquement assainis en underscores (`email_execute`) avec un mapping inverse pour restaurer les noms originaux dans les resultats.

#### Gestion des tokens OAuth2

PRX gere le cycle de vie OAuth2 complet :

1. **Connexion** : `prx auth login --provider openai-codex` initie le flux de code d'appareil
2. **Stockage des tokens** : Les tokens sont stockes chiffres dans `~/.openprx/`
3. **Rafraichissement automatique** : Les tokens d'acces expires sont automatiquement rafraichis en utilisant le token de rafraichissement stocke
4. **Import Codex CLI** : Si vous avez une installation Codex CLI existante, PRX peut importer ses tokens automatiquement

#### Gestion du streaming

Le fournisseur gere les flux SSE avec :
- Timeout d'inactivite (45 secondes par defaut, configurable via `ZEROCLAW_CODEX_STREAM_IDLE_TIMEOUT_SECS`)
- Taille de reponse maximale (4 Mo)
- Gestion gracieuse des marqueurs `[DONE]` et des evenements de reponse terminaux
- Detection automatique du type de contenu (SSE vs JSON)

### Variables d'environnement

| Variable | Description |
|----------|-------------|
| `ZEROCLAW_CODEX_REASONING_EFFORT` | Remplacer l'effort de raisonnement (`minimal` / `low` / `medium` / `high` / `xhigh`) |
| `ZEROCLAW_CODEX_STREAM_IDLE_TIMEOUT_SECS` | Timeout d'inactivite du flux en secondes (defaut : 45, minimum : 5) |

### Depannage

#### "OpenAI Codex auth profile not found"

Executez `prx auth login --provider openai-codex` pour vous authentifier. Cela necessite un abonnement ChatGPT.

#### "OpenAI Codex account id not found"

Le token JWT ne contient pas d'ID de compte. Reauthentifiez-vous avec `prx auth login --provider openai-codex`.

#### Erreurs de timeout du flux

Si vous voyez `provider_response_timeout kind=stream_idle_timeout`, le modele met trop de temps a repondre. Options :
- Augmenter le timeout : `export ZEROCLAW_CODEX_STREAM_IDLE_TIMEOUT_SECS=120`
- Utiliser un modele plus rapide comme `gpt-5.1-codex-mini`

#### Erreur "payload_too_large"

La reponse a depasse 4 Mo. Cela indique generalement une reponse de modele inhabituellement volumineuse. Essayez de decouper votre requete en parties plus petites.

---

## GitHub Copilot {#github-copilot}

> Accedez aux modeles GitHub Copilot Chat via l'API Copilot avec authentification automatique par flux de code d'appareil OAuth et gestion des tokens.

### Prerequis

- Un compte GitHub avec un abonnement actif **Copilot Individual**, **Copilot Business** ou **Copilot Enterprise**
- Optionnellement, un token d'acces personnel GitHub (sinon, la connexion interactive par flux de code d'appareil est utilisee)

### Configuration rapide

#### 1. S'authentifier

A la premiere utilisation, PRX vous demandera de vous authentifier via le flux de code d'appareil de GitHub :

```
GitHub Copilot authentication is required.
Visit: https://github.com/login/device
Code: XXXX-XXXX
Waiting for authorization...
```

Alternativement, fournissez un token GitHub directement :

```bash
export GITHUB_TOKEN="ghp_..."
```

#### 2. Configurer

```toml
[default]
provider = "copilot"
model = "gpt-4o"
```

#### 3. Verifier

```bash
prx doctor models
```

### Modeles disponibles

GitHub Copilot fournit l'acces a un ensemble selectionne de modeles. Les modeles disponibles dependent de votre niveau d'abonnement Copilot :

| Modele | Contexte | Vision | Outils | Notes |
|--------|----------|--------|--------|-------|
| `gpt-4o` | 128K | Oui | Oui | Modele Copilot par defaut |
| `gpt-4o-mini` | 128K | Oui | Oui | Plus rapide, economique |
| `claude-sonnet-4` | 200K | Oui | Oui | Disponible sur Copilot Enterprise |
| `o3-mini` | 128K | Non | Oui | Modele de raisonnement |

La disponibilite des modeles peut varier selon votre abonnement GitHub Copilot et les offres de modeles actuelles de GitHub.

### Reference de la configuration

| Champ | Type | Defaut | Description |
|-------|------|--------|-------------|
| `api_key` | string | optionnel | Token d'acces personnel GitHub (`ghp_...` ou `gho_...`) |
| `model` | string | `gpt-4o` | Modele par defaut a utiliser |

### Fonctionnalites

#### Authentification sans configuration

Le fournisseur Copilot implemente le meme flux de code d'appareil OAuth utilise par l'extension Copilot de VS Code :

1. **Demande de code d'appareil** : PRX demande un code d'appareil a GitHub
2. **Autorisation utilisateur** : Vous visitez `github.com/login/device` et entrez le code
3. **Echange de token** : Le token OAuth GitHub est echange contre une cle API Copilot a duree de vie courte
4. **Mise en cache automatique** : Les tokens sont mis en cache dans `~/.openprx/copilot/` avec des permissions de fichier securisees (0600)
5. **Rafraichissement automatique** : Les cles API Copilot expirees sont automatiquement reechangees sans reauthentification

#### Stockage securise des tokens

Les tokens sont stockes avec une securite stricte :
- Repertoire : `~/.openprx/copilot/` avec permissions 0700
- Fichiers : `access-token` et `api-key.json` avec permissions 0600
- Sur les plateformes non-Unix, la creation de fichiers standard est utilisee

#### Endpoint API dynamique

La reponse de la cle API Copilot inclut un champ `endpoints.api` qui specifie l'endpoint API reel. PRX respecte cette valeur, avec un repli vers `https://api.githubcopilot.com` lorsqu'aucun endpoint n'est specifie.

#### Appel d'outils natif

Les outils sont envoyes au format compatible OpenAI via l'API Copilot Chat Completions (`/chat/completions`). Le fournisseur prend en charge `tool_choice: "auto"` pour la selection automatique des outils.

#### En-tetes d'editeur

Les requetes incluent les en-tetes d'identification d'editeur Copilot standard :
- `Editor-Version: vscode/1.85.1`
- `Editor-Plugin-Version: copilot/1.155.0`
- `User-Agent: GithubCopilot/1.155.0`

### Depannage

#### "Failed to get Copilot API key (401/403)"

Votre token OAuth GitHub est peut-etre expire ou votre abonnement Copilot est inactif :
- Assurez-vous que votre compte GitHub a un abonnement Copilot actif
- PRX efface automatiquement le token d'acces en cache lors d'un 401/403 et redemandera la connexion par flux de code d'appareil

#### "Timed out waiting for GitHub authorization"

Le flux de code d'appareil a un timeout de 15 minutes. S'il expire :
- Relancez votre commande PRX pour obtenir un nouveau code
- Assurez-vous de visiter la bonne URL et d'entrer le code exact affiche

#### "GitHub device authorization expired"

Le code d'appareil a expire. Relancez simplement votre commande pour demarrer un nouveau flux d'autorisation.

#### Modeles non disponibles

Les modeles disponibles dependent de votre niveau d'abonnement Copilot :
- **Copilot Individual** : GPT-4o, GPT-4o-mini
- **Copilot Business/Enterprise** : Peut inclure des modeles supplementaires comme Claude

Verifiez votre abonnement sur [github.com/settings/copilot](https://github.com/settings/copilot).

#### Limitation de debit

GitHub Copilot a ses propres limites de debit separees d'OpenAI. Si vous rencontrez une limitation de debit, envisagez d'utiliser `fallback_providers` dans votre configuration PRX pour basculer vers un autre fournisseur.

---

## Compatible personnalise {#custom-compatible}

> Connectez PRX a toute API LLM qui suit le format OpenAI Chat Completions. Fonctionne avec LiteLLM, vLLM, Groq, Mistral, xAI, Venice, Vercel AI, Cloudflare AI, HuggingFace Inference et tout autre service compatible OpenAI.

### Prerequis

- Une API LLM en cours d'execution qui implemente le format OpenAI Chat Completions (`/v1/chat/completions` ou `/chat/completions`)
- Une cle API (si requise par le service)

### Configuration rapide

#### 1. Identifier votre endpoint

Determinez l'URL de base et la methode d'authentification de votre API. Par exemple :

- Groq : `https://api.groq.com/openai/v1`
- Mistral : `https://api.mistral.ai/v1`
- xAI : `https://api.x.ai/v1`
- vLLM local : `http://localhost:8000/v1`
- Proxy LiteLLM : `http://localhost:4000`

#### 2. Configurer

```toml
[default]
provider = "compatible"
model = "your-model-name"

[providers.compatible]
api_key = "${YOUR_API_KEY}"
api_url = "https://api.your-provider.com/v1"
```

#### 3. Verifier

```bash
prx doctor models
```

### Fournisseurs compatibles integres

PRX inclut des alias preconfigures pour les services populaires compatibles OpenAI :

| Nom du fournisseur | Alias | URL de base | Style d'auth |
|-------------------|-------|-------------|--------------|
| Venice | `venice` | `https://api.venice.ai` | Bearer |
| Vercel AI | `vercel`, `vercel-ai` | `https://api.vercel.ai` | Bearer |
| Cloudflare AI | `cloudflare`, `cloudflare-ai` | `https://gateway.ai.cloudflare.com/v1` | Bearer |
| Groq | `groq` | `https://api.groq.com/openai/v1` | Bearer |
| Mistral | `mistral` | `https://api.mistral.ai/v1` | Bearer |
| xAI | `xai`, `grok` | `https://api.x.ai/v1` | Bearer |
| Qianfan | `qianfan`, `baidu` | `https://aip.baidubce.com` | Bearer |
| Synthetic | `synthetic` | `https://api.synthetic.com` | Bearer |
| OpenCode Zen | `opencode`, `opencode-zen` | `https://opencode.ai/zen/v1` | Bearer |
| LiteLLM | `litellm`, `lite-llm` | configurable | Bearer |
| vLLM | `vllm`, `v-llm` | configurable | Bearer |
| HuggingFace | `huggingface`, `hf` | configurable | Bearer |

### Reference de la configuration

| Champ | Type | Defaut | Description |
|-------|------|--------|-------------|
| `api_key` | string | optionnel | Cle d'authentification API |
| `api_url` | string | requis | URL de base de l'endpoint API |
| `model` | string | requis | Nom/ID du modele a utiliser |
| `auth_style` | string | `"bearer"` | Style d'en-tete d'authentification (voir ci-dessous) |

#### Styles d'authentification

| Style | Format d'en-tete | Utilisation |
|-------|-----------------|-------------|
| `bearer` | `Authorization: Bearer <key>` | La plupart des fournisseurs (defaut) |
| `x-api-key` | `x-api-key: <key>` | Certains fournisseurs chinois |
| `custom` | Nom d'en-tete personnalise | Cas speciaux |

### Fonctionnalites

#### Detection automatique d'endpoint

PRX ajoute automatiquement `/chat/completions` a votre URL de base. Vous n'avez pas besoin d'inclure le chemin de l'endpoint :

```toml
# Correct - PRX appends /chat/completions
api_url = "https://api.groq.com/openai/v1"

# Also correct - explicit path works too
api_url = "https://api.groq.com/openai/v1/chat/completions"
```

#### Repli sur l'API Responses

Pour les fournisseurs qui prennent en charge la plus recente API Responses d'OpenAI, PRX peut basculer vers `/v1/responses` lorsque `/v1/chat/completions` retourne un 404. Cela est active par defaut mais peut etre desactive pour les fournisseurs qui ne le prennent pas en charge (ex. GLM/Zhipu).

#### Appel d'outils natif

Les outils sont envoyes au format standard d'appel de fonctions d'OpenAI :

```json
{
  "type": "function",
  "function": {
    "name": "tool_name",
    "description": "Tool description",
    "parameters": { "type": "object", "properties": {...} }
  }
}
```

Le fournisseur prend en charge `tool_choice: "auto"` et deserialise correctement les reponses `tool_calls` structurees.

#### Prise en charge de la vision

Pour les modeles compatibles vision, les images integrees dans les messages sous forme de marqueurs `[IMAGE:data:image/png;base64,...]` sont automatiquement converties au format vision OpenAI avec des blocs de contenu `image_url`.

#### Prise en charge du streaming

Le fournisseur compatible prend en charge le streaming SSE pour la livraison de tokens en temps reel. Les evenements de flux sont analyses de maniere incrementale avec prise en charge de :
- Morceaux de texte `delta.content`
- `delta.tool_calls` pour la construction incrementale d'appels d'outils
- Detection du marqueur `[DONE]`
- Gestion gracieuse des timeouts

#### Fusion des messages systeme

Certains fournisseurs (ex. MiniMax) rejettent les messages `role: system`. PRX peut automatiquement fusionner le contenu du message systeme dans le premier message utilisateur. Cela est active par defaut pour les fournisseurs connus comme incompatibles.

#### Mode HTTP/1.1 force

Certains fournisseurs (notamment DashScope/Qwen) necessitent HTTP/1.1 au lieu de HTTP/2. PRX detecte automatiquement ces endpoints et force HTTP/1.1 pour la fiabilite de connexion.

#### Repli sur le contenu de raisonnement

Pour les modeles de raisonnement qui retournent leur sortie dans `reasoning_content` au lieu de `content`, PRX bascule automatiquement pour extraire le texte de raisonnement.

### Configuration avancee

#### Serveur LLM local (vLLM, llama.cpp, etc.)

```toml
[default]
provider = "compatible"
model = "meta-llama/Llama-3.1-8B-Instruct"

[providers.compatible]
api_url = "http://localhost:8000/v1"
# No api_key needed for local servers
```

#### Proxy LiteLLM

```toml
[default]
provider = "litellm"
model = "gpt-4o"

[providers.litellm]
api_key = "${LITELLM_API_KEY}"
api_url = "http://localhost:4000"
```

#### Fournisseurs personnalises multiples

Utilisez le routeur de modeles pour configurer plusieurs fournisseurs compatibles :

```toml
[default]
provider = "openrouter"
model = "anthropic/claude-sonnet-4"

[[model_routes]]
pattern = "groq/*"
provider = "compatible"
api_url = "https://api.groq.com/openai/v1"
api_key = "${GROQ_API_KEY}"

[[model_routes]]
pattern = "mistral/*"
provider = "compatible"
api_url = "https://api.mistral.ai/v1"
api_key = "${MISTRAL_API_KEY}"
```

### Depannage

#### Connexion refusee

Assurez-vous que l'endpoint API est accessible :
```bash
curl -v https://api.your-provider.com/v1/models
```

#### 401 Unauthorized

- Verifiez que votre cle API est correcte
- Verifiez que le style d'authentification correspond a votre fournisseur (Bearer vs x-api-key)
- Certains fournisseurs necessitent des en-tetes supplementaires ; utilisez un alias de fournisseur nomme si disponible

#### "role: system" rejete

Si votre fournisseur ne prend pas en charge les messages systeme, PRX devrait gerer cela automatiquement pour les fournisseurs connus. Pour les endpoints personnalises, c'est une limitation du fournisseur. Solution de contournement : incluez les instructions systeme dans le premier message utilisateur.

#### Le streaming ne fonctionne pas

Toutes les API compatibles OpenAI ne prennent pas en charge le streaming. Si le streaming echoue, PRX bascule automatiquement en mode non-streaming.

#### Modele non trouve

Verifiez le nom/ID exact du modele attendu par votre fournisseur. Differents fournisseurs utilisent differentes conventions de nommage :
- Groq : `llama-3.3-70b-versatile`
- Mistral : `mistral-large-latest`
- xAI : `grok-2`

Consultez la documentation de votre fournisseur pour les identifiants de modeles corrects.
