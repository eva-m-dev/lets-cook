# Recipe Retrieval

The project uses exact ingredient overlap, not semantic search:

1. Normalize pantry and recipe ingredient names by trimming and changing case.
2. Keep catalog recipes containing all selected dietary tags and at least one matching ingredient.
3. Rank by the percentage of recipe ingredients found in the pantry, breaking ties by shorter cook time.

The demo API performs this search in the browser over the 50 bundled recipes. Matching does not resolve synonyms or singular and plural forms. Its mock AI selects catalog records; it does not call a model. Ollama recipe generation skips retrieval altogether.

In AWS mode, Lambda searches the bundled catalog directly and passes the results as context to Bedrock to generate new recipes. The server performs retrieval for the generation request rather than trusting recipe context sent by the browser. This is a retrieval-augmented model call, but it does **not** use embeddings, a vector database or semantic search. The AWS activity panel reports direct retrieval without MCP; the demo's browser tool wrappers are simulations.

Dietary filtering relies on catalog tags, and generated dietary labels are not a safety guarantee. Users must check the actual ingredients and instructions.

## Possible future work

If a larger catalog justifies it, evaluate embeddings and a vector store such as PostgreSQL with `pgvector`, combined with structured dietary and availability filters. Measure retrieval relevance and food-safety outcomes before replacing the current approach. These components are not implemented.
