import json,pathlib
ROOT=pathlib.Path(__file__).resolve().parents[1];RS=ROOT/'data/research'
from urllib.parse import urlparse,urlunparse
C=json.load(open(RS/'concepts.json')); R=json.load(open(RS/'search_results.json')); V=json.load(open(RS/'verify.json'))
# search results exist for the original 244 concepts, in data order; concepts added later
# (data/content/c10_more.py) come after them and have none
assert len(C)>=len(R)
R=R+[[] for _ in range(len(C)-len(R))]
def norm(u): return u.rstrip('/').replace('http://','https://').split('#')[0].lower().replace('www.','')
DROP={'https://nlp.stanford.edu/IR-book/html/htmledition/evaluation-of-ranked-retrieval-results-1.html','https://deepeval.com/docs/metrics-conversation-relevancy',
 'https://www.evidentlyai.com/llm-guide/llm-observability','https://www.guardrailsai.com/docs','https://python.langchain.com/docs/how_to/MultiQueryRetriever/',
 'https://python.langchain.com/docs/how_to/parent_document_retriever/','https://docs.aws.amazon.com/whitepapers/latest/saas-tenant-isolation-strategies/saas-tenant-isolation-strategies.html',
 'https://docs.langchain.com/oss/python/langgraph/durable-execution','https://docs.claude.com/en/docs/agents-and-tools/tool-use/implement-tool-use#parallel-tool-use',
 'https://docs.claude.com/en/docs/test-and-evaluate/eval-tool'}
DENY=('medium.com','geeksforgeeks','youtube','reddit','linkedin','quora','w3schools','tutorialspoint','javatpoint','dev.to','substack','towardsdatascience','analyticsvidhya','scaler.com','simplilearn','educative','datacamp','coursera','udemy','ibm.com/think','x.com','twitter','facebook','stackoverflow','baeldung','codecademy','freecodecamp','hackernoon','blog.bytebytego','g2.com','glean.com','zilliz.com/learn','milvus','instaclustr','nightfall','f5.com','gocodeo','eugeneyan')
KEEPFRAG=('claude-prompting-best-practices','supervised-fine-tuning')
TITLE={
 'https://docs.github.com/en/pull-requests/collaborating-with-pull-requests/proposing-changes-to-your-work-with-pull-requests/about-pull-requests':'Pull requests (GitHub Docs)',
 'https://www.anthropic.com/engineering/claude-code-best-practices':'Best practices for Claude Code',
 'https://docs.claude.com/en/docs/build-with-claude/prompt-engineering/long-context-tips':'Prompting best practices: long context (Claude docs)',
 'https://docs.claude.com/en/docs/build-with-claude/prompt-engineering/system-prompts':'Prompting best practices: give Claude a role (Claude docs)',
 'https://docs.claude.com/en/docs/build-with-claude/prompt-engineering/multishot-prompting':'Prompting best practices: use examples effectively (Claude docs)',
 'https://docs.claude.com/en/docs/build-with-claude/prompt-engineering/chain-of-thought':'Prompting best practices: thinking (Claude docs)',
 'https://platform.openai.com/docs/guides/distillation':'Supervised fine-tuning: distilling from a larger model (OpenAI)',
 'https://docs.litellm.ai/docs/proxy/users':'Budgets and spend limits (LiteLLM)',
 'https://openrouter.ai/docs/features/model-routing':'Auto Router (OpenRouter docs)',
 'https://docs.vllm.ai/en/latest/serving/openai_compatible_server.html':'Online serving (vLLM docs)',
 'https://docs.claude.com/en/docs/agents-and-tools/tool-use/implement-tool-use':'Define tools (Claude docs)',
 'https://docs.pydantic.dev/latest/':'Pydantic Validation documentation',
 'https://cloud.google.com/architecture/rate-limiting-strategies-techniques':'Manage traffic and load (Google Cloud Architecture Center)',
 'https://docs.statsig.com/experiments-plus/':'Experiments overview (Statsig docs)',
 'https://docs.docker.com/get-started/':'Docker: Learn and get started',
 'https://docs.langchain.com/langsmith/prompt-engineering':'Prompt and Context Hub (LangSmith)',
 'https://www.comet.com/docs/opik/prompt_engineering/prompt_management':'Prompt library (Opik)',
 'https://docs.github.com/en/code-security/secret-scanning/introduction/about-secret-scanning':'Secret scanning (GitHub Docs)',
 'https://docs.github.com/en/code-security/dependabot/dependabot-alerts/about-dependabot-alerts':'Dependabot alerts (GitHub Docs)',
 'https://owasp.org/www-project-developer-guide/release/foundations/security_principles/':'Principles of security (OWASP Developer Guide)',
 'https://docs.nvidia.com/nemo/guardrails/latest/index.html':'NVIDIA NeMo Guardrails overview',
 'https://langfuse.com/docs/evaluation/dataset-runs/remote-run':'Experiments via SDK (Langfuse)',
}
EXTRA={ # concept -> cleaned title for the search-found source we accept
 'Async Programming':"Python's asyncio: a hands-on walkthrough (Real Python)",'Clean Code':'Python style basics: PEP 8 (Stanford CS)','Logging':'Logging (The Hitchhiker\'s Guide to Python)',
 'Integration Testing':'Getting started with Testcontainers for Python','Ruff':'astral-sh/ruff on GitHub','Tokenization':'Byte-Pair Encoding tokenization (Hugging Face course)',
 'Transformer Architecture':'Attention Is All You Need (Google Research)','Self-Attention':'Coding self-attention from scratch (Sebastian Raschka)','Context Windows':'Long context (Gemini API)',
 'Temperature and Top-p':'LLM settings (Prompting Guide)','Prompt Engineering':'Prompt engineering (OpenAI API docs)','Token Estimation':'How to count tokens with tiktoken (OpenAI Cookbook)',
 'Hallucinations':'LLM hallucination: a comprehensive survey (arXiv)','Grounding with IDs':'What is citation-grounded extraction? (LlamaIndex)','Model Selection':'Beyond vibes: how to select the right LLM (AWS)',
 'KV Cache':'KV caching explained (Hugging Face)','Open vs Closed Models':'Open-weight vs closed-weight models (OpenRouter)','Free LLM APIs':'Awesome free LLM APIs (GitHub list)',
 'Fine-tuning with LoRA':'LoRA (Hugging Face PEFT)','Distillation':'MiniLLM: on-policy distillation of LLMs (arXiv)','Data Collection and Ingestion':'Build a RAG document ingestion pipeline (Ray docs)',
 'Document Parsing':'Docling project site','Chunking Strategies':'Chunking strategies for RAG (Weaviate)','Cosine Similarity':'Is cosine similarity of embeddings really about similarity? (arXiv)',
 'Vector Databases':'What is a vector database? (Databricks)','Metadata Filtering':'Graph metadata filtering for vector search in RAG (Neo4j)','BM25 Keyword Search':'Keyword search with BM25 (Weaviate docs)',
 'Reranking':'Cross-encoder reranker (LangChain docs)','Agentic RAG':'Traditional RAG vs agentic RAG (NVIDIA)','Citations':'Cited but not verified: evaluating source attribution (arXiv)',
 'Recall@k':'Evaluation metrics for search and recommendation (Weaviate)','HNSW Indexes':'What is HNSW? (MongoDB)','Query Rewriting':'Query rewriting for RAG (Meilisearch)',
 'HyDE':'Hypothetical Document Embeddings (Haystack docs)','Parent-Child Chunking':'ParentDocumentRetriever (LangChain reference)','GraphRAG':'Project GraphRAG (Microsoft Research)',
 'MRR and nDCG':'NDCG explained (Evidently AI)','Time to First Token':'LLM benchmarking metrics (NVIDIA NIM docs)','Multi-tenant Design':'Tenant isolation: SaaS architecture fundamentals (AWS)',
 'RAG vs Fine-tuning':'RAG vs fine-tuning (Red Hat)','CDNs':'Content delivery network (Wikipedia)','Semantic Caching':'Semantic caching for LLMs (Redis docs)',
 'Single-flight Locks':'Request coalescing with Go singleflight (Redowan Delowar)','Continuous Batching':'Continuous batching from first principles (Hugging Face)',
 'Speculative Decoding':'An introduction to speculative decoding (NVIDIA)','Batch Inference':'Batch API for LLM inference (Together AI)','Tool Execution Workflows':'Tool calling (AI SDK docs)',
 'ReAct Pattern':'ReAct: reasoning and acting in language models (Google Research)','State and Checkpoints':'Checkpoints (LangGraph reference)','Context Compaction':'Context compression (Google Agent Development Kit)',
 'Short-term Memory':'Short-term memory (LangChain docs)','Long-term Memory':'Long-term memory (LangChain docs)','Memory Retrieval':'Memory retrieval strategies for AI agents (Mem0)',
 'Reflection':'Reflexion (Prompting Guide)','Orchestrator-Worker Pattern':'Orchestrator workers (Claude Cookbook)','Multi-agent Handoffs':'Orchestration and handoffs (OpenAI docs)',
 'Parallel Steps':'Parallel tool use (Claude docs)','Skip the LLM When You Can':'When to use agents vs linear pipelines (Firecrawl)','Tool Call Validation':'Strict tool use (Claude docs)',
 'MCP vs API vs Tool Call':'MCP vs function calling: when to use which (Prefect)','A2A Protocol':'Announcing the Agent2Agent Protocol (Google Developers Blog)','Memory Consolidation':'RecMem: recurrence-based memory consolidation (arXiv)',
 'Explicit Memory ("Remember This")':'Memory in ChatGPT (OpenAI Help Center)','Conversation History Search':'Finding your chats, projects and files in ChatGPT (OpenAI Help Center)',
 'Memory Cold Start':'Personalized adaptive meta learning for cold-start users (AAAI)','Validate Memory Before Saving':'Agent persistent memory poisoning (promptfoo)','Checkpoint Pruning':'Checkpoint cleanup (LangChain forum)',
 'REST APIs':'What is a REST API? (Red Hat)','FastAPI':'First steps (FastAPI tutorial)','Streaming with SSE':'Server-sent events (MDN)','SQL':'PostgreSQL tutorial (Neon)',
 'Database Migrations with Alembic':'Alembic documentation','Authentication with JWT':'JSON Web Tokens (Auth0 docs)','Webhooks':'Best practices for webhook providers (webhooks.fyi)',
 'OAuth 2.0':'What is OAuth 2.0? (Auth0)','REST API Design':'Web API design best practices (Azure Architecture Center)','Layered Architecture':'Layered architecture (Software Architecture Patterns, O\'Reilly)',
 'SQL vs NoSQL':'Understanding SQL vs NoSQL databases (MongoDB)','Pagination':'Cursor pagination: how it works (Merge)','WebSockets':'WebSocket (MDN)','Message Queues':'Kafka vs RabbitMQ (AWS)',
 'Golden Datasets':'Golden dataset evaluation (Langfuse)','Error Analysis':'Why error analysis matters in AI evals (Hamel Husain)','LLM as a Judge':'A survey on LLM-as-a-Judge (arXiv)',
 'Synthetic Test Data':'Synthetic dataset generation for LLM evaluation (Langfuse)','Multi-turn Evals':'Multi-turn evaluation (DeepEval)','Multi-session Evals':'A cognitive-driven benchmark for multi-session dialogue memory (arXiv)',
 'Hallucination Detection':'Detecting hallucinations with LLM-as-a-judge (Datadog)','A/B Testing Prompts':'A/B testing for LLM prompts (Braintrust)','A/B Testing Models':'A/B testing LLM models in production (Traceloop)',
 'Opik':'Opik open-source AI observability (Comet)','Rubric Scoring':'Rubric-based evaluation (Ragas)','Tool Call Accuracy':'LLM agent evaluation metrics (Confident AI)',
 'Trajectory Evals':'AI agent evaluation: trajectory and tool calls (Langfuse)','Human Labeling':'Annotation queues (Datadog docs)','Prompt Drift Checks':'Prompt drift in agentic systems (Comet)',
 'OpenTelemetry for LLMs':'GenAI semantic conventions (OpenTelemetry on GitHub)','User Feedback Loops':'Using annotations to collect human feedback (Arize)','Interleaving':'Interleaving and counterfactual evaluation (arXiv)',
 'Multi-armed Bandits':'Introduction to multi-armed bandits (TensorFlow Agents)','Model Drift':'Concept drift (Wikipedia)','Prompt Injection':'LLM Prompt Injection Prevention Cheat Sheet (OWASP)',
 'Indirect Prompt Injection':'Defending against indirect prompt injection (NDSS Symposium)','Jailbreaks':'Jailbreaking and mitigation of vulnerabilities in LLMs (arXiv)','Input Guardrails':'Guardrail types (NVIDIA NeMo Guardrails)',
 'Output Validation':'Improper output handling is the new XSS (Auth0)','Data Privacy':'On protecting the data privacy of LLMs (ScienceDirect)','Least-privilege Tools':'Mitigate excessive agency in AI agents (Auth0)',
 'Authorization for Agents':'AI agent authentication and authorization (IETF draft)','Access Control in RAG':'RAG access control: enforcing document permissions (WorkOS)','Secrets Management':'Key Management Cheat Sheet (OWASP)',
 'OWASP Top 10 for LLMs':'OWASP Top 10 for LLM Applications (project page)','Fail-open vs Fail-closed':'Understanding fail open and fail closed (AuthZed)','Never Trust Client-sent History':'Don\'t trust the client? (Security Stack Exchange)',
 'API Key Rotation':'API key rotation best practices (GitGuardian)','Tool Sandboxing':'Code execution sandboxes for AI agents (Modal)','Red Teaming':'What is LLM red teaming? (DeepEval)',
 'CI/CD Pipelines':'What is a CI/CD pipeline? (Red Hat)','Eval Gates in CI':'promptfoo/promptfoo on GitHub','Serverless Functions':'AWS Lambda overview',
 'Infrastructure as Code':'What is infrastructure as code with Terraform? (HashiCorp)','Health Checks':'Liveness, readiness and startup probes (Kubernetes)','Prompt Versioning':'Prompt versioning in production (LaunchDarkly)',
 'Rollbacks':'Modern rollback strategies (Octopus Deploy)','Blue/Green Deployments':'What is blue green deployment? (Red Hat)','GPU Instances':'LLM inference on Cloud Run GPUs with vLLM (Google codelab)',
 'Ollama for Local Models':'Quickstart (Ollama docs)','Feature Flags':'Feature Flag (Martin Fowler)','Model Versioning':'Data and model versioning (Weights & Biases)',
 'Model Registry':'Log, load and register MLflow models (Databricks)','Experiment Tracking with MLflow':'ML experiment tracking (MLflow)','Container Image Scanning':'Scanning container images (Trivy)',
}
# December 2026, second round (docs/GAP_ANALYSIS.md): one more web-search source, picked by hand from
# each 3-source concept's own search results and checked live. concept -> (url, title)
EXTRA2={
 "Error Handling": ("https://lectures.scientific-python.org/intro/language/exceptions.html", "Exception handling in Python (Scientific Python Lectures)"),
 "Type Hints": ("https://typing.python.org/", "Static typing with Python (typing documentation)"),
 "Unit Testing with pytest": ("https://circleci.com/blog/pytest-python-testing/", "Pytest: automated testing for Python (CircleCI)"),
 "mypy": ("https://mypy-lang.org/", "mypy: optional static typing for Python (project site)"),
 "AI Coding Assistants (Claude Code)": ("https://blog.sshh.io/p/how-i-use-every-claude-code-feature", "How I use every Claude Code feature (Shrivu Shankar)"),
 "Linux and the Terminal": ("https://discourse.ubuntu.com/t/the-linux-command-line-for-beginners/14304", "The Linux command line for beginners (Ubuntu tutorials)"),
 "System Prompts": ("https://palantir.com/docs/foundry/aip/best-practices-prompt-engineering/", "Best practices for LLM prompt engineering (Palantir)"),
 "Few-shot Prompting": ("https://www.ibm.com/think/topics/few-shot-prompting", "What is few-shot prompting? (IBM)"),
 "Structured Outputs": ("https://docs.langchain.com/oss/python/langchain/structured-output", "Structured output (LangChain docs)"),
 "Token Pricing": ("https://www.llm-prices.com/", "LLM pricing calculator (llm-prices.com)"),
 "Chain of Thought": ("https://research.google/blog/language-models-perform-reasoning-via-chain-of-thought/", "Language models perform reasoning via chain of thought (Google Research)"),
 "Reasoning Models": ("https://docs.aws.amazon.com/bedrock/latest/userguide/claude-messages-extended-thinking.html", "Extended thinking (Amazon Bedrock docs)"),
 "Multimodal Inputs": ("https://aistudio.google.com/docs/image-understanding", "Image understanding (Gemini API)"),
 "QLoRA": ("https://proceedings.neurips.cc/paper_files/paper/2023/file/1feb87871436031bdc0f2beaa62a049b-Paper-Conference.pdf", "QLoRA: efficient finetuning of quantized LLMs (NeurIPS 2023)"),
 "Embeddings": ("https://docs.voyageai.com/docs/embeddings", "Text embeddings (Voyage AI docs)"),
 "pgvector": ("https://www.databricks.com/blog/what-is-pgvector", "What is pgvector? (Databricks)"),
 "Hybrid Search": ("https://weaviate.io/blog/hybrid-search-explained", "Hybrid search explained (Weaviate)"),
 "Recall@k": ("https://www.evidentlyai.com/ranking-metrics/precision-recall-at-k", "Precision and recall at K (Evidently AI)"),
 "Parent-Child Chunking": ("https://www.lancedb.com/blog/modified-rag-parent-document-bigger-chunk-retriever-62b3d1e79bc6", "Parent document and bigger chunk retrievers (LanceDB)"),
 "Model Routing": ("https://www.anyscale.com/blog/building-an-llm-router-for-high-quality-and-cost-effective-responses", "Building an LLM router for high-quality and cost-effective responses (Anyscale)"),
 "Token Budgets": ("https://mlflow.org/articles/token-budgeting-strategies/", "Token budgeting strategies for LLM apps and agents (MLflow)"),
 "Context Window Management": ("https://www.ibm.com/think/topics/context-window", "What is a context window? (IBM)"),
 "Timeouts": ("https://wa.aws.amazon.com/wellarchitected/2020-07-02T19-33-23/wat.question.REL_5.en.html", "Design interactions in a distributed system to mitigate failures (AWS Well-Architected)"),
 "Async Job Pipelines": ("https://engineering.hackerearth.com/2022/06/17/building-a-reliable-asynchronous-job-pipeline/", "Building a reliable asynchronous job pipeline (HackerEarth Engineering)"),
 "Multi-tenant Design": ("https://workos.com/blog/developers-guide-saas-multi-tenant-architecture", "The developer's guide to SaaS multi-tenant architecture (WorkOS)"),
 "LLM Gateways (LiteLLM)": ("https://www.litellm.ai/", "LiteLLM: open-source AI gateway and LLM proxy (project site)"),
 "Prefix Caching": ("https://llm-d.ai/blog/kvcache-wins-you-can-see", "KV-cache wins you can see (llm-d)"),
 "Throughput vs Latency": ("https://arxiv.org/abs/2403.02310", "Taming the throughput-latency tradeoff in LLM inference with Sarathi-Serve (arXiv)"),
 "Inference Serving with vLLM": ("https://vllm.ai/", "vLLM (project site)"),
 "Tool Calling": ("https://huggingface.co/docs/hugs/en/guides/function-calling", "Function calling (Hugging Face)"),
 "The Agent Loop": ("https://stevekinney.com/writing/agent-loops", "The anatomy of an agent loop (Steve Kinney)"),
 "Intent Classification": ("https://docs.nvidia.com/aiq-blueprint/2.0.0/architecture/agents/intent-classifier.html", "Intent classifier (NVIDIA AI-Q Blueprint docs)"),
 "MCP Servers": ("https://cloud.google.com/discover/what-is-model-context-protocol", "What is the Model Context Protocol? (Google Cloud)"),
 "MCP Clients": ("https://learn.microsoft.com/en-us/dotnet/ai/quickstarts/build-mcp-client", "Create a minimal MCP client using .NET (Microsoft Learn)"),
 "Context Engineering": ("https://manus.im/blog/Context-Engineering-for-AI-Agents-Lessons-from-Building-Manus", "Context engineering for AI agents: lessons from building Manus (Manus)"),
 "Memory Extraction": ("https://github.com/mem0ai/mem0", "mem0ai/mem0 on GitHub"),
 "Agent Skills": ("https://code.claude.com/docs/en/skills", "Extend Claude with skills (Claude Code docs)"),
 "OpenAI Agents SDK": ("https://openai.com/index/the-next-evolution-of-the-agents-sdk/", "Agents SDK (OpenAI)"),
 "Harness Engineering": ("https://www.langchain.com/blog/the-anatomy-of-an-agent-harness", "The anatomy of an agent harness (LangChain)"),
 "Async Memory Writes": ("https://github.com/langchain-ai/langmem", "langchain-ai/langmem on GitHub"),
 "Time-aware Memory": ("https://neo4j.com/blog/developer/graphiti-knowledge-graph-memory/", "Graphiti: knowledge graph memory for an agentic world (Neo4j)"),
 "Input Validation with Pydantic": ("https://github.com/pydantic/PYDANTIC", "pydantic/pydantic on GitHub"),
 "Rate Limiting": ("https://bytebytego.com/courses/system-design-interview/design-a-rate-limiter", "Design a rate limiter (ByteByteGo)"),
 "Idempotency Keys": ("https://brandur.org/idempotency-keys", "Implementing Stripe-like idempotency keys in Postgres (Brandur Leach)"),
 "Retries with Backoff": ("https://www.baeldung.com/resilience4j-backoff-jitter", "Better retries with exponential backoff and jitter (Baeldung)"),
 "Logging and Monitoring": ("https://grafana.com/docs/grafana/latest/fundamentals/intro-to-prometheus/", "What is Prometheus? (Grafana docs)"),
 "Error Tracking": ("https://sentry.io/for/python/", "Python error and performance monitoring (Sentry)"),
 "Failure Handling": ("https://docs.cloud.google.com/architecture/framework/reliability/graceful-degradation", "Design for graceful degradation (Google Cloud Architecture Center)"),
 "Synthetic Test Data": ("https://arxiv.org/html/2508.11758v1", "Can we evaluate RAGs with synthetic data? (arXiv)"),
 "Multi-turn Evals": ("https://langfuse.com/guides/cookbook/example_evaluating_multi_turn_conversations", "Evaluating multi-turn conversations (Langfuse)"),
 "Cost per Request": ("https://pydantic.dev/docs/logfire/cookbook/track-llm-cost/", "Track and alert on LLM cost (Pydantic Logfire)"),
 "P95 Latency": ("https://clickhouse.com/resources/engineering/tail-latency", "What is tail latency? (ClickHouse)"),
 "Judge Calibration": ("https://mlflow.org/articles/llm-judge-calibration/", "LLM judge calibration: measure, correct and report (MLflow)"),
 "Pairwise Comparison": ("https://aclanthology.org/2025.blackboxnlp-1.5.pdf", "Pairwise comparisons amplify biased preferences of LLM evaluators (ACL Anthology)"),
 "Answer Relevance": ("https://www.comet.com/docs/opik/evaluation/metrics/answer_relevance", "Answer relevance (Opik docs)"),
 "Prompt Drift Checks": ("https://docs.aws.amazon.com/prescriptive-guidance/latest/gen-ai-lifecycle-operational-excellence/prod-monitoring-drift.html", "Detecting drift in production applications (AWS)"),
 "Output Validation": ("https://portswigger.net/web-security/llm-attacks/lab-exploiting-insecure-output-handling-in-llms", "Lab: exploiting insecure output handling in LLMs (PortSwigger Web Security Academy)"),
 "Content Moderation": ("https://docs.cloud.google.com/natural-language/docs/moderating-text", "Moderate text (Google Cloud Natural Language API)"),
 "PII Redaction": ("https://learn.microsoft.com/en-gb/answers/questions/1691104/pii-detection-using-microsoft-presidio", "PII detection using Microsoft Presidio (Microsoft Learn)"),
 "Data Leakage": ("https://learn.snyk.io/lesson/sensitive-information-disclosure-llm/", "What is sensitive information disclosure in LLMs? (Snyk Learn)"),
 "Memory Poisoning": ("https://learn.microsoft.com/en-us/security/zero-trust/catalog-ai-attack-techniques/ai-memory-context-poisoning", "AI memory and context poisoning (Microsoft Learn)"),
 "MCP Server Trust": ("https://www.redhat.com/en/blog/model-context-protocol-mcp-understanding-security-risks-and-controls", "Model Context Protocol: understanding security risks and controls (Red Hat)"),
 "Docker": ("https://docker-curriculum.com/", "Docker curriculum (Prakhar Srivastav)"),
 "Cloud Deployment (AWS / GCP / Azure)": ("https://fastapi.tiangolo.com/deployment/cloud/", "Deploy FastAPI on cloud providers (FastAPI docs)"),
 "Rolling Deployments": ("https://octopus.com/devops/kubernetes-deployments/kubernetes-rolling-deployment/", "Kubernetes rolling deployment (Octopus Deploy)"),
 "Pipeline Orchestration with Airflow": ("https://www.astronomer.io/docs/airflow/custom-airflow-ui-docs-tutorial", "Write DAGs (Astronomer docs)"),
 "Dependency Scanning": ("https://pypi.org/project/pip-audit/0.0.5/", "pip-audit (PyPI)")
}
def clean_final(orig,final):
    if not final: return orig
    p=urlparse(final)
    if any(k in p.path for k in KEEPFRAG): return final
    if '#' in orig and urlparse(orig).path.rstrip('/')==p.path.rstrip('/'): return orig
    return urlunparse(p._replace(fragment=''))
out=[];nw=0
for c,rr in zip(C,R):
    srcs=[];seen=set();tit=set()
    for s in c['sources']:
        u=s['u']
        if u in DROP: continue
        t=TITLE.get(u,s['t'])
        if u in V and V[u]['status'] and V[u]['status']<400: u=clean_final(u,V[u]['final'])
        k=norm(u)
        if k in seen: continue
        seen.add(k);srcs.append({'t':t,'u':u})
    if c['name'] in EXTRA:
        for r in rr:
            if any(d in r['u'] for d in DENY): continue
            # pick the result that matched in the review list: first non-duplicate result
            if norm(r['u']) in seen: continue
            srcs.append({'t':EXTRA[c['name']],'u':r['u'],'w':1});nw+=1;break
    if c['name'] in EXTRA2:
        u,t=EXTRA2[c['name']]
        assert any(r['u']==u for r in rr),('not in this concept\'s search results',c['name'])
        if norm(u) not in seen: srcs.append({'t':t,'u':u,'w':1});seen.add(norm(u));nw+=1
    c2=dict(c);c2['sources']=srcs;out.append(c2)
few=[(c['name'],len(c['sources'])) for c in out if len(c['sources'])<3]
print('extras',nw,'few',few)
print('total sources',sum(len(c['sources']) for c in out))
json.dump(out,open(ROOT/'data/concepts_final.json','w'))
from collections import Counter
hosts=Counter(urlparse(s['u']).netloc.lower().removeprefix('www.') for c in out for s in c['sources'])
print(len(hosts))
json.dump(sorted(hosts),open(ROOT/'data/hosts.json','w'))
print(' '.join(sorted(hosts)))
