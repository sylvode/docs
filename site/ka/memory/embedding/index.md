---
title: Embedding ძრავა
description: "Memory embedding ძრავის მიმოხილვა: პროვაიდერის abstraction და სემანტიკური ვექტორების მეხსიერების მოძიებაში გამოყენება."
---
# Embedding ძრავა

Embedding ძრავა Memory-ის სემანტიკური მოძიების შესაძლებლობის საფუძველია. ის ტექსტური მეხსიერებები მაღალ-განზომილებიან ვექტორებად გარდაქმნის, რომლებიც მნიშვნელობას ატარებენ, რაც საშუალებას იძლევა მსგავსება-ზე დაფუძნებული ძიება, რომელიც საკვანძო სიტყვების შეწყობას სცდება.

## მუშაობის პრინციპი

embedding-ის ჩართვით მეხსიერების შენახვისას Memory:

1. მეხსიერების ტექსტს კონფიგურირებულ embedding პროვაიდერს უგზავნის.
2. ვექტორულ წარმოდგენას იღებს (ჩვეულებრივ 768--3072 განზომილება).
3. ვექტორს მეხსიერების metadata-სთან ერთად ინახავს.
4. გამოძახებისას კოსინუს მსგავსების ძიებისთვის ვექტორს იყენებს.

```mermaid
graph LR
    TEXT["Memory Text"] --> PROVIDER["Embedding Provider<br/>Jina | OpenAI | Gemini"]
    PROVIDER --> VECTOR["Float Vector<br/>[0.012, -0.034, ...]"]
    VECTOR --> STORE["Vector Storage"]
    QUERY["Recall Query"] --> QPROVIDER["Same Provider"]
    QPROVIDER --> QVECTOR["Query Vector"]
    QVECTOR --> SEARCH["Cosine Similarity"]
    STORE --> SEARCH
    SEARCH --> RESULTS["Ranked Results"]
```

## პროვაიდერის არქიტექტურა

`prx-memory-embed` crate განსაზღვრავს პროვაიდერის trait-ს, რომელსაც ყველა embedding backend-ი ახორციელებს. ეს დიზაინი პროვაიდერების გადართვის საშუალებას იძლევა აპლიკაციის კოდის შეცვლის გარეშე.

მხარდაჭერილი პროვაიდერები:

| პროვაიდერი | გარემოს გასაღები | აღწერა |
|-----------|----------------|--------|
| OpenAI-თავსებადი | `PRX_EMBED_PROVIDER=openai-compatible` | ნებისმიერი OpenAI-თავსებადი API (OpenAI, Azure, ლოკალური სერვერები) |
| Jina | `PRX_EMBED_PROVIDER=jina` | Jina AI embedding მოდელები |
| Gemini | `PRX_EMBED_PROVIDER=gemini` | Google Gemini embedding მოდელები |

## კონფიგურაცია

დააყენეთ პროვაიდერი და სერთიფიკატები გარემოს ცვლადებით:

```bash
PRX_EMBED_PROVIDER=jina
PRX_EMBED_API_KEY=your_api_key
PRX_EMBED_MODEL=jina-embeddings-v3
PRX_EMBED_BASE_URL=https://api.jina.ai  # optional, for custom endpoints
```

::: tip პროვაიდერის სარეზერვო გასაღებები
`PRX_EMBED_API_KEY`-ის დაუყენებლობისას სისტემა პროვაიდერ-სპეციფიკური გასაღებებზე გადადის:
- Jina: `JINA_API_KEY`
- Gemini: `GEMINI_API_KEY`
:::

## როდის ჩართოთ Embedding

| სცენარი | Embedding სჭირდება? |
|---------|---------------------|
| მცირე მეხსიერების ნაკრები (<100 ჩანაწერი) | სურვილისამებრ -- ლექსიკური ძიება საკმარისი შეიძლება იყოს |
| დიდი მეხსიერების ნაკრები (1000+ ჩანაწერი) | სასურველია -- ვექტორული მსგავსება მნიშვნელოვნად აუმჯობესებს გამოძახებას |
| ბუნებრივი ენის შეკითხვები | სასურველია -- სემანტიკური მნიშვნელობა |
| ზუსტი tag/scope ფილტრაცია | არ სჭირდება -- ლექსიკური ძიება ამ შემთხვევას ამუშავებს |
| ენათაშორისი გამოძახება | სასურველია -- მრავალენოვანი მოდელები ენებს შორის მუშაობს |

## შესრულების მახასიათებლები

- **Latency:** 50--200ms embedding გამოძახებაზე პროვაიდერისა და მოდელის მიხედვით.
- **Batch რეჟიმი:** მრავალი ტექსტის ერთ API გამოძახებაში დაჯგუფება round trip-ების შესამცირებლად.
- **ლოკალური caching:** ვექტორები ლოკალურად ინახება და გამოიყენება; მხოლოდ ახალ ან შეცვლილ მეხსიერებებს სჭირდება embedding გამოძახება.
- **100k benchmark:** p95 მოძიება 123ms-ის ქვეშ ლექსიკური+მნიშვნელობის+სიახლის გამოძახებაზე 100,000 ჩანაწერისთვის (ქსელის გამოძახებების გარეშე).

## შემდეგი ნაბიჯები

- [მხარდაჭერილი მოდელები](#embedding-models) -- მოდელის დეტალური შედარება
- [Batch დამუშავება](#batch-processing) -- ეფექტური bulk embedding
- [Reranking](#reranking) -- მეორე-საფეხურიანი reranking უკეთესი სიზუსტისთვის

---

## მხარდაჭერილი Embedding მოდელები {#embedding-models}

Memory მხარს უჭერს სამ embedding პროვაიდერის ოჯახს. ყოველი პროვაიდერი `prx-memory-embed` crate-ის ერთიანი adapter ინტერფეისის მეშვეობით ერთვება.

### OpenAI-თავსებადი

ნებისმიერი API, რომელიც OpenAI embedding endpoint-ის ფორმატს მიჰყვება (`/v1/embeddings`), შეიძლება გამოყენებულ იქნეს. ეს მოიცავს OpenAI-ს, Azure OpenAI-ს და ლოკალური inference სერვერებს.

```bash
PRX_EMBED_PROVIDER=openai-compatible
PRX_EMBED_API_KEY=your_openai_key
PRX_EMBED_MODEL=text-embedding-3-small
PRX_EMBED_BASE_URL=https://api.openai.com  # optional
```

| მოდელი | განზომილებები | შენიშვნა |
|--------|--------------|----------|
| `text-embedding-3-small` | 1536 | ხარისხისა და ღირებულების კარგი ბალანსი |
| `text-embedding-3-large` | 3072 | უმაღლეს ხარისხი, უფრო ძვირი |
| `text-embedding-ada-002` | 1536 | მოძველებული მოდელი |

::: tip ლოკალური Inference
კონფიდენციალობის მგრძნობიარე განასახებებისთვის მიუთითეთ `PRX_EMBED_BASE_URL` ლოკალური inference სერვერისთვის, რომელიც ღია წყაროს embedding მოდელს გაუშვებს (მაგ., Ollama, vLLM ან text-embeddings-inference-ის მეშვეობით).
:::

### Jina AI

Jina უზრუნველყოფს მაღალ-ხარისხიანი მრავალენოვანი embedding მოდელებს, მოძიების ამოცანებისთვის ოპტიმიზებული.

```bash
PRX_EMBED_PROVIDER=jina
PRX_EMBED_API_KEY=your_jina_key
PRX_EMBED_MODEL=jina-embeddings-v3
```

| მოდელი | განზომილებები | შენიშვნა |
|--------|--------------|----------|
| `jina-embeddings-v3` | 1024 | უახლესი მრავალენოვანი მოდელი |
| `jina-embeddings-v2-base-en` | 768 | ინგლისურისთვის ოპტიმიზებული |
| `jina-embeddings-v2-base-code` | 768 | კოდისთვის ოპტიმიზებული |

::: info სარეზერვო გასაღები
`PRX_EMBED_API_KEY`-ის დაუყენებლობისას სისტემა `JINA_API_KEY`-ს ამოწმებს სარეზერვოდ.
:::

### Google Gemini

Gemini embedding მოდელები Google AI API-ის მეშვეობით ხელმისაწვდომია.

```bash
PRX_EMBED_PROVIDER=gemini
PRX_EMBED_API_KEY=your_gemini_key
PRX_EMBED_MODEL=text-embedding-004
```

| მოდელი | განზომილებები | შენიშვნა |
|--------|--------------|----------|
| `text-embedding-004` | 768 | მიმდინარე სასურველი მოდელი |
| `embedding-001` | 768 | მოძველებული მოდელი |

::: info სარეზერვო გასაღები
`PRX_EMBED_API_KEY`-ის დაუყენებლობისას სისტემა `GEMINI_API_KEY`-ს ამოწმებს სარეზერვოდ.
:::

### მოდელის არჩევა

| პრიორიტეტი | სასურველი მოდელი | პროვაიდერი |
|-----------|-----------------|-----------|
| საუკეთესო ხარისხი | `text-embedding-3-large` | OpenAI-თავსებადი |
| კოდისთვის საუკეთესო | `jina-embeddings-v2-base-code` | Jina |
| მრავალენოვანი | `jina-embeddings-v3` | Jina |
| კონფიდენციალობა / ლოკალური | ნებისმიერი ლოკალური მოდელი `openai-compatible`-ის მეშვეობით | Self-hosted |
| ეკონომიური | `text-embedding-3-small` | OpenAI-თავსებადი |

### მოდელების გადართვა

Embedding მოდელების გადართვისას, არსებული ვექტორები ახალი მოდელის ვექტორულ სივრცესთან შეუთავსებელი ხდება. გამოიყენეთ `memory_reembed` ინსტრუმენტი ყველა შენახული მეხსიერების ახლად embedding-ისთვის ახალი მოდელით:

```json
{
  "jsonrpc": "2.0",
  "id": 1,
  "method": "tools/call",
  "params": {
    "name": "memory_reembed",
    "arguments": {}
  }
}
```

::: warning
ახლად embedding-ი API გამოძახებებს საჭიროებს ყოველი შენახული მეხსიერებისთვის. დიდი მონაცემთა ბაზებისთვის ამ შეიძლება მნიშვნელოვანი დრო და API ხარჯები მოჰყვეს. გეგმეთ ახლად embedding-ი დაბალი გამოყენების პერიოდებში.
:::

### შემდეგი ნაბიჯები

- [Batch დამუშავება](#batch-processing) -- ეფექტური bulk embedding
- [Reranking მოდელები](#reranking-models) -- მეორე-საფეხურიანი reranking-ის მოდელის პარამეტრები
- [კონფიგურაციის ცნობარი](/ka/memory/configuration/) -- ყველა გარემოს ცვლადი

---

## Batch დამუშავება {#batch-processing}

დიდ მეხსიერების ნაკრებებთან მუშაობისას ერთ-ერთი ტექსტის ერთდროულად embedding-ი არაეფექტურია. Memory მხარს უჭერს batch embedding-ს API round trip-ების შესამცირებლად და throughput-ის გასაუმჯობესებლად.

### Batch Embedding-ის მუშაობის პრინციპი

ყოველი მეხსიერებისთვის ცალკეული API გამოძახებების ნაცვლად, batch დამუშავება მრავალ ტექსტს ერთ მოთხოვნაში აჯგუფებს. Embedding პროვაიდერების უმეტესობა მხარს უჭერს 100--2048 ტექსტის batch ზომებს გამოძახებაზე.

```mermaid
graph LR
    subgraph Individual["Individual (slow)"]
        T1["Text 1"] --> API1["API Call 1"]
        T2["Text 2"] --> API2["API Call 2"]
        T3["Text 3"] --> API3["API Call 3"]
    end

    subgraph Batch["Batch (fast)"]
        B1["Text 1"] --> BATCH["Single API Call"]
        B2["Text 2"] --> BATCH
        B3["Text 3"] --> BATCH
    end
```

### გამოყენების შემთხვევები

#### საწყისი იმპორტი

არსებული ცოდნის დიდი ნაკრების იმპორტისას გამოიყენეთ `memory_import` მეხსიერებების ჩასატვირთავად და batch embedding-ის გასაშვებად:

```json
{
  "jsonrpc": "2.0",
  "id": 1,
  "method": "tools/call",
  "params": {
    "name": "memory_import",
    "arguments": {
      "data": "... exported memory JSON ..."
    }
  }
}
```

#### ახლად Embedding მოდელის შეცვლის შემდეგ

ახალ embedding მოდელზე გადართვისას `memory_reembed` ინსტრუმენტი ყველა შენახულ მეხსიერებას batch-ებში ამუშავებს:

```json
{
  "jsonrpc": "2.0",
  "id": 1,
  "method": "tools/call",
  "params": {
    "name": "memory_reembed",
    "arguments": {}
  }
}
```

#### შენახვის კომპაქტიზება

`memory_compact` ინსტრუმენტი ოპტიმიზებს შენახვას და შეიძლება გამოიწვიოს ახლად embedding-ი მოძველებული ან დაკარგული ვექტორების ჩანაწერებისთვის:

```json
{
  "jsonrpc": "2.0",
  "id": 1,
  "method": "tools/call",
  "params": {
    "name": "memory_compact",
    "arguments": {}
  }
}
```

### შესრულების რჩევები

| რჩევა | აღწერა |
|-------|--------|
| გამოიყენეთ batch-ს-მეგობრული პროვაიდერები | Jina და OpenAI-თავსებადი endpoint-ები დიდ batch ზომებს უჭერენ მხარს |
| დაგეგმეთ დაბალი გამოყენების დროს | Batch ოპერაციები იყენებს ერთსა და იმავე API კვოტას, როგორც real-time შეკითხვები |
| მეტრიკების გამოყენება monitoring-ისთვის | `/metrics` endpoint-ის გამოყენება embedding გამოძახების რაოდენობებისა და latency-ის საკონტროლოდ |
| ეფექტური მოდელების არჩევა | პატარა მოდელები (768 განზომილება) უფრო სწრაფი embedding-ი, ვიდრე დიდი (3072 განზომილება) |

### Rate Limiting

Embedding პროვაიდერების უმეტესობა rate limit-ებს ახდენს. Memory ამუშავებს rate limit-ის პასუხებს (HTTP 429) ავტომატური backoff-ით. მუდმივი rate limiting-ის შემთხვევაში:

- შეამცირეთ batch ზომა ნაკლები მეხსიერებების ერთდროულად დამუშავებით.
- გამოიყენეთ პროვაიდერი უფრო მაღალი rate limit-ებით.
- გაანაწილეთ batch ოპერაციები უფრო გრძელ დროის ფანჯარაზე.

::: tip
დიდ-მასშტაბიანი ახლად embedding-ის ოპერაციებისთვის განიხილეთ ლოკალური inference სერვერის გამოყენება rate limit-ების მთლიანად თავიდან ასაცილებლად. დააყენეთ `PRX_EMBED_PROVIDER=openai-compatible` და მიუთითეთ `PRX_EMBED_BASE_URL` თქვენს ლოკალურ სერვერზე.
:::

### შემდეგი ნაბიჯები

- [მხარდაჭერილი მოდელები](#embedding-models) -- სწორი embedding მოდელის არჩევა
- [შენახვის backend-ები](/ka/memory/storage/) -- სადაც ვექტორები ინახება
- [კონფიგურაციის ცნობარი](/ka/memory/configuration/) -- ყველა გარემოს ცვლადი

---

## Reranking ძრავა {#reranking}

Reranking სურვილისამებრ მეორე-საფეხურიანი მოძიების ეტაპია, რომელიც კანდიდატ შედეგებს გადააწყობს სპეციალიზებული cross-encoder მოდელის გამოყენებით. Embedding-ზე დაფუძნებული მოძიება სწრაფია, მაგრამ ის წინასწარ გამოთვლილ ვექტორებზე მუშაობს, რომლებმა შეიძლება ვერ ასახონ დეტალური შესაბამისობა. Reranking უფრო ძლიერ მოდელს კანდიდატების მცირე ნაკრებზე იყენებს, მნიშვნელოვნად სიზუსტეს აუმჯობესებს.

### მუშაობის პრინციპი

1. **პირველი საფეხური (მოძიება):** ვექტორული მსგავსების ძიება აბრუნებს კანდიდატების ფართო ნაკრებს (მაგ., top 50).
2. **მეორე საფეხური (reranking):** cross-encoder მოდელი ყოველ კანდიდატს შეკითხვის მიმართ ასწორებს, რეფინირებული რანჟირების მისაღებად.
3. **საბოლოო შედეგი:** rerank-ული top-k შედეგები მომხმარებელს ეძლევა.

```mermaid
graph LR
    QUERY["Recall Query"] --> EMBED["Embedding Search<br/>Top 50 Candidates"]
    EMBED --> RERANK["Reranker<br/>Cross-Encoder Scoring"]
    RERANK --> RESULTS["Reranked Top-K"]
```

### რატომ არის Reranking მნიშვნელოვანი

| მეტრიკა | Reranking-ის გარეშე | Reranking-ით |
|---------|---------------------|--------------|
| Recall coverage | მაღალი (ფართო მოძიება) | იგივე (უცვლელი) |
| Precision top-5-ზე | ზომიერი | მნიშვნელოვნად გაუმჯობესებული |
| Latency | დაბალი (~50ms) | უფრო მაღალი (~150ms დამატებით) |
| API ხარჯი | მხოლოდ embedding | Embedding + reranking |

Reranking ყველაზე ღირებულია, როდესაც:

- მეხსიერების მონაცემთა ბაზა დიდია (1000+ ჩანაწერი).
- შეკითხვები ორაზროვანი ან ბუნებრივი ენის.
- შედეგების სიაში სიზუსტე latency-ზე მნიშვნელოვანია.

### მხარდაჭერილი პროვაიდერები

| პროვაიდერი | კონფიგ. მნიშვნელობა | აღწერა |
|-----------|---------------------|--------|
| Jina | `PRX_RERANK_PROVIDER=jina` | Jina AI reranker მოდელები |
| Cohere | `PRX_RERANK_PROVIDER=cohere` | Cohere rerank API |
| Pinecone | `PRX_RERANK_PROVIDER=pinecone` | Pinecone rerank სერვისი |
| Pinecone-თავსებადი | `PRX_RERANK_PROVIDER=pinecone-compatible` | სპეციალური Pinecone-თავსებადი endpoint-ები |
| None | `PRX_RERANK_PROVIDER=none` | Reranking-ის გამორთვა |

### კონფიგურაცია

```bash
PRX_RERANK_PROVIDER=cohere
PRX_RERANK_API_KEY=your_cohere_key
PRX_RERANK_MODEL=rerank-v3.5
```

::: tip პროვაიდერის სარეზერვო გასაღებები
`PRX_RERANK_API_KEY`-ის დაუყენებლობისას სისტემა პროვაიდერ-სპეციფიკური გასაღებებზე გადადის:
- Jina: `JINA_API_KEY`
- Cohere: `COHERE_API_KEY`
- Pinecone: `PINECONE_API_KEY`
:::

### Reranking-ის გამორთვა

Reranking-ის გარეშე გასაშვებად ან გამოტოვეთ `PRX_RERANK_PROVIDER` ცვლადი ან მკაფიოდ დააყენეთ:

```bash
PRX_RERANK_PROVIDER=none
```

გამოძახება კვლავ ფუნქციონირებს ლექსიკური შეწყობისა და ვექტორული მსგავსების გამოყენებით reranking-ის ეტაპის გარეშე.

### შემდეგი ნაბიჯები

- [Reranking მოდელები](#reranking-models) -- მოდელის დეტალური შედარება
- [Embedding ძრავა](/ka/memory/embedding/) -- პირველი-საფეხურიანი მოძიება
- [კონფიგურაციის ცნობარი](/ka/memory/configuration/) -- ყველა გარემოს ცვლადი

---

## Reranking მოდელები {#reranking-models}

Memory მხარს უჭერს მრავალ reranking პროვაიდერს `prx-memory-rerank` crate-ის მეშვეობით. ყოველი პროვაიდერი ერთსა და იმავე adapter trait-ს ახორციელებს, უშუალო გადართვის საშუალებით.

### Jina AI

Jina გთავაზობს cross-encoder reranking მოდელებს მრავალენოვანი მხარდაჭერით.

```bash
PRX_RERANK_PROVIDER=jina
PRX_RERANK_API_KEY=your_jina_key
PRX_RERANK_MODEL=jina-reranker-v2-base-multilingual
```

| მოდელი | შენიშვნა |
|--------|----------|
| `jina-reranker-v2-base-multilingual` | მრავალენოვანი cross-encoder |
| `jina-reranker-v1-base-en` | ინგლისურისთვის ოპტიმიზებული |

::: info
Jina reranking შეიძლება გამოიყენოს იგივე API გასაღები, როგორც Jina embedding. ერთხელ დააყენეთ `JINA_API_KEY` ორივეს დასაფარავად.
:::

### Cohere

Cohere გთავაზობს მაღალ-ხარისხიან reranking-ს მათი Rerank API-ს მეშვეობით.

```bash
PRX_RERANK_PROVIDER=cohere
PRX_RERANK_API_KEY=your_cohere_key
PRX_RERANK_MODEL=rerank-v3.5
```

| მოდელი | შენიშვნა |
|--------|----------|
| `rerank-v3.5` | უახლესი მოდელი, საუკეთესო ხარისხი |
| `rerank-english-v3.0` | ინგლისურისთვის ოპტიმიზებული |
| `rerank-multilingual-v3.0` | მრავალენოვანი მხარდაჭერა |

### Pinecone

Pinecone გთავაზობს reranking-ს მათი inference API-ის ნაწილად.

```bash
PRX_RERANK_PROVIDER=pinecone
PRX_RERANK_API_KEY=your_pinecone_key
PRX_RERANK_MODEL=bge-reranker-v2-m3
```

სპეციალური Pinecone-თავსებადი endpoint-ებისთვის:

```bash
PRX_RERANK_PROVIDER=pinecone-compatible
PRX_RERANK_API_KEY=your_key
PRX_RERANK_ENDPOINT=https://your-endpoint.example.com
PRX_RERANK_API_VERSION=2025-01
```

### Reranker-ის არჩევა

| პრიორიტეტი | სასურველი პროვაიდერი | მოდელი |
|-----------|---------------------|-------|
| საუკეთესო ხარისხი | Cohere | `rerank-v3.5` |
| მრავალენოვანი | Jina | `jina-reranker-v2-base-multilingual` |
| Pinecone-სთან ინტეგრირებული | Pinecone | `bge-reranker-v2-m3` |
| Reranking არ სჭირდება | -- | `PRX_RERANK_PROVIDER=none` |

### Embedding-ისა და Reranking-ის კომბინირება

გავრცელებული მაღალ-ხარისხიანი კონფიგურაცია Jina embedding-ს Cohere reranking-სთან წყვილად:

```bash
# Embedding
PRX_EMBED_PROVIDER=jina
PRX_EMBED_API_KEY=your_jina_key
PRX_EMBED_MODEL=jina-embeddings-v3

# Reranking
PRX_RERANK_PROVIDER=cohere
PRX_RERANK_API_KEY=your_cohere_key
PRX_RERANK_MODEL=rerank-v3.5
```

ეს კონფიგურაცია Jina-ს სწრაფ მრავალენოვან embedding-ებს იყენებს ფართო მოძიებისთვის და Cohere-ის მაღალ-სიზუსტიანი reranker-ს საბოლოო დახარისხებისთვის.

### შემდეგი ნაბიჯები

- [Embedding მოდელები](#embedding-models) -- პირველი-საფეხურიანი embedding-ის მოდელის პარამეტრები
- [კონფიგურაციის ცნობარი](/ka/memory/configuration/) -- ყველა გარემოს ცვლადი
