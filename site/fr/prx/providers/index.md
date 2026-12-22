---
title: Fournisseurs LLM
description: Apercu des 9+ fournisseurs LLM pris en charge par PRX, incluant la matrice de capacites, la configuration, les chaines de secours et le routage.
---
# Fournisseurs LLM

PRX se connecte aux grands modeles de langage via des **fournisseurs** -- des backends modulaires qui implementent le trait `Provider`. Chaque fournisseur gere l'authentification, le formatage des requetes, le streaming et la classification des erreurs pour une API LLM specifique.

PRX est livre avec 9 fournisseurs integres, un endpoint compatible OpenAI pour les services tiers, ainsi qu'une infrastructure de chaines de secours et de routage intelligent.

## Matrice de capacites

| Fournisseur | Modeles cles | Streaming | Vision | Outils | OAuth | Auto-heberge |
|-------------|-------------|-----------|--------|--------|-------|--------------|
| [Anthropic](#anthropic) | Claude Opus 4, Claude Sonnet 4 | Oui | Oui | Oui | Oui (Claude Code) | Non |
| [OpenAI](#openai) | GPT-4o, o1, o3 | Oui | Oui | Oui | Non | Non |
| [Google Gemini](#google-gemini) | Gemini 2.0 Flash, Gemini 1.5 Pro | Oui | Oui | Oui | Oui (Gemini CLI) | Non |
| [OpenAI Codex](/fr/prx/providers/local-and-coding#openai-codex) | Modeles Codex | Oui | Non | Oui | Oui | Non |
| [GitHub Copilot](/fr/prx/providers/local-and-coding#github-copilot) | Modeles Copilot Chat | Oui | Non | Oui | Oui (Device Flow) | Non |
| [Ollama](/fr/prx/providers/local-and-coding#ollama) | Llama 3, Mistral, Qwen, tout GGUF | Oui | Selon le modele | Oui | Non | Oui |
| [AWS Bedrock](#aws-bedrock) | Claude, Titan, Llama | Oui | Selon le modele | Selon le modele | AWS IAM | Non |
| [GLM](#glm) | GLM-4, Zhipu, Minimax, Moonshot, Qwen, Z.AI | Oui | Selon le modele | Selon le modele | Oui (Minimax/Qwen) | Non |
| [OpenRouter](#openrouter) | 200+ modeles de multiples fournisseurs | Oui | Selon le modele | Selon le modele | Non | Non |
| [Compatible personnalise](/fr/prx/providers/local-and-coding#custom-compatible) | Toute API compatible OpenAI | Oui | Selon l'endpoint | Selon l'endpoint | Non | Oui |

## Configuration rapide

Les fournisseurs sont configures dans `~/.config/prx/config.toml` (ou `~/.prx/config.toml`). Au minimum, definissez le fournisseur par defaut et fournissez une cle API :

```toml
# Select the default provider and model
default_provider = "anthropic"
default_model = "anthropic/claude-sonnet-4-6"
default_temperature = 0.7

# API key (can also be set via ANTHROPIC_API_KEY env var)
api_key = "sk-ant-..."
```

Pour les fournisseurs auto-heberges comme Ollama, specifiez l'endpoint :

```toml
default_provider = "ollama"
default_model = "llama3:70b"
api_url = "http://localhost:11434"
```

Chaque fournisseur resout sa cle API dans cet ordre :

1. Le champ `api_key` dans `config.toml`
2. La variable d'environnement specifique au fournisseur (ex. `ANTHROPIC_API_KEY`, `OPENAI_API_KEY`)
3. La variable d'environnement generique `API_KEY`

Consultez [Variables d'environnement](/fr/prx/config/#environment) pour la liste complete des variables prises en charge.

## Chaines de secours avec ReliableProvider

PRX encapsule les appels aux fournisseurs dans une couche `ReliableProvider` qui offre :

- **Reessai automatique** avec backoff exponentiel pour les erreurs transitoires (5xx, 429 limites de debit, timeouts reseau)
- **Chaines de secours** -- lorsque le fournisseur principal echoue, les requetes sont automatiquement redirigees vers le fournisseur suivant dans la chaine
- **Detection des erreurs non retriables** -- les erreurs client comme les cles API invalides (401/403) et les modeles inconnus (404) echouent immediatement sans gaspiller de reessais

Configurez la fiabilite dans la section `[reliability]` :

```toml
[reliability]
max_retries = 3
fallback_providers = ["openai", "gemini"]
```

Lorsque le fournisseur principal (ex. Anthropic) retourne une erreur transitoire, PRX reessaie jusqu'a `max_retries` fois avec backoff. Si tous les reessais sont epuises, il bascule vers le premier fournisseur de secours. La chaine de secours continue jusqu'a obtenir une reponse reussie ou jusqu'a epuisement de tous les fournisseurs.

### Classification des erreurs

Le ReliableProvider classifie les erreurs en deux categories :

- **Retriables** : HTTP 5xx, 429 (limite de debit), 408 (timeout), erreurs reseau
- **Non retriables** : HTTP 4xx (sauf 429/408), cles API invalides, modeles inconnus, reponses malformees

Les erreurs non retriables sautent les reessais et basculent immediatement vers le fournisseur suivant, evitant ainsi une latence inutile.

## Integration du routeur

Pour les configurations multi-modeles avancees, PRX prend en charge un routeur LLM heuristique qui selectionne le fournisseur et le modele optimaux par requete en fonction de :

- **Scoring de capacite** -- fait correspondre la complexite de la requete aux forces du modele
- **Classement Elo** -- suit les performances du modele dans le temps
- **Optimisation des couts** -- privilegie les modeles moins chers pour les requetes simples
- **Ponderation de la latence** -- prend en compte le temps de reponse
- **Routage semantique KNN** -- utilise les embeddings historiques des requetes pour un routage base sur la similarite
- **Escalade Automix** -- commence avec un modele economique et escalade vers un modele premium lorsque la confiance est faible

```toml
[router]
enabled = true
knn_enabled = true

[router.automix]
enabled = true
confidence_threshold = 0.7
premium_model_id = "anthropic/claude-sonnet-4-6"
```

Consultez la [Configuration du routeur](/fr/prx/router/) pour tous les details.

## Pages des fournisseurs

- [Anthropic (Claude)](#anthropic)
- [OpenAI](#openai)
- [Google Gemini](#google-gemini)
- [OpenAI Codex](/fr/prx/providers/local-and-coding#openai-codex)
- [GitHub Copilot](/fr/prx/providers/local-and-coding#github-copilot)
- [Ollama](/fr/prx/providers/local-and-coding#ollama)
- [AWS Bedrock](#aws-bedrock)
- [GLM (Zhipu / Minimax / Moonshot / Qwen / Z.AI)](#glm)
- [OpenRouter](#openrouter)
- [Endpoint compatible personnalise](/fr/prx/providers/local-and-coding#custom-compatible)

---

## Anthropic {#anthropic}

> Accedez aux modeles Claude (Opus, Sonnet, Haiku) via l'API Anthropic Messages avec appel d'outils natif, vision, mise en cache des prompts et rafraichissement automatique des tokens OAuth.

### Prerequis

- Une cle API Anthropic depuis [console.anthropic.com](https://console.anthropic.com/), **ou**
- Un token OAuth Claude Code (detecte automatiquement depuis `~/.claude/.credentials.json`)

### Configuration rapide

#### 1. Obtenir une cle API

1. Inscrivez-vous sur [console.anthropic.com](https://console.anthropic.com/)
2. Naviguez vers **API Keys** dans le tableau de bord
3. Cliquez sur **Create Key** et copiez la cle (commence par `sk-ant-`)

#### 2. Configurer

```toml
[default]
provider = "anthropic"
model = "claude-sonnet-4-20250514"

[providers.anthropic]
api_key = "${ANTHROPIC_API_KEY}"
```

Ou definissez la variable d'environnement :

```bash
export ANTHROPIC_API_KEY="sk-ant-..."
```

#### 3. Verifier

```bash
prx doctor models
```

### Modeles disponibles

| Modele | Contexte | Vision | Outils | Notes |
|--------|----------|--------|--------|-------|
| `claude-opus-4-20250514` | 200K | Oui | Oui | Le plus performant, ideal pour le raisonnement complexe |
| `claude-sonnet-4-20250514` | 200K | Oui | Oui | Meilleur equilibre vitesse/capacite |
| `claude-haiku-3-5-20241022` | 200K | Oui | Oui | Le plus rapide, le plus economique |
| `claude-sonnet-4-6` | 200K | Oui | Oui | Derniere version Sonnet |
| `claude-opus-4-6` | 200K | Oui | Oui | Derniere version Opus |

### Reference de la configuration

| Champ | Type | Defaut | Description |
|-------|------|--------|-------------|
| `api_key` | string | requis | Cle API Anthropic (`sk-ant-...`) ou token OAuth |
| `api_url` | string | `https://api.anthropic.com` | URL de base personnalisee (pour les proxys) |
| `model` | string | `claude-sonnet-4-20250514` | Modele par defaut a utiliser |

### Fonctionnalites

#### Appel d'outils natif

PRX envoie les definitions d'outils dans le format natif d'Anthropic avec `input_schema`, evitant la conversion avec perte du format OpenAI vers Anthropic. Les resultats d'outils sont correctement encapsules dans des blocs de contenu `tool_result`.

#### Vision (analyse d'images)

Les images integrees dans les messages sous forme de marqueurs `[IMAGE:data:image/png;base64,...]` sont automatiquement converties en blocs de contenu `image` natifs d'Anthropic avec les champs `media_type` et `source_type` appropries. Les images jusqu'a 20 Mo sont prises en charge (un avertissement est journalise pour les charges utiles depassant cette taille).

#### Mise en cache des prompts

PRX applique automatiquement la mise en cache ephemere des prompts d'Anthropic pour reduire les couts et la latence :

- Les **prompts systeme** de plus de ~1024 tokens (3 Ko) recoivent un bloc `cache_control`
- Les **conversations** avec plus de 4 messages non-systeme ont le dernier message mis en cache
- Les **definitions d'outils** ont le dernier outil marque avec `cache_control: ephemeral`

Aucune configuration n'est requise ; la mise en cache est appliquee de maniere transparente.

#### Rafraichissement automatique des tokens OAuth

Lors de l'utilisation des identifiants Claude Code, PRX automatiquement :

1. Detecte les tokens OAuth en cache depuis `~/.claude/.credentials.json`
2. Rafraichit proactivement les tokens 90 secondes avant expiration
3. Reessaie sur les reponses 401 avec un token rafraichi
4. Persiste les identifiants rafraichis sur le disque

Cela signifie que `prx` peut reutiliser une connexion Claude Code existante sans aucune configuration supplementaire.

#### Integration Claude Code

PRX reconnait les sources d'authentification Anthropic suivantes :

| Source | Detection |
|--------|-----------|
| Cle API directe | Prefixe `sk-ant-api-...`, envoyee via l'en-tete `x-api-key` |
| Token OAuth setup | Prefixe `sk-ant-oat01-...`, envoye via `Authorization: Bearer` avec l'en-tete `anthropic-beta` |
| Identifiant en cache Claude Code | `~/.claude/.credentials.json` avec `access_token` + `refresh_token` |
| Variable d'environnement | `ANTHROPIC_API_KEY` |

#### URL de base personnalisee

Pour router via un proxy ou un endpoint alternatif :

```toml
[providers.anthropic]
api_key = "${ANTHROPIC_API_KEY}"
api_url = "https://my-proxy.example.com"
```

### Alias du fournisseur

Les noms suivants resolvent tous vers le fournisseur Anthropic :

- `anthropic`
- `claude-code`
- `claude-cli`

### Depannage

#### "Anthropic credentials not set"

PRX n'a trouve aucune authentification. Assurez-vous que l'un des elements suivants est configure :

1. La variable d'environnement `ANTHROPIC_API_KEY`
2. `api_key` dans `config.toml` sous `[providers.anthropic]`
3. Un fichier `~/.claude/.credentials.json` valide provenant de Claude Code

#### 401 Unauthorized

- **Cle API** : Verifiez qu'elle commence par `sk-ant-api-` et qu'elle n'est pas expiree
- **Token OAuth** : Executez `prx auth login --provider anthropic` pour vous reauthentifier, ou redemarrez Claude Code pour rafraichir le token
- **Probleme de proxy** : Si vous utilisez une `api_url` personnalisee, confirmez que le proxy transmet correctement l'en-tete `x-api-key` ou `Authorization`

#### Charge d'image trop volumineuse

Anthropic recommande des images de moins de 20 Mo en forme encodee base64. Redimensionnez ou compressez les images volumineuses avant envoi.

#### La mise en cache des prompts ne fonctionne pas

La mise en cache est automatique mais necessite :
- Un prompt systeme > 3 Ko pour declencher la mise en cache au niveau systeme
- Plus de 4 messages non-systeme pour declencher la mise en cache de conversation
- La version d'API `2023-06-01` (definie automatiquement par PRX)

---

## OpenAI {#openai}

> Accedez aux modeles GPT via l'API OpenAI Chat Completions avec appel de fonctions natif, vision et prise en charge des modeles de raisonnement.

### Prerequis

- Une cle API OpenAI depuis [platform.openai.com](https://platform.openai.com/)

### Configuration rapide

#### 1. Obtenir une cle API

1. Inscrivez-vous sur [platform.openai.com](https://platform.openai.com/)
2. Naviguez vers **API Keys** dans la barre laterale gauche
3. Cliquez sur **Create new secret key** et copiez-la (commence par `sk-`)

#### 2. Configurer

```toml
[default]
provider = "openai"
model = "gpt-4o"

[providers.openai]
api_key = "${OPENAI_API_KEY}"
```

Ou definissez la variable d'environnement :

```bash
export OPENAI_API_KEY="sk-..."
```

#### 3. Verifier

```bash
prx doctor models
```

### Modeles disponibles

| Modele | Contexte | Vision | Outils | Notes |
|--------|----------|--------|--------|-------|
| `gpt-4o` | 128K | Oui | Oui | Meilleur modele generaliste |
| `gpt-4o-mini` | 128K | Oui | Oui | Plus petit, plus rapide, moins cher |
| `gpt-4-turbo` | 128K | Oui | Oui | Generation precedente phare |
| `o3` | 128K | Oui | Oui | Modele de raisonnement |
| `o4-mini` | 128K | Oui | Oui | Modele de raisonnement compact |
| `gpt-4` | 8K | Non | Oui | GPT-4 original |

### Reference de la configuration

| Champ | Type | Defaut | Description |
|-------|------|--------|-------------|
| `api_key` | string | requis | Cle API OpenAI (`sk-...`) |
| `api_url` | string | `https://api.openai.com/v1` | URL de base personnalisee |
| `model` | string | `gpt-4o` | Modele par defaut a utiliser |

### Fonctionnalites

#### Appel de fonctions natif

PRX envoie les outils dans le format natif `function` d'OpenAI. Les definitions d'outils incluent `name`, `description` et `parameters` (JSON Schema). Le fournisseur prend en charge `tool_choice: "auto"` pour la selection automatique des outils.

#### Vision

Les modeles compatibles vision (GPT-4o, GPT-4o-mini) peuvent analyser les images incluses dans la conversation. Les images sont envoyees en ligne via le format de message standard.

#### Prise en charge des modeles de raisonnement

Pour les modeles de raisonnement (o1, o3, o4-mini), PRX gere automatiquement le repli vers `reasoning_content`. Lorsque le modele retourne sa sortie dans `reasoning_content` au lieu de `content`, PRX extrait le texte de raisonnement de maniere transparente.

#### Conversations multi-tours

L'historique complet de la conversation est preserve et envoye a l'API, incluant les prompts systeme, les messages utilisateur, les reponses de l'assistant et les paires appel/resultat d'outils dans le format structure natif d'OpenAI.

#### URL de base personnalisee

Pour utiliser un proxy, Azure OpenAI ou tout endpoint compatible OpenAI :

```toml
[providers.openai]
api_key = "${OPENAI_API_KEY}"
api_url = "https://my-proxy.example.com/v1"
```

#### Prechauffage de connexion

Au demarrage, PRX envoie une requete legere `GET /models` pour etablir le pooling de connexions TLS et HTTP/2, reduisant la latence de la premiere requete reelle.

### Depannage

#### "OpenAI API key not set"

Definissez la variable d'environnement `OPENAI_API_KEY` ou ajoutez `api_key` a `[providers.openai]` dans votre `config.toml`.

#### 429 Rate Limit

OpenAI impose des limites de tokens et de requetes par minute. Solutions :
- Attendre et reessayer (PRX gere cela automatiquement avec le wrapper de fournisseur fiable)
- Mettre a niveau votre abonnement OpenAI pour des limites plus elevees
- Utiliser `fallback_providers` pour basculer vers un autre fournisseur lors de la limitation de debit

#### Reponse vide des modeles de raisonnement

Si vous utilisez o1/o3/o4-mini et obtenez des reponses vides, c'est un comportement attendu lorsque la sortie du modele est entierement dans `reasoning_content`. PRX bascule automatiquement vers `reasoning_content` lorsque `content` est vide.

---

## Google Gemini {#google-gemini}

> Accedez aux modeles Gemini via l'API Google Generative Language avec prise en charge des cles API, des tokens OAuth Gemini CLI et des fenetres de contexte longues jusqu'a 2M de tokens.

### Prerequis

- Une cle API Google AI Studio depuis [aistudio.google.com](https://aistudio.google.com/app/apikey), **ou**
- Gemini CLI installe et authentifie (commande `gemini`), **ou**
- Une variable d'environnement `GEMINI_API_KEY` ou `GOOGLE_API_KEY`

### Configuration rapide

#### 1. Obtenir une cle API

**Option A : Cle API (recommandee pour la plupart des utilisateurs)**

1. Visitez [aistudio.google.com/app/apikey](https://aistudio.google.com/app/apikey)
2. Cliquez sur **Create API key**
3. Copiez la cle

**Option B : Gemini CLI (zero configuration pour les utilisateurs existants)**

Si vous utilisez deja le Gemini CLI, PRX detecte automatiquement votre token OAuth depuis `~/.gemini/oauth_creds.json`. Aucune configuration supplementaire necessaire.

#### 2. Configurer

```toml
[default]
provider = "gemini"
model = "gemini-2.5-flash"

[providers.gemini]
api_key = "${GEMINI_API_KEY}"
```

Ou definissez la variable d'environnement :

```bash
export GEMINI_API_KEY="AIza..."
```

#### 3. Verifier

```bash
prx doctor models
```

### Modeles disponibles

| Modele | Contexte | Vision | Outils | Notes |
|--------|----------|--------|--------|-------|
| `gemini-2.5-pro` | 1M | Oui | Oui | Modele Gemini le plus performant |
| `gemini-2.5-flash` | 1M | Oui | Oui | Rapide et economique |
| `gemini-2.0-flash` | 1M | Oui | Oui | Generation precedente flash |
| `gemini-1.5-pro` | 2M | Oui | Oui | Fenetre de contexte la plus longue |
| `gemini-1.5-flash` | 1M | Oui | Oui | Generation precedente |

### Reference de la configuration

| Champ | Type | Defaut | Description |
|-------|------|--------|-------------|
| `api_key` | string | optionnel | Cle API Google AI (`AIza...`) |
| `model` | string | `gemini-2.5-flash` | Modele par defaut a utiliser |

### Fonctionnalites

#### Methodes d'authentification multiples

PRX resout les identifiants Gemini dans cet ordre de priorite :

| Priorite | Source | Fonctionnement |
|----------|--------|----------------|
| 1 | Cle API explicite dans la config | Envoyee comme parametre de requete `?key=` a l'API publique |
| 2 | Variable d'env `GEMINI_API_KEY` | Idem ci-dessus |
| 3 | Variable d'env `GOOGLE_API_KEY` | Idem ci-dessus |
| 4 | Token OAuth Gemini CLI | Envoye via `Authorization: Bearer` a l'API interne Code Assist |

#### Integration OAuth Gemini CLI

Si vous vous etes authentifie avec le Gemini CLI (commande `gemini`), PRX automatiquement :

1. Lit `~/.gemini/oauth_creds.json`
2. Verifie l'expiration du token (ignore les tokens expires avec un avertissement)
3. Route les requetes vers l'API interne Code Assist de Google (`cloudcode-pa.googleapis.com`) en utilisant le format d'enveloppe approprie

Cela signifie que les utilisateurs existants du Gemini CLI peuvent utiliser PRX sans aucune configuration supplementaire.

#### Fenetres de contexte longues

Les modeles Gemini prennent en charge des fenetres de contexte extremement longues (jusqu'a 2M de tokens pour Gemini 1.5 Pro). PRX definit `maxOutputTokens` a 8192 par defaut. L'historique complet de la conversation est envoye comme `contents` avec le mapping de roles approprie (`user`/`model`).

#### Instructions systeme

Les prompts systeme sont envoyes en utilisant le champ natif `systemInstruction` de Gemini (et non comme un message ordinaire), assurant un traitement correct par le modele.

#### Formatage automatique des noms de modeles

PRX ajoute automatiquement `models/` devant les noms de modeles quand necessaire. `gemini-2.5-flash` et `models/gemini-2.5-flash` fonctionnent tous les deux correctement.

### Alias du fournisseur

Les noms suivants resolvent tous vers le fournisseur Gemini :

- `gemini`
- `google`
- `google-gemini`

### Depannage

#### "Gemini API key not found"

PRX n'a trouve aucune authentification. Options :

1. Definir la variable d'environnement `GEMINI_API_KEY`
2. Lancer le CLI `gemini` pour s'authentifier (les tokens seront reutilises automatiquement)
3. Obtenir une cle API depuis [aistudio.google.com/app/apikey](https://aistudio.google.com/app/apikey)
4. Executer `prx onboard` pour configurer de maniere interactive

#### "400 Bad Request: API key not valid" avec Gemini CLI

Cela se produit lorsque les tokens OAuth du Gemini CLI sont envoyes a l'endpoint de l'API publique. PRX gere cela en routant automatiquement les tokens OAuth vers l'endpoint interne `cloudcode-pa.googleapis.com`. Si vous voyez cette erreur, assurez-vous d'utiliser la derniere version de PRX.

#### "Gemini CLI OAuth token expired"

Relancez le CLI `gemini` pour rafraichir votre token. PRX ne rafraichit pas automatiquement les tokens du Gemini CLI (contrairement aux tokens OAuth Anthropic).

#### 403 Forbidden

Votre cle API n'a peut-etre pas l'API Generative Language activee. Allez dans la [Google Cloud Console](https://console.cloud.google.com/) et activez l'**API Generative Language** pour votre projet.

---

## AWS Bedrock {#aws-bedrock}

> Accedez aux modeles de fondation (Claude, Titan, Llama, Mistral et plus) via l'API Converse d'AWS Bedrock avec authentification SigV4, appel d'outils natif et mise en cache des prompts.

### Prerequis

- Un compte AWS avec l'acces aux modeles Bedrock active
- Des identifiants AWS (Access Key ID + Secret Access Key) avec les permissions `bedrock:InvokeModel`

### Configuration rapide

#### 1. Activer l'acces aux modeles

1. Ouvrez la [Console AWS Bedrock](https://console.aws.amazon.com/bedrock/)
2. Naviguez vers **Model access** dans la barre laterale gauche
3. Demandez l'acces aux modeles que vous souhaitez utiliser (ex. Anthropic Claude, Meta Llama)

#### 2. Configurer les identifiants AWS

```bash
export AWS_ACCESS_KEY_ID="AKIA..."
export AWS_SECRET_ACCESS_KEY="..."
export AWS_REGION="us-east-1"  # optional, defaults to us-east-1
```

#### 3. Configurer PRX

```toml
[default]
provider = "bedrock"
model = "anthropic.claude-sonnet-4-20250514-v1:0"
```

#### 4. Verifier

```bash
prx doctor models
```

### Modeles disponibles

Les ID de modeles suivent le format Bedrock `<fournisseur>.<modele>-<version>` :

| ID du modele | Fournisseur | Contexte | Vision | Outils | Notes |
|-------------|-------------|----------|--------|--------|-------|
| `anthropic.claude-sonnet-4-20250514-v1:0` | Anthropic | 200K | Oui | Oui | Claude Sonnet 4 |
| `anthropic.claude-sonnet-4-6-v1:0` | Anthropic | 200K | Oui | Oui | Dernier Claude Sonnet |
| `anthropic.claude-opus-4-6-v1:0` | Anthropic | 200K | Oui | Oui | Claude Opus |
| `anthropic.claude-3-5-haiku-20241022-v1:0` | Anthropic | 200K | Oui | Oui | Modele Claude rapide |
| `meta.llama3-1-70b-instruct-v1:0` | Meta | 128K | Non | Oui | Llama 3.1 70B |
| `mistral.mistral-large-2407-v1:0` | Mistral | 128K | Non | Oui | Mistral Large |
| `amazon.titan-text-premier-v1:0` | Amazon | 32K | Non | Non | Amazon Titan |

Consultez la [documentation AWS Bedrock](https://docs.aws.amazon.com/bedrock/latest/userguide/models-supported.html) pour la liste complete des modeles disponibles dans votre region.

### Reference de la configuration

| Champ | Type | Defaut | Description |
|-------|------|--------|-------------|
| `model` | string | requis | ID du modele Bedrock (ex. `anthropic.claude-sonnet-4-6`) |

L'authentification est entierement geree via les variables d'environnement AWS :

| Variable d'environnement | Requis | Description |
|--------------------------|--------|-------------|
| `AWS_ACCESS_KEY_ID` | Oui | ID de la cle d'acces AWS |
| `AWS_SECRET_ACCESS_KEY` | Oui | Cle d'acces secrete AWS |
| `AWS_SESSION_TOKEN` | Non | Token de session temporaire (pour les roles assumes) |
| `AWS_REGION` | Non | Region AWS (defaut : `us-east-1`) |
| `AWS_DEFAULT_REGION` | Non | Region de repli si `AWS_REGION` n'est pas defini |

### Fonctionnalites

#### Signature SigV4 sans dependance

PRX implemente la signature de requetes AWS SigV4 en utilisant uniquement les crates `hmac` et `sha2`, sans aucune dependance au SDK AWS. Cela garde le binaire compact et evite les conflits de versions du SDK. La signature inclut :

- Chaine de derivation de cles HMAC-SHA256
- Construction de requete canonique avec en-tetes tries
- Prise en charge de `x-amz-security-token` pour les identifiants temporaires

#### API Converse

PRX utilise l'API Converse de Bedrock (et non l'ancienne API InvokeModel), qui fournit :
- Un format de message unifie pour tous les fournisseurs de modeles
- Appel d'outils structure avec les blocs `toolUse` et `toolResult`
- Prise en charge des prompts systeme
- Format de reponse coherent

#### Appel d'outils natif

Les outils sont envoyes au format natif `toolConfig` de Bedrock avec des definitions `toolSpec` incluant `name`, `description` et `inputSchema`. Les resultats d'outils sont encapsules dans des blocs de contenu `toolResult` au sein des messages `user`.

#### Mise en cache des prompts

PRX applique les heuristiques de mise en cache des prompts de Bedrock (utilisant les memes seuils que le fournisseur Anthropic) :
- Les prompts systeme > 3 Ko recoivent un bloc `cachePoint`
- Les conversations avec > 4 messages non-systeme ont le dernier message annote avec un `cachePoint`

#### Encodage d'URL pour les ID de modeles

Les ID de modeles Bedrock contenant des deux-points (ex. `v1:0`) necessitent un traitement special. PRX :
- Envoie les deux-points bruts dans l'URL HTTP (comme reqwest le fait)
- Encode les deux-points en `%3A` dans l'URI canonique pour la signature SigV4
- Cette double approche assure que le routage HTTP et la verification de signature reussissent

### Alias du fournisseur

Les noms suivants resolvent vers le fournisseur Bedrock :

- `bedrock`
- `aws-bedrock`

### Depannage

#### "AWS Bedrock credentials not set"

Assurez-vous que `AWS_ACCESS_KEY_ID` et `AWS_SECRET_ACCESS_KEY` sont definis comme variables d'environnement. PRX ne lit pas `~/.aws/credentials` ni `~/.aws/config`.

#### 403 AccessDeniedException

Causes courantes :
- L'utilisateur/role IAM n'a pas la permission `bedrock:InvokeModel`
- Vous n'avez pas demande l'acces au modele dans la console Bedrock
- Le modele n'est pas disponible dans votre region configuree

#### SignatureDoesNotMatch

Cela indique generalement un decalage d'horloge. Assurez-vous que l'horloge systeme est synchronisee :
```bash
# Linux
sudo ntpdate pool.ntp.org
# macOS
sudo sntp -sS pool.ntp.org
```

#### Modele non disponible dans la region

Tous les modeles ne sont pas disponibles dans toutes les regions. Consultez la [matrice de disponibilite des modeles Bedrock](https://docs.aws.amazon.com/bedrock/latest/userguide/models-regions.html) et ajustez `AWS_REGION` en consequence.

#### Utilisation d'identifiants temporaires (STS)

Si vous utilisez AWS STS (roles assumes, SSO), definissez les trois variables :
```bash
export AWS_ACCESS_KEY_ID="ASIA..."
export AWS_SECRET_ACCESS_KEY="..."
export AWS_SESSION_TOKEN="..."
```

Le token de session est automatiquement inclus dans la signature SigV4 sous forme d'en-tete `x-amz-security-token`.

---

## GLM (Zhipu AI) {#glm}

> Accedez aux modeles Zhipu GLM et a une famille de fournisseurs d'IA chinois via une configuration unifiee. Inclut des alias pour Minimax, Moonshot (Kimi), Qwen (DashScope) et Z.AI.

### Prerequis

- Une cle API Zhipu AI depuis [open.bigmodel.cn](https://open.bigmodel.cn/) (pour les modeles GLM), **ou**
- Des cles API pour le fournisseur specifique que vous souhaitez utiliser (Minimax, Moonshot, Qwen, etc.)

### Configuration rapide

#### 1. Obtenir une cle API

1. Inscrivez-vous sur [open.bigmodel.cn](https://open.bigmodel.cn/)
2. Naviguez vers la section API Keys
3. Creez une nouvelle cle (format : `id.secret`)

#### 2. Configurer

```toml
[default]
provider = "glm"
model = "glm-4-plus"

[providers.glm]
api_key = "${GLM_API_KEY}"
```

Ou definissez la variable d'environnement :

```bash
export GLM_API_KEY="abc123.secretXYZ"
```

#### 3. Verifier

```bash
prx doctor models
```

### Modeles disponibles

#### Modeles GLM

| Modele | Contexte | Vision | Outils | Notes |
|--------|----------|--------|--------|-------|
| `glm-4-plus` | 128K | Oui | Oui | Modele GLM le plus performant |
| `glm-4` | 128K | Oui | Oui | GLM-4 standard |
| `glm-4-flash` | 128K | Oui | Oui | Rapide et economique |
| `glm-4v` | 128K | Oui | Oui | Optimise pour la vision |

#### Fournisseurs en alias

PRX prend egalement en charge ces fournisseurs en tant qu'alias routant via l'interface compatible OpenAI :

| Fournisseur | Noms d'alias | URL de base | Modeles cles |
|-------------|-------------|-------------|--------------|
| **Minimax** | `minimax`, `minimax-intl`, `minimax-cn` | `api.minimax.io/v1` (intl), `api.minimaxi.com/v1` (CN) | `MiniMax-Text-01`, `abab6.5s` |
| **Moonshot** | `moonshot`, `kimi`, `moonshot-intl`, `kimi-cn` | `api.moonshot.ai/v1` (intl), `api.moonshot.cn/v1` (CN) | `moonshot-v1-128k`, `moonshot-v1-32k` |
| **Qwen** | `qwen`, `dashscope`, `qwen-intl`, `qwen-us` | `dashscope.aliyuncs.com` (CN), `dashscope-intl.aliyuncs.com` (intl) | `qwen-max`, `qwen-plus`, `qwen-turbo` |
| **Z.AI** | `zai`, `z.ai`, `zai-cn` | `api.z.ai/api/coding/paas/v4` (global), `open.bigmodel.cn/api/coding/paas/v4` (CN) | Modeles de code Z.AI |

### Reference de la configuration

#### GLM (fournisseur natif)

| Champ | Type | Defaut | Description |
|-------|------|--------|-------------|
| `api_key` | string | requis | Cle API GLM au format `id.secret` |
| `model` | string | requis | Nom du modele GLM |

#### Fournisseurs en alias (compatibles OpenAI)

| Champ | Type | Defaut | Description |
|-------|------|--------|-------------|
| `api_key` | string | requis | Cle API specifique au fournisseur |
| `api_url` | string | auto-detecte | Remplacer l'URL de base par defaut |
| `model` | string | requis | Nom du modele |

### Fonctionnalites

#### Authentification JWT

GLM utilise une authentification basee sur JWT plutot que de simples cles API. PRX automatiquement :

1. Separe la cle API en composants `id` et `secret`
2. Genere un token JWT avec :
   - En-tete : `{"alg":"HS256","typ":"JWT","sign_type":"SIGN"}`
   - Payload : `{"api_key":"<id>","exp":<expiry_ms>,"timestamp":<now_ms>}`
   - Signature : HMAC-SHA256 avec la cle secrete
3. Met en cache le JWT pendant 3 minutes (le token expire a 3,5 minutes)
4. L'envoie en tant que `Authorization: Bearer <jwt>`

#### Endpoints regionaux

La plupart des fournisseurs en alias offrent des endpoints internationaux et pour la Chine continentale :

```toml
# International (default for most)
provider = "moonshot-intl"

# China mainland
provider = "moonshot-cn"

# Explicit regional variants
provider = "qwen-us"      # US region
provider = "qwen-intl"    # International
provider = "qwen-cn"      # China mainland
```

#### Prise en charge OAuth Minimax

Minimax prend en charge l'authentification par token OAuth :

```bash
export MINIMAX_OAUTH_TOKEN="..."
export MINIMAX_OAUTH_REFRESH_TOKEN="..."
```

Definissez `provider = "minimax-oauth"` ou `provider = "minimax-oauth-cn"` pour utiliser OAuth au lieu de l'authentification par cle API.

#### Modes OAuth et code Qwen

Qwen offre des modes d'acces supplementaires :

- **Qwen OAuth** : `provider = "qwen-oauth"` ou `provider = "qwen-code"` pour l'acces base sur OAuth
- **Qwen Coding** : `provider = "qwen-coding"` ou `provider = "dashscope-coding"` pour l'endpoint API specialise code

### Reference des alias de fournisseurs

| Alias | Resout vers | Endpoint |
|-------|-------------|----------|
| `glm`, `zhipu`, `glm-global`, `zhipu-global` | GLM (global) | `api.z.ai/api/paas/v4` |
| `glm-cn`, `zhipu-cn`, `bigmodel` | GLM (CN) | `open.bigmodel.cn/api/paas/v4` |
| `minimax`, `minimax-intl`, `minimax-global` | MiniMax (intl) | `api.minimax.io/v1` |
| `minimax-cn`, `minimaxi` | MiniMax (CN) | `api.minimaxi.com/v1` |
| `moonshot`, `kimi`, `moonshot-cn`, `kimi-cn` | Moonshot (CN) | `api.moonshot.cn/v1` |
| `moonshot-intl`, `kimi-intl`, `kimi-global` | Moonshot (intl) | `api.moonshot.ai/v1` |
| `qwen`, `dashscope`, `qwen-cn` | Qwen (CN) | `dashscope.aliyuncs.com` |
| `qwen-intl`, `dashscope-intl` | Qwen (intl) | `dashscope-intl.aliyuncs.com` |
| `qwen-us`, `dashscope-us` | Qwen (US) | `dashscope-us.aliyuncs.com` |
| `zai`, `z.ai` | Z.AI (global) | `api.z.ai/api/coding/paas/v4` |
| `zai-cn`, `z.ai-cn` | Z.AI (CN) | `open.bigmodel.cn/api/coding/paas/v4` |

### Depannage

#### "GLM API key not set or invalid format"

La cle API GLM doit etre au format `id.secret` (contient exactement un point). Verifiez le format de votre cle :
```
abc123.secretXYZ  # correct
abc123secretXYZ   # incorrect - point manquant
```

#### Echec de generation JWT

Assurez-vous que l'horloge systeme est precise. Les tokens JWT incluent un horodatage et expirent apres 3,5 minutes.

#### MiniMax "role: system" rejete

MiniMax n'accepte pas les messages `role: system`. PRX fusionne automatiquement le contenu du message systeme dans le premier message utilisateur lors de l'utilisation des fournisseurs MiniMax.

#### Timeout Qwen/DashScope

L'API DashScope de Qwen necessite HTTP/1.1 (et non HTTP/2). PRX force automatiquement HTTP/1.1 pour les endpoints DashScope. Si vous rencontrez des timeouts, assurez-vous que votre reseau autorise les connexions HTTP/1.1.

#### Erreurs d'endpoints regionaux

Si vous obtenez des erreurs de connexion, essayez de basculer entre les endpoints regionaux :
- Utilisateurs en Chine : Utilisez les variantes `*-cn`
- Utilisateurs internationaux : Utilisez les variantes `*-intl` ou de base
- Utilisateurs aux US : Essayez `qwen-us` pour Qwen

---

## OpenRouter {#openrouter}

> Accedez a plus de 200 modeles de multiples fournisseurs (OpenAI, Anthropic, Google, Meta, Mistral et plus) via une seule cle API et une interface unifiee.

### Prerequis

- Une cle API OpenRouter depuis [openrouter.ai](https://openrouter.ai/)

### Configuration rapide

#### 1. Obtenir une cle API

1. Inscrivez-vous sur [openrouter.ai](https://openrouter.ai/)
2. Allez dans **Keys** dans votre tableau de bord
3. Cliquez sur **Create Key** et copiez-la (commence par `sk-or-`)

#### 2. Configurer

```toml
[default]
provider = "openrouter"
model = "anthropic/claude-sonnet-4"

[providers.openrouter]
api_key = "${OPENROUTER_API_KEY}"
```

Ou definissez la variable d'environnement :

```bash
export OPENROUTER_API_KEY="sk-or-..."
```

#### 3. Verifier

```bash
prx doctor models
```

### Modeles disponibles

OpenRouter fournit l'acces a des centaines de modeles. Quelques options populaires :

| Modele | Fournisseur | Contexte | Vision | Outils | Notes |
|--------|-------------|----------|--------|--------|-------|
| `anthropic/claude-sonnet-4` | Anthropic | 200K | Oui | Oui | Claude Sonnet 4 |
| `anthropic/claude-opus-4` | Anthropic | 200K | Oui | Oui | Claude Opus 4 |
| `openai/gpt-4o` | OpenAI | 128K | Oui | Oui | GPT-4o |
| `openai/o3` | OpenAI | 128K | Oui | Oui | Modele de raisonnement |
| `google/gemini-2.5-pro` | Google | 1M | Oui | Oui | Gemini Pro |
| `google/gemini-2.5-flash` | Google | 1M | Oui | Oui | Gemini Flash |
| `meta-llama/llama-3.1-405b-instruct` | Meta | 128K | Non | Oui | Plus grand modele ouvert |
| `deepseek/deepseek-chat` | DeepSeek | 128K | Non | Oui | DeepSeek V3 |
| `mistralai/mistral-large` | Mistral | 128K | Non | Oui | Mistral Large |
| `x-ai/grok-2` | xAI | 128K | Non | Oui | Grok 2 |

Parcourez la liste complete des modeles sur [openrouter.ai/models](https://openrouter.ai/models).

### Reference de la configuration

| Champ | Type | Defaut | Description |
|-------|------|--------|-------------|
| `api_key` | string | requis | Cle API OpenRouter (`sk-or-...`) |
| `model` | string | requis | ID du modele au format `fournisseur/modele` |

### Fonctionnalites

#### Acces multi-fournisseur unifie

Avec une seule cle API OpenRouter, vous pouvez acceder aux modeles d'OpenAI, Anthropic, Google, Meta, Mistral, Cohere et bien d'autres. Cela elimine le besoin de gerer plusieurs cles API.

#### API compatible OpenAI

OpenRouter expose une API Chat Completions compatible OpenAI a `https://openrouter.ai/api/v1/chat/completions`. PRX envoie les requetes avec :

- `Authorization: Bearer <key>` pour l'authentification
- `HTTP-Referer: https://github.com/theonlyhennygod/prx` pour l'identification de l'application
- `X-Title: PRX` pour l'attribution du nom de l'application

#### Appel d'outils natif

Les outils sont envoyes au format natif d'appel de fonctions d'OpenAI. Le fournisseur prend en charge `tool_choice: "auto"` et gere correctement les reponses structurees d'appels d'outils incluant le mapping `tool_call_id` pour les interactions multi-tours.

#### Historique de conversation multi-tours

L'historique complet de la conversation est preserve avec un formatage structure correct :
- Les messages assistant avec des appels d'outils sont serialises avec des tableaux `tool_calls`
- Les messages de resultats d'outils incluent des references `tool_call_id`
- Les messages systeme, utilisateur et assistant sont transmis directement

#### Prechauffage de connexion

Au demarrage, PRX envoie une requete legere a `https://openrouter.ai/api/v1/auth/key` pour verifier la cle API et etablir le pooling de connexions TLS/HTTP2.

#### Routage de modeles

OpenRouter prend en charge le routage de modeles et le basculement au niveau de l'API. Vous pouvez aussi utiliser le `fallback_providers` integre de PRX pour un basculement cote client :

```toml
[default]
provider = "openrouter"
model = "anthropic/claude-sonnet-4"

[reliability]
fallback_providers = ["openai"]
```

### Fournisseur par defaut

OpenRouter est le fournisseur par defaut de PRX. Si aucun `provider` n'est specifie dans votre configuration, PRX utilise OpenRouter par defaut.

### Depannage

#### "OpenRouter API key not set"

Definissez la variable d'environnement `OPENROUTER_API_KEY` ou ajoutez `api_key` sous `[providers.openrouter]` dans votre `config.toml`. Vous pouvez aussi executer `prx onboard` pour une configuration interactive.

#### 402 Payment Required

Votre compte OpenRouter a un solde insuffisant. Ajoutez des credits sur [openrouter.ai/credits](https://openrouter.ai/credits).

#### Erreurs specifiques au modele

Differents modeles sur OpenRouter ont des capacites et des limites de debit differentes. Si un modele specifique retourne des erreurs :
- Verifiez si le modele prend en charge l'appel d'outils (tous ne le font pas)
- Verifiez que le modele n'est pas deprecie sur OpenRouter
- Essayez une variante de modele differente

#### Reponses lentes

OpenRouter route vers le fournisseur sous-jacent. Le temps de reponse depend de :
- La charge actuelle du fournisseur de modeles
- Votre distance geographique par rapport au fournisseur
- La taille du modele et la longueur du contexte

Envisagez d'utiliser `fallback_providers` pour basculer vers une connexion directe au fournisseur si OpenRouter est lent.

#### Limitation de debit

OpenRouter a ses propres limites de debit en plus des limites du fournisseur sous-jacent. En cas de limitation :
- Verifiez votre utilisation sur [openrouter.ai/usage](https://openrouter.ai/usage)
- Mettez a niveau votre abonnement pour des limites plus elevees
- Utilisez le wrapper de fournisseur fiable de PRX pour un reessai automatique avec backoff
