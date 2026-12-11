"""Concepts added after the December 2026 gap analysis (docs/GAP_ANALYSIS.md).

They are appended to the end of their chapters, so the codes of existing concepts do not change.
"""
from common import C

P = "LLMs"
C(P, "Supervised Fine-tuning (SFT)", "C",
  "Training a pretrained model further on example prompts paired with the exact responses you want, so it learns a format, tone or task.",
  "SFT is the first post-training step and the one most teams actually run: a few hundred to a few thousand high-quality input and output pairs, trained with a standard next-token loss on the response. It teaches behaviour and format well and new knowledge poorly, so pair it with retrieval for facts. Data quality beats volume, hold out an eval set before you start, and compare against a well-prompted base model so you know the run was worth it.",
  [("SFT Trainer (Hugging Face TRL)", "https://huggingface.co/docs/trl/sft_trainer"),
   ("Supervised fine-tuning (OpenAI API docs)", "https://developers.openai.com/api/docs/guides/supervised-fine-tuning"),
   ("Fine-tuning large language models (Hugging Face LLM course)", "https://huggingface.co/learn/llm-course/chapter11/1")],
  ["Fine-tuning with LoRA", "Preference Fine-tuning (RLHF, DPO)", "Golden Datasets", "RAG vs Fine-tuning"])
C(P, "Preference Fine-tuning (RLHF, DPO)", "A",
  "Tuning a model on pairs of better and worse answers so it learns what people prefer, not just what a correct answer looks like.",
  "RLHF trains a reward model on human rankings and then optimises the policy against it with reinforcement learning; DPO skips the reward model and learns directly from chosen and rejected pairs with a simple classification-style loss, which makes it far easier to run. Both come after SFT. The preference data is the product: decide what better means, collect pairs that show it, and watch for reward hacking such as longer but emptier answers.",
  [("DPO Trainer (Hugging Face TRL)", "https://huggingface.co/docs/trl/dpo_trainer"),
   ("Direct Preference Optimization (arXiv)", "https://arxiv.org/abs/2305.18290"),
   ("Training language models to follow instructions with human feedback (arXiv)", "https://arxiv.org/abs/2203.02155"),
   ("Illustrating RLHF (Hugging Face blog)", "https://huggingface.co/blog/rlhf")],
  ["Supervised Fine-tuning (SFT)", "Fine-tuning with LoRA", "Pairwise Comparison", "Human Labeling"])
C(P, "Model Merging", "A",
  "Combining the weights of several fine-tuned models of the same architecture into one model, without any further training.",
  "Merging methods such as linear averaging, SLERP and TIES add or interpolate the weight changes that each fine-tune made to a shared base, resolving sign conflicts between them. A merge can combine skills, for example a coding fine-tune with a chat fine-tune, for the cost of a few minutes on a CPU. Results are unpredictable, so treat every merge as a candidate model: run it through the same evals as anything else before it ships.",
  [("arcee-ai/mergekit on GitHub", "https://github.com/arcee-ai/mergekit"),
   ("Merge large language models with mergekit (Hugging Face blog)", "https://huggingface.co/blog/mlabonne/merge-models"),
   ("TIES-Merging: resolving interference when merging models (arXiv)", "https://arxiv.org/abs/2306.01708")],
  ["Fine-tuning with LoRA", "Model Versioning", "Open vs Closed Models"])
C(P, "Speech-to-Text and Text-to-Speech", "C",
  "Turning audio into text and text into natural speech, the two halves of every voice interface.",
  "A voice app is usually a pipeline: speech-to-text (Whisper and its successors) transcribes the user, the LLM answers, and text-to-speech reads the reply aloud. Latency adds up across the three, so stream at every stage, or use a speech-to-speech realtime model that handles audio end to end and supports interruptions. Plan for accents, background noise and numbers read aloud, and evaluate on real recordings rather than clean samples.",
  [("Speech to text (OpenAI API docs)", "https://developers.openai.com/api/docs/guides/speech-to-text"),
   ("Text to speech (OpenAI API docs)", "https://developers.openai.com/api/docs/guides/text-to-speech"),
   ("Realtime API (OpenAI API docs)", "https://developers.openai.com/api/docs/guides/realtime"),
   ("Robust speech recognition via large-scale weak supervision: Whisper (arXiv)", "https://arxiv.org/abs/2212.04356")],
  ["Multimodal Inputs", "Streaming Responses", "Time to First Token", "WebSockets"])
C(P, "Image Generation", "C",
  "Creating or editing images from a text prompt, and often from reference images, with diffusion or autoregressive image models.",
  "Hosted APIs take a prompt plus optional input images and masks, and return images at a chosen size and quality; open models run through libraries such as Diffusers. Treat outputs like any other model output: moderate prompts and results, store the prompt and seed so an image can be reproduced, and budget for cost and latency, which are far higher than for text. Edits and reference images usually beat rewording the prompt.",
  [("Image generation (OpenAI API docs)", "https://developers.openai.com/api/docs/guides/image-generation"),
   ("Image generation (Gemini API)", "https://aistudio.google.com/docs/image-generation"),
   ("Diffusers (Hugging Face)", "https://huggingface.co/docs/diffusers/index")],
  ["Multimodal Inputs", "Content Moderation", "Token Pricing"])
C(P, "Prompt Optimization (DSPy)", "A",
  "Letting an optimiser search for better instructions and few-shot examples against a metric, instead of hand-tuning prompts.",
  "DSPy describes an LLM program as modules with typed signatures, then compiles it: optimisers such as MIPROv2 propose instructions and pick demonstrations that score best on your training examples and metric. The result is a prompt you can re-optimise when the model or data changes. It only works as well as the metric and the examples, so build those first, and keep a held-out set to catch overfitting.",
  [("DSPy (project site)", "https://dspy.ai/"),
   ("Optimizers (DSPy docs)", "https://dspy.ai/learn/optimization/optimizers/"),
   ("DSPy: compiling declarative language model calls into self-improving pipelines (arXiv)", "https://arxiv.org/abs/2310.03714")],
  ["Prompt Engineering", "Few-shot Prompting", "Golden Datasets", "Rubric Scoring"])

P = "RAG"
C(P, "Embedding Model Selection", "C",
  "Choosing the embedding model for retrieval by measuring it on your own data, not just by its leaderboard rank.",
  "Leaderboards like MTEB compare models across many tasks and languages, which is a good shortlist but a poor final answer: retrieval on your documents and queries is what matters. Weigh dimensions (storage and speed), maximum input length, languages, price and whether you can self-host. Changing the model later means re-embedding the whole corpus, so run a small Recall@k comparison on real queries before committing.",
  [("MTEB leaderboard (Hugging Face)", "https://huggingface.co/spaces/mteb/leaderboard"),
   ("MTEB: Massive Text Embedding Benchmark (arXiv)", "https://arxiv.org/abs/2210.07316"),
   ("Sentence Transformers documentation", "https://sbert.net/")],
  ["Embeddings", "Recall@k", "Vector Databases", "Model Selection"])

P = "Agents"
C(P, "Context Rot", "C",
  "The drop in answer quality as the context grows longer, even when everything the model needs is somewhere in it.",
  "Models do not use long contexts uniformly: accuracy falls as input length grows, information in the middle is used less than at the edges, and irrelevant but similar text distracts more than random noise. Agents hit this as tool results and history pile up. Keep the context lean: retrieve rather than paste, summarise or compact old turns, and put the most important instructions and facts near the start or end.",
  [("Context rot: how increasing input tokens impacts LLM performance (Chroma Research)", "https://www.trychroma.com/research/context-rot"),
   ("Lost in the middle: how language models use long contexts (arXiv)", "https://arxiv.org/abs/2307.03172"),
   ("Effective context engineering for AI agents (Anthropic)", "https://www.anthropic.com/research/effective-context-engineering-for-ai-agents")],
  ["Context Windows", "Context Engineering", "Context Compaction", "Context Window Management"])
C(P, "MCP Transports", "C",
  "How an MCP client and server exchange messages: over a local process's stdin and stdout, or over HTTP for remote servers.",
  "The stdio transport launches the server as a subprocess and is the default for local tools on a developer's machine. Streamable HTTP serves MCP from a single endpoint that can stream responses with server-sent events, which is what hosted servers use, and it brings HTTP concerns with it: authorization through OAuth, origin checks and session handling. Pick stdio for local, trusted tools and HTTP when many users share one server.",
  [("Transports (MCP specification)", "https://modelcontextprotocol.io/specification/2025-06-18/basic/transports"),
   ("Authorization (MCP specification)", "https://modelcontextprotocol.io/specification/2025-06-18/basic/authorization"),
   ("modelcontextprotocol/python-sdk on GitHub", "https://github.com/modelcontextprotocol/python-sdk")],
  ["MCP Servers", "MCP Clients", "OAuth 2.0", "Streaming with SSE"])
C(P, "Computer Use Agents", "A",
  "Agents that operate a screen through screenshots, mouse and keyboard, so they can use software that has no API.",
  "The model sees a screenshot, decides on an action such as click, type or scroll, your code performs it, and the loop repeats. It is slow and error-prone next to an API, so reach for it only when no API exists, and prefer browser automation that reads the page structure when you can. Run it in an isolated VM or container with no access to anything you would not hand a stranger, and require approval before purchases, sends or deletes.",
  [("Computer use tool (Claude docs)", "https://platform.claude.com/docs/en/agents-and-tools/tool-use/computer-use-tool"),
   ("Computer use (OpenAI API docs)", "https://developers.openai.com/api/docs/guides/tools-computer-use"),
   ("microsoft/playwright-mcp on GitHub", "https://github.com/microsoft/playwright-mcp")],
  ["The Agent Loop", "Tool Sandboxing", "Human Approval for Actions", "Multimodal Inputs"])

P = "Evals"
C(P, "Perplexity and Language-Model Metrics", "C",
  "Measuring how well a model predicts text with cross-entropy and perplexity, the intrinsic metrics behind pretraining and fine-tuning.",
  "Cross-entropy is the average number of bits the model needs per token; perplexity is its exponential, roughly how many choices the model is torn between. Lower is better, but only between models with the same tokenizer on the same text. They are useful for tracking a fine-tune or spotting data a model has memorised, and say little about whether answers are helpful, so pair them with task evals.",
  [("Perplexity of fixed-length models (Hugging Face)", "https://huggingface.co/docs/transformers/perplexity"),
   ("Evaluation metrics for language modeling (The Gradient)", "https://thegradient.pub/understanding-evaluation-metrics-for-language-models/"),
   ("Evaluate (Hugging Face)", "https://huggingface.co/docs/evaluate/index")],
  ["Tokenization", "Supervised Fine-tuning (SFT)", "Reference-based and Functional Metrics"])
C(P, "Reference-based and Functional Metrics", "C",
  "Scoring outputs against a known answer (exact match, ROUGE, embedding similarity) or by running them (unit tests, pass@k).",
  "When a task has a right answer, deterministic checks are cheaper and steadier than an LLM judge: exact or fuzzy match for extraction, ROUGE or embedding similarity against a reference for summaries, and functional correctness for code, where the generated function must pass tests. pass@k estimates the chance that at least one of k samples passes. Overlap metrics reward wording, not meaning, so check them against human labels before trusting them.",
  [("Evaluate (Hugging Face)", "https://huggingface.co/docs/evaluate/index"),
   ("Evaluating large language models trained on code: HumanEval and pass@k (arXiv)", "https://arxiv.org/abs/2107.03374"),
   ("ROUGE: a package for automatic evaluation of summaries (ACL Anthology)", "https://aclanthology.org/W04-1013/")],
  ["Golden Datasets", "LLM as a Judge", "Repeat Runs for Flaky Results", "Perplexity and Language-Model Metrics"])
C(P, "Public Benchmarks and Leaderboards", "F",
  "Shared test suites and rankings that compare models on knowledge, reasoning, coding and human preference.",
  "Benchmarks such as those in HELM, and preference arenas built on pairwise human votes, are a fast way to shortlist models. They are not your use case: scores saturate, test data leaks into training, and small differences are noise. Read what a benchmark actually measures, prefer recent and contamination-resistant ones, and treat a leaderboard as the start of model selection, with your own evals as the decision.",
  [("HELM: holistic evaluation of language models (Stanford CRFM)", "https://crfm.stanford.edu/helm/"),
   ("Open LLM Leaderboard (Hugging Face)", "https://huggingface.co/spaces/open-llm-leaderboard/open_llm_leaderboard"),
   ("Chatbot Arena: an open platform for evaluating LLMs by human preference (arXiv)", "https://arxiv.org/abs/2403.04132")],
  ["Model Selection", "Pairwise Comparison", "Golden Datasets"])

P = "Security"
C(P, "System Prompt Leakage", "C",
  "Users extracting the hidden system prompt, and with it any secrets, rules or internal details written into it.",
  "Assume every system prompt can be read: a determined user will get it out with role-play, translation or a direct request, and filters only slow them down. So the fix is what you put in it. Keep credentials, connection strings and internal URLs out, never rely on the prompt to enforce permissions, and do authorization in code. Leaking the wording then becomes an inconvenience rather than an incident.",
  [("LLM07:2025 System Prompt Leakage (OWASP)", "https://genai.owasp.org/llmrisk/llm072025-system-prompt-leakage/"),
   ("Reduce prompt leak (Claude docs)", "https://platform.claude.com/docs/en/test-and-evaluate/strengthen-guardrails/reduce-prompt-leak"),
   ("LLM Prompt Injection Prevention Cheat Sheet (OWASP)", "https://cheatsheetseries.owasp.org/cheatsheets/LLM_Prompt_Injection_Prevention_Cheat_Sheet.html")],
  ["System Prompts", "Prompt Injection", "Secrets Management", "OWASP Top 10 for LLMs"])
C(P, "Vector and Embedding Weaknesses", "C",
  "Risks specific to RAG storage: leaking documents across users, poisoned entries, and text recovered from embeddings.",
  "A vector store holds sensitive data in a form that is easy to forget about. Without per-tenant filters, one user's query can retrieve another's documents; anyone who can write to the index can plant instructions that later reach the model; and embeddings can be inverted to recover much of the original text, so they deserve the same protection as the documents. Enforce access at query time, validate what gets indexed, and log retrievals.",
  [("LLM08:2025 Vector and Embedding Weaknesses (OWASP)", "https://genai.owasp.org/llmrisk/llm082025-vector-and-embedding-weaknesses/"),
   ("Text embeddings reveal (almost) as much as text (arXiv)", "https://arxiv.org/abs/2310.06816"),
   ("Multitenancy (Qdrant docs)", "https://qdrant.tech/documentation/manage-data/multitenancy/")],
  ["Access Control in RAG", "Multi-tenant Design", "Data Poisoning", "Vector Databases"])
C(P, "Unbounded Consumption", "C",
  "Letting users or agents run up tokens, compute and money without limit, through abuse, attack or a loop that never stops.",
  "LLM calls are expensive per request, so a token flood, a runaway agent or someone using your app as a free model API turns directly into cost and outages. Defend in layers: per-user rate limits and token budgets, caps on input size and output tokens, step limits on agents, spend alerts, and provider-side limits as the last line. Measure cost per user so abuse shows up before the invoice does.",
  [("LLM10:2025 Unbounded Consumption (OWASP)", "https://genai.owasp.org/llmrisk/llm102025-unbounded-consumption/"),
   ("Rate limits (OpenAI API docs)", "https://developers.openai.com/api/docs/guides/rate-limits"),
   ("Rate limits (Claude API docs)", "https://platform.claude.com/docs/en/api/rate-limits")],
  ["Rate Limiting", "Token Budgets", "Stop Conditions", "Cost per Request"])
C(P, "Model Supply Chain", "C",
  "Trusting the models, adapters, datasets and libraries you download, which can carry malicious code or hidden behaviour.",
  "Model files are code-adjacent: pickle-based checkpoints can execute arbitrary code when loaded, adapters and merges can hide backdoors, and popular names get typo-squatted. Prefer the safetensors format, pin exact revisions by hash, download from verified publishers, scan what you can, and keep a record of every model and dataset in production, as you would for software dependencies.",
  [("LLM03:2025 Supply Chain (OWASP)", "https://genai.owasp.org/llmrisk/llm032025-supply-chain/"),
   ("Safetensors (Hugging Face)", "https://huggingface.co/docs/safetensors/index"),
   ("Pickle scanning (Hugging Face Hub docs)", "https://huggingface.co/docs/hub/security-pickle")],
  ["Dependency Scanning", "Model Versioning", "Data Poisoning", "Model Registry"])
C(P, "OWASP Top 10 for Agentic Applications", "C",
  "OWASP's ranked list of the main security risks in autonomous agents, from goal hijacking to rogue agents.",
  "Released in December 2025, it covers what changes when a model can act: agent goal hijack, tool misuse, identity and privilege abuse, supply chain, unexpected code execution, memory and context poisoning, insecure inter-agent communication, cascading failures, human-agent trust exploitation and rogue agents. Use it as a design review checklist next to the LLM Top 10: map each risk to a control such as least privilege, sandboxing, approvals or monitoring.",
  [("OWASP Top 10 for Agentic Applications for 2026 (OWASP)", "https://genai.owasp.org/resource/owasp-top-10-for-agentic-applications-for-2026/"),
   ("Agentic AI: threats and mitigations (OWASP)", "https://genai.owasp.org/resource/agentic-ai-threats-and-mitigations/"),
   ("OWASP releases top 10 risks and mitigations for agentic AI security (OWASP)", "https://genai.owasp.org/2025/12/09/owasp-genai-security-project-releases-top-10-risks-and-mitigations-for-agentic-ai-security/")],
  ["OWASP Top 10 for LLMs", "Least-privilege Tools", "Memory Poisoning", "Tool Sandboxing"])
C(P, "Bias and Fairness", "F",
  "Making sure an AI feature does not treat people worse because of who they are, and measuring whether it does.",
  "Models absorb skews from their training data and can reproduce them in ranking, screening, moderation and generated text. Decide which groups and harms matter for your product, build eval sets that vary names, dialects and demographics while holding the task fixed, and compare outcomes across them. Fairness has several definitions that can conflict, so document which one you chose and why, and keep humans in decisions that affect people's lives.",
  [("AI Risk Management Framework (NIST)", "https://www.nist.gov/itl/ai-risk-management-framework"),
   ("Fairness (Google Machine Learning Crash Course)", "https://developers.google.com/machine-learning/crash-course/fairness"),
   ("Towards a standard for identifying and managing bias in AI (NIST)", "https://www.nist.gov/publications/towards-standard-identifying-and-managing-bias-artificial-intelligence")],
  ["Golden Datasets", "Human Labeling", "Content Moderation", "Red Teaming"])
C(P, "End-user IDs for Abuse Monitoring", "F",
  "Sending a stable, anonymised user identifier with each model request so abuse can be traced to one account.",
  "Providers accept a per-user identifier (for example a safety identifier or `metadata.user_id`) alongside the prompt. When someone misuses your app, the provider can flag or block that user instead of your whole API key, and you can find them in your own logs. Hash the internal ID so no personal data leaves your system, keep the mapping server side, and log the same ID in your traces.",
  [("Safety best practices (OpenAI API docs)", "https://developers.openai.com/api/docs/guides/safety-best-practices"),
   ("Safety checks (OpenAI API docs)", "https://developers.openai.com/api/docs/guides/safety-checks"),
   ("Messages API: metadata.user_id (Claude API docs)", "https://platform.claude.com/docs/en/api/messages")],
  ["Audit Logging", "Content Moderation", "Data Privacy", "Rate Limiting"])
