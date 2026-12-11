# Gap analysis: concepts and sources (December 2026)

A check of the Atlas against published AI engineering curricula, and of how well each concept is sourced.

## Outcome (11 December 2026)

Sawab approved the additions, and they are in `data/`:

- **20 new concepts**, written in `data/content/c10_more.py` and placed at the end of their chapters so existing codes do not change. Each has 3 or 4 official sources, and every URL was fetched and returned 200. The list is the table below. *Supervised Fine-tuning* and *Speech-to-Text and Text-to-Speech* were renamed slightly, and *Model Supply Chain* lost its parenthetical.
- **67 more web-search sources** for concepts that had 3. Each was read and picked by hand from that concept's own search results (`EXTRA2` in `scripts/finalize.py`), and each returned 200 on a live check.
  - Kept: official docs, papers, and well-known engineering write-ups.
  - Dropped: marketing pages, SEO listicles and Stack Overflow threads, plus off-topic hits (for *Load Shedding*, the search returned power-grid pages).
  - Four good picks blocked automated requests and were dropped: DataCamp, ACM, Cloudflare and an ngrok blog post.
  - 55 concepts keep 3 sources, because nothing in their search results met the bar.
- **Totals:** 264 concepts and 983 sources (856 unique pages on 240 websites). In Neo4j that is 1,369 nodes and 2,669 relationships.
- **Favicons:** 31 new sites have favicons in `data/favs.json`, fetched from each site and resized to 32 px. 8 sites serve none, and show a letter instead.
- **v1 in `legacy/`** stays as it shipped (244 concepts). `scripts/build.py` now writes it only with `--legacy`.

The tables below are the analysis as it was run.

## Method

- **Concepts.** The 244 concepts were compared with three references:
  - the table of contents of *AI Engineering* (Chip Huyen, O'Reilly 2025), from [chiphuyen/aie-book ToC.md](https://github.com/chiphuyen/aie-book/blob/main/ToC.md);
  - the [roadmap.sh AI Engineer roadmap](https://roadmap.sh/ai-engineer) topic files (`src/data/roadmaps/ai-engineer/content` in kamranahmedse/developer-roadmap);
  - the [OWASP Top 10 for LLM Applications 2025](https://genai.owasp.org/resource/owasp-top-10-for-llm-applications-2025/) and the [OWASP Top 10 for Agentic Applications 2026](https://genai.owasp.org/resource/owasp-top-10-for-agentic-applications-for-2026/).
  A topic counts as missing when no concept covers it as its main subject.
- **Sources.** Every concept has 3 or 4 sources: 122 have 4 and 122 have 3. 132 concepts include a link found by the live web search (`w`); 112 do not.
- **Link checks.** Every URL below was requested on 11 December 2026 with a browser user agent. The status code is in the tables.

## Missing concepts

Each row names the reference that covers the topic and an official source that resolved (HTTP 200).

| Proposed concept | Chapter | Level | Covered in | Official source |
|---|---|---|---|---|
| Preference Fine-tuning (RLHF, DPO) | LLMs | A | AI Engineering ch. 2 | [DPO trainer (Hugging Face TRL)](https://huggingface.co/docs/trl/dpo_trainer), [DPO paper (arXiv)](https://arxiv.org/abs/2305.18290) |
| Supervised Fine-tuning (SFT) | LLMs | C | AI Engineering ch. 2 and 7 | [SFT trainer (Hugging Face TRL)](https://huggingface.co/docs/trl/sft_trainer) |
| Model Merging | LLMs | A | AI Engineering ch. 7 | [arcee-ai/mergekit](https://github.com/arcee-ai/mergekit) |
| Speech-to-Text and Text-to-Speech (voice apps) | LLMs | C | roadmap.sh (speech-to-text, text-to-speech) | [Speech to text (OpenAI)](https://platform.openai.com/docs/guides/speech-to-text), [Realtime API (OpenAI)](https://platform.openai.com/docs/guides/realtime) |
| Image Generation | LLMs | C | roadmap.sh (image-generation) | [Image generation (OpenAI)](https://platform.openai.com/docs/guides/image-generation) |
| Prompt Optimization (DSPy) | LLMs | A | AI Engineering ch. 5 (prompt engineering tools) | [DSPy](https://dspy.ai/) |
| Embedding Model Selection (MTEB) | RAG | C | roadmap.sh (embedding-models), AI Engineering ch. 6 | [MTEB leaderboard](https://huggingface.co/spaces/mteb/leaderboard) |
| Context Rot | Agents | C | roadmap.sh (context-failure-modes) | [Context Rot (Chroma Research)](https://research.trychroma.com/context-rot) |
| MCP Transports (stdio, Streamable HTTP) | Agents | C | roadmap.sh (transport-layer, local and remote servers) | [Transports (MCP specification)](https://modelcontextprotocol.io/specification/2025-06-18/basic/transports) |
| Computer Use Agents | Agents | A | roadmap.sh (agents use cases) | [Computer use tool (Claude docs)](https://docs.claude.com/en/docs/agents-and-tools/tool-use/computer-use-tool) |
| Perplexity and Language-Model Metrics | Evals | C | AI Engineering ch. 3 | [Perplexity of fixed-length models (Hugging Face)](https://huggingface.co/docs/transformers/perplexity) |
| Reference-based and Functional Metrics (exact match, ROUGE, pass@k) | Evals | C | AI Engineering ch. 3, roadmap.sh (deterministic-evals) | [Evaluate (Hugging Face)](https://huggingface.co/docs/evaluate/index), [HumanEval and pass@k (arXiv)](https://arxiv.org/abs/2107.03374) |
| Public Benchmarks and Leaderboards | Evals | F | AI Engineering ch. 4 | [HELM (Stanford CRFM)](https://crfm.stanford.edu/helm/) |
| System Prompt Leakage | Security | C | OWASP LLM07:2025 | [LLM07 System Prompt Leakage (OWASP)](https://genai.owasp.org/llmrisk/llm072025-system-prompt-leakage/) |
| Vector and Embedding Weaknesses | Security | C | OWASP LLM08:2025 | [LLM08 (OWASP)](https://genai.owasp.org/llmrisk/llm082025-vector-and-embedding-weaknesses/) |
| Unbounded Consumption | Security | C | OWASP LLM10:2025 | [LLM10 (OWASP)](https://genai.owasp.org/llmrisk/llm102025-unbounded-consumption/) |
| Model Supply Chain (weights, safetensors) | Security | C | OWASP LLM03:2025 | [LLM03 Supply Chain (OWASP)](https://genai.owasp.org/llmrisk/llm032025-supply-chain/), [safetensors (Hugging Face)](https://huggingface.co/docs/safetensors/index) |
| OWASP Top 10 for Agentic Applications | Security | C | OWASP, December 2025 | [OWASP Top 10 for Agentic Applications 2026](https://genai.owasp.org/resource/owasp-top-10-for-agentic-applications-for-2026/) |
| Bias and Fairness | Security | F | roadmap.sh (bias-and-fairness, ai-safety-and-ethics) | [AI Risk Management Framework (NIST)](https://www.nist.gov/itl/ai-risk-management-framework) |
| End-user IDs for Abuse Monitoring | Security | F | roadmap.sh (adding-end-user-ids-in-prompts) | [Safety best practices (OpenAI)](https://platform.openai.com/docs/guides/safety-best-practices) |

Close calls that are already covered, so no new concept is proposed:
- Excessive Agency (OWASP LLM06) is *Least-privilege Tools*.
- Misinformation (LLM09) is *Hallucinations*.
- Test-time compute is *Reasoning Models*.
- Context isolation is *Orchestrator-Worker Pattern*.
- Top-k and repetition penalties fit inside *Temperature and Top-p*.

Left out on purpose: vendor-specific pages from roadmap.sh (one page per provider, SDK or IDE), and model-training topics from the book (pre-training data, model architecture search). The Atlas is about building applications.

## Sources: one more per 3-source concept (machine-picked candidates)

For each concept with 3 sources, this is the best unused result from the original per-concept web search (`data/research/search_results.json`). It applies the same blocklist as `scripts/finalize.py` (plus Wikipedia) and skips hosts the concept already cites. **These are machine-picked candidates, not recommendations.** Some are strong primary sources, such as mypy-lang.org and the QLoRA NeurIPS paper. Others are weak: marketing blogs, or an unrelated product manual. Each one should be read and kept, replaced or dropped by hand, as was done for the first round in `scripts/finalize.py`. A 403 or 429 usually means the site blocks automated requests rather than that the page is gone, but those rows still need a manual check.

| Chapter | Concept | Candidate | Status |
|---|---|---|---|
| Python | Error Handling | [The Ultimate Guide to Error Handling in Python](https://blog.miguelgrinberg.com/post/the-ultimate-guide-to-error-handling-in-python) | 200 |
| Python | Type Hints | [typing / Python Standard Library](https://realpython.com/ref/stdlib/typing/) | 200 |
| Python | Unit Testing with pytest | [Pytest: Automated testing for Python](https://circleci.com/blog/pytest-python-testing/) | 200 |
| Python | Git and GitHub | [github](https://stackoverflow.com/questions/52686493/how-to-properly-commit-generated-docs-on-a-git-repository) | 403 |
| Python | uv | [uv: Python Package and Project Manager](https://pydevtools.com/handbook/reference/uv/) | 200 |
| Python | mypy | [mypy - Optional Static Typing for Python](https://mypy-lang.org/) | 200 |
| Python | AI Coding Assistants (Claude Code) | [How I Use Every Claude Code Feature - by Shrivu Shankar](https://blog.sshh.io/p/how-i-use-every-claude-code-feature) | 200 |
| Python | Blocking Calls in Async Code | [Correct way to call run_in_executor() for blocking code in asyncio loop](https://stackoverflow.com/questions/68717924/correct-way-to-call-run-in-executor-for-blocking-code-in-asyncio-loop) | 403 |
| Python | Linux and the Terminal | [The Linux command line for beginners - Tutorials](https://discourse.ubuntu.com/t/the-linux-command-line-for-beginners/14304) | 200 |
| LLMs | System Prompts | [Adding an LLM System Prompt document](https://help.hcl-software.com/domino/14.5.0/admin/conf_use_llm_system_prompt_document.html?scLang=en) | 200 |
| LLMs | Few-shot Prompting | [Zero-shot vs multi-shot prompting - Prompt Engineering](https://aigrowthguys.com/zero-shot-vs-multi-shot-prompting-prompt-engineering/) | 200 |
| LLMs | Structured Outputs | [Structured output from LLMs: JSON mode, schemas and what still breaks](https://www.honeyhive.ai/learn/structured-output-llm) | 200 |
| LLMs | Prompt Caching | [What is Prompt Caching?](https://www.ibm.com/think/topics/prompt-caching) | 200 |
| LLMs | Cache-friendly Prompt Order | [Prompt caching: how it works and how to cut LLM token costs](https://mastra.ai/articles/prompt-caching) | 200 |
| LLMs | Token Pricing | [LLM API Pricing Comparison & Calculator (December 2026)](https://benchlm.ai/llm-pricing) | 200 |
| LLMs | Chain of Thought | [Chain-of-Thought Prompting Elicits Reasoning in Large Language ...](https://openreview.net/pdf?id=_VjQlMeSB_J) | 403 |
| LLMs | Reasoning Models | [Extended thinking - Amazon Bedrock](https://docs.aws.amazon.com/bedrock/latest/userguide/claude-messages-extended-thinking.html) | 200 |
| LLMs | Multimodal Inputs | [Image understanding - Gemini API](https://aistudio.google.com/docs/image-understanding) | 200 |
| LLMs | QLoRA | [QLORA: Efficient Finetuning of Quantized LLMs](https://proceedings.neurips.cc/paper_files/paper/2023/file/1feb87871436031bdc0f2beaa62a049b-Paper-Conference.pdf) | 200 |
| LLMs | Quantization | [LLM Quantization: Quantize Model with GPTQ, AWQ and Bitsandbytes](https://pub.towardsai.net/llm-quantisation-quantise-hugging-face-model-with-gptq-awq-and-bitsandbytes-a4ad45cd8b48) | 403 |
| RAG | Embeddings | [The Beginner's Guide to Text Embeddings & Techniques](https://www.deepset.ai/blog/the-beginners-guide-to-text-embeddings) | 200 |
| RAG | pgvector | [Vector Similarity Search with PostgreSQL's pgvector - A Deep Dive](https://severalnines.com/blog/vector-similarity-search-with-postgresqls-pgvector-a-deep-dive/) | 200 |
| RAG | Hybrid Search | [Hybrid Search in RAG: Dense + Sparse (BM25/SPLADE ... - GoPenAI](https://blog.gopenai.com/hybrid-search-in-rag-dense-sparse-bm25-splade-reciprocal-rank-fusion-and-when-to-use-which-fafe4fd6156e) | 403 |
| RAG | Recall@k | [Precision and recall at K in ranking and recommendations](https://www.evidentlyai.com/ranking-metrics/precision-recall-at-k) | 200 |
| RAG | Query Rewriting | [Query Rewriting in RAG Isn't Enough: How ZenML's Evaluation Pipelines ...](https://www.zenml.io/blog/query-rewriting-evaluation) | 200 |
| RAG | Contextual Retrieval | [Anthropic's Contextual Retrieval](https://www.datacamp.com/tutorial/contextual-retrieval-anthropic) | 403 |
| RAG | Parent-Child Chunking | [Modified RAG: Parent Document & Bigger Chunk Retriever](https://www.lancedb.com/blog/modified-rag-parent-document-bigger-chunk-retriever-62b3d1e79bc6) | 200 |
| System Design | Load Balancing | [Design Load Balancer / System Design Interview](https://algomaster.io/learn/system-design-interviews/design-load-balancer) | 200 |
| System Design | Model Routing | [What Is an LLM Router? Automatic Model Routing for Cost and Quality](https://www.morphllm.com/llm-router) | 429 |
| System Design | Streaming Responses | [Using Server-Sent Events (SSE) to stream LLM responses in Next.js](https://upstash.com/blog/sse-streaming-llm-responses) | 200 |
| System Design | Token Budgets | [Token-Budget-Aware LLM Reasoning: Cut Costs in 2026](https://redis.io/blog/token-budget-aware-llm-reasoning/) | 200 |
| System Design | Context Window Management | [What is a context window?](https://www.ibm.com/think/topics/context-window) | 200 |
| System Design | Provider Rate Limits | [Rate Limits for Models API](https://developer.salesforce.com/docs/ai/agentforce/guide/models-api-rate-limits.html) | 403 |
| System Design | Timeouts | [How do you design interactions in a distributed system to mitigate or ...](https://wa.aws.amazon.com/wellarchitected/2020-07-02T19-33-23/wat.question.REL_5.en.html) | 200 |
| System Design | Circuit Breakers | [Circuit Breaker Visualizer](http://frankmeola.github.io/blog/2015-6-2-circuit-breaker-visualization.html) | 200 |
| System Design | Async Job Pipelines | [Async Processor Architecture](https://llm-d.ai/docs/architecture/batch/async-processor) | 200 |
| System Design | Multi-tenant Design | [Data isolation in multi-tenant SaaS environments](https://redis.io/blog/data-isolation-multi-tenant-saas/) | 200 |
| System Design | Cost Optimization | [LLM Cost Optimization: A Practical Framework for Enterprise AI Teams](https://exadel.com/news/llm-cost-optimization-enterprise-ai-framework) | 200 |
| System Design | Model Fallbacks | [Configure LiteLLM Model Group Fallbacks for Rate Limit Resilience](https://github.com/BerriAI/litellm/issues/25080) | 200 |
| System Design | LLM Gateways (LiteLLM) | [LiteLLM - Open-Source AI Gateway & LLM Proxy](https://www.litellm.ai/) | 200 |
| System Design | Prefix Caching | [[RFC] Automatic Prefix Caching](https://github.com/vllm-project/vllm/issues/2614) | 200 |
| System Design | Load Shedding | [PowerNode: Load Shedding](https://www.gevernova.com/electrification/services/automation-protection-services/powernode-load-shedding) | 200 |
| System Design | Throughput vs Latency | [Throughput vs Latency in LLM Inference: What Teams Get Wrong](https://www.yottalabs.ai/post/throughput-vs-latency-in-llm-inference-what-teams-get-wrong) | 200 |
| System Design | Inference Serving with vLLM | [vLLM](https://vllm.ai/) | 200 |
| System Design | PagedAttention | [Efficient Memory Management for Large Language Model Serving with ...](https://dl.acm.org/doi/10.1145/3600006.3613165) | 403 |
| System Design | GPU vs API Cost | [Self-Hosted LLM vs API Cost Calculator](https://benchlm.ai/tools/self-host-calculator) | 200 |
| Agents | Tool Calling | [Function calling and tool calling in LLMs: how it works and how ...](https://www.honeyhive.ai/learn/function-calling-llm) | 200 |
| Agents | Tool Design | [How I built an AI tool that does real content design](https://uxcontent.com/ai-content-design-tool/) | 200 |
| Agents | The Agent Loop | [The Art of Loop Engineering](https://www.langchain.com/blog/the-art-of-loop-engineering) | 200 |
| Agents | Stop Conditions | [How to Design Agent Loops with Verifiable Stop Conditions](https://www.mindstudio.ai/blog/agent-loops-verifiable-stop-conditions) | 200 |
| Agents | Intent Classification | [Intent Recognition and Auto‑Routing in Multi-Agent Systems](https://gist.github.com/mkbctrl/a35764e99fe0c8e8c00b2358f55cd7fa) | 200 |
| Agents | Fallback for Bad Model Output | [Practice Implementing Robust LLM Output Handling](https://apxml.com/courses/prompt-engineering-llm-application-development/chapter-7-output-parsing-validation-reliability/practice-implementing-robust-output-handling) | 200 |
| Agents | Web Search Tool | [The Ultimate Guide to Web Search APIs for AI Agents - Matt Collins](https://www.mattcollins.net/web-search-apis-for-llms) | 200 |
| Agents | External API Integration | [How to build reliable tool calls for AI agents integrating with external APIs](https://nango.dev/blog/build-reliable-tool-calls-for-ai-agents-integrating-with-external-apis/) | 200 |
| Agents | MCP Servers | [The Model Context Protocol (MCP ...](https://cloud.google.com/discover/what-is-model-context-protocol) | 200 |
| Agents | MCP Clients | [What is Model Context Protocol (MCP)? A guide](https://cloud.google.com/discover/what-is-model-context-protocol) | 200 |
| Agents | LangGraph | [Recipe: Basic LangGraph + RunProof - Substr8](https://docs.substr8labs.com/cookbook/basic-langgraph) | 200 |
| Agents | State and Checkpoints | [Tutorial - Persist LangGraph State ...](https://developer.couchbase.com/tutorial-langgraph-persistence-checkpoint/) | 200 |
| Agents | Human in the Loop | [What Is Human-in-the-Loop (for AI Agents)?](https://www.copilotkit.ai/learning/what-is-human-in-the-loop) | 200 |
| Agents | Context Engineering | [Context Engineering for AI Agents: Lessons from Building Manus](https://manus.im/blog/Context-Engineering-for-AI-Agents-Lessons-from-Building-Manus) | 200 |
| Agents | Memory Extraction | [Mem0: AI Memory Layer for Agents / Persistent User Context](https://mem0.ai/) | 200 |
| Agents | Memory Updates and Conflicts | [How to quantify "Memory Conflict Resolution" in LLM Agents using ...](https://github.com/mem0ai/mem0/discussions/4005) | 200 |
| Agents | Planning | [build-ai-agents-from-scratch/chapters/13-Plan-and-Execute ...](https://github.com/ps06756/build-ai-agents-from-scratch/blob/main/chapters/13-Plan-and-Execute%20Agent/plan_and_execute_agent.ipynb) | 200 |
| Agents | Research / Writer Split | [Shiva-Prasad-Naroju/Multi-Agent-Research-Summary-System](https://github.com/Shiva-Prasad-Naroju/Multi-Agent-Research-Summary-System) | 200 |
| Agents | Parallel Steps | [What Are Parallel Tool Calls in LLMs?](https://airbyte.com/agentic-data/parallel-tool-calls-llm) | 200 |
| Agents | Agent Skills | [Extend Claude with skills - Claude Code Docs](https://code.claude.com/docs/en/skills) | 200 |
| Agents | OpenAI Agents SDK | [Agents SDK](https://openai.com/index/the-next-evolution-of-the-agents-sdk/) | 200 |
| Agents | Harness Engineering | [Long-running Agents / AddyOsmani.com](https://addyosmani.com/blog/long-running-agents/) | 200 |
| Agents | Async Memory Writes | [langchain-ai/langmem](https://github.com/langchain-ai/langmem) | 200 |
| Agents | Time-aware Memory | [Zep / The enterprise context layer for agents](https://www.getzep.com/) | 200 |
| Backend | HTTP and Status Codes | [Mdn Web Docs Http Status](https://www.facebook.com/fb-answers/mdn-web-docs-http-status/) | 400 |
| Backend | Async and Await | [python](https://stackoverflow.com/questions/71516140/fastapi-runs-api-calls-in-serial-instead-of-parallel-fashion) | 403 |
| Backend | Database Indexing | [In clauses and how index is used](https://ask.use-the-index-luke.com/questions/138/in-clauses-and-how-index-is-used) | 200 |
| Backend | Transactions and ACID | [Reliability and Consistency in Database Engineering - ACID Concepts for PostgreS](https://blog.stackademic.com/reliability-and-consistence-in-database-engineering-acid-concepts-for-postgresql-databases-7dac54fd0b88) | 403 |
| Backend | Caching with Redis | [Redis Cache](https://docs.spring.io/spring-data/redis/reference/redis/redis-cache.html) | 200 |
| Backend | Input Validation with Pydantic | [Pydantic - Data validation using Python type hints](https://github.com/pydantic/PYDANTIC) | 200 |
| Backend | Rate Limiting | [Rate Limiting Algorithms Explained with Code - AlgoMaster Newsletter](https://blog.algomaster.io/p/rate-limiting-algorithms-explained-with-code) | 200 |
| Backend | Idempotency Keys | [How Stripe Prevents Double Payment Using Idempotent API](https://newsletter.systemdesign.one/p/idempotent-api) | 200 |
| Backend | Retries with Backoff | [Better Retries with Exponential Backoff and Jitter](https://www.baeldung.com/resilience4j-backoff-jitter) | 200 |
| Backend | Background Jobs | [FastAPI Background Tasks vs Celery - When to Use Which](https://levelup.gitconnected.com/fastapi-background-tasks-vs-celery-when-to-use-which-c535e3f4e1fa) | 403 |
| Backend | Logging and Monitoring | [Prometheus Logging Explained for Developers](https://last9.io/blog/prometheus-logging/) | 200 |
| Backend | Error Tracking | [Python Error and Performance Monitoring](https://sentry.io/for/python/) | 200 |
| Backend | File Uploads to S3 | [File upload with Amazon S3 presigned URLs](https://actdigital.com/en/insights/file-upload-with-amazon-s3-presigned-urls/) | 200 |
| Evals | Failure Handling | [How to Deal With Errors and Failures in LLM-Powered Applications](https://blog.bytebytego.com/p/how-to-deal-with-errors-and-failures) | 200 |
| Evals | Synthetic Test Data | [Can we Evaluate RAGs with Synthetic Data?](https://arxiv.org/html/2508.11758v1) | 200 |
| Evals | Regression Evals in CI | [LLM regression testing in CI](https://www.honeyhive.ai/learn/llm-regression-testing) | 200 |
| Evals | Multi-turn Evals | [Single vs Multi-Turn Evals](https://www.confident-ai.com/docs/resources/core-concepts/single-vs-multi-turn-evals) | 200 |
| Evals | Tracing | [Agent Observability / LLM Observability](https://www.datadoghq.com/products/ai/agent-observability/) | 200 |
| Evals | Langfuse | [Langfuse Security Basics (Grade A) - Claude Skill](https://www.skillsdirectory.com/skills/aibot88-langfuse-security-basics) | 200 |
| Evals | Cost per Request | [Best tools for tracking LLM costs in production (2026) - Braintrust](https://www.braintrust.dev/articles/best-tools-tracking-llm-costs-2026) | 200 |
| Evals | P95 Latency | [P95 Latency: What It Is & Why It Matters](https://redis.io/blog/p95-latency/) | 200 |
| Evals | Judge Calibration | [What is LLM-as-a-Judge & How Can it Evaluate AI Agents?](https://www.langchain.com/resources/llm-as-a-judge) | 200 |
| Evals | Repeat Runs for Flaky Results | [Explained: Defeating Nondeterminism in LLM Inference](https://www.llmwatch.com/p/eli5-defeating-nondeterminism-in) | 200 |
| Evals | Pairwise Comparison | [LLM-as-a-Judge Metrics / Confident AI Docs](https://www.confident-ai.com/docs/resources/core-concepts/llm-as-a-judge) | 200 |
| Evals | Answer Relevance | [Answer Relevancy / Confident AI Docs](https://www.confident-ai.com/docs/metrics/single-turn/answer-relevancy-metric) | 200 |
| Evals | Prompt Drift Checks | [Detecting drift in production applications](https://docs.aws.amazon.com/prescriptive-guidance/latest/gen-ai-lifecycle-operational-excellence/prod-monitoring-drift.html) | 200 |
| Evals | Data Drift | [What Is Model Drift?](https://www.ibm.com/think/topics/model-drift) | 200 |
| Security | Output Validation | [Improper Output Handling Vulnerability in LLM](https://knowledge-base.secureflag.com/vulnerabilities/code_injection/improper_output_handling_in_ai_llm_vulnerability.html) | 200 |
| Security | Content Moderation | [AI Content Moderation API for Text, Images, Video & Audio / Moderation ...](https://moderationapi.com/) | 200 |
| Security | PII Redaction | [Presidio in Action: Detecting and Securing PII in Text](https://blog.stackademic.com/presidio-in-action-detecting-and-securing-pii-in-text-451711e3c544) | 403 |
| Security | Data Leakage | [[LLM02 - ] - Sensitive Information Disclosure](https://www.llm-sec.dev/labs/sensitive-info-disclosure) | 200 |
| Security | Human Approval for Actions | [Human-in-the-loop AI: What should require human approval when using ...](https://www.threatlocker.com/blog/human-in-the-loop-ai-what-should-requre-human-approval-when-using-ai-agents) | 200 |
| Security | Audit Logging | [Audit Logging Best Practices, Components & Challenges](https://www.sonarsource.com/resources/library/audit-logging/) | 200 |
| Security | Memory Poisoning | [Memory poisoning in AI agents: exploits that wait](https://christian-schneider.net/blog/persistent-memory-poisoning-in-ai-agents/) | 200 |
| Security | Data Poisoning | [Data Poisoning Attacks in LLMs / OWASP LLM04:2025](https://www.a10networks.com/glossary/data-poisoning-attack/) | 200 |
| Security | MCP Server Trust | [Agentic MCP Security Best Practices Guide - Lab Space](https://labs.cloudsecurityalliance.org/agentic/agentic-mcp-security-best-practices-v1/) | 200 |
| Deployment | Docker | [Get Started](https://www.docker.com/get-started/) | 200 |
| Deployment | Docker Compose | [docker-compose/docs/compose-overview.md at master](https://github.com/mosquito/docker-compose/blob/master/docs/compose-overview.md) | 200 |
| Deployment | GitHub Actions | [GitHub - padok-team/github-actions-tutorial: A guided introduction to Github Act](https://github.com/padok-team/github-actions-tutorial) | 200 |
| Deployment | Environment Configs | [Hacker News](https://news.ycombinator.com/item?id=21416106) | 200 |
| Deployment | Cloud Deployment (AWS / GCP / Azure) | [Deploy FastAPI app on Google Cloud Platform](https://tutlinks.com/deploy-fastapi-app-on-google-cloud-platform/) | 200 |
| Deployment | Alerts and Dashboards | [Custom dashboards and alerting](https://docs.anyscale.com/monitoring/custom-dashboards-and-alerting) | 200 |
| Deployment | Canary Releases | [Canary testing](https://www.optimizely.com/optimization-glossary/canary-testing) | 200 |
| Deployment | Rolling Deployments | [Kubernetes Rolling Deployment](https://octopus.com/devops/kubernetes-deployments/kubernetes-rolling-deployment/) | 200 |
| Deployment | Kubernetes Basics | [Kubernetes crash course: learn by doing](https://www.gruntwork.io/blog/a-crash-course-on-kubernetes) | 200 |
| Deployment | Autoscaling | [Chapter 2: Horizontal Autoscaling](https://www.apptio.com/topics/kubernetes/autoscaling/horizontal/) | 200 |
| Deployment | Pipeline Orchestration with Airflow | [Write Dags](https://www.astronomer.io/docs/airflow/custom-airflow-ui-docs-tutorial) | 200 |
| Deployment | Dependency Scanning | [pip-audit](https://pypi.org/project/pip-audit/0.0.5/) | 200 |

Once chosen, the sources go through the usual pipeline: titles in `scripts/finalize.py`, then `npm run data`. After that, `npm run graph:load` puts them into Neo4j as new `:Source` and `:Website` nodes, and `node scripts/neo4j/check.mjs` confirms the database matches.
