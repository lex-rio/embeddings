# Use Cases

Runnable examples that demonstrate how semantic search with embeddings works. Each use case is self-contained — run `npm run db:reset` between them to start clean.

## Prerequisites

```bash
npm install
npm run db:up
cp .env.example .env
```

---

## 1. Semantic search vs keyword search

Traditional search requires exact word matches. Embeddings find documents by meaning.

```bash
npm run cli -- add "The cat sat on the windowsill watching birds"
npm run cli -- add "A dog was playing fetch in the backyard"
npm run cli -- add "The automobile needed new brake pads"
npm run cli -- add "She drove her car to the mechanic for repairs"
npm run cli -- add "Fresh pasta with tomato sauce is my favorite dinner"
```

Now search for "vehicle" — a word that appears in none of the documents:

```bash
npm run cli -- search "vehicle"
```

Expected: the car/automobile documents score highest despite never containing the word "vehicle". The pasta document scores lowest.

Search for "pet animal":

```bash
npm run cli -- search "pet animal"
```

Expected: cat and dog documents score highest. They are about animals even though neither says "pet".

**Takeaway**: embeddings capture meaning, not keywords.

---

## 2. Similarity score interpretation

Add documents at varying distances from a topic to see how scores behave.

```bash
npm run db:reset
npm run cli -- add "JavaScript is a dynamically typed programming language"
npm run cli -- add "TypeScript adds static types to JavaScript"
npm run cli -- add "Python is popular for machine learning applications"
npm run cli -- add "The Great Wall of China is visible from space"
npm run cli -- add "I enjoy mass of coffee in the morning"
```

```bash
npm run cli -- search "web development language"
```

Expected score ranking:
- JavaScript/TypeScript docs — high similarity (directly related)
- Python doc — medium similarity (programming, but not web-focused)
- Great Wall / coffee — low similarity (unrelated)

**Takeaway**: similarity score reflects semantic proximity. Related topics cluster together, unrelated content drops off sharply.

---

## 3. FAQ / knowledge base

Build a simple FAQ by adding questions with answers, then search with user phrasing.

```bash
npm run db:reset
npm run cli -- add "How do I reset my password? Go to Settings > Security > Reset Password and follow the instructions."
npm run cli -- add "What payment methods do you accept? We accept Visa, Mastercard, PayPal, and bank transfers."
npm run cli -- add "How long does shipping take? Standard shipping takes 5-7 business days, express is 1-2 days."
npm run cli -- add "Can I return a product? Yes, returns are accepted within 30 days of purchase with original receipt."
npm run cli -- add "What are your business hours? We are open Monday to Friday, 9 AM to 6 PM."
```

Search with natural user questions that don't match the FAQ wording:

```bash
npm run cli -- search "forgot my password help"
npm run cli -- search "do you take PayPal"
npm run cli -- search "when will my order arrive"
npm run cli -- search "I want my money back"
npm run cli -- search "when are you open on weekdays"
```

**Takeaway**: users don't need to guess the exact FAQ phrasing. Semantic search matches intent.

---

## 4. Observing resource costs

Run two add commands back to back and compare the embedding stats.

```bash
npm run db:reset
npm run cli -- add "First document"
```

Note the stats — `Model load` will be significant (model downloaded/loaded from disk for the first time).

```bash
npm run cli -- add "Second document"
```

Since each CLI invocation is a separate process, the model reloads every time. Both calls show similar model load times.

Now compare short vs long text:

```bash
npm run cli -- add "Short"
npm run cli -- add "This is a much longer document that contains significantly more text to process. The embedding model needs to tokenize every word, compute attention across all tokens, and produce a single fixed-size vector representation. Despite the increased input size the output is always the same 384 dimensions."
```

Compare `Inference` times — longer text takes more time to encode. But `Output` is always 384 dimensions regardless of input length.

**Takeaway**: model loading dominates cost. Inference scales with input length but is relatively fast. Output size is constant.

---

## 5. Near-duplicates and paraphrasing

See how the model handles different ways of saying the same thing.

```bash
npm run db:reset
npm run cli -- add "The weather today is sunny and warm"
npm run cli -- add "It's a beautiful warm day with clear skies"
npm run cli -- add "Today's forecast: clear, high temperatures expected"
npm run cli -- add "Heavy rain and thunderstorms are expected tonight"
npm run cli -- add "Pack an umbrella, a big storm is coming"
```

```bash
npm run cli -- search "nice day outside" --limit 5
```

Expected: the three sunny/warm documents cluster together with high scores. The rain/storm documents score lower but still relate to weather.

```bash
npm run cli -- search "bad weather warning"
```

Expected: storm/rain documents now score highest. The ordering flips.

**Takeaway**: the model understands paraphrases and groups semantically equivalent statements together.

---

## 6. Limit parameter

Control how many results you get back.

```bash
npm run cli -- search "weather" --limit 2
npm run cli -- search "weather" --limit 5
```

Useful when you only need the top match vs. a broader set of related documents.
