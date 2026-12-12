# AI Engineering Atlas

By Sawab Sarkavri. 264 concepts in 9 chapters, 983 sources on 240 websites.

Levels: **Foundation** (Start here. Ideas the rest of the chapter assumes.); **Core** (The working knowledge of a practising AI engineer.); **Advanced** (Deeper or more specialised topics, for when you hit the limits of the basics.)


## Chapter 1: Python: The ground everything else stands on.

Every model call, retriever and agent you ship is ordinary Python underneath. This chapter covers the language habits and tooling that keep AI code fast, typed, tested and easy for both people and coding agents to change: asyncio for I/O-heavy services, strict typing, pytest, and the modern Astral toolchain.


### 1.01 Async Programming (Foundation)

**Summary:** Writing code that waits on many I/O operations at once on a single thread, using an event loop and coroutines.

Python's asyncio runs coroutines cooperatively: each `await` hands control back to the event loop, which resumes whichever task has data ready. For AI services this is the default shape, because most time is spent waiting on model APIs, databases and vector stores rather than computing. Use asyncio.gather or TaskGroup to fan out independent calls, and keep CPU-bound work off the loop.

**Related concepts:** Blocking Calls in Async Code; Async and Await; Parallel Steps

**Sources:**
- [asyncio: Asynchronous I/O](https://docs.python.org/3/library/asyncio.html)
- [Coroutines and Tasks](https://docs.python.org/3/library/asyncio-task.html)
- [Concurrency and async / await (FastAPI)](https://fastapi.tiangolo.com/async/)
- [Python's asyncio: a hands-on walkthrough (Real Python)](https://realpython.com/async-io-python/)


### 1.02 OOP (Foundation)

**Summary:** Organising code around classes and objects that bundle state with the behaviour that operates on it.

Classes, inheritance, composition and protocols let you model clients, tools, retrievers and agents as interchangeable components. In AI codebases, favour composition and small interfaces (a `Retriever` protocol, a `Tool` base class) over deep inheritance trees, and reach for dataclasses or Pydantic models when an object is mostly data.

**Related concepts:** Clean Code; Type Hints; Layered Architecture

**Sources:**
- [Classes (Python tutorial)](https://docs.python.org/3/tutorial/classes.html)
- [dataclasses: Data Classes](https://docs.python.org/3/library/dataclasses.html)
- [Protocols and structural subtyping (typing spec)](https://typing.python.org/en/latest/spec/protocol.html)


### 1.03 Error Handling (Foundation)

**Summary:** Anticipating failure with exceptions, catching what you can recover from and surfacing the rest clearly.

Use try/except around operations that can fail for known reasons (network calls, parsing model output), raise specific exception types, and never swallow errors silently. LLM systems fail often and partially: rate limits, timeouts, malformed JSON. Good error handling turns those into retries, fallbacks or clean messages instead of a crashed request.

**Related concepts:** Retries with Backoff; Fallback for Bad Model Output; Failure Handling; Logging

**Sources:**
- [Errors and Exceptions (Python tutorial)](https://docs.python.org/3/tutorial/errors.html)
- [Built-in Exceptions](https://docs.python.org/3/builtins/exceptions.html)
- [Handling Errors (FastAPI)](https://fastapi.tiangolo.com/tutorial/handling-errors/)
- [Exception handling in Python (Scientific Python Lectures)](https://lectures.scientific-python.org/intro/language/exceptions.html)


### 1.04 Clean Code (Foundation)

**Summary:** Code that reads clearly, does one thing per unit, and is easy for the next person (or agent) to change safely.

Clear names, short functions, explicit dependencies and consistent style matter more in AI projects than usual, because prompts, tools and pipelines change weekly. PEP 8 gives the shared style; the Zen of Python gives the attitude. Code that an AI coding assistant can read and modify reliably is, in practice, code that a human can too.

**Related concepts:** Ruff; Type Hints; Layered Architecture

**Sources:**
- [PEP 8: Style Guide for Python Code](https://peps.python.org/pep-0008/)
- [PEP 20: The Zen of Python](https://peps.python.org/pep-0020/)
- [Google Python Style Guide](https://google.github.io/styleguide/pyguide.html)
- [Python style basics: PEP 8 (Stanford CS)](https://cs.stanford.edu/people/nick/py/python-style-basics.html)


### 1.05 Type Hints (Foundation)

**Summary:** Annotations that state what types functions accept and return, checked by tools rather than at runtime.

Type hints document intent and let checkers like mypy catch mistakes before they ship. They also power runtime validation in Pydantic and FastAPI, and they are what turns a Python function signature into a JSON schema for tool calling. Annotate public functions, use `TypedDict` or Pydantic models for structured payloads, and keep `Any` rare.

**Related concepts:** mypy; Input Validation with Pydantic; Structured Outputs

**Sources:**
- [typing: Support for type hints](https://docs.python.org/3/library/typing.html)
- [PEP 484: Type Hints](https://peps.python.org/pep-0484/)
- [Python Types Intro (FastAPI)](https://fastapi.tiangolo.com/python-types/)
- [Static typing with Python (typing documentation)](https://typing.python.org/)


### 1.06 Logging (Foundation)

**Summary:** Emitting structured, levelled records of what your program did so you can reconstruct events later.

The standard logging module gives loggers, handlers and levels. In production prefer structured (JSON) logs with request IDs so a single user request can be followed across services. Log model name, token counts and latency for every LLM call, but never log secrets or raw personal data.

**Related concepts:** Logging and Monitoring; Tracing; Audit Logging

**Sources:**
- [Logging HOWTO](https://docs.python.org/3/howto/logging.html)
- [logging: Logging facility for Python](https://docs.python.org/3/library/logging.html)
- [structlog documentation](https://www.structlog.org/en/stable/)
- [Logging (The Hitchhiker's Guide to Python)](https://docs.python-guide.org/writing/logging/)


### 1.07 Unit Testing with pytest (Foundation)

**Summary:** Testing small units of code in isolation with pytest's plain asserts, fixtures and parametrisation.

pytest discovers `test_*` functions, rewrites `assert` statements into rich failure messages, and uses fixtures to build reusable setup. For LLM apps, unit-test the deterministic parts (parsers, prompt builders, routing logic, tool argument validation) and mock the model client so tests are fast and free.

**Related concepts:** Integration Testing; Regression Evals in CI; CI/CD Pipelines

**Sources:**
- [pytest: Get Started](https://docs.pytest.org/en/stable/getting-started.html)
- [How to use fixtures](https://docs.pytest.org/en/stable/how-to/fixtures.html)
- [unittest.mock](https://docs.python.org/3/library/unittest.mock.html)
- [Pytest: automated testing for Python (CircleCI)](https://circleci.com/blog/pytest-python-testing/)


### 1.08 Integration Testing (Core)

**Summary:** Testing that components work together for real: API, database, cache and queues wired as in production.

Where unit tests mock dependencies, integration tests run them, often in throwaway containers. FastAPI's TestClient exercises the full request path; Testcontainers spins up real Postgres or Redis per test session. This is where you catch migration mistakes, serialisation bugs and transaction issues that mocks hide.

**Related concepts:** Unit Testing with pytest; Docker Compose; Database Migrations with Alembic

**Sources:**
- [Testing (FastAPI)](https://fastapi.tiangolo.com/tutorial/testing/)
- [Testcontainers for Python](https://testcontainers-python.readthedocs.io/en/latest/)
- [Good Integration Practices (pytest)](https://docs.pytest.org/en/stable/explanation/goodpractices.html)
- [Getting started with Testcontainers for Python](https://testcontainers.com/guides/getting-started-with-testcontainers-for-python/)


### 1.09 Git and GitHub (Foundation)

**Summary:** Version control for every change, and the collaboration platform built around branches and pull requests.

Git records history as commits on branches; GitHub adds pull requests, code review, Actions and issue tracking. Small commits with clear messages, a protected main branch and review before merge are the habits that make it safe to change prompts and pipelines quickly.

**Related concepts:** GitHub Actions; CI/CD Pipelines; Prompt Versioning

**Sources:**
- [Pro Git (book)](https://git-scm.com/book/en/v2)
- [GitHub Docs: Get started](https://docs.github.com/en/get-started)
- [Pull requests (GitHub Docs)](https://docs.github.com/en/pull-requests/reference/pull-requests)


### 1.10 uv (Foundation)

**Summary:** Astral's very fast Python package and project manager, replacing pip, venv, pip-tools and pyenv in one tool.

uv resolves and installs dependencies in seconds, manages Python versions, and keeps a lockfile (`uv.lock`) so every machine and CI run gets identical environments. `uv init`, `uv add` and `uv run` cover most daily work, and its speed makes rebuilding Docker images and CI caches far cheaper.

**Related concepts:** Ruff; Docker; Environment Configs

**Sources:**
- [uv documentation](https://docs.astral.sh/uv/)
- [Working on projects (uv)](https://docs.astral.sh/uv/guides/projects/)
- [astral-sh/uv on GitHub](https://github.com/astral-sh/uv)


### 1.11 Ruff (Foundation)

**Summary:** An extremely fast Python linter and formatter that replaces Flake8, isort, Black and dozens of plugins.

Ruff implements hundreds of lint rules and a Black-compatible formatter in a single Rust binary. Run it in pre-commit and CI so style and common bugs (unused imports, mutable defaults, bare excepts) never reach review. Configure it once in `pyproject.toml`.

**Related concepts:** uv; Clean Code; mypy

**Sources:**
- [Ruff documentation](https://docs.astral.sh/ruff/)
- [Ruff rules](https://docs.astral.sh/ruff/rules/)
- [The Ruff Formatter](https://docs.astral.sh/ruff/formatter/)
- [astral-sh/ruff on GitHub](https://github.com/astral-sh/ruff)


### 1.12 mypy (Core)

**Summary:** A static type checker that reads your type hints and reports inconsistencies without running the code.

mypy catches whole classes of bugs, such as passing `None` where a string is required or misusing a return value, before tests run. Start in permissive mode, then tighten with `--strict` per module. Pairs naturally with Pydantic models for LLM inputs and outputs.

**Related concepts:** Type Hints; Ruff; Input Validation with Pydantic

**Sources:**
- [mypy documentation](https://mypy.readthedocs.io/en/stable/)
- [Getting started (mypy)](https://mypy.readthedocs.io/en/stable/getting_started.html)
- [Type hints cheat sheet](https://mypy.readthedocs.io/en/stable/cheat_sheet_py3.html)
- [mypy: optional static typing for Python (project site)](https://mypy-lang.org/)


### 1.13 AI Coding Assistants (Claude Code) (Core)

**Summary:** Agentic tools that read your repository, run commands and edit code from natural-language instructions.

Claude Code works in the terminal and IDE: it explores files, plans changes, runs tests and iterates. You get the most from it with a clear CLAUDE.md describing project conventions, small well-scoped tasks, and a test suite it can run to check its own work. Treat it as a fast collaborator whose diffs you still review.

**Related concepts:** Harness Engineering; Agent Skills; Git and GitHub

**Sources:**
- [Claude Code overview](https://code.claude.com/docs/en/overview)
- [Best practices for Claude Code](https://code.claude.com/docs/en/best-practices)
- [Claude Code common workflows](https://code.claude.com/docs/en/common-workflows)
- [How I use every Claude Code feature (Shrivu Shankar)](https://blog.sshh.io/p/how-i-use-every-claude-code-feature)


### 1.14 Blocking Calls in Async Code (Core)

**Summary:** Synchronous I/O or heavy CPU inside a coroutine freezes the whole event loop and every request on it.

A single `requests.get`, `time.sleep` or synchronous database driver inside an `async def` handler stalls all concurrent users. Use async-native clients (httpx, asyncpg), move unavoidable blocking work to `asyncio.to_thread` or a process pool, and enable asyncio debug mode to find slow callbacks.

**Related concepts:** Async Programming; Async and Await; Throughput vs Latency

**Sources:**
- [Developing with asyncio](https://docs.python.org/3/library/asyncio-dev.html)
- [asyncio.to_thread and running in threads](https://docs.python.org/3/library/asyncio-task.html#running-in-threads)
- [Concurrency and async / await (FastAPI)](https://fastapi.tiangolo.com/async/)


### 1.15 Linux and the Terminal (Foundation)

**Summary:** The shell and command-line tools that every server, container and GPU box you deploy to will run on.

Navigating files, managing processes, reading logs, using pipes, ssh, environment variables and permissions are daily work when you deploy models. Most containers and cloud machines are Linux, and many debugging sessions happen over a remote shell.

**Related concepts:** Docker; GPU Instances; Git and GitHub

**Sources:**
- [The Linux command line for beginners (Ubuntu)](https://ubuntu.com/tutorials/command-line-for-beginners)
- [The Missing Semester of Your CS Education (MIT)](https://missing.csail.mit.edu/)
- [GNU Bash Reference Manual](https://www.gnu.org/software/bash/manual/bash.html)
- [The Linux command line for beginners (Ubuntu tutorials)](https://discourse.ubuntu.com/t/the-linux-command-line-for-beginners/14304)


## Chapter 2: LLMs: How they read, reason and bill you.

Before building on a model you need a working theory of it: how text becomes tokens, how attention spends a context window, how sampling shapes output, and how prompts, caching and model choice drive both quality and cost. The chapter ends with adapting models through LoRA, quantisation and distillation.


### 2.01 Tokenization (Foundation)

**Summary:** Splitting text into the sub-word units a model actually reads, prices and counts against its context window.

Modern LLMs use byte-pair encoding or similar schemes: common words become one token, rare words and many non-English scripts become several. Token counts drive cost, latency and context limits, so the same sentence can cost more in Kurdish or Arabic than in English. Always count with the provider's own tokenizer.

**Related concepts:** Token Estimation; Token Pricing; Context Windows

**Sources:**
- [Tokenizers summary (Hugging Face)](https://huggingface.co/docs/transformers/tokenizer_summary)
- [LLM Course: Tokenizers (Hugging Face)](https://huggingface.co/learn/llm-course/chapter2/4)
- [openai/tiktoken on GitHub](https://github.com/openai/tiktoken)
- [Byte-Pair Encoding tokenization (Hugging Face course)](https://huggingface.co/learn/llm-course/en/chapter6/5)


### 2.02 Transformer Architecture (Foundation)

**Summary:** The attention-based neural network design behind essentially every modern language model.

Introduced in 2017, the transformer replaces recurrence with stacked attention and feed-forward layers, which lets it train in parallel on enormous corpora. Decoder-only variants generate text one token at a time, each step attending over everything before it. Understanding the architecture explains context limits, KV caching and why inference is memory-bound.

**Related concepts:** Self-Attention; KV Cache; Tokenization

**Sources:**
- [Attention Is All You Need (arXiv)](https://arxiv.org/abs/1706.03762)
- [The Illustrated Transformer](https://jalammar.github.io/illustrated-transformer/)
- [LLM Course: How do Transformers work? (Hugging Face)](https://huggingface.co/learn/llm-course/chapter1/4)
- [Attention Is All You Need (Google Research)](https://research.google/pubs/attention-is-all-you-need/)


### 2.03 Self-Attention (Core)

**Summary:** The mechanism where each token computes weighted connections to every other token in its context.

Each token is projected into query, key and value vectors; similarity between queries and keys decides how much of each value flows into the output. Multiple heads learn different relationships in parallel. The cost grows with the square of sequence length, which is why long contexts are expensive and why attention kernels like FlashAttention matter.

**Related concepts:** Transformer Architecture; KV Cache; PagedAttention

**Sources:**
- [Attention Is All You Need (arXiv)](https://arxiv.org/abs/1706.03762)
- [The Illustrated Transformer](https://jalammar.github.io/illustrated-transformer/)
- [FlashAttention (arXiv)](https://arxiv.org/abs/2205.14135)
- [Coding self-attention from scratch (Sebastian Raschka)](https://sebastianraschka.com/blog/2023/self-attention-from-scratch.html)


### 2.04 Context Windows (Foundation)

**Summary:** The maximum number of tokens, input plus output, a model can consider in a single request.

Everything the model knows about the current task (system prompt, tools, history, retrieved documents) has to fit here. Bigger windows help, but quality degrades for information buried in the middle and cost scales with every token sent. Treat the window as a budget to manage, not a bucket to fill.

**Related concepts:** Context Window Management; Token Budgets; Context Engineering

**Sources:**
- [Context windows (Claude docs)](https://platform.claude.com/docs/en/build-with-claude/context-windows)
- [Lost in the Middle (arXiv)](https://arxiv.org/abs/2307.03172)
- [Prompting best practices: long context (Claude docs)](https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/claude-prompting-best-practices#long-context-prompting)
- [Long context (Gemini API)](https://aistudio.google.com/docs/long-context)


### 2.05 Temperature and Top-p (Foundation)

**Summary:** Sampling settings that control how random or deterministic the next-token choice is.

Temperature rescales the probability distribution: low values make the model pick likely tokens, high values spread choice out. Top-p (nucleus sampling) only samples from the smallest set of tokens whose probabilities add up to p. Use low temperature for extraction and classification, higher for brainstorming, and adjust one knob at a time.

**Related concepts:** Repeat Runs for Flaky Results; Structured Outputs

**Sources:**
- [The Curious Case of Neural Text Degeneration (arXiv)](https://arxiv.org/abs/1904.09751)
- [Generation strategies (Hugging Face)](https://huggingface.co/docs/transformers/generation_strategies)
- [Messages API reference (Claude docs)](https://platform.claude.com/docs/en/api/messages)
- [LLM settings (Prompting Guide)](https://www.promptingguide.ai/introduction/settings)


### 2.06 Prompt Engineering (Foundation)

**Summary:** Designing instructions, context and examples so a model reliably does what you intend.

Good prompts are clear and specific, give the model a role and the reasoning behind requirements, separate instructions from data (XML tags work well), and show the output format. Prompt engineering is empirical: write evals first, then iterate on the prompt against them.

**Related concepts:** System Prompts; Few-shot Prompting; Chain of Thought; Golden Datasets

**Sources:**
- [Prompt engineering overview (Claude docs)](https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/overview)
- [Prompt engineering guide (OpenAI)](https://developers.openai.com/api/docs/guides/prompt-engineering?api-mode=responses)
- [Prompt Engineering Guide (DAIR.AI)](https://www.promptingguide.ai/)
- [Prompt engineering (OpenAI API docs)](https://developers.openai.com/api/docs/guides/prompt-engineering)


### 2.07 System Prompts (Foundation)

**Summary:** The top-level instructions that set a model's role, rules and context for the whole conversation.

The system prompt is where you define persona, scope, tone, safety rules and tool usage policy. It is sent with every request, so it is the natural candidate for prompt caching. Keep it stable, versioned and tested; small edits can change behaviour across thousands of conversations.

**Related concepts:** Prompt Engineering; Prompt Caching; Prompt Versioning

**Sources:**
- [Prompting best practices: give Claude a role (Claude docs)](https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/claude-prompting-best-practices#give-claude-a-role)
- [Text generation: message roles (OpenAI)](https://developers.openai.com/api/docs/guides/text)
- [Prompt engineering overview (Claude docs)](https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/overview)
- [Best practices for LLM prompt engineering (Palantir)](https://palantir.com/docs/foundry/aip/best-practices-prompt-engineering/)


### 2.08 Few-shot Prompting (Foundation)

**Summary:** Showing the model a handful of input and output examples so it infers the pattern you want.

Examples communicate format, tone and edge-case handling more precisely than description alone. Pick diverse, representative examples, wrap them in clear delimiters, and watch for the model over-copying surface features. Few-shot is often the cheapest fix before considering fine-tuning.

**Related concepts:** Prompt Engineering; Fine-tuning with LoRA; Structured Outputs

**Sources:**
- [Prompting best practices: use examples effectively (Claude docs)](https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/claude-prompting-best-practices#use-examples-effectively)
- [Language Models are Few-Shot Learners (arXiv)](https://arxiv.org/abs/2005.14165)
- [Few-shot prompting (Prompting Guide)](https://www.promptingguide.ai/techniques/fewshot)
- [What is few-shot prompting? (IBM)](https://www.ibm.com/think/topics/few-shot-prompting)


### 2.09 Structured Outputs (Core)

**Summary:** Constraining a model to return machine-readable data that matches a schema, usually JSON.

Instead of parsing free text, you give the model a JSON schema (often generated from a Pydantic model) and the API constrains decoding so the output always validates. This makes LLM output safe to feed into code, databases and tools, and removes a whole category of retry logic.

**Related concepts:** Input Validation with Pydantic; Tool Call Validation; Fallback for Bad Model Output

**Sources:**
- [Structured outputs (OpenAI)](https://developers.openai.com/api/docs/guides/structured-outputs?api-mode=responses)
- [Structured outputs (Claude docs)](https://platform.claude.com/docs/en/build-with-claude/structured-outputs)
- [JSON Schema (Pydantic)](https://pydantic.dev/docs/validation/latest/concepts/json_schema/)
- [Structured output (LangChain docs)](https://docs.langchain.com/oss/python/langchain/structured-output)


### 2.10 Prompt Caching (Core)

**Summary:** Reusing the provider's computed state for a repeated prompt prefix to cut cost and latency on later calls.

When many requests share a long prefix (system prompt, tool definitions, a document), the provider can cache the processed prefix. Cached reads are billed at a small fraction of normal input price and return faster. Caching only works on exact prefix matches, which is why prompt order matters.

**Related concepts:** Cache-friendly Prompt Order; Prefix Caching; KV Cache; Cost Optimization

**Sources:**
- [Prompt caching (Claude docs)](https://platform.claude.com/docs/en/build-with-claude/prompt-caching)
- [Prompt caching (OpenAI)](https://developers.openai.com/api/docs/guides/prompt-caching)
- [Context caching (Gemini API)](https://aistudio.google.com/docs/caching)


### 2.11 Cache-friendly Prompt Order (Core)

**Summary:** Placing stable content first and volatile content last so the shared prefix stays identical across calls.

Put tools, the system prompt and long reference documents at the top; put the user's question, timestamps and per-request IDs at the end. Inserting a date or user name early in the prompt silently breaks every cache hit after it. Measure cache hit rates in usage metadata to confirm.

**Related concepts:** Prompt Caching; Prefix Caching; Context Engineering

**Sources:**
- [Prompt caching: how it works (Claude docs)](https://platform.claude.com/docs/en/build-with-claude/prompt-caching)
- [Prompt caching: structuring prompts (OpenAI)](https://developers.openai.com/api/docs/guides/prompt-caching)
- [Effective context engineering for AI agents (Anthropic)](https://www.anthropic.com/research/effective-context-engineering-for-ai-agents)


### 2.12 Token Pricing (Foundation)

**Summary:** Paying per million input and output tokens, with output typically several times more expensive than input.

Each provider publishes per-model rates for input, output, cached input and batch usage. Output tokens cost more because they are generated one at a time. Model choice, prompt length, caching and batching together can move cost by an order of magnitude for the same feature.

**Related concepts:** Token Estimation; Cost per Request; Cost Optimization; Batch Inference

**Sources:**
- [Pricing (Claude docs)](https://platform.claude.com/docs/en/about-claude/pricing)
- [API pricing (OpenAI)](https://openai.com/business/pricing/)
- [Gemini API pricing](https://aistudio.google.com/docs/pricing)
- [LLM pricing calculator (llm-prices.com)](https://www.llm-prices.com/)


### 2.13 Token Estimation (Foundation)

**Summary:** Predicting how many tokens a prompt and response will use before you send it.

Rough rules (about four English characters per token) are fine for planning, but budget checks and truncation should use the real tokenizer or the provider's token-counting endpoint. Estimation lets you trim context before hitting limits and forecast cost per feature.

**Related concepts:** Tokenization; Token Budgets; Token Pricing

**Sources:**
- [Token counting (Claude docs)](https://platform.claude.com/docs/en/build-with-claude/token-counting)
- [openai/tiktoken on GitHub](https://github.com/openai/tiktoken)
- [Count tokens (Gemini API)](https://aistudio.google.com/docs/tokens)
- [How to count tokens with tiktoken (OpenAI Cookbook)](https://developers.openai.com/cookbook/examples/how_to_count_tokens_with_tiktoken)


### 2.14 Hallucinations (Foundation)

**Summary:** Fluent, confident model output that is not supported by the input or by reality.

Models predict plausible text, not verified facts, so they can invent citations, APIs or numbers. Mitigations include grounding answers in retrieved sources, letting the model say it does not know, asking for quotes before claims, and checking outputs with evals. You reduce hallucinations; you rarely eliminate them.

**Related concepts:** Grounding with IDs; Hallucination Detection; Faithfulness; Citations

**Sources:**
- [Reduce hallucinations (Claude docs)](https://platform.claude.com/docs/en/test-and-evaluate/strengthen-guardrails/reduce-hallucinations)
- [Why language models hallucinate (OpenAI)](https://openai.com/index/why-language-models-hallucinate/)
- [A Survey on Hallucination in LLMs (arXiv)](https://arxiv.org/abs/2311.05232)
- [LLM hallucination: a comprehensive survey (arXiv)](https://arxiv.org/html/2510.06265v2)


### 2.15 Grounding with IDs (Core)

**Summary:** Giving each source passage an identifier and requiring the model to cite those IDs for every claim.

Wrap retrieved chunks as `<doc id="17">...</doc>` and ask the answer to reference IDs. Code can then check every cited ID exists, link it back to the original document, and flag claims with no citation. It turns fuzzy trust into something you can verify programmatically.

**Related concepts:** Citations; Hallucinations; Faithfulness

**Sources:**
- [Citations (Claude docs)](https://platform.claude.com/docs/en/build-with-claude/citations)
- [Reduce hallucinations (Claude docs)](https://platform.claude.com/docs/en/test-and-evaluate/strengthen-guardrails/reduce-hallucinations)
- [Grounding with Google Search (Gemini API)](https://aistudio.google.com/docs/google-search)
- [What is citation-grounded extraction? (LlamaIndex)](https://www.llamaindex.ai/glossary/citation-grounded-extraction)


### 2.16 Model Selection (Core)

**Summary:** Choosing the model that meets quality needs at acceptable cost and latency for each task.

Start with a capable model to prove the task is solvable, build an eval set, then try smaller and cheaper models against it. Different steps of a pipeline (classification, extraction, reasoning) often deserve different models. Leaderboards are hints; your own evals decide.

**Related concepts:** Model Routing; Open vs Closed Models; A/B Testing Models

**Sources:**
- [Choosing a model (Claude docs)](https://platform.claude.com/docs/en/about-claude/models/choosing-a-model)
- [Models (OpenAI)](https://developers.openai.com/api/docs/models)
- [LMArena leaderboard](https://arena.ai/leaderboard)
- [Beyond vibes: how to select the right LLM (AWS)](https://aws.amazon.com/blogs/machine-learning/beyond-vibes-how-to-properly-select-the-right-llm-for-the-right-task/)


### 2.17 KV Cache (Advanced)

**Summary:** Storing each token's attention keys and values so generation does not recompute the whole prefix every step.

Without the cache, generating token n means recomputing attention for all n-1 previous tokens. With it, each step only computes the new token. The cache grows with sequence length and batch size and is often the main GPU memory consumer, which is what PagedAttention and prefix caching optimise.

**Related concepts:** PagedAttention; Prefix Caching; Prompt Caching; Self-Attention

**Sources:**
- [KV cache strategies (Hugging Face)](https://huggingface.co/docs/transformers/kv_cache)
- [Mastering LLM Techniques: Inference Optimization (NVIDIA)](https://developer.nvidia.com/blog/mastering-llm-techniques-inference-optimization/)
- [Efficient Memory Management with PagedAttention (arXiv)](https://arxiv.org/abs/2309.06180)
- [KV caching explained (Hugging Face)](https://huggingface.co/blog/not-lain/kv-caching)


### 2.18 Chain of Thought (Core)

**Summary:** Prompting the model to reason step by step before giving its final answer.

Asking for intermediate reasoning improves accuracy on maths, logic and multi-step tasks because the model can condition later tokens on earlier work. Put the reasoning in a separate tag so you can strip it from the user-facing answer. Reasoning models now do much of this internally.

**Related concepts:** Reasoning Models; Prompt Engineering; ReAct Pattern

**Sources:**
- [Chain-of-Thought Prompting Elicits Reasoning (arXiv)](https://arxiv.org/abs/2201.11903)
- [Prompting best practices: thinking (Claude docs)](https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/claude-prompting-best-practices#leverage-thinking-and-interleaved-thinking-capabilities)
- [Chain-of-thought prompting (Prompting Guide)](https://www.promptingguide.ai/techniques/cot)
- [Language models perform reasoning via chain of thought (Google Research)](https://research.google/blog/language-models-perform-reasoning-via-chain-of-thought/)


### 2.19 Reasoning Models (Core)

**Summary:** Models trained to think at length before answering, trading extra tokens and latency for accuracy.

Reasoning or extended-thinking models produce a hidden or summarised chain of thought, often controlled by a thinking budget or effort setting. They excel at maths, code and planning, but cost more per request and are overkill for simple extraction. Route to them only where evals show a gain.

**Related concepts:** Chain of Thought; Model Routing; Planning

**Sources:**
- [Extended thinking (Claude docs)](https://platform.claude.com/docs/en/build-with-claude/extended-thinking)
- [Reasoning models (OpenAI)](https://developers.openai.com/api/docs/guides/reasoning?api-mode=responses)
- [DeepSeek-R1 (arXiv)](https://arxiv.org/abs/2501.12948)
- [Extended thinking (Amazon Bedrock docs)](https://docs.aws.amazon.com/bedrock/latest/userguide/claude-messages-extended-thinking.html)


### 2.20 Multimodal Inputs (Core)

**Summary:** Sending images, PDFs, audio or video alongside text so the model can reason across them.

Vision-capable models read screenshots, charts, scanned forms and photos directly, which can replace brittle OCR pipelines. Images cost tokens based on resolution, so resize to what the task needs. PDFs can often be sent natively with both text and page images.

**Related concepts:** Document Parsing; Token Pricing

**Sources:**
- [Vision (Claude docs)](https://platform.claude.com/docs/en/build-with-claude/vision)
- [PDF support (Claude docs)](https://platform.claude.com/docs/en/build-with-claude/pdf-support)
- [Images and vision (OpenAI)](https://developers.openai.com/api/docs/guides/images-vision?api-mode=responses)
- [Image understanding (Gemini API)](https://aistudio.google.com/docs/image-understanding)


### 2.21 Open vs Closed Models (Core)

**Summary:** Weights you can download and run yourself versus models only reachable through a vendor's API.

Open-weight models (Llama, Qwen, Mistral, Gemma, DeepSeek) give control over data, fine-tuning and deployment, at the cost of running infrastructure. Closed API models usually lead on capability and need no ops. Many teams use both: APIs for hard reasoning, open models for high-volume or private workloads.

**Related concepts:** Ollama for Local Models; GPU vs API Cost; Model Selection

**Sources:**
- [Hugging Face Hub: Models](https://huggingface.co/models)
- [Open LLM Leaderboard (Hugging Face)](https://huggingface.co/spaces/open-llm-leaderboard/open_llm_leaderboard?__theme=system)
- [The Open Source AI Definition (OSI)](https://opensource.org/ai/open-source-ai-definition)
- [Open-weight vs closed-weight models (OpenRouter)](https://openrouter.ai/blog/insights/open-weight-vs-closed-weight-models/)


### 2.22 Free LLM APIs (Foundation)

**Summary:** Provider tiers and platforms that let you prototype with capable models at no cost, within rate limits.

Google AI Studio, Groq, OpenRouter's free models and Hugging Face inference credits make it possible to learn and prototype without a bill. Expect strict rate limits, changing model lists and terms that may allow your data to be used for training, so keep them out of production and away from sensitive data.

**Related concepts:** Provider Rate Limits; Data Privacy; Open vs Closed Models

**Sources:**
- [Gemini API pricing and free tier](https://aistudio.google.com/docs/pricing)
- [Groq rate limits](https://console.groq.com/docs/rate-limits)
- [OpenRouter: free models](https://openrouter.ai/models?max_price=0)
- [Awesome free LLM APIs (GitHub list)](https://github.com/mnfst/awesome-free-llm-apis)


### 2.23 Fine-tuning with LoRA (Advanced)

**Summary:** Adapting a model by training small low-rank matrices added to its layers instead of all its weights.

LoRA freezes the base model and learns two thin matrices per targeted layer, cutting trainable parameters by orders of magnitude. Adapters are small files you can swap per task or customer. Fine-tune for style, format or domain behaviour; use RAG for knowledge that changes.

**Related concepts:** QLoRA; RAG vs Fine-tuning; Quantization

**Sources:**
- [LoRA: Low-Rank Adaptation (arXiv)](https://arxiv.org/abs/2106.09685)
- [PEFT: LoRA (Hugging Face)](https://huggingface.co/docs/peft/main/en/conceptual_guides/lora)
- [Unsloth documentation](https://unsloth.ai/docs)
- [LoRA (Hugging Face PEFT)](https://huggingface.co/docs/peft/en/package_reference/lora)


### 2.24 QLoRA (Advanced)

**Summary:** LoRA training on top of a base model quantised to 4 bits, so large models fit on a single GPU.

QLoRA stores the frozen base in 4-bit NormalFloat, uses double quantisation and paged optimisers, and trains LoRA adapters in higher precision. It made fine-tuning 30B to 70B models possible on one consumer or workstation GPU with little quality loss.

**Related concepts:** Fine-tuning with LoRA; Quantization; GPU Instances

**Sources:**
- [QLoRA: Efficient Finetuning of Quantized LLMs (arXiv)](https://arxiv.org/abs/2305.14314)
- [Making LLMs accessible with bitsandbytes and QLoRA (Hugging Face)](https://huggingface.co/blog/4bit-transformers-bitsandbytes)
- [bitsandbytes documentation](https://huggingface.co/docs/bitsandbytes/main/en/index)
- [QLoRA: efficient finetuning of quantized LLMs (NeurIPS 2023)](https://proceedings.neurips.cc/paper_files/paper/2023/file/1feb87871436031bdc0f2beaa62a049b-Paper-Conference.pdf)


### 2.25 Quantization (Advanced)

**Summary:** Storing model weights (and sometimes activations) in fewer bits to shrink memory and speed up inference.

Going from 16-bit to 8-bit or 4-bit roughly halves or quarters memory, letting bigger models run on smaller GPUs or laptops. Methods like GPTQ, AWQ and GGUF formats trade a small accuracy loss for large efficiency gains. Always re-run your evals after quantising.

**Related concepts:** QLoRA; Ollama for Local Models; Inference Serving with vLLM

**Sources:**
- [Quantization overview (Hugging Face Transformers)](https://huggingface.co/docs/transformers/main/en/quantization/overview)
- [AWQ: Activation-aware Weight Quantization (arXiv)](https://arxiv.org/abs/2306.00978)
- [Quantization (vLLM docs)](https://docs.vllm.ai/en/latest/features/quantization/)


### 2.26 Distillation (Advanced)

**Summary:** Training a smaller student model to imitate a larger teacher model's outputs.

The student learns from the teacher's soft probabilities or generated answers, capturing much of its behaviour at a fraction of the size and cost. In LLM practice this often means generating high-quality synthetic data with a frontier model and fine-tuning a small open model on it. Check provider terms before distilling from their outputs.

**Related concepts:** Fine-tuning with LoRA; Synthetic Test Data; Cost Optimization

**Sources:**
- [Distilling the Knowledge in a Neural Network (arXiv)](https://arxiv.org/abs/1503.02531)
- [Supervised fine-tuning: distilling from a larger model (OpenAI)](https://developers.openai.com/api/docs/guides/supervised-fine-tuning#distilling-from-a-larger-model)
- [DistilBERT (arXiv)](https://arxiv.org/abs/1910.01108)
- [MiniLLM: on-policy distillation of LLMs (arXiv)](https://arxiv.org/pdf/2306.08543)


### 2.27 Supervised Fine-tuning (SFT) (Core)

**Summary:** Training a pretrained model further on example prompts paired with the exact responses you want, so it learns a format, tone or task.

SFT is the first post-training step and the one most teams actually run: a few hundred to a few thousand high-quality input and output pairs, trained with a standard next-token loss on the response. It teaches behaviour and format well and new knowledge poorly, so pair it with retrieval for facts. Data quality beats volume, hold out an eval set before you start, and compare against a well-prompted base model so you know the run was worth it.

**Related concepts:** Fine-tuning with LoRA; Preference Fine-tuning (RLHF, DPO); Golden Datasets; RAG vs Fine-tuning

**Sources:**
- [SFT Trainer (Hugging Face TRL)](https://huggingface.co/docs/trl/sft_trainer)
- [Supervised fine-tuning (OpenAI API docs)](https://developers.openai.com/api/docs/guides/supervised-fine-tuning)
- [Fine-tuning large language models (Hugging Face LLM course)](https://huggingface.co/learn/llm-course/chapter11/1)


### 2.28 Preference Fine-tuning (RLHF, DPO) (Advanced)

**Summary:** Tuning a model on pairs of better and worse answers so it learns what people prefer, not just what a correct answer looks like.

RLHF trains a reward model on human rankings and then optimises the policy against it with reinforcement learning; DPO skips the reward model and learns directly from chosen and rejected pairs with a simple classification-style loss, which makes it far easier to run. Both come after SFT. The preference data is the product: decide what better means, collect pairs that show it, and watch for reward hacking such as longer but emptier answers.

**Related concepts:** Supervised Fine-tuning (SFT); Fine-tuning with LoRA; Pairwise Comparison; Human Labeling

**Sources:**
- [DPO Trainer (Hugging Face TRL)](https://huggingface.co/docs/trl/dpo_trainer)
- [Direct Preference Optimization (arXiv)](https://arxiv.org/abs/2305.18290)
- [Training language models to follow instructions with human feedback (arXiv)](https://arxiv.org/abs/2203.02155)
- [Illustrating RLHF (Hugging Face blog)](https://huggingface.co/blog/rlhf)


### 2.29 Model Merging (Advanced)

**Summary:** Combining the weights of several fine-tuned models of the same architecture into one model, without any further training.

Merging methods such as linear averaging, SLERP and TIES add or interpolate the weight changes that each fine-tune made to a shared base, resolving sign conflicts between them. A merge can combine skills, for example a coding fine-tune with a chat fine-tune, for the cost of a few minutes on a CPU. Results are unpredictable, so treat every merge as a candidate model: run it through the same evals as anything else before it ships.

**Related concepts:** Fine-tuning with LoRA; Model Versioning; Open vs Closed Models

**Sources:**
- [arcee-ai/mergekit on GitHub](https://github.com/arcee-ai/mergekit)
- [Merge large language models with mergekit (Hugging Face blog)](https://huggingface.co/blog/mlabonne/merge-models)
- [TIES-Merging: resolving interference when merging models (arXiv)](https://arxiv.org/abs/2306.01708)


### 2.30 Speech-to-Text and Text-to-Speech (Core)

**Summary:** Turning audio into text and text into natural speech, the two halves of every voice interface.

A voice app is usually a pipeline: speech-to-text (Whisper and its successors) transcribes the user, the LLM answers, and text-to-speech reads the reply aloud. Latency adds up across the three, so stream at every stage, or use a speech-to-speech realtime model that handles audio end to end and supports interruptions. Plan for accents, background noise and numbers read aloud, and evaluate on real recordings rather than clean samples.

**Related concepts:** Multimodal Inputs; Streaming Responses; Time to First Token; WebSockets

**Sources:**
- [Speech to text (OpenAI API docs)](https://developers.openai.com/api/docs/guides/speech-to-text)
- [Text to speech (OpenAI API docs)](https://developers.openai.com/api/docs/guides/text-to-speech)
- [Realtime API (OpenAI API docs)](https://developers.openai.com/api/docs/guides/realtime)
- [Robust speech recognition via large-scale weak supervision: Whisper (arXiv)](https://arxiv.org/abs/2212.04356)


### 2.31 Image Generation (Core)

**Summary:** Creating or editing images from a text prompt, and often from reference images, with diffusion or autoregressive image models.

Hosted APIs take a prompt plus optional input images and masks, and return images at a chosen size and quality; open models run through libraries such as Diffusers. Treat outputs like any other model output: moderate prompts and results, store the prompt and seed so an image can be reproduced, and budget for cost and latency, which are far higher than for text. Edits and reference images usually beat rewording the prompt.

**Related concepts:** Multimodal Inputs; Content Moderation; Token Pricing

**Sources:**
- [Image generation (OpenAI API docs)](https://developers.openai.com/api/docs/guides/image-generation)
- [Image generation (Gemini API)](https://aistudio.google.com/docs/image-generation)
- [Diffusers (Hugging Face)](https://huggingface.co/docs/diffusers/index)


### 2.32 Prompt Optimization (DSPy) (Advanced)

**Summary:** Letting an optimiser search for better instructions and few-shot examples against a metric, instead of hand-tuning prompts.

DSPy describes an LLM program as modules with typed signatures, then compiles it: optimisers such as MIPROv2 propose instructions and pick demonstrations that score best on your training examples and metric. The result is a prompt you can re-optimise when the model or data changes. It only works as well as the metric and the examples, so build those first, and keep a held-out set to catch overfitting.

**Related concepts:** Prompt Engineering; Few-shot Prompting; Golden Datasets; Rubric Scoring

**Sources:**
- [DSPy (project site)](https://dspy.ai/current/)
- [Optimizers (DSPy docs)](https://dspy.ai/learn/optimization/optimizers/)
- [DSPy: compiling declarative language model calls into self-improving pipelines (arXiv)](https://arxiv.org/abs/2310.03714)


## Chapter 3: RAG: The right page at the right moment.

Retrieval-augmented generation grounds answers in your own documents. Quality is decided long before the prompt: in parsing, chunking, embeddings, hybrid search and reranking, and in measuring retrieval with recall, MRR and nDCG rather than intuition.


### 3.01 Data Collection and Ingestion (Foundation)

**Summary:** Gathering source content and loading it into your retrieval system on a repeatable schedule.

Ingestion covers connectors (file shares, wikis, tickets, websites), deduplication, change detection and re-indexing. A RAG system is only as good and as fresh as what it ingested, so treat this as a data pipeline with monitoring, not a one-off script.

**Related concepts:** Document Parsing; Chunking Strategies; Pipeline Orchestration with Airflow

**Sources:**
- [Retrieval-Augmented Generation for Knowledge-Intensive NLP (arXiv)](https://arxiv.org/abs/2005.11401)
- [LlamaIndex: Loading data](https://developers.llamaindex.ai/python/framework/module_guides/loading/)
- [LangChain: Document loaders](https://docs.langchain.com/oss/python/integrations/document_loaders)
- [Build a RAG document ingestion pipeline (Ray docs)](https://docs.ray.io/en/latest/_collections/ray-overview/examples/e2e-rag/notebooks/01_%28Optional%29_Regular_Document_Processing_Pipeline.html)


### 3.02 Document Parsing (Core)

**Summary:** Turning PDFs, slides, HTML and scans into clean text and structure an LLM can use.

Tables, multi-column layouts, headers and footers and scanned pages break naive text extraction. Layout-aware parsers (Docling, Unstructured, LlamaParse) recover headings, tables and reading order, which directly improves chunk quality and retrieval accuracy.

**Related concepts:** Data Collection and Ingestion; Chunking Strategies; Multimodal Inputs

**Sources:**
- [Docling documentation](https://docling-project.github.io/docling/)
- [Unstructured: Partitioning](https://docs.unstructured.io/open-source/core-functionality/partitioning)
- [PDF support (Claude docs)](https://platform.claude.com/docs/en/build-with-claude/pdf-support)
- [Docling project site](https://docling.ai/)


### 3.03 Chunking Strategies (Core)

**Summary:** Splitting documents into retrievable pieces whose size and boundaries preserve meaning.

Fixed-size chunks with overlap are a baseline; recursive splitting on headings and paragraphs, semantic chunking and structure-aware splitting usually do better. Too small loses context, too large dilutes relevance and wastes tokens. Tune chunk size against retrieval evals, not intuition.

**Related concepts:** Parent-Child Chunking; Contextual Retrieval; Embeddings

**Sources:**
- [Chunking strategies for LLM applications (Pinecone)](https://www.pinecone.io/learn/chunking-strategies/)
- [LangChain: Text splitters](https://docs.langchain.com/oss/python/integrations/splitters)
- [Evaluating chunking strategies (Chroma research)](https://www.trychroma.com/research/evaluating-chunking)
- [Chunking strategies for RAG (Weaviate)](https://weaviate.io/blog/chunking-strategies-for-rag)


### 3.04 Embeddings (Foundation)

**Summary:** Dense vectors that place text with similar meaning near each other in a shared space.

An embedding model maps a chunk or query to a vector of a few hundred to a few thousand numbers. Retrieval becomes nearest-neighbour search. Model choice matters, especially for non-English text, so check multilingual benchmarks like MTEB and test on your own queries.

**Related concepts:** Cosine Similarity; Vector Databases; Hybrid Search

**Sources:**
- [Vector embeddings (OpenAI)](https://developers.openai.com/api/docs/guides/embeddings)
- [Embeddings (Claude docs)](https://platform.claude.com/docs/en/build-with-claude/embeddings)
- [MTEB leaderboard (Hugging Face)](https://huggingface.co/spaces/mteb/leaderboard)
- [Text embeddings (Voyage AI docs)](https://docs.voyageai.com/docs/embeddings)


### 3.05 Cosine Similarity (Foundation)

**Summary:** A score of how closely two vectors point in the same direction, ignoring their length.

Cosine similarity is the dot product of two vectors divided by their magnitudes, ranging from -1 to 1. For normalised embeddings it equals the dot product, which is why many vector databases offer both. It measures closeness in meaning, not truth or relevance to intent.

**Related concepts:** Embeddings; HNSW Indexes

**Sources:**
- [Cosine similarity (scikit-learn)](https://scikit-learn.org/stable/modules/metrics.html#cosine-similarity)
- [Vector similarity explained (Pinecone)](https://www.pinecone.io/learn/vector-similarity/)
- [Embeddings FAQ: which distance function (OpenAI)](https://developers.openai.com/api/docs/guides/embeddings)
- [Is cosine similarity of embeddings really about similarity? (arXiv)](https://arxiv.org/abs/2403.05440)


### 3.06 Vector Databases (Core)

**Summary:** Stores built to index embeddings and answer approximate nearest-neighbour queries at scale.

Qdrant, Weaviate, Milvus, Pinecone and Postgres with pgvector store vectors with metadata, build ANN indexes and support filtering and hybrid search. Choose based on scale, filtering needs, operational fit and whether you already run Postgres.

**Related concepts:** pgvector; HNSW Indexes; Metadata Filtering

**Sources:**
- [What is a vector database? (Pinecone)](https://www.pinecone.io/learn/vector-database/)
- [Qdrant documentation: Overview](https://qdrant.tech/documentation/overview/)
- [Weaviate documentation](https://docs.weaviate.io/weaviate)
- [What is a vector database? (Databricks)](https://www.databricks.com/blog/what-is-vector-database)


### 3.07 pgvector (Core)

**Summary:** A PostgreSQL extension that adds a vector type, distance operators and HNSW and IVFFlat indexes.

pgvector lets you keep embeddings next to your relational data, join them with users and permissions, and use transactions and backups you already have. For many products up to tens of millions of vectors it removes the need for a separate vector database.

**Related concepts:** Vector Databases; HNSW Indexes; SQL; Access Control in RAG

**Sources:**
- [pgvector/pgvector on GitHub](https://github.com/pgvector/pgvector)
- [pgvector: Embeddings and vector similarity (Supabase)](https://supabase.com/docs/guides/database/extensions/pgvector)
- [Neon docs: The pgvector extension](https://neon.com/docs/extensions/pgvector)
- [What is pgvector? (Databricks)](https://www.databricks.com/blog/what-is-pgvector)


### 3.08 Metadata Filtering (Core)

**Summary:** Restricting vector search to chunks whose attributes (tenant, date, type, language) match a condition.

Store attributes with each chunk and filter during search, not after, so the top-k results are all eligible. Filters enforce scoping and permissions and improve precision, for example only searching documents in Badini or only policies from this year.

**Related concepts:** Access Control in RAG; Multi-tenant Design; Vector Databases

**Sources:**
- [Filtering (Qdrant)](https://qdrant.tech/documentation/search/filtering/)
- [Filter by metadata (Pinecone)](https://docs.pinecone.io/guides/search/filter-by-metadata)
- [Filtering (pgvector README)](https://github.com/pgvector/pgvector#filtering)
- [Graph metadata filtering for vector search in RAG (Neo4j)](https://neo4j.com/blog/developer/graph-metadata-filtering-vector-search-rag/)


### 3.09 BM25 Keyword Search (Foundation)

**Summary:** A classic ranking function that scores documents by term frequency, rarity and length.

BM25 excels at exact terms that embeddings blur: product codes, names, error messages, rare jargon. It is cheap, explainable and available in Elasticsearch, OpenSearch, Postgres extensions and many vector databases. It remains a strong baseline that pure vector search often fails to beat.

**Related concepts:** Hybrid Search; Contextual Retrieval

**Sources:**
- [Okapi BM25 (Wikipedia)](https://en.wikipedia.org/wiki/Okapi_BM25)
- [Practical BM25: How shards affect relevance (Elastic)](https://www.elastic.co/blog/practical-bm25-part-1-how-shards-affect-relevance-scoring-in-elasticsearch)
- [The Probabilistic Relevance Framework: BM25 and Beyond](https://www.staff.city.ac.uk/~sbrp622/papers/foundations_bm25_review.pdf)
- [Keyword search with BM25 (Weaviate docs)](https://docs.weaviate.io/weaviate/concepts/search/keyword-search)


### 3.10 Hybrid Search (Core)

**Summary:** Combining keyword (sparse) and vector (dense) retrieval so each covers the other's blind spots.

Run BM25 and vector search in parallel and merge results, typically with Reciprocal Rank Fusion. Hybrid search consistently outperforms either alone on real queries that mix exact identifiers with fuzzy intent.

**Related concepts:** BM25 Keyword Search; Embeddings; Reranking

**Sources:**
- [Hybrid search (Weaviate)](https://docs.weaviate.io/weaviate/search/hybrid)
- [Hybrid queries (Qdrant)](https://qdrant.tech/documentation/search/hybrid-queries/)
- [Reciprocal Rank Fusion (Cormack et al.)](https://cormack.uwaterloo.ca/cormacksigir09-rrf.pdf)
- [Hybrid search explained (Weaviate)](https://weaviate.io/blog/hybrid-search-explained)


### 3.11 Reranking (Core)

**Summary:** Re-scoring a retrieved shortlist with a stronger model that reads query and passage together.

Retrieve a generous top 50 cheaply, then let a cross-encoder or reranking API pick the best 5. Rerankers see both texts jointly, so they judge relevance far better than embedding distance. It is usually the single biggest quality gain in a RAG pipeline.

**Related concepts:** Hybrid Search; Contextual Retrieval; MRR and nDCG

**Sources:**
- [Rerankers and two-stage retrieval (Pinecone)](https://www.pinecone.io/learn/series/rag/rerankers/)
- [Retrieve and Re-Rank (Sentence Transformers)](https://sbert.net/examples/sentence_transformer/applications/retrieve_rerank/README.html)
- [Rerank overview (Cohere)](https://docs.cohere.com/docs/rerank-overview)
- [Cross-encoder reranker (LangChain docs)](https://docs.langchain.com/oss/python/integrations/document_transformers/cross_encoder_reranker)


### 3.12 Agentic RAG (Advanced)

**Summary:** Letting an agent decide when, what and how many times to search, instead of one fixed retrieval step.

The model gets retrieval as a tool: it can rewrite queries, search multiple sources, inspect results and search again until it has enough. This handles multi-hop and ambiguous questions that single-shot RAG misses, at the cost of more latency and less predictability.

**Related concepts:** Query Rewriting; Tool Calling; The Agent Loop

**Sources:**
- [Agentic RAG (LangGraph tutorial)](https://docs.langchain.com/oss/python/langgraph/agentic-rag)
- [Agentic Retrieval-Augmented Generation: A Survey (arXiv)](https://arxiv.org/abs/2501.09136)
- [Building effective agents (Anthropic)](https://www.anthropic.com/research/building-effective-agents)
- [Traditional RAG vs agentic RAG (NVIDIA)](https://developer.nvidia.com/blog/traditional-rag-vs-agentic-rag-why-ai-agents-need-dynamic-knowledge-to-get-smarter/)


### 3.13 Citations (Core)

**Summary:** Linking each statement in an answer back to the exact source passage that supports it.

Citations let users verify answers and let you measure faithfulness. Some APIs return structured citations that point to character ranges in supplied documents; otherwise use ID-based grounding and validate the IDs in code before display.

**Related concepts:** Grounding with IDs; Faithfulness

**Sources:**
- [Citations (Claude docs)](https://platform.claude.com/docs/en/build-with-claude/citations)
- [Introducing Citations on the Anthropic API](https://claude.com/resources/articles/introducing-citations-api)
- [File search (OpenAI)](https://developers.openai.com/api/docs/guides/tools-file-search)
- [Cited but not verified: evaluating source attribution (arXiv)](https://arxiv.org/html/2605.06635v1)


### 3.14 Recall@k (Core)

**Summary:** The fraction of relevant documents that appear in the top k retrieved results.

If the right chunk is not retrieved, the model cannot use it, so recall@k is the first retrieval metric to track. Build a set of questions with known relevant chunks and measure recall at the k you actually send to the model.

**Related concepts:** MRR and nDCG; Context Precision; Golden Datasets

**Sources:**
- [Evaluation measures (information retrieval), Wikipedia](https://en.wikipedia.org/wiki/Evaluation_measures_(information_retrieval))
- [Evaluation measures in information retrieval (Pinecone)](https://www.pinecone.io/learn/offline-evaluation/)
- [Evaluation metrics for search and recommendation (Weaviate)](https://weaviate.io/blog/retrieval-evaluation-metrics)
- [Precision and recall at K (Evidently AI)](https://www.evidentlyai.com/ranking-metrics/precision-recall-at-k)


### 3.15 HNSW Indexes (Advanced)

**Summary:** A layered proximity-graph index that finds approximate nearest neighbours in logarithmic-like time.

HNSW builds a multi-level graph where upper layers make long jumps and lower layers refine locally. Parameters like `m`, `ef_construction` and `ef_search` trade memory and build time for recall and speed. It is the default index in most vector stores, including pgvector.

**Related concepts:** pgvector; Vector Databases; Recall@k

**Sources:**
- [Efficient and robust ANN search using HNSW graphs (arXiv)](https://arxiv.org/abs/1603.09320)
- [Hierarchical Navigable Small Worlds (Pinecone)](https://www.pinecone.io/learn/series/faiss/hnsw/)
- [HNSW in pgvector](https://github.com/pgvector/pgvector#hnsw)
- [What is HNSW? (MongoDB)](https://www.mongodb.com/resources/basics/hierarchical-navigable-small-world)


### 3.16 Query Rewriting (Core)

**Summary:** Using a model to turn a user's message into better search queries before retrieval.

Conversational follow-ups like "what about the second one?" are useless as search queries. Rewriting resolves references, expands acronyms, splits multi-part questions and can produce several query variants whose results are merged.

**Related concepts:** HyDE; Agentic RAG; Intent Classification

**Sources:**
- [Query Rewriting for Retrieval-Augmented LLMs (arXiv)](https://arxiv.org/abs/2305.14283)
- [Query transformations (LlamaIndex)](https://developers.llamaindex.ai/python/framework/optimizing/advanced_retrieval/query_transformations/)
- [Query rewriting for RAG (Meilisearch)](https://www.meilisearch.com/blog/query-rewrite-rag)


### 3.17 HyDE (Advanced)

**Summary:** Hypothetical Document Embeddings: embed a model-written fake answer and search with that instead of the question.

Questions and answers live in different regions of embedding space. HyDE asks the model to draft a plausible answer, embeds it, and retrieves real documents near that draft. It helps zero-shot retrieval when queries are short or phrased differently from documents.

**Related concepts:** Query Rewriting; Embeddings

**Sources:**
- [Precise Zero-Shot Dense Retrieval without Relevance Labels (arXiv)](https://arxiv.org/abs/2212.10496)
- [HyDE query transform (LlamaIndex)](https://developers.llamaindex.ai/python/examples/query_transformations/hydequerytransformdemo/)
- [texttron/hyde on GitHub](https://github.com/texttron/hyde)
- [Hypothetical Document Embeddings (Haystack docs)](https://docs.haystack.deepset.ai/docs/hypothetical-document-embeddings-hyde)


### 3.18 Contextual Retrieval (Advanced)

**Summary:** Prepending a short, model-generated description of each chunk's place in its document before indexing.

A chunk saying "revenue grew 3%" is ambiguous alone. Contextual retrieval adds a sentence like "From ACME's Q2 2023 report..." to every chunk before embedding and BM25 indexing. Anthropic reported large reductions in retrieval failures, especially combined with reranking, and prompt caching keeps the indexing cost low.

**Related concepts:** Chunking Strategies; Reranking; BM25 Keyword Search; Prompt Caching

**Sources:**
- [Introducing Contextual Retrieval (Anthropic)](https://www.anthropic.com/research/contextual-retrieval)
- [Contextual retrieval cookbook (Anthropic)](https://github.com/anthropics/claude-cookbooks/blob/main/capabilities/contextual-embeddings/guide.ipynb)
- [Prompt caching (Claude docs)](https://platform.claude.com/docs/en/build-with-claude/prompt-caching)


### 3.19 Parent-Child Chunking (Advanced)

**Summary:** Retrieving with small precise chunks but returning their larger parent section to the model.

Small chunks embed precisely; large chunks give the model enough context to answer. Parent-child (small-to-big) indexing stores both, matches on the children and expands to the parent at answer time, getting the benefit of each.

**Related concepts:** Chunking Strategies; Context Window Management

**Sources:**
- [Auto-merging retriever (LlamaIndex)](https://developers.llamaindex.ai/python/framework/integrations/retrievers/auto_merging_retriever/)
- [Chunking strategies for LLM applications (Pinecone)](https://www.pinecone.io/learn/chunking-strategies/)
- [ParentDocumentRetriever (LangChain reference)](https://reference.langchain.com/python/langchain-classic/retrievers/parent_document_retriever/ParentDocumentRetriever)
- [Parent document and bigger chunk retrievers (LanceDB)](https://www.lancedb.com/blog/modified-rag-parent-document-bigger-chunk-retriever-62b3d1e79bc6)


### 3.20 GraphRAG (Advanced)

**Summary:** Building a knowledge graph of entities and relations from documents and retrieving over that graph.

Microsoft's GraphRAG extracts entities and relationships with an LLM, clusters them into communities and writes summaries per community. This answers global questions ("what are the main themes?") that chunk retrieval cannot. It is expensive to build, so use it where relationships genuinely matter.

**Related concepts:** Agentic RAG; Time-aware Memory

**Sources:**
- [From Local to Global: A GraphRAG Approach (arXiv)](https://arxiv.org/abs/2404.16130)
- [Microsoft GraphRAG documentation](https://microsoft.github.io/graphrag/)
- [GraphRAG: Unlocking LLM discovery on narrative private data (Microsoft Research)](https://www.microsoft.com/en-us/research/blog/graphrag-unlocking-llm-discovery-on-narrative-private-data/)
- [Project GraphRAG (Microsoft Research)](https://www.microsoft.com/en-us/research/project/graphrag/)


### 3.21 MRR and nDCG (Advanced)

**Summary:** Ranking metrics that reward putting the most relevant results at the very top.

Mean Reciprocal Rank averages 1/rank of the first relevant result. Normalised Discounted Cumulative Gain handles graded relevance and discounts lower positions logarithmically. Use them alongside recall@k to judge whether reranking actually improves ordering.

**Related concepts:** Recall@k; Reranking

**Sources:**
- [Mean reciprocal rank (Wikipedia)](https://en.wikipedia.org/wiki/Mean_reciprocal_rank)
- [Discounted cumulative gain (Wikipedia)](https://en.wikipedia.org/wiki/Discounted_cumulative_gain)
- [ndcg_score (scikit-learn)](https://scikit-learn.org/stable/modules/generated/sklearn.metrics.ndcg_score.html)
- [NDCG explained (Evidently AI)](https://www.evidentlyai.com/ranking-metrics/ndcg-metric)


### 3.22 Embedding Model Selection (Core)

**Summary:** Choosing the embedding model for retrieval by measuring it on your own data, not just by its leaderboard rank.

Leaderboards like MTEB compare models across many tasks and languages, which is a good shortlist but a poor final answer: retrieval on your documents and queries is what matters. Weigh dimensions (storage and speed), maximum input length, languages, price and whether you can self-host. Changing the model later means re-embedding the whole corpus, so run a small Recall@k comparison on real queries before committing.

**Related concepts:** Embeddings; Recall@k; Vector Databases; Model Selection

**Sources:**
- [MTEB leaderboard (Hugging Face)](https://huggingface.co/spaces/mteb/leaderboard)
- [MTEB: Massive Text Embedding Benchmark (arXiv)](https://arxiv.org/abs/2210.07316)
- [Sentence Transformers documentation](https://sbert.net/)


## Chapter 4: System Design: Fast, affordable and still up at peak.

LLM features behave unlike ordinary endpoints: responses take seconds, cost per request varies tenfold, and providers rate-limit you. These concepts cover streaming, routing, caching, resilience patterns and the inference-serving internals (batching, PagedAttention, speculative decoding) that decide your latency and bill.


### 4.01 Load Balancing (Foundation)

**Summary:** Spreading incoming requests across several servers so none is overwhelmed and failures are absorbed.

Load balancers distribute traffic with round-robin, least-connections or latency-aware policies and remove unhealthy instances using health checks. For LLM serving, least-outstanding-requests works better than round-robin because request durations vary wildly with output length.

**Related concepts:** Health Checks; Autoscaling; Model Routing

**Sources:**
- [What is load balancing? (AWS)](https://aws.amazon.com/what-is/load-balancing/)
- [What is load balancing? (Cloudflare)](https://www.cloudflare.com/learning/performance/what-is-load-balancing/)
- [NGINX: HTTP load balancing](https://docs.f5.com/nginx/admin-guide/load-balancer/http-load-balancer/)


### 4.02 Model Routing (Core)

**Summary:** Sending each request to the cheapest model that can handle it well, based on task or difficulty.

A router (rules, a classifier or a small LLM) picks between models: a fast model for simple questions, a strong reasoning model for hard ones. Done well it cuts cost substantially while holding quality. Evaluate the router itself, because misroutes are silent quality loss.

**Related concepts:** Model Selection; Intent Classification; Cost Optimization; LLM Gateways (LiteLLM)

**Sources:**
- [RouteLLM: Learning to Route LLMs (arXiv)](https://arxiv.org/abs/2406.18665)
- [Routing workflow: Building effective agents (Anthropic)](https://www.anthropic.com/research/building-effective-agents)
- [LiteLLM Router](https://docs.litellm.ai/docs/routing)
- [Building an LLM router for high-quality and cost-effective responses (Anyscale)](https://www.anyscale.com/blog/building-an-llm-router-for-high-quality-and-cost-effective-responses)


### 4.03 Streaming Responses (Foundation)

**Summary:** Sending tokens to the user as they are generated instead of waiting for the full answer.

Streaming over Server-Sent Events makes a 10-second answer feel instant, because the first words appear in under a second. It complicates error handling, structured output parsing and usage accounting, so design the client to handle partial and interrupted streams.

**Related concepts:** Streaming with SSE; Time to First Token; WebSockets

**Sources:**
- [Streaming messages (Claude docs)](https://platform.claude.com/docs/en/build-with-claude/streaming)
- [Streaming API responses (OpenAI)](https://developers.openai.com/api/docs/guides/streaming-responses?api-mode=responses)
- [Using server-sent events (MDN)](https://developer.mozilla.org/en-US/docs/Web/API/Server-sent_events/Using_server-sent_events)


### 4.04 Time to First Token (Core)

**Summary:** Latency from sending a request to receiving the first generated token, the main driver of perceived speed.

TTFT is dominated by queueing and prefill (processing the prompt). Long prompts, cold caches and overloaded servers raise it. Track it separately from total latency and from inter-token latency, and use prompt caching and shorter prompts to bring it down.

**Related concepts:** Streaming Responses; P95 Latency; Prompt Caching

**Sources:**
- [LLM inference benchmarking: fundamental concepts (NVIDIA)](https://developer.nvidia.com/blog/llm-benchmarking-fundamental-concepts/)
- [Reducing latency (Claude docs)](https://platform.claude.com/docs/en/test-and-evaluate/strengthen-guardrails/reduce-latency)
- [Latency optimization (OpenAI)](https://developers.openai.com/api/docs/guides/latency-optimization)
- [LLM benchmarking metrics (NVIDIA NIM docs)](https://docs.nvidia.com/nim/benchmarking/llm/metrics)


### 4.05 Token Budgets (Core)

**Summary:** Explicit limits on how many tokens each part of a request (and each user or tenant) may consume.

Allocate the context window deliberately: so much for the system prompt, so much for retrieved context, so much for history, a cap on output. At the account level, per-user and per-tenant token budgets stop one heavy user from draining shared quota or money.

**Related concepts:** Context Window Management; Token Estimation; Multi-tenant Design

**Sources:**
- [Context windows (Claude docs)](https://platform.claude.com/docs/en/build-with-claude/context-windows)
- [Token counting (Claude docs)](https://platform.claude.com/docs/en/build-with-claude/token-counting)
- [Budgets and spend limits (LiteLLM)](https://docs.litellm.ai/docs/proxy/budgets)
- [Token budgeting strategies for LLM apps and agents (MLflow)](https://mlflow.org/articles/token-budgeting-strategies/)


### 4.06 Context Window Management (Core)

**Summary:** Deciding what stays in the prompt as conversations and agent runs grow past the window.

Strategies include sliding windows of recent turns, summarising older history, retrieving relevant past turns on demand, and clearing stale tool results. The goal is the smallest set of high-signal tokens that lets the model do the next step well.

**Related concepts:** Context Compaction; Context Engineering; Short-term Memory

**Sources:**
- [Effective context engineering for AI agents (Anthropic)](https://www.anthropic.com/research/effective-context-engineering-for-ai-agents)
- [Context windows (Claude docs)](https://platform.claude.com/docs/en/build-with-claude/context-windows)
- [Memory overview (LangGraph)](https://docs.langchain.com/oss/python/concepts/memory)
- [What is a context window? (IBM)](https://www.ibm.com/think/topics/context-window)


### 4.07 Provider Rate Limits (Foundation)

**Summary:** Caps on requests and tokens per minute that model providers enforce per account and model.

Exceeding them returns HTTP 429 with headers telling you when to retry. Design for them from day one: client-side throttling, retries with backoff and jitter, queues for bursty workloads, and fallbacks to other models or providers.

**Related concepts:** Retries with Backoff; Model Fallbacks; Rate Limiting; Load Shedding

**Sources:**
- [Rate limits (Claude docs)](https://platform.claude.com/docs/en/api/rate-limits)
- [Rate limits (OpenAI)](https://developers.openai.com/api/docs/guides/rate-limits)
- [Rate limits (Gemini API)](https://aistudio.google.com/docs/rate-limits)


### 4.08 Timeouts (Foundation)

**Summary:** Upper bounds on how long you will wait for a call before giving up and reacting.

Without timeouts, a hung provider ties up workers until the whole service stalls. Set connect and read timeouts on every outbound call, size them to realistic generation lengths (streaming helps), and propagate deadlines so downstream work stops when the user has gone.

**Related concepts:** Circuit Breakers; Retries with Backoff; Fail-open vs Fail-closed

**Sources:**
- [Timeouts, retries and backoff with jitter (Amazon Builders' Library)](https://builder.aws.com/content/3EumjoZascWd1oZiEgL8ORlv3qE/timeouts-retries-and-backoff-with-jitter)
- [Timeouts (HTTPX)](https://www.python-httpx.org/advanced/timeouts/)
- [asyncio.timeout](https://docs.python.org/3/library/asyncio-task.html#timeouts)
- [Design interactions in a distributed system to mitigate failures (AWS Well-Architected)](https://wa.aws.amazon.com/wellarchitected/2020-07-02T19-33-23/wat.question.REL_5.en.html)


### 4.09 Circuit Breakers (Core)

**Summary:** A wrapper that stops calling a failing dependency for a while so failures do not cascade.

After a threshold of errors the breaker opens and calls fail fast (or go to a fallback); after a cool-down it lets a trial request through to test recovery. It protects your service and the struggling provider from retry storms.

**Related concepts:** Model Fallbacks; Timeouts; Load Shedding

**Sources:**
- [CircuitBreaker (Martin Fowler)](https://martinfowler.com/bliki/CircuitBreaker.html)
- [Circuit Breaker pattern (Azure Architecture Center)](https://learn.microsoft.com/en-us/azure/architecture/patterns/circuit-breaker)
- [Resilience4j CircuitBreaker](https://resilience4j.readme.io/docs/circuitbreaker)


### 4.10 Async Job Pipelines (Core)

**Summary:** Running long or heavy work in background workers via a queue, and notifying the client when done.

Document ingestion, batch evaluation and long agent tasks should not hold an HTTP request open. Enqueue a job, return a job ID, process in workers, and let the client poll, subscribe to SSE or receive a webhook. Make jobs idempotent so retries are safe.

**Related concepts:** Background Jobs; Message Queues; Idempotency Keys; Webhooks

**Sources:**
- [Asynchronous Request-Reply pattern (Azure)](https://learn.microsoft.com/en-us/azure/architecture/patterns/asynchronous-request-reply)
- [Celery: First steps](https://docs.celeryq.dev/en/stable/getting-started/first-steps-with-celery.html)
- [Queue-Based Load Leveling pattern (Azure)](https://learn.microsoft.com/en-us/azure/architecture/patterns/queue-based-load-leveling)
- [Building a reliable asynchronous job pipeline (HackerEarth Engineering)](https://engineering.hackerearth.com/2022/06/17/building-a-reliable-asynchronous-job-pipeline/)


### 4.11 Multi-tenant Design (Core)

**Summary:** Serving many customers from one system while keeping their data, limits and costs separate.

Every table, vector, cache key and log line needs a tenant identifier, and every query must filter by it. Add per-tenant rate limits and token budgets, and consider separate indexes or databases for large or regulated customers. Cross-tenant leakage in RAG is a severe incident.

**Related concepts:** Access Control in RAG; Metadata Filtering; Token Budgets

**Sources:**
- [Architect multitenant solutions on Azure](https://learn.microsoft.com/en-us/azure/architecture/guide/multitenant/overview)
- [Multitenancy (Qdrant)](https://qdrant.tech/documentation/manage-data/multitenancy/)
- [Tenant isolation: SaaS architecture fundamentals (AWS)](https://docs.aws.amazon.com/whitepapers/latest/saas-architecture-fundamentals/tenant-isolation.html)
- [The developer's guide to SaaS multi-tenant architecture (WorkOS)](https://workos.com/blog/developers-guide-saas-multi-tenant-architecture)


### 4.12 RAG vs Fine-tuning (Core)

**Summary:** Choosing between giving the model knowledge at query time and changing its weights.

Use RAG when knowledge changes, must be cited, or is permissioned per user. Use fine-tuning to change behaviour, style, format or to teach a narrow skill cheaply. They combine well: a fine-tuned model that follows your output format, answering from retrieved documents.

**Related concepts:** Fine-tuning with LoRA; Chunking Strategies; Cost Optimization

**Sources:**
- [Fine-tuning or Retrieval? (arXiv)](https://arxiv.org/abs/2312.05934)
- [Model optimization (OpenAI)](https://developers.openai.com/api/docs/guides/model-optimization)
- [RAG vs fine-tuning (IBM)](https://www.ibm.com/think/topics/rag-vs-fine-tuning)
- [RAG vs fine-tuning (Red Hat)](https://www.redhat.com/en/topics/ai/rag-vs-fine-tuning)


### 4.13 Cost Optimization (Core)

**Summary:** Reducing spend per useful outcome without letting quality drop below what evals require.

The big levers are model routing, prompt caching, batching, shorter prompts, capped outputs, semantic caching and skipping the LLM entirely when rules suffice. Measure cost per request and per successful task, then optimise the largest line items first.

**Related concepts:** Model Routing; Prompt Caching; Batch Inference; Cost per Request; Skip the LLM When You Can

**Sources:**
- [Prompt caching (Claude docs)](https://platform.claude.com/docs/en/build-with-claude/prompt-caching)
- [Cost optimization (OpenAI)](https://developers.openai.com/api/docs/guides/cost-optimization)
- [Batch processing (Claude docs)](https://platform.claude.com/docs/en/build-with-claude/batch-processing)


### 4.14 CDNs (Foundation)

**Summary:** Networks of edge servers that cache and deliver static content close to users.

CDNs serve your frontend, images and downloadable files from nearby locations, cutting latency and origin load. They also absorb traffic spikes and some attacks. LLM responses are usually too personalised to cache at the edge, but everything around them should be.

**Related concepts:** Caching with Redis; Load Balancing

**Sources:**
- [What is a CDN? (Cloudflare)](https://www.cloudflare.com/learning/cdn/what-is-a-cdn/)
- [What is a CDN? (AWS)](https://aws.amazon.com/what-is/cdn/)
- [HTTP caching (MDN)](https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/Caching)
- [Content delivery network (Wikipedia)](https://en.wikipedia.org/wiki/Content_delivery_network)


### 4.15 Model Fallbacks (Core)

**Summary:** Automatically retrying a failed or overloaded request on an alternative model or provider.

When the primary model returns 429, 5xx or times out, a fallback chain tries another deployment, region or provider. Keep prompts portable, and test fallbacks with your evals, because a fallback model can behave differently on the same prompt.

**Related concepts:** Circuit Breakers; LLM Gateways (LiteLLM); Provider Rate Limits

**Sources:**
- [Fallbacks (LiteLLM)](https://docs.litellm.ai/docs/proxy/reliability)
- [Auto Router (OpenRouter docs)](https://openrouter.ai/docs/guides/routing/routers/auto-router)
- [Errors (Claude docs)](https://platform.claude.com/docs/en/api/errors)


### 4.16 LLM Gateways (LiteLLM) (Core)

**Summary:** A proxy that offers one API in front of many model providers with keys, budgets, logging and fallbacks.

LiteLLM exposes an OpenAI-compatible endpoint for 100+ providers and centralises routing, retries, fallbacks, per-team keys, spend tracking and logging. A gateway keeps provider-specific code and secrets out of application services.

**Related concepts:** Model Fallbacks; Model Routing; Secrets Management; Cost per Request

**Sources:**
- [LiteLLM documentation](https://docs.litellm.ai/)
- [LiteLLM Proxy Server (LLM Gateway)](https://docs.litellm.ai/docs/simple_proxy)
- [BerriAI/litellm on GitHub](https://github.com/BerriAI/litellm)
- [LiteLLM: open-source AI gateway and LLM proxy (project site)](https://www.litellm.ai/)


### 4.17 Semantic Caching (Advanced)

**Summary:** Returning a stored answer when a new query is close in meaning to one already answered.

Embed incoming queries, look up near neighbours in a cache, and reuse the response above a similarity threshold. It can save a lot on repetitive FAQ-style traffic, but a loose threshold returns wrong answers to subtly different questions, and personalised answers must never be shared across users.

**Related concepts:** Embeddings; Caching with Redis; Cost Optimization

**Sources:**
- [Redis LangCache / semantic caching](https://redis.io/docs/latest/develop/ai/langcache/)
- [zilliztech/GPTCache on GitHub](https://github.com/zilliztech/GPTCache)
- [Caching (LiteLLM)](https://docs.litellm.ai/docs/proxy/caching)
- [Semantic caching for LLMs (Redis docs)](https://redis.io/docs/latest/develop/ai/redisvl/0.6.0/user_guide/llmcache/)


### 4.18 Prefix Caching (Advanced)

**Summary:** An inference-server feature that reuses KV cache blocks for requests that share a prompt prefix.

In self-hosted serving (vLLM, SGLang), automatic prefix caching hashes KV blocks so a shared system prompt or document is prefilled once and reused across requests. It is the self-hosted equivalent of provider prompt caching and benefits from the same cache-friendly ordering.

**Related concepts:** KV Cache; Prompt Caching; Cache-friendly Prompt Order; Inference Serving with vLLM

**Sources:**
- [Automatic Prefix Caching (vLLM docs)](https://docs.vllm.ai/en/latest/design/prefix_caching/)
- [SGLang: RadixAttention (arXiv)](https://arxiv.org/abs/2312.07104)
- [Prompt caching (Claude docs)](https://platform.claude.com/docs/en/build-with-claude/prompt-caching)
- [KV-cache wins you can see (llm-d)](https://llm-d.ai/blog/kvcache-wins-you-can-see)


### 4.19 Load Shedding (Advanced)

**Summary:** Deliberately rejecting some requests when overloaded so the rest still succeed.

Rather than letting queues grow until everything times out, a service returns fast 429 or 503 responses beyond capacity, ideally prioritising important traffic. It keeps latency bounded for the requests you do accept.

**Related concepts:** Circuit Breakers; Rate Limiting; Fail-open vs Fail-closed

**Sources:**
- [Using load shedding to avoid overload (Amazon Builders' Library)](https://builder.aws.com/content/3Eun1EEyX6p2e3VYNyRLSJzLuMV/using-load-shedding-to-avoid-overload)
- [Handling Overload (Google SRE book)](https://sre.google/sre-book/handling-overload/)
- [Addressing Cascading Failures (Google SRE book)](https://sre.google/sre-book/addressing-cascading-failures/)


### 4.20 Single-flight Locks (Advanced)

**Summary:** Ensuring only one caller computes an expensive missing value while concurrent callers wait for its result.

When a popular cache entry expires, hundreds of requests can simultaneously call the LLM or database for the same thing (a cache stampede). A single-flight lock coalesces them into one call. Go's singleflight package is the classic reference; in Python use per-key asyncio locks or Redis locks.

**Related concepts:** Caching with Redis; Semantic Caching; Idempotency Keys

**Sources:**
- [golang.org/x/sync/singleflight](https://pkg.go.dev/golang.org/x/sync/singleflight)
- [Cache stampede (Wikipedia)](https://en.wikipedia.org/wiki/Cache_stampede)
- [Distributed locks with Redis](https://redis.io/docs/latest/develop/clients/patterns/distributed-locks/)
- [Request coalescing with Go singleflight (Redowan Delowar)](https://rednafi.com/go/request-coalescing/)


### 4.21 Throughput vs Latency (Core)

**Summary:** The tension between serving more total tokens per second and serving each user quickly.

Bigger batches raise GPU utilisation and throughput but make each request wait longer. Interactive chat needs low latency; offline jobs want maximum throughput. Serving configuration, hardware and SLOs should follow which one your workload values.

**Related concepts:** Continuous Batching; Batch Inference; P95 Latency

**Sources:**
- [LLM inference benchmarking: fundamental concepts (NVIDIA)](https://developer.nvidia.com/blog/llm-benchmarking-fundamental-concepts/)
- [Mastering LLM Techniques: Inference Optimization (NVIDIA)](https://developer.nvidia.com/blog/mastering-llm-techniques-inference-optimization/)
- [Optimization and tuning (vLLM docs)](https://docs.vllm.ai/en/latest/configuration/optimization/)
- [Taming the throughput-latency tradeoff in LLM inference with Sarathi-Serve (arXiv)](https://arxiv.org/abs/2403.02310)


### 4.22 Inference Serving with vLLM (Advanced)

**Summary:** A high-throughput open-source engine for serving LLMs with an OpenAI-compatible API.

vLLM combines PagedAttention, continuous batching, prefix caching, quantisation and tensor parallelism. `vllm serve <model>` gives you a production-grade endpoint on your own GPUs, which is the usual path for self-hosting open models.

**Related concepts:** PagedAttention; Continuous Batching; GPU Instances; Prefix Caching

**Sources:**
- [vLLM documentation](https://docs.vllm.ai/en/latest/)
- [Online serving (vLLM docs)](https://docs.vllm.ai/en/latest/serving/online_serving/)
- [vllm-project/vllm on GitHub](https://github.com/vllm-project/vllm)
- [vLLM (project site)](https://vllm.ai/)


### 4.23 Continuous Batching (Advanced)

**Summary:** Adding and removing requests from a running GPU batch at every decoding step instead of waiting for the whole batch.

Static batching wastes GPU time waiting for the longest sequence. Continuous (in-flight) batching swaps finished sequences out and new ones in at each iteration, raising throughput dramatically without hurting latency much.

**Related concepts:** Inference Serving with vLLM; Throughput vs Latency; PagedAttention

**Sources:**
- [How continuous batching enables 23x throughput (Anyscale)](https://www.anyscale.com/blog/continuous-batching-llm-inference)
- [Orca: iteration-level scheduling (OSDI '22)](https://www.usenix.org/conference/osdi22/presentation/yu)
- [Mastering LLM Techniques: Inference Optimization (NVIDIA)](https://developer.nvidia.com/blog/mastering-llm-techniques-inference-optimization/)
- [Continuous batching from first principles (Hugging Face)](https://huggingface.co/blog/continuous_batching)


### 4.24 PagedAttention (Advanced)

**Summary:** Managing the KV cache in fixed-size blocks, like virtual-memory pages, to eliminate fragmentation.

Instead of reserving contiguous memory for each sequence's maximum length, PagedAttention allocates small blocks on demand and maps them through a block table. Near-zero waste lets far more sequences share a GPU and enables memory sharing for common prefixes.

**Related concepts:** KV Cache; Inference Serving with vLLM; Prefix Caching

**Sources:**
- [Efficient Memory Management with PagedAttention (arXiv)](https://arxiv.org/abs/2309.06180)
- [vLLM: Easy, fast and cheap LLM serving (vLLM blog)](https://vllm.ai/blog/2023-06-20-vllm)
- [Paged Attention design (vLLM docs)](https://docs.vllm.ai/en/latest/design/paged_attention/)


### 4.25 Speculative Decoding (Advanced)

**Summary:** Drafting several tokens with a small fast model and verifying them in one pass of the large model.

The large model accepts the draft tokens that match what it would have produced, so output is identical but generated faster. Variants use n-gram lookups, Medusa heads or EAGLE instead of a separate draft model. Gains depend on how predictable the text is.

**Related concepts:** Inference Serving with vLLM; Time to First Token; Throughput vs Latency

**Sources:**
- [Fast Inference from Transformers via Speculative Decoding (arXiv)](https://arxiv.org/abs/2211.17192)
- [Speculative decoding (vLLM docs)](https://docs.vllm.ai/en/latest/features/speculative_decoding/)
- [Assisted generation (Hugging Face)](https://huggingface.co/blog/assisted-generation)
- [An introduction to speculative decoding (NVIDIA)](https://developer.nvidia.com/blog/an-introduction-to-speculative-decoding-for-reducing-latency-in-ai-inference/)


### 4.26 GPU vs API Cost (Core)

**Summary:** Comparing the cost of renting or owning GPUs to serve a model against paying per token to a provider.

Self-hosting pays off only with high, steady utilisation, models that fit your hardware and a team to run it. APIs win for spiky traffic, frontier capability and speed of iteration. Count engineering time, idle hours and redundancy, not just the hourly GPU price.

**Related concepts:** Open vs Closed Models; GPU Instances; Token Pricing

**Sources:**
- [Self-hosted vs API LLM inference cost (Hugging Face)](https://huggingface.co/blog/inference-endpoints-llm)
- [Amazon EC2 GPU instance types](https://aws.amazon.com/ec2/instance-types/#Accelerated_Computing)
- [API pricing (OpenAI)](https://openai.com/business/pricing/)


### 4.27 Batch Inference (Core)

**Summary:** Submitting many requests to run asynchronously within hours at a large discount.

Batch APIs process large job files for offline work such as evaluations, classification of backlogs and embedding generation, typically at about half the normal price. Use them for anything that does not need an answer within seconds.

**Related concepts:** Cost Optimization; Throughput vs Latency; Async Job Pipelines

**Sources:**
- [Batch processing (Claude docs)](https://platform.claude.com/docs/en/build-with-claude/batch-processing)
- [Batch API (OpenAI)](https://developers.openai.com/api/docs/guides/batch)
- [Offline inference (vLLM docs)](https://docs.vllm.ai/en/latest/serving/offline_inference/)
- [Batch API for LLM inference (Together AI)](https://www.together.ai/blog/batch-api)


## Chapter 5: Agents: Models that act, remember and coordinate.

An agent is a model using tools in a loop. This is the largest chapter because the engineering lives around the loop: tool design, MCP, state and checkpoints, context engineering, multi-agent patterns and a full treatment of memory, from extraction and conflicts to cold start and validation.


### 5.01 Tool Calling (Foundation)

**Summary:** Letting a model request that your code run a function, by returning a structured call with arguments.

You describe tools with names, descriptions and JSON schemas; the model replies with a tool call instead of text; your code executes it and returns the result. This is the primitive behind every agent: it lets models read databases, call APIs and act in the world.

**Related concepts:** Tool Execution Workflows; Tool Design; The Agent Loop; Structured Outputs

**Sources:**
- [Tool use overview (Claude docs)](https://platform.claude.com/docs/en/agents-and-tools/tool-use/overview)
- [Function calling (OpenAI)](https://developers.openai.com/api/docs/guides/function-calling?api-mode=responses)
- [Function calling (Gemini API)](https://aistudio.google.com/docs/function-calling)
- [Function calling (Hugging Face)](https://huggingface.co/docs/hugs/en/guides/function-calling)


### 5.02 Tool Execution Workflows (Core)

**Summary:** The code path that receives tool calls, runs them safely and feeds results back to the model.

A robust executor validates arguments, enforces permissions, applies timeouts, runs independent calls in parallel, captures errors as tool results the model can read, and logs everything. It is ordinary backend engineering wrapped around a model.

**Related concepts:** Tool Calling; Tool Call Validation; Tool Sandboxing; Parallel Steps

**Sources:**
- [Define tools (Claude docs)](https://platform.claude.com/docs/en/agents-and-tools/tool-use/define-tools)
- [Function calling: handling calls (OpenAI)](https://developers.openai.com/api/docs/guides/function-calling?api-mode=responses)
- [Tools (OpenAI Agents SDK)](https://openai.github.io/openai-agents-python/tools/)
- [Tool calling (AI SDK docs)](https://ai-sdk.dev/docs/ai-sdk-core/tools-and-tool-calling)


### 5.03 Tool Design (Core)

**Summary:** Shaping tool names, descriptions, parameters and outputs so models use them correctly.

Write tool descriptions as you would for a new colleague: what it does, when to use it, what each parameter means. Prefer a few high-level tools that match tasks over thin wrappers on every API endpoint, return concise and meaningful output, and make error messages actionable.

**Related concepts:** Tool Calling; MCP Servers; Least-privilege Tools

**Sources:**
- [Writing effective tools for agents (Anthropic)](https://www.anthropic.com/research/writing-tools-for-agents)
- [Define tools (Claude docs)](https://platform.claude.com/docs/en/agents-and-tools/tool-use/define-tools)
- [Function calling best practices (OpenAI)](https://developers.openai.com/api/docs/guides/function-calling?api-mode=responses)


### 5.04 The Agent Loop (Foundation)

**Summary:** Model thinks, calls a tool, observes the result and repeats until the task is done.

An agent is an LLM using tools in a loop driven by environment feedback. The loop is simple; the engineering is in what goes into context each turn, which tools exist, how errors are reported and when to stop. Start with the simplest loop that works before adding frameworks.

**Related concepts:** ReAct Pattern; Stop Conditions; Tool Calling; Harness Engineering

**Sources:**
- [Building effective agents (Anthropic)](https://www.anthropic.com/research/building-effective-agents)
- [Agent loop (Claude Agent SDK)](https://code.claude.com/docs/en/agent-sdk/overview)
- [A practical guide to building agents (OpenAI)](https://openai.com/business/guides-and-resources/a-practical-guide-to-building-ai-agents/)
- [The anatomy of an agent loop (Steve Kinney)](https://stevekinney.com/writing/agent-loops)


### 5.05 ReAct Pattern (Core)

**Summary:** Interleaving reasoning traces with actions so the model plans, acts, observes and adjusts.

ReAct prompts the model to alternate Thought, Action and Observation. Reasoning helps it decide which tool to call; observations ground the reasoning in real data. Native tool calling has absorbed the pattern, but the idea still explains how agents work.

**Related concepts:** The Agent Loop; Chain of Thought; Reflection

**Sources:**
- [ReAct: Synergizing Reasoning and Acting (arXiv)](https://arxiv.org/abs/2210.03629)
- [ReAct project page (Google Research)](https://react-lm.github.io/)
- [ReAct prompting (Prompting Guide)](https://www.promptingguide.ai/techniques/react)
- [ReAct: reasoning and acting in language models (Google Research)](https://research.google/blog/react-synergizing-reasoning-and-acting-in-language-models/)


### 5.06 Stop Conditions (Core)

**Summary:** The rules that end an agent loop: task done, budget spent, step limit, error or human request.

Agents without stop conditions burn tokens in loops. Combine a natural end (model returns a final answer without tool calls) with hard caps on turns, tokens, time and cost, plus detection of repeated identical actions.

**Related concepts:** The Agent Loop; Token Budgets; Human in the Loop

**Sources:**
- [Building effective agents (Anthropic)](https://www.anthropic.com/research/building-effective-agents)
- [Running agents: max turns (OpenAI Agents SDK)](https://openai.github.io/openai-agents-python/running_agents/)
- [Recursion limit (LangGraph)](https://docs.langchain.com/oss/python/langgraph/graph-api#recursion-limit)


### 5.07 Intent Classification (Foundation)

**Summary:** Labelling what a user wants so the request can be routed to the right prompt, tool or team.

A small model or classifier decides whether a message is billing, technical support, chit-chat or out of scope. Routing on intent keeps prompts focused, enables cheaper models for easy intents, and makes behaviour more predictable and testable.

**Related concepts:** Model Routing; Query Rewriting; Skip the LLM When You Can

**Sources:**
- [Ticket routing guide (Claude docs)](https://platform.claude.com/docs/en/about-claude/use-case-guides/ticket-routing)
- [Routing workflow: Building effective agents (Anthropic)](https://www.anthropic.com/research/building-effective-agents)
- [Text classification (Hugging Face)](https://huggingface.co/docs/transformers/tasks/sequence_classification)
- [Intent classifier (NVIDIA AI-Q Blueprint docs)](https://docs.nvidia.com/aiq-blueprint/2.0.0/architecture/agents/intent-classifier.html)


### 5.08 Fallback for Bad Model Output (Core)

**Summary:** What your system does when the model returns invalid JSON, refuses, or produces off-spec content.

Validate every output; on failure, retry with the validation error fed back, repair with a cheaper call, fall back to a simpler path, or return a safe default. Libraries like Instructor automate validate-and-retry with Pydantic models.

**Related concepts:** Structured Outputs; Output Validation; Error Handling

**Sources:**
- [Instructor: retrying with validation](https://python.useinstructor.com/concepts/retrying/)
- [Increase output consistency (Claude docs)](https://platform.claude.com/docs/en/test-and-evaluate/strengthen-guardrails/increase-consistency)
- [Structured outputs (OpenAI)](https://developers.openai.com/api/docs/guides/structured-outputs?api-mode=responses)


### 5.09 Web Search Tool (Foundation)

**Summary:** Giving a model live web search so it can answer with current information and cite sources.

Providers offer server-side web search tools that the model can call during a turn; alternatively you wrap a search API (Brave, Tavily, Exa, Firecrawl) as your own tool. Always surface sources, and treat fetched pages as untrusted input that may contain prompt injections.

**Related concepts:** Tool Calling; Indirect Prompt Injection; Citations

**Sources:**
- [Web search tool (Claude docs)](https://platform.claude.com/docs/en/agents-and-tools/tool-use/web-search-tool)
- [Web search (OpenAI)](https://developers.openai.com/api/docs/guides/tools-web-search?api-mode=responses)
- [Firecrawl documentation](https://docs.firecrawl.dev/introduction)


### 5.10 External API Integration (Core)

**Summary:** Connecting agents to third-party services such as CRMs, ticketing or payments through their APIs.

Wrap each API in a well-designed tool, handle auth with scoped credentials, respect rate limits, retry idempotently and map errors into messages the model can act on. Writes to external systems deserve confirmation steps and audit logs.

**Related concepts:** MCP Servers; Authorization for Agents; Idempotency Keys; Retries with Backoff

**Sources:**
- [Writing effective tools for agents (Anthropic)](https://www.anthropic.com/research/writing-tools-for-agents)
- [HTTPX documentation](https://www.python-httpx.org/)
- [OpenAPI Specification](https://spec.openapis.org/oas/latest.html)


### 5.11 MCP Servers (Core)

**Summary:** Programs that expose tools, resources and prompts to AI applications over the Model Context Protocol.

An MCP server wraps a capability (a database, a SaaS API, a file system) once, and any MCP-compatible client can use it. The official SDKs (Python, TypeScript and others) make a basic server a few dozen lines. Design its tools with the same care as any agent tool.

**Related concepts:** MCP Clients; MCP vs API vs Tool Call; MCP Server Trust; Tool Design

**Sources:**
- [Build an MCP server (modelcontextprotocol.io)](https://modelcontextprotocol.io/docs/2026-07-28/develop/build-server)
- [MCP specification](https://modelcontextprotocol.io/specification/2026-07-28)
- [modelcontextprotocol/python-sdk on GitHub](https://github.com/modelcontextprotocol/python-sdk)
- [What is the Model Context Protocol? (Google Cloud)](https://cloud.google.com/discover/what-is-model-context-protocol)


### 5.12 MCP Clients (Core)

**Summary:** The host-side component that connects to MCP servers, lists their tools and relays calls for the model.

Clients live inside apps like Claude, IDEs or your own agent. They manage connections (stdio or streamable HTTP), capability negotiation, and turning server tools into model tool definitions. Building a client teaches you exactly what the model sees.

**Related concepts:** MCP Servers; Tool Calling

**Sources:**
- [Build an MCP client (modelcontextprotocol.io)](https://modelcontextprotocol.io/docs/2026-07-28/develop/build-client)
- [MCP architecture overview](https://modelcontextprotocol.io/docs/2026-07-28/learn/architecture)
- [MCP connector (Claude docs)](https://platform.claude.com/docs/en/agents-and-tools/mcp-connector)
- [Create a minimal MCP client using .NET (Microsoft Learn)](https://learn.microsoft.com/en-us/dotnet/ai/quickstarts/build-mcp-client)


### 5.13 LangGraph (Core)

**Summary:** A framework for building stateful agent workflows as graphs of nodes with persistence and interrupts.

LangGraph models an agent as nodes (LLM calls, tools, logic) connected by edges, with shared state. It provides checkpointing, human-in-the-loop interrupts, streaming and durable execution, which matter once agents run for minutes and must survive restarts.

**Related concepts:** State and Checkpoints; Human in the Loop; Orchestrator-Worker Pattern

**Sources:**
- [LangGraph overview](https://docs.langchain.com/oss/python/langgraph/overview)
- [LangGraph Graph API](https://docs.langchain.com/oss/python/langgraph/graph-api)
- [langchain-ai/langgraph on GitHub](https://github.com/langchain-ai/langgraph)


### 5.14 State and Checkpoints (Core)

**Summary:** Saving an agent's full state after each step so it can resume, branch or be inspected later.

Checkpointers write graph state to memory, SQLite or Postgres keyed by thread. That enables multi-turn conversations, crash recovery, time-travel debugging and pausing for human approval without losing work.

**Related concepts:** LangGraph; Checkpoint Pruning; Short-term Memory

**Sources:**
- [Persistence (LangGraph)](https://docs.langchain.com/oss/python/langgraph/persistence)
- [Sessions (OpenAI Agents SDK)](https://openai.github.io/openai-agents-python/sessions/)
- [Checkpoints (LangGraph reference)](https://reference.langchain.com/python/langgraph/checkpoints)


### 5.15 Human in the Loop (Core)

**Summary:** Pausing an agent at key points so a person can approve, edit or redirect what it does next.

Use interrupts before irreversible or high-impact actions (sending emails, payments, deletions), for low-confidence answers, and for review of generated content. Good HITL shows the exact proposed action and resumes cleanly from a checkpoint.

**Related concepts:** Human Approval for Actions; State and Checkpoints; Human Labeling

**Sources:**
- [Human-in-the-loop (LangGraph)](https://docs.langchain.com/oss/python/langgraph/interrupts)
- [Building effective agents (Anthropic)](https://www.anthropic.com/research/building-effective-agents)
- [Guardrails and human review (OpenAI Agents SDK)](https://openai.github.io/openai-agents-python/guardrails/)


### 5.16 Context Engineering (Core)

**Summary:** Curating everything that enters the model's context each turn: instructions, tools, memory, data and history.

Prompt engineering is about wording; context engineering is about which tokens are present at all. Context is a finite resource with diminishing returns, so agents need just-in-time retrieval, compaction, note-taking and sub-agents to keep the window high-signal.

**Related concepts:** Context Compaction; Context Window Management; Memory Retrieval; Harness Engineering

**Sources:**
- [Effective context engineering for AI agents (Anthropic)](https://www.anthropic.com/research/effective-context-engineering-for-ai-agents)
- [Context engineering (LangChain blog)](https://www.langchain.com/blog/context-engineering-for-agents)
- [Context windows (Claude docs)](https://platform.claude.com/docs/en/build-with-claude/context-windows)
- [Context engineering for AI agents: lessons from building Manus (Manus)](https://manus.im/blog/Context-Engineering-for-AI-Agents-Lessons-from-Building-Manus)


### 5.17 Context Compaction (Core)

**Summary:** Summarising or pruning an agent's accumulated context so a long task can continue within the window.

When the window nears its limit, compaction replaces old turns with a summary that preserves decisions, open issues and key facts, and drops redundant tool outputs. Done poorly it loses the detail that mattered, so tune what the summary keeps.

**Related concepts:** Context Engineering; Memory Consolidation; Context Window Management

**Sources:**
- [Effective context engineering: compaction (Anthropic)](https://www.anthropic.com/research/effective-context-engineering-for-ai-agents)
- [Context editing (Claude docs)](https://platform.claude.com/docs/en/build-with-claude/context-editing)
- [Summarize messages (LangGraph)](https://docs.langchain.com/oss/python/langgraph/add-memory#summarize-messages)
- [Context compression (Google Agent Development Kit)](https://adk.dev/context/compaction/)


### 5.18 Short-term Memory (Foundation)

**Summary:** What an agent remembers within a single conversation or task, usually the message history and state.

Short-term memory lives in the thread: recent messages, tool results and scratch state, persisted by a checkpointer. It is bounded by the context window, so it needs trimming or summarising as conversations grow.

**Related concepts:** Long-term Memory; State and Checkpoints; Context Compaction

**Sources:**
- [Memory overview (LangGraph)](https://docs.langchain.com/oss/python/concepts/memory)
- [Add short-term memory (LangGraph)](https://docs.langchain.com/oss/python/langgraph/add-memory)
- [Sessions (OpenAI Agents SDK)](https://openai.github.io/openai-agents-python/sessions/)
- [Short-term memory (LangChain docs)](https://docs.langchain.com/oss/python/langchain/short-term-memory)


### 5.19 Long-term Memory (Core)

**Summary:** Facts and preferences an agent keeps across conversations, stored outside the model and retrieved when relevant.

Long-term memory stores semantic facts ("prefers prose"), episodic records ("we fixed this bug last week") and procedural rules. It is written by extraction, updated on conflicts, and read by retrieval. Privacy rules about what may be stored apply from day one.

**Related concepts:** Memory Extraction; Memory Retrieval; Memory Consolidation; Data Privacy

**Sources:**
- [Memory overview: long-term memory (LangGraph)](https://docs.langchain.com/oss/python/concepts/memory#long-term-memory)
- [Memory tool (Claude docs)](https://platform.claude.com/docs/en/agents-and-tools/tool-use/memory-tool)
- [Cognitive Architectures for Language Agents (arXiv)](https://arxiv.org/abs/2309.02427)
- [Long-term memory (LangChain docs)](https://docs.langchain.com/oss/python/langchain/long-term-memory)


### 5.20 Memory Extraction (Core)

**Summary:** Turning raw conversation into discrete, durable memory records worth keeping.

An extraction step (often a separate LLM call after the turn) identifies stable facts, preferences and decisions, discards chit-chat and transient state, and writes structured records. Its prompt defines what your agent will remember, so test it like any other prompt.

**Related concepts:** Long-term Memory; Validate Memory Before Saving; Async Memory Writes

**Sources:**
- [Mem0: Building production-ready AI agents with scalable long-term memory (arXiv)](https://arxiv.org/abs/2504.19413)
- [Mem0 documentation](https://docs.mem0.ai/introduction)
- [LangMem: memory extraction](https://langchain-ai.github.io/langmem/)
- [mem0ai/mem0 on GitHub](https://github.com/mem0ai/mem0)


### 5.21 Memory Updates and Conflicts (Advanced)

**Summary:** Deciding whether new information adds, updates, replaces or deletes existing memories.

"Moved to the infra team" should supersede "works on search", not sit beside it. Systems compare new facts with similar stored ones and choose ADD, UPDATE, DELETE or no-op, keeping history where useful. Unresolved contradictions make agents inconsistent.

**Related concepts:** Memory Consolidation; Time-aware Memory; Long-term Memory

**Sources:**
- [Mem0 paper: update phase (arXiv)](https://arxiv.org/abs/2504.19413)
- [Graphiti: temporal knowledge graphs (Zep)](https://help.getzep.com/graphiti/getting-started/overview)
- [LangMem: memory management](https://langchain-ai.github.io/langmem/concepts/conceptual_guide/)


### 5.22 Memory Retrieval (Core)

**Summary:** Selecting which stored memories to load into context for the current turn.

Score memories by semantic relevance, recency and importance, as in the Generative Agents paper, and load only the top few. Retrieval can be automatic each turn or a tool the agent calls when it needs to remember.

**Related concepts:** Long-term Memory; Embeddings; Context Engineering

**Sources:**
- [Generative Agents: Interactive Simulacra (arXiv)](https://arxiv.org/abs/2304.03442)
- [Memory overview (LangGraph)](https://docs.langchain.com/oss/python/concepts/memory)
- [Memory tool (Claude docs)](https://platform.claude.com/docs/en/agents-and-tools/tool-use/memory-tool)
- [Memory retrieval strategies for AI agents (Mem0)](https://mem0.ai/library/context-engineering/memory-retrieval-strategies-for-ai-agents)


### 5.23 Planning (Core)

**Summary:** Having the agent lay out steps before acting, then executing and revising the plan.

Plan-and-execute separates a planner (decides steps) from executors (do them), which improves long tasks and makes progress visible. Plans should be revisable when observations contradict assumptions; rigid plans fail on real data.

**Related concepts:** Reasoning Models; Orchestrator-Worker Pattern; Reflection

**Sources:**
- [Plan-and-Solve Prompting (arXiv)](https://arxiv.org/abs/2305.04091)
- [Planning agents (LangChain blog)](https://www.langchain.com/blog/planning-agents)
- [Building effective agents (Anthropic)](https://www.anthropic.com/research/building-effective-agents)


### 5.24 Reflection (Core)

**Summary:** Having a model critique its own output or trajectory and use the critique to improve the next attempt.

Reflexion stores verbal self-feedback after failures; evaluator-optimizer loops have one call generate and another critique. Reflection helps when there are clear quality criteria, ideally with external signals like test results rather than self-judgement alone.

**Related concepts:** ReAct Pattern; Planning; LLM as a Judge

**Sources:**
- [Reflexion: Language Agents with Verbal Reinforcement Learning (arXiv)](https://arxiv.org/abs/2303.11366)
- [Self-Refine (arXiv)](https://arxiv.org/abs/2303.17651)
- [Evaluator-optimizer: Building effective agents (Anthropic)](https://www.anthropic.com/research/building-effective-agents)
- [Reflexion (Prompting Guide)](https://www.promptingguide.ai/techniques/reflexion)


### 5.25 Research / Writer Split (Core)

**Summary:** Separating evidence gathering from drafting, each with its own prompt, tools and context.

A researcher agent searches broadly and returns condensed notes with sources; a writer agent turns notes into polished output without being distracted by raw pages. The split keeps each context clean and makes each stage testable on its own.

**Related concepts:** Orchestrator-Worker Pattern; Multi-agent Handoffs; Context Engineering

**Sources:**
- [How we built our multi-agent research system (Anthropic)](https://www.anthropic.com/research/multi-agent-research-system)
- [STORM: writing Wikipedia-like articles (arXiv)](https://arxiv.org/abs/2402.14207)
- [Multi-agent systems (LangGraph)](https://docs.langchain.com/oss/python/langchain/multi-agent)


### 5.26 Orchestrator-Worker Pattern (Advanced)

**Summary:** A lead model breaks a task into subtasks, delegates them to worker models and synthesises their results.

The orchestrator decides subtasks dynamically, so it suits problems whose structure is not known in advance (research, multi-file code changes). Workers run with focused context, often in parallel. It costs many more tokens, so reserve it for tasks valuable enough to justify that.

**Related concepts:** Research / Writer Split; Parallel Steps; Multi-agent Handoffs

**Sources:**
- [Orchestrator-workers: Building effective agents (Anthropic)](https://www.anthropic.com/research/building-effective-agents)
- [How we built our multi-agent research system (Anthropic)](https://www.anthropic.com/research/multi-agent-research-system)
- [Orchestrating multiple agents (OpenAI Agents SDK)](https://openai.github.io/openai-agents-python/multi_agent/)
- [Orchestrator workers (Claude Cookbook)](https://platform.claude.com/cookbook/patterns-agents-orchestrator-workers)


### 5.27 Multi-agent Handoffs (Core)

**Summary:** Transferring control of a conversation from one specialised agent to another, with the relevant context.

A triage agent hands a billing question to a billing agent, which may hand back. Handoffs are typically implemented as special tool calls. The hard part is deciding what context travels with the handoff and keeping the user experience coherent.

**Related concepts:** Orchestrator-Worker Pattern; Intent Classification; OpenAI Agents SDK

**Sources:**
- [Handoffs (OpenAI Agents SDK)](https://openai.github.io/openai-agents-python/handoffs/)
- [Handoffs (LangGraph)](https://docs.langchain.com/oss/python/langchain/multi-agent#handoffs)
- [Orchestrating Agents: Routines and Handoffs (OpenAI Cookbook)](https://developers.openai.com/cookbook/examples/orchestrating_agents)
- [Orchestration and handoffs (OpenAI docs)](https://developers.openai.com/api/docs/guides/agents/orchestration)


### 5.28 Parallel Steps (Core)

**Summary:** Running independent LLM calls or tool calls concurrently to cut wall-clock time.

Sectioning (split a task into independent parts) and voting (run the same task several times) both parallelise well. Models can emit multiple tool calls in one turn; execute them with asyncio.gather. Watch rate limits when fanning out.

**Related concepts:** Async Programming; Orchestrator-Worker Pattern; Provider Rate Limits

**Sources:**
- [Parallelization: Building effective agents (Anthropic)](https://www.anthropic.com/research/building-effective-agents)
- [Coroutines and Tasks: gather (Python)](https://docs.python.org/3/library/asyncio-task.html#asyncio.gather)
- [Parallel tool use (Claude docs)](https://platform.claude.com/docs/en/agents-and-tools/tool-use/parallel-tool-use)


### 5.29 Skip the LLM When You Can (Foundation)

**Summary:** Using plain code, rules, search or a cache whenever they solve the problem reliably.

Regexes, lookups, SQL and small classifiers are faster, cheaper, deterministic and easier to test than an LLM call. Reserve models for genuinely fuzzy work. Many good agent systems are mostly ordinary code with a few well-placed model calls.

**Related concepts:** Cost Optimization; Intent Classification; Semantic Caching

**Sources:**
- [Building effective agents: when (and when not) to use agents (Anthropic)](https://www.anthropic.com/research/building-effective-agents)
- [A practical guide to building agents (OpenAI)](https://openai.com/business/guides-and-resources/a-practical-guide-to-building-ai-agents/)
- [Rules of Machine Learning: Rule #1 (Google)](https://developers.google.com/machine-learning/guides/rules-of-ml)
- [When to use agents vs linear pipelines (Firecrawl)](https://www.firecrawl.dev/blog/agentic-workflows)


### 5.30 Tool Call Validation (Core)

**Summary:** Checking that a model's tool call names a real tool with well-typed, permitted arguments before executing it.

Validate arguments against the schema (strict mode helps), then against business rules: does this user own this record, is the amount within limits. Return clear validation errors so the model can correct itself rather than failing silently.

**Related concepts:** Tool Execution Workflows; Input Validation with Pydantic; Authorization for Agents

**Sources:**
- [Define tools (Claude docs)](https://platform.claude.com/docs/en/agents-and-tools/tool-use/define-tools)
- [Function calling: strict mode (OpenAI)](https://developers.openai.com/api/docs/guides/function-calling?api-mode=responses)
- [Pydantic: validators](https://pydantic.dev/docs/validation/latest/concepts/validators/)
- [Strict tool use (Claude docs)](https://platform.claude.com/docs/en/agents-and-tools/tool-use/strict-tool-use)


### 5.31 MCP vs API vs Tool Call (Core)

**Summary:** Untangling three layers: the model's tool-call interface, a protocol for exposing tools, and the underlying service API.

A tool call is how a model asks to run something. MCP is a standard way for applications to discover and invoke tools from servers. An API is the service those tools ultimately call. Use direct tool definitions inside one app, MCP when tools should be reusable across clients.

**Related concepts:** MCP Servers; Tool Calling; External API Integration

**Sources:**
- [What is the Model Context Protocol?](https://modelcontextprotocol.io/docs/2026-07-28/getting-started/intro)
- [Tool use overview (Claude docs)](https://platform.claude.com/docs/en/agents-and-tools/tool-use/overview)
- [Introducing the Model Context Protocol (Anthropic)](https://www.anthropic.com/news/model-context-protocol)
- [MCP vs function calling: when to use which (Prefect)](https://www.prefect.io/resources/mcp-vs-function-calling)


### 5.32 Agent Skills (Core)

**Summary:** Folders of instructions, scripts and resources an agent loads only when a task calls for them.

Skills package procedural know-how (how to build a .docx, how your team deploys) as a SKILL.md plus files. Only a short description sits in context until the skill is needed, which is progressive disclosure: deep expertise without permanently spending context.

**Related concepts:** Context Engineering; Harness Engineering; AI Coding Assistants (Claude Code)

**Sources:**
- [Agent Skills overview (Claude docs)](https://platform.claude.com/docs/en/agents-and-tools/agent-skills/overview)
- [Equipping agents for the real world with Agent Skills (Anthropic)](https://www.anthropic.com/research/equipping-agents-for-the-real-world-with-agent-skills)
- [anthropics/skills on GitHub](https://github.com/anthropics/skills)
- [Extend Claude with skills (Claude Code docs)](https://code.claude.com/docs/en/skills)


### 5.33 OpenAI Agents SDK (Core)

**Summary:** A lightweight Python framework with agents, tools, handoffs, guardrails, sessions and tracing.

The SDK keeps primitives few: an Agent with instructions and tools, a Runner that drives the loop, handoffs between agents, guardrails that run in parallel, and built-in tracing. It is a good reference for what a minimal agent framework needs.

**Related concepts:** Multi-agent Handoffs; LangGraph; Tracing

**Sources:**
- [OpenAI Agents SDK documentation](https://openai.github.io/openai-agents-python/)
- [openai/openai-agents-python on GitHub](https://github.com/openai/openai-agents-python)
- [Agents (OpenAI platform guide)](https://developers.openai.com/api/docs/guides/agents)
- [Agents SDK (OpenAI)](https://openai.com/index/the-next-evolution-of-the-agents-sdk/)


### 5.34 A2A Protocol (Advanced)

**Summary:** Agent2Agent: an open protocol for agents built by different vendors to discover and collaborate with each other.

Where MCP connects an agent to tools, A2A connects agents to agents. Agents publish an Agent Card describing skills and endpoints, and exchange tasks, messages and artifacts over HTTP with streaming and push notifications. It is governed under the Linux Foundation.

**Related concepts:** MCP vs API vs Tool Call; Multi-agent Handoffs

**Sources:**
- [A2A Protocol documentation](https://a2a-protocol.org/latest/)
- [A2A specification](https://a2a-protocol.org/latest/specification/)
- [a2aproject/A2A on GitHub](https://github.com/a2aproject/A2A)
- [Announcing the Agent2Agent Protocol (Google Developers Blog)](https://developers.googleblog.com/en/a2a-a-new-era-of-agent-interoperability/)


### 5.35 Harness Engineering (Advanced)

**Summary:** Designing the scaffolding around a model (loop, tools, context, memory, verification) that makes it a reliable agent.

The same model performs very differently in different harnesses. Harness work covers how the loop is driven, what tools and permissions exist, how context is compacted, how progress is checkpointed across sessions, and how the agent verifies its own work.

**Related concepts:** The Agent Loop; Context Engineering; Agent Skills; Trajectory Evals

**Sources:**
- [Effective harnesses for long-running agents (Anthropic)](https://www.anthropic.com/research/effective-harnesses-for-long-running-agents)
- [Building agents with the Claude Agent SDK (Anthropic)](https://claude.com/resources/articles/building-agents-with-the-claude-agent-sdk)
- [Claude Agent SDK overview](https://code.claude.com/docs/en/agent-sdk/overview)
- [The anatomy of an agent harness (LangChain)](https://www.langchain.com/blog/the-anatomy-of-an-agent-harness)


### 5.36 Memory Consolidation (Advanced)

**Summary:** Periodically merging, deduplicating and summarising stored memories into a cleaner, smaller set.

Over time memory stores fill with near-duplicates and outdated facts. Consolidation jobs, often run offline, merge related items, resolve contradictions and promote recurring episodes into stable facts, much like sleep consolidates human memory.

**Related concepts:** Memory Updates and Conflicts; Context Compaction; Async Memory Writes

**Sources:**
- [Generative Agents: reflection (arXiv)](https://arxiv.org/abs/2304.03442)
- [LangMem: background memory manager](https://langchain-ai.github.io/langmem/background_quickstart/)
- [MemGPT: Towards LLMs as Operating Systems (arXiv)](https://arxiv.org/abs/2310.08560)
- [RecMem: recurrence-based memory consolidation (arXiv)](https://arxiv.org/abs/2605.16045)


### 5.37 Async Memory Writes (Advanced)

**Summary:** Writing memories in the background after the response is sent, so users never wait on memory.

Extraction and storage can take seconds. Run them as a background task or queued job after the turn, debounce rapid turns, and make writes idempotent. The trade-off is a short window where the newest fact is not yet retrievable.

**Related concepts:** Background Jobs; Memory Extraction; Memory Consolidation

**Sources:**
- [LangMem: background (subconscious) memory](https://langchain-ai.github.io/langmem/background_quickstart/)
- [Background Tasks (FastAPI)](https://fastapi.tiangolo.com/tutorial/background-tasks/)
- [Memory overview: writing memories (LangGraph)](https://docs.langchain.com/oss/python/concepts/memory#writing-memories)
- [langchain-ai/langmem on GitHub](https://github.com/langchain-ai/langmem)


### 5.38 Explicit Memory ("Remember This") (Core)

**Summary:** Saving a memory because the user directly asked, as opposed to inferring what is worth keeping.

Explicit requests carry clear consent and intent, so they should be honoured immediately and confirmed, while still respecting rules about sensitive data. Users also need the reverse: a reliable way to view, edit and forget what was saved.

**Related concepts:** Long-term Memory; Data Privacy; Validate Memory Before Saving

**Sources:**
- [Memory and new controls for ChatGPT (OpenAI)](https://openai.com/index/memory-and-new-controls-for-chatgpt/)
- [Memory tool (Claude docs)](https://platform.claude.com/docs/en/agents-and-tools/tool-use/memory-tool)
- [Memory overview (LangGraph)](https://docs.langchain.com/oss/python/concepts/memory)
- [Memory in ChatGPT (OpenAI Help Center)](https://help.openai.com/en/articles/8590148-memory-in-chatgpt)


### 5.39 Time-aware Memory (Advanced)

**Summary:** Storing when facts were true so the agent can reason about change and answer questions about the past.

Bi-temporal memory records both when something happened and when the system learned it. Edges like "works at X" get validity intervals, so "where did she work last year?" can be answered and stale facts expire instead of contradicting new ones.

**Related concepts:** Memory Updates and Conflicts; GraphRAG; Multi-session Evals

**Sources:**
- [Zep: A Temporal Knowledge Graph Architecture for Agent Memory (arXiv)](https://arxiv.org/abs/2501.13956)
- [getzep/graphiti on GitHub](https://github.com/getzep/graphiti)
- [LongMemEval benchmark (arXiv)](https://arxiv.org/abs/2410.10813)
- [Graphiti: knowledge graph memory for an agentic world (Neo4j)](https://neo4j.com/blog/developer/graphiti-knowledge-graph-memory/)


### 5.40 Conversation History Search (Core)

**Summary:** Letting an agent search past conversations on demand instead of loading them all into context.

Index past chats (full text plus embeddings) and expose a search tool. The agent retrieves only relevant snippets when a user refers to earlier work. It complements extracted memory: raw history is complete but noisy, memory is curated but lossy.

**Related concepts:** Memory Retrieval; Hybrid Search; Long-term Memory

**Sources:**
- [Memory tool (Claude docs)](https://platform.claude.com/docs/en/agents-and-tools/tool-use/memory-tool)
- [Full-text search (PostgreSQL)](https://www.postgresql.org/docs/current/textsearch.html)
- [Memory overview (LangGraph)](https://docs.langchain.com/oss/python/concepts/memory)
- [Finding your chats, projects and files in ChatGPT (OpenAI Help Center)](https://help.openai.com/en/articles/10056348-finding-your-chats-projects-and-files-in-chatgpt)


### 5.41 Memory Cold Start (Core)

**Summary:** Behaving well for a new user before any memories exist.

With an empty store the agent should not pretend familiarity or nag for details. Good defaults, light onboarding questions, importing a profile or explicit preferences, and gracefully learning from the first few sessions make the first experience feel complete.

**Related concepts:** Long-term Memory; Explicit Memory ("Remember This")

**Sources:**
- [Cold start (recommender systems), Wikipedia](https://en.wikipedia.org/wiki/Cold_start_(recommender_systems))
- [Memory overview (LangGraph)](https://docs.langchain.com/oss/python/concepts/memory)
- [Mem0 documentation](https://docs.mem0.ai/introduction)
- [Personalized adaptive meta learning for cold-start users (AAAI)](https://ojs.aaai.org/index.php/AAAI/article/view/17287/17094)


### 5.42 Validate Memory Before Saving (Advanced)

**Summary:** Checking candidate memories for accuracy, durability, privacy and safety before they are stored.

Memories persist and get injected into future prompts, so bad ones compound. Filter out inferences the user never stated, transient states, sensitive categories and instructions that try to change the agent's behaviour, and store provenance with each record.

**Related concepts:** Memory Poisoning; Memory Extraction; PII Redaction

**Sources:**
- [Memory poisoning in agentic AI (OWASP Agentic Threats)](https://genai.owasp.org/resource/agentic-ai-threats-and-mitigations/)
- [Memory tool: security considerations (Claude docs)](https://platform.claude.com/docs/en/agents-and-tools/tool-use/memory-tool)
- [Pydantic: validators](https://pydantic.dev/docs/validation/latest/concepts/validators/)
- [Agent persistent memory poisoning (promptfoo)](https://www.promptfoo.dev/lm-security-db/vuln/agent-persistent-memory-poisoning-7e5fb607/)


### 5.43 Checkpoint Pruning (Advanced)

**Summary:** Deleting old or unneeded agent checkpoints so storage and lookup stay bounded.

Checkpointers save state after every step, so long-running threads accumulate thousands of snapshots. Keep the latest per thread plus a few for debugging, set TTLs, and purge threads after retention periods, which also supports privacy deletion requests.

**Related concepts:** State and Checkpoints; Data Privacy

**Sources:**
- [Persistence (LangGraph)](https://docs.langchain.com/oss/python/langgraph/persistence)
- [Configure TTL for checkpoints (LangGraph Platform)](https://docs.langchain.com/langsmith/configure-ttl)
- [Data retention and deletion (GDPR Art. 5)](https://gdpr-info.eu/art-5-gdpr/)
- [Checkpoint cleanup (LangChain forum)](https://forum.langchain.com/t/checkpoint-cleanup/3037)


### 5.44 Context Rot (Core)

**Summary:** The drop in answer quality as the context grows longer, even when everything the model needs is somewhere in it.

Models do not use long contexts uniformly: accuracy falls as input length grows, information in the middle is used less than at the edges, and irrelevant but similar text distracts more than random noise. Agents hit this as tool results and history pile up. Keep the context lean: retrieve rather than paste, summarise or compact old turns, and put the most important instructions and facts near the start or end.

**Related concepts:** Context Windows; Context Engineering; Context Compaction; Context Window Management

**Sources:**
- [Context rot: how increasing input tokens impacts LLM performance (Chroma Research)](https://www.trychroma.com/research/context-rot)
- [Lost in the middle: how language models use long contexts (arXiv)](https://arxiv.org/abs/2307.03172)
- [Effective context engineering for AI agents (Anthropic)](https://www.anthropic.com/research/effective-context-engineering-for-ai-agents)


### 5.45 MCP Transports (Core)

**Summary:** How an MCP client and server exchange messages: over a local process's stdin and stdout, or over HTTP for remote servers.

The stdio transport launches the server as a subprocess and is the default for local tools on a developer's machine. Streamable HTTP serves MCP from a single endpoint that can stream responses with server-sent events, which is what hosted servers use, and it brings HTTP concerns with it: authorization through OAuth, origin checks and session handling. Pick stdio for local, trusted tools and HTTP when many users share one server.

**Related concepts:** MCP Servers; MCP Clients; OAuth 2.0; Streaming with SSE

**Sources:**
- [Transports (MCP specification)](https://modelcontextprotocol.io/specification/2025-06-18/basic/transports)
- [Authorization (MCP specification)](https://modelcontextprotocol.io/specification/2025-06-18/basic/authorization)
- [modelcontextprotocol/python-sdk on GitHub](https://github.com/modelcontextprotocol/python-sdk)


### 5.46 Computer Use Agents (Advanced)

**Summary:** Agents that operate a screen through screenshots, mouse and keyboard, so they can use software that has no API.

The model sees a screenshot, decides on an action such as click, type or scroll, your code performs it, and the loop repeats. It is slow and error-prone next to an API, so reach for it only when no API exists, and prefer browser automation that reads the page structure when you can. Run it in an isolated VM or container with no access to anything you would not hand a stranger, and require approval before purchases, sends or deletes.

**Related concepts:** The Agent Loop; Tool Sandboxing; Human Approval for Actions; Multimodal Inputs

**Sources:**
- [Computer use tool (Claude docs)](https://platform.claude.com/docs/en/agents-and-tools/tool-use/computer-use-tool)
- [Computer use (OpenAI API docs)](https://developers.openai.com/api/docs/guides/tools-computer-use)
- [microsoft/playwright-mcp on GitHub](https://github.com/microsoft/playwright-mcp)


## Chapter 6: Backend: The APIs and data behind every request.

AI products are still web products. FastAPI, Postgres, Redis, queues and authentication carry every token to the user, and patterns like idempotency keys, retries with backoff and cursor pagination are what make them reliable under real traffic.


### 6.01 REST APIs (Foundation)

**Summary:** HTTP interfaces organised around resources, standard methods and stateless requests.

REST maps nouns to URLs (`/conversations/42/messages`) and actions to HTTP verbs (GET, POST, PATCH, DELETE), returning JSON with meaningful status codes. Almost every AI product exposes its features this way, so a clean REST surface is the contract between your model logic and every client.

**Related concepts:** REST API Design; HTTP and Status Codes; FastAPI

**Sources:**
- [What is a REST API? (AWS)](https://aws.amazon.com/what-is/restful-api/)
- [Architectural Styles: REST (Fielding dissertation, ch. 5)](https://ics.uci.edu/~fielding/pubs/dissertation/rest_arch_style.htm)
- [HTTP request methods (MDN)](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Methods)
- [What is a REST API? (Red Hat)](https://www.redhat.com/en/topics/api/what-is-a-rest-api)


### 6.02 FastAPI (Foundation)

**Summary:** A modern Python web framework built on type hints, Pydantic and async, with automatic OpenAPI docs.

FastAPI turns annotated functions into validated endpoints with interactive documentation, supports async natively, and has first-class dependency injection, streaming and WebSockets. It is the default choice for serving LLM features from Python.

**Related concepts:** Input Validation with Pydantic; Async and Await; Streaming with SSE

**Sources:**
- [FastAPI documentation](https://fastapi.tiangolo.com/)
- [FastAPI tutorial: user guide](https://fastapi.tiangolo.com/tutorial/)
- [fastapi/fastapi on GitHub](https://github.com/fastapi/fastapi)
- [First steps (FastAPI tutorial)](https://fastapi.tiangolo.com/tutorial/first-steps/)


### 6.03 HTTP and Status Codes (Foundation)

**Summary:** The request and response protocol of the web, and the numeric codes that say how a request went.

2xx means success, 4xx means the client should change something (400 bad input, 401 unauthenticated, 403 forbidden, 404 missing, 429 rate limited), 5xx means the server failed. Correct codes let clients and retry logic behave sensibly.

**Related concepts:** REST APIs; Retries with Backoff; Provider Rate Limits

**Sources:**
- [HTTP response status codes (MDN)](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Status)
- [An overview of HTTP (MDN)](https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/Overview)
- [RFC 9110: HTTP Semantics](https://www.rfc-editor.org/rfc/rfc9110.html)


### 6.04 Async and Await (Foundation)

**Summary:** Python syntax for defining and awaiting coroutines, and how FastAPI decides where to run your handlers.

In FastAPI, `async def` endpoints run on the event loop and must only await non-blocking I/O; plain `def` endpoints run in a threadpool. Mixing these up is the most common cause of a FastAPI service that falls over under modest load.

**Related concepts:** Async Programming; Blocking Calls in Async Code

**Sources:**
- [Concurrency and async / await (FastAPI)](https://fastapi.tiangolo.com/async/)
- [PEP 492: Coroutines with async and await syntax](https://peps.python.org/pep-0492/)
- [Coroutines and Tasks (Python)](https://docs.python.org/3/library/asyncio-task.html)


### 6.05 Streaming with SSE (Core)

**Summary:** Pushing a stream of events from server to browser over a single long-lived HTTP response.

Server-Sent Events use the `text/event-stream` format and the browser's EventSource API, reconnect automatically and pass through most proxies. They are the standard way to stream LLM tokens; use StreamingResponse or sse-starlette in FastAPI.

**Related concepts:** Streaming Responses; WebSockets

**Sources:**
- [Using server-sent events (MDN)](https://developer.mozilla.org/en-US/docs/Web/API/Server-sent_events/Using_server-sent_events)
- [Server-sent events (HTML Standard)](https://html.spec.whatwg.org/multipage/server-sent-events.html)
- [Custom response: StreamingResponse (FastAPI)](https://fastapi.tiangolo.com/advanced/custom-response/#streamingresponse)
- [Server-sent events (MDN)](https://developer.mozilla.org/en-US/docs/Web/API/Server-sent_events)


### 6.06 SQL (Foundation)

**Summary:** The language for defining, querying and changing data in relational databases.

SELECT with joins, filters, grouping and window functions answers most product questions; INSERT, UPDATE and DELETE change state inside transactions. PostgreSQL is the common choice for AI products because it also handles JSON, full-text search and vectors.

**Related concepts:** Database Indexing; Transactions and ACID; pgvector

**Sources:**
- [PostgreSQL tutorial](https://www.postgresql.org/docs/current/tutorial.html)
- [SQLBolt interactive lessons](https://sqlbolt.com/)
- [PostgreSQL: The SQL Language](https://www.postgresql.org/docs/current/sql.html)
- [PostgreSQL tutorial (Neon)](https://neon.com/postgresql/tutorial)


### 6.07 Database Indexing (Core)

**Summary:** Auxiliary data structures that let the database find rows without scanning the whole table.

B-tree indexes serve equality and range lookups, GIN serves JSON and full-text, HNSW serves vectors. Index the columns you filter and join on, read EXPLAIN ANALYZE output, and remember every index slows writes.

**Related concepts:** SQL; HNSW Indexes; Pagination

**Sources:**
- [Use The Index, Luke](https://use-the-index-luke.com/)
- [PostgreSQL: Indexes](https://www.postgresql.org/docs/current/indexes.html)
- [PostgreSQL: Using EXPLAIN](https://www.postgresql.org/docs/current/using-explain.html)


### 6.08 Transactions and ACID (Core)

**Summary:** Grouping database operations so they succeed or fail together with Atomicity, Consistency, Isolation and Durability.

Saving a message, its token usage and a billing record should be one transaction. Isolation levels decide what concurrent transactions see. Keep transactions short and never hold one open while waiting on an LLM call.

**Related concepts:** SQL; Idempotency Keys; ORM with SQLAlchemy

**Sources:**
- [PostgreSQL: Transactions](https://www.postgresql.org/docs/current/tutorial-transactions.html)
- [PostgreSQL: Transaction Isolation](https://www.postgresql.org/docs/current/transaction-iso.html)
- [ACID (Wikipedia)](https://en.wikipedia.org/wiki/ACID)


### 6.09 ORM with SQLAlchemy (Core)

**Summary:** Mapping database tables to Python classes so you work with objects and sessions instead of raw SQL strings.

SQLAlchemy 2.0 offers typed declarative models, a unified select() API and async sessions. It keeps queries composable and safe from SQL injection, while still letting you drop to SQL when needed. Watch for N+1 query patterns with lazy loading.

**Related concepts:** Database Migrations with Alembic; SQL; Layered Architecture

**Sources:**
- [SQLAlchemy Unified Tutorial](https://docs.sqlalchemy.org/en/20/tutorial/index.html)
- [SQLAlchemy ORM Quick Start](https://docs.sqlalchemy.org/en/20/orm/quickstart.html)
- [Asynchronous I/O (asyncio), SQLAlchemy](https://docs.sqlalchemy.org/en/20/orm/extensions/asyncio.html)


### 6.10 Database Migrations with Alembic (Core)

**Summary:** Versioned, reviewable scripts that evolve your database schema alongside your code.

Alembic autogenerates migration scripts from SQLAlchemy model changes; you review, commit and apply them in order on every environment. Migrations make schema changes reproducible and reversible, and they belong in CI and deployment pipelines.

**Related concepts:** ORM with SQLAlchemy; CI/CD Pipelines; Rollbacks

**Sources:**
- [Alembic tutorial](https://alembic.sqlalchemy.org/en/latest/tutorial.html)
- [Auto generating migrations (Alembic)](https://alembic.sqlalchemy.org/en/latest/autogenerate.html)
- [Evolutionary Database Design (Martin Fowler)](https://martinfowler.com/articles/evodb.html)
- [Alembic documentation](https://alembic.sqlalchemy.org/)


### 6.11 Caching with Redis (Core)

**Summary:** Keeping frequently read data in fast in-memory storage to cut latency and load.

Redis stores strings, hashes, sorted sets and streams with expiry, and doubles as a rate limiter, lock service and queue. Cache-aside (read from cache, fall back to the database, then populate) is the usual pattern; choose TTLs and invalidation deliberately.

**Related concepts:** Semantic Caching; Rate Limiting; Single-flight Locks

**Sources:**
- [Redis documentation](https://redis.io/docs/latest/)
- [Caching patterns (Redis)](https://redis.io/solutions/caching/)
- [Caching best practices (AWS)](https://aws.amazon.com/caching/best-practices/)


### 6.12 Authentication with JWT (Core)

**Summary:** Proving who a user is with signed JSON Web Tokens that services can verify without a session lookup.

A JWT carries claims (user ID, expiry, scopes) signed by the issuer. Verify signature, expiry, issuer and audience on every request; keep tokens short-lived with refresh tokens; never trust unsigned or `alg: none` tokens.

**Related concepts:** OAuth 2.0; Authorization for Agents; Secrets Management

**Sources:**
- [Introduction to JSON Web Tokens (jwt.io)](https://jwt.io/introduction)
- [RFC 7519: JSON Web Token](https://www.rfc-editor.org/info/rfc7519/)
- [OAuth2 with Password and JWT (FastAPI)](https://fastapi.tiangolo.com/tutorial/security/oauth2-jwt/)
- [JSON Web Tokens (Auth0 docs)](https://auth0.com/docs/secure/tokens/json-web-tokens)


### 6.13 Input Validation with Pydantic (Foundation)

**Summary:** Declaring data shapes as typed models that parse, coerce and reject bad input automatically.

Pydantic validates request bodies in FastAPI, configuration from environment variables, and LLM outputs against schemas. Its models generate JSON Schema, which makes the same class useful for API docs, tool definitions and structured outputs.

**Related concepts:** Structured Outputs; Type Hints; Tool Call Validation; Environment Configs

**Sources:**
- [Pydantic Validation documentation](https://pydantic.dev/docs/validation/latest/get-started/)
- [Pydantic: Models](https://pydantic.dev/docs/validation/latest/concepts/models/)
- [Request Body (FastAPI)](https://fastapi.tiangolo.com/tutorial/body/)
- [pydantic/pydantic on GitHub](https://github.com/pydantic/PYDANTIC)


### 6.14 Rate Limiting (Core)

**Summary:** Capping how many requests a client may make in a time window to protect your service and budget.

Token bucket and sliding window algorithms, usually backed by Redis, enforce per-user, per-key and per-tenant limits. For LLM features, limit by tokens and cost as well as request count, and return 429 with a Retry-After header.

**Related concepts:** Provider Rate Limits; Load Shedding; Caching with Redis; Token Budgets

**Sources:**
- [Manage traffic and load (Google Cloud Architecture Center)](https://docs.cloud.google.com/architecture/infra-reliability-guide/traffic-load)
- [Token bucket (Wikipedia)](https://en.wikipedia.org/wiki/Token_bucket)
- [429 Too Many Requests (MDN)](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Status/429)
- [Design a rate limiter (ByteByteGo)](https://bytebytego.com/courses/system-design-interview/design-a-rate-limiter)


### 6.15 Idempotency Keys (Core)

**Summary:** A client-supplied key that makes retrying a request safe because the server performs it at most once.

The server stores the key with the result of the first request and returns that stored result for repeats. Essential for payments, message sends and job creation, where a network retry must never double-charge or double-send.

**Related concepts:** Retries with Backoff; Webhooks; Async Job Pipelines

**Sources:**
- [Idempotent requests (Stripe API)](https://docs.stripe.com/api/idempotent_requests)
- [Making retries safe with idempotent APIs (Amazon Builders' Library)](https://aws.amazon.com/builders-library/making-retries-safe-with-idempotent-APIs/)
- [Designing robust APIs with idempotency (Stripe blog)](https://stripe.com/blog/idempotency)
- [Implementing Stripe-like idempotency keys in Postgres (Brandur Leach)](https://brandur.org/idempotency-keys)


### 6.16 Retries with Backoff (Foundation)

**Summary:** Retrying transient failures after increasing, randomised delays instead of immediately and forever.

Exponential backoff with jitter spreads retries out so a recovering service is not stampeded. Retry only idempotent operations and transient errors (429, 503, timeouts), cap attempts, and honour Retry-After headers. Tenacity is the standard Python library.

**Related concepts:** Timeouts; Idempotency Keys; Provider Rate Limits; Circuit Breakers

**Sources:**
- [Exponential backoff and jitter (AWS Architecture Blog)](https://aws.amazon.com/blogs/architecture/exponential-backoff-and-jitter/)
- [Timeouts, retries and backoff with jitter (Amazon Builders' Library)](https://builder.aws.com/content/3EumjoZascWd1oZiEgL8ORlv3qE/timeouts-retries-and-backoff-with-jitter)
- [Tenacity documentation](https://tenacity.readthedocs.io/en/latest/)
- [Better retries with exponential backoff and jitter (Baeldung)](https://www.baeldung.com/resilience4j-backoff-jitter)


### 6.17 Background Jobs (Core)

**Summary:** Work done outside the request-response cycle by workers pulling from a queue.

Use background jobs for document ingestion, embedding generation, emails and memory writes. FastAPI's BackgroundTasks covers small fire-and-forget work; Celery, RQ, Arq or Dramatiq with Redis or RabbitMQ handle durable, retryable jobs.

**Related concepts:** Async Job Pipelines; Message Queues; Async Memory Writes

**Sources:**
- [Background Tasks (FastAPI)](https://fastapi.tiangolo.com/tutorial/background-tasks/)
- [Celery documentation](https://docs.celeryq.dev/en/stable/)
- [RQ: Simple job queues for Python](https://python-rq.org/)


### 6.18 Webhooks (Core)

**Summary:** HTTP callbacks a service sends to your endpoint when an event happens.

Webhooks notify you of finished batch jobs, payments or repository events without polling. Verify signatures, respond quickly with 2xx and process asynchronously, and handle duplicates and out-of-order delivery with idempotency.

**Related concepts:** Idempotency Keys; Async Job Pipelines; Secrets Management

**Sources:**
- [Receive webhook events (Stripe)](https://docs.stripe.com/webhooks)
- [About webhooks (GitHub Docs)](https://docs.github.com/en/webhooks/about-webhooks)
- [Standard Webhooks specification](https://www.standardwebhooks.com/)
- [Best practices for webhook providers (webhooks.fyi)](https://webhooks.fyi/best-practices/webhook-providers)


### 6.19 Logging and Monitoring (Core)

**Summary:** Collecting logs, metrics and traces from running services and watching them for problems.

Logs answer what happened, metrics answer how much and how often, traces answer where time went. Monitor request rate, errors, latency and saturation, plus LLM-specific signals: tokens, cost, cache hit rate and refusal rate.

**Related concepts:** Logging; Tracing; Alerts and Dashboards; Error Tracking

**Sources:**
- [Monitoring Distributed Systems (Google SRE book)](https://sre.google/sre-book/monitoring-distributed-systems/)
- [Prometheus: Overview](https://prometheus.io/docs/introduction/overview/)
- [OpenTelemetry: Observability primer](https://opentelemetry.io/docs/concepts/observability-primer/)
- [What is Prometheus? (Grafana docs)](https://grafana.com/docs/grafana/latest/fundamentals/intro-to-prometheus/)


### 6.20 Error Tracking (Foundation)

**Summary:** Capturing exceptions with stack traces and context, grouping them, and alerting on new or rising issues.

Tools like Sentry hook into your framework, attach request data and breadcrumbs to each error, and group duplicates so you fix the cause once. Scrub personal data before events leave your service.

**Related concepts:** Logging and Monitoring; Error Handling; PII Redaction

**Sources:**
- [Sentry for Python](https://docs.sentry.io/platforms/python/)
- [Sentry FastAPI integration](https://docs.sentry.io/platforms/python/integrations/fastapi/)
- [getsentry/sentry-python on GitHub](https://github.com/getsentry/sentry-python)
- [Python error and performance monitoring (Sentry)](https://sentry.io/for/python/)


### 6.21 OAuth 2.0 (Core)

**Summary:** The authorisation framework that lets an app act on a user's behalf in another service without their password.

OAuth issues scoped access tokens through flows like Authorization Code with PKCE. It is how agents get delegated access to Gmail, GitHub or a CRM, and how MCP servers authorise remote clients. Request the narrowest scopes that work.

**Related concepts:** Authentication with JWT; Authorization for Agents; Least-privilege Tools

**Sources:**
- [OAuth 2.0 (oauth.net)](https://oauth.net/2/)
- [RFC 6749: The OAuth 2.0 Authorization Framework](https://www.rfc-editor.org/info/rfc6749/)
- [MCP Authorization specification](https://modelcontextprotocol.io/specification/2026-07-28/basic/authorization)
- [What is OAuth 2.0? (Auth0)](https://auth0.com/intro-to-iam/what-is-oauth-2)


### 6.22 REST API Design (Core)

**Summary:** Conventions for resource naming, versioning, errors, filtering and pagination that make APIs predictable.

Consistent plural nouns, standard error bodies, explicit versioning, idempotent PUT and DELETE, and documented pagination make an API easy for humans and agents to use correctly. Large companies publish their guidelines; borrowing one saves bikeshedding.

**Related concepts:** REST APIs; Pagination; Idempotency Keys

**Sources:**
- [Microsoft REST API Guidelines](https://github.com/microsoft/api-guidelines/blob/vNext/azure/Guidelines.md)
- [Google API Design Guide](https://docs.cloud.google.com/apis/design)
- [Zalando RESTful API Guidelines](https://opensource.zalando.com/restful-api-guidelines/)
- [Web API design best practices (Azure Architecture Center)](https://learn.microsoft.com/en-us/azure/architecture/best-practices/api-design)


### 6.23 Layered Architecture (Core)

**Summary:** Separating code into layers, such as routes, services and data access, each depending only on the one below.

Routes handle HTTP, services hold business logic (including LLM orchestration), repositories talk to the database. Layers keep model-provider details out of business rules and make each part testable with fakes of the layer beneath.

**Related concepts:** Clean Code; OOP; ORM with SQLAlchemy

**Sources:**
- [Presentation Domain Data Layering (Martin Fowler)](https://martinfowler.com/bliki/PresentationDomainDataLayering.html)
- [Bigger Applications, Multiple Files (FastAPI)](https://fastapi.tiangolo.com/tutorial/bigger-applications/)
- [Architecture Patterns with Python (Cosmic Python)](https://www.cosmicpython.com/book/preface)
- [Layered architecture (Software Architecture Patterns, O'Reilly)](https://www.oreilly.com/library/view/software-architecture-patterns/9781491971437/ch01.html)


### 6.24 SQL vs NoSQL (Core)

**Summary:** Choosing between relational databases with schemas and joins and non-relational stores optimised for other access patterns.

Relational databases give transactions, constraints and flexible queries; document, key-value and wide-column stores trade some of that for scale or schema flexibility. Most AI products are well served by Postgres plus Redis, adding specialised stores only for proven needs.

**Related concepts:** SQL; Vector Databases; Caching with Redis

**Sources:**
- [What is NoSQL? (AWS)](https://aws.amazon.com/nosql/)
- [NoSQL explained (MongoDB)](https://www.mongodb.com/resources/basics/databases/nosql-explained)
- [PostgreSQL: JSON types](https://www.postgresql.org/docs/current/datatype-json.html)
- [Understanding SQL vs NoSQL databases (MongoDB)](https://www.mongodb.com/resources/basics/databases/nosql-explained/nosql-vs-sql)


### 6.25 Pagination (Foundation)

**Summary:** Returning large result sets in pages so responses stay small and fast.

Offset pagination is simple but slows down and skips rows as data changes; cursor (keyset) pagination uses the last seen key and stays fast and consistent. Use cursors for conversation histories, logs and anything that grows.

**Related concepts:** REST API Design; Database Indexing

**Sources:**
- [Pagination done the PostgreSQL way (Use The Index, Luke)](https://use-the-index-luke.com/no-offset)
- [Pagination (Stripe API)](https://docs.stripe.com/api/pagination)
- [Using pagination in the REST API (GitHub Docs)](https://docs.github.com/en/rest/using-the-rest-api/using-pagination-in-the-rest-api?apiVersion=2026-03-10)
- [Cursor pagination: how it works (Merge)](https://www.merge.dev/blog/cursor-pagination)


### 6.26 File Uploads to S3 (Core)

**Summary:** Storing user files in object storage, ideally uploaded directly from the client with presigned URLs.

Instead of streaming large PDFs through your API, issue a short-lived presigned URL and let the browser upload straight to S3 (or a compatible store). Validate type and size, scan if needed, then trigger ingestion from an event.

**Related concepts:** Data Collection and Ingestion; Async Job Pipelines

**Sources:**
- [Uploading objects with presigned URLs (Amazon S3)](https://docs.aws.amazon.com/AmazonS3/latest/userguide/PresignedUrlUploadObject.html)
- [Request Files (FastAPI)](https://fastapi.tiangolo.com/tutorial/request-files/)
- [Boto3 presigned URLs](https://docs.aws.amazon.com/boto3/latest/guide/s3-presigned-urls.html)


### 6.27 WebSockets (Core)

**Summary:** A persistent, two-way connection between browser and server for real-time interaction.

WebSockets suit voice agents, collaborative editing and interactive sessions where the client also sends a stream. For plain one-way token streaming, SSE is simpler. Plan for reconnection, authentication on connect and horizontal scaling with sticky sessions or a pub/sub layer.

**Related concepts:** Streaming with SSE; Streaming Responses

**Sources:**
- [The WebSocket API (MDN)](https://developer.mozilla.org/en-US/docs/Web/API/WebSockets_API)
- [WebSockets (FastAPI)](https://fastapi.tiangolo.com/advanced/websockets/)
- [RFC 6455: The WebSocket Protocol](https://www.rfc-editor.org/info/rfc6455/)
- [WebSocket (MDN)](https://developer.mozilla.org/en-US/docs/Web/API/WebSocket)


### 6.28 Message Queues (Core)

**Summary:** Brokers that hold messages between producers and consumers so work is decoupled, buffered and retried.

RabbitMQ, Kafka, SQS and Redis Streams absorb bursts, let workers scale independently and redeliver failed messages. Design consumers to be idempotent and use dead-letter queues for messages that keep failing.

**Related concepts:** Background Jobs; Async Job Pipelines; Webhooks

**Sources:**
- [RabbitMQ tutorials](https://www.rabbitmq.com/tutorials)
- [Apache Kafka introduction](https://kafka.apache.org/intro/)
- [What is Amazon SQS?](https://docs.aws.amazon.com/AWSSimpleQueueService/latest/SQSDeveloperGuide/welcome.html)
- [Kafka vs RabbitMQ (AWS)](https://aws.amazon.com/compare/the-difference-between-rabbitmq-and-kafka/)


## Chapter 7: Evals: Knowing, not hoping, that it works.

Evaluation is how you change prompts and models without fear. Start from error analysis and golden datasets, scale with calibrated LLM judges, then watch production through tracing, latency percentiles, cost per request and drift.


### 7.01 Golden Datasets (Foundation)

**Summary:** A curated set of inputs with expected outputs or criteria that defines what good means for your system.

Start with 20 to 100 real, diverse cases including known failures and edge cases, labelled by someone who understands the domain. Version it, grow it from production failures, and run it on every prompt or model change.

**Related concepts:** Error Analysis; Regression Evals in CI; Synthetic Test Data

**Sources:**
- [Define success criteria and build evaluations (Claude docs)](https://platform.claude.com/docs/en/test-and-evaluate/develop-tests)
- [Your AI product needs evals (Hamel Husain)](https://hamel.dev/blog/posts/evals/)
- [Working with evals (OpenAI)](https://developers.openai.com/api/docs/guides/evals)
- [Golden dataset evaluation (Langfuse)](https://langfuse.com/resources/engineering/golden-dataset-evaluation)


### 7.02 Error Analysis (Foundation)

**Summary:** Reading real outputs, labelling failure modes and counting them to decide what to fix first.

Before choosing metrics, look at 50 to 100 traces, write notes on what went wrong, group notes into categories and count them. The most common failure categories become your first evals. It is the highest-leverage and most skipped step.

**Related concepts:** Golden Datasets; Tracing; Human Labeling

**Sources:**
- [A field guide to rapidly improving AI products (Hamel Husain)](https://hamel.dev/blog/posts/field-guide/)
- [LLM evals: frequently asked questions (Hamel Husain and Shreya Shankar)](https://hamel.dev/blog/posts/evals-faq/)
- [Who Validates the Validators? (arXiv)](https://arxiv.org/abs/2404.12272)
- [Why error analysis matters in AI evals (Hamel Husain)](https://hamel.dev/blog/posts/evals-faq/why-is-error-analysis-so-important-in-llm-evals-and-how-is-it-performed.html)


### 7.03 Failure Handling (Core)

**Summary:** Designing evals and product behaviour around the ways an LLM feature can fail, not just the happy path.

Catalogue failure modes (refusals, hallucinations, wrong tool, timeouts, policy violations), decide the desired behaviour for each, and test that the system degrades gracefully: clear messages, fallbacks, escalation to humans.

**Related concepts:** Error Handling; Fallback for Bad Model Output; Error Analysis

**Sources:**
- [Strengthen guardrails (Claude docs)](https://platform.claude.com/docs/en/test-and-evaluate/strengthen-guardrails/reduce-hallucinations)
- [People + AI Guidebook: Errors and graceful failure (Google PAIR)](https://pair.withgoogle.com/chapter/errors-failing/)
- [Guidelines for Human-AI Interaction (Microsoft)](https://www.microsoft.com/en-us/research/project/guidelines-for-human-ai-interaction/)
- [Design for graceful degradation (Google Cloud Architecture Center)](https://docs.cloud.google.com/architecture/framework/reliability/graceful-degradation)


### 7.04 LLM as a Judge (Core)

**Summary:** Using a model with a careful rubric to grade outputs that are too open-ended for exact matching.

Judges scale evaluation of tone, helpfulness, faithfulness and policy compliance. They have biases (position, verbosity, self-preference), so prefer binary or pairwise judgements, give clear criteria and examples, and calibrate against human labels before trusting them.

**Related concepts:** Judge Calibration; Rubric Scoring; Pairwise Comparison

**Sources:**
- [Judging LLM-as-a-Judge with MT-Bench (arXiv)](https://arxiv.org/abs/2306.05685)
- [Using LLM-as-a-judge (Hamel Husain)](https://hamel.dev/blog/posts/llm-judge/)
- [Define success criteria and build evaluations: grading methods (Claude docs)](https://platform.claude.com/docs/en/test-and-evaluate/develop-tests)
- [A survey on LLM-as-a-Judge (arXiv)](https://arxiv.org/abs/2411.15594)


### 7.05 Synthetic Test Data (Core)

**Summary:** Generating realistic test inputs with an LLM to cover cases you do not yet have from real users.

Define dimensions (persona, intent, difficulty, language) and have a model generate combinations, then review samples by hand. Synthetic data bootstraps evals before launch and stresses rare scenarios, but should be replaced by real traffic as it arrives.

**Related concepts:** Golden Datasets; Distillation

**Sources:**
- [Synthetic data generation (Ragas)](https://docs.ragas.io/en/stable/getstarted/rag_testset_generation/)
- [LLM evals FAQ: synthetic data (Hamel Husain)](https://hamel.dev/blog/posts/evals-faq/)
- [Synthetic dataset generation for LLM evaluation (Langfuse)](https://langfuse.com/guides/cookbook/example_synthetic_datasets)
- [Can we evaluate RAGs with synthetic data? (arXiv)](https://arxiv.org/html/2508.11758v1)


### 7.06 Regression Evals in CI (Core)

**Summary:** Running your eval suite automatically on every change so quality regressions are caught before merge.

Treat prompts and model configs like code: a pull request triggers evals on the golden set and posts scores, and the build fails if key metrics drop. Keep a fast subset for every PR and the full suite nightly to manage cost.

**Related concepts:** Eval Gates in CI; Golden Datasets; GitHub Actions

**Sources:**
- [CI/CD integration (promptfoo)](https://www.promptfoo.dev/docs/integrations/ci-cd/)
- [Unit testing in CI (DeepEval)](https://deepeval.com/docs/evaluation-unit-testing-in-ci-cd)
- [Experiments via SDK (Langfuse)](https://langfuse.com/docs/evaluation/experiments/experiments-via-sdk)


### 7.07 Multi-turn Evals (Core)

**Summary:** Evaluating whole conversations, where quality depends on how the system handles follow-ups and context.

Many failures only appear on turn three: forgetting constraints, contradicting itself, losing track of references. Script or simulate users with an LLM, then grade the conversation on goal completion, consistency and context retention.

**Related concepts:** Multi-session Evals; Trajectory Evals; Short-term Memory

**Sources:**
- [MT-Bench: multi-turn benchmark (arXiv)](https://arxiv.org/abs/2306.05685)
- [LLMs Get Lost In Multi-Turn Conversation (arXiv)](https://arxiv.org/abs/2505.06120)
- [Multi-turn evaluation (DeepEval)](https://deepeval.com/guides/guides-multi-turn-evaluation)
- [Evaluating multi-turn conversations (Langfuse)](https://langfuse.com/guides/cookbook/example_evaluating_multi_turn_conversations)


### 7.08 Multi-session Evals (Advanced)

**Summary:** Testing whether a system remembers and correctly uses information across separate conversations.

For memory-enabled assistants, plant facts in early sessions and ask about them later, including updates, temporal questions and things that should have been forgotten. Benchmarks like LongMemEval and LoCoMo formalise this.

**Related concepts:** Long-term Memory; Time-aware Memory; Multi-turn Evals

**Sources:**
- [LongMemEval: Benchmarking chat assistants on long-term memory (arXiv)](https://arxiv.org/abs/2410.10813)
- [Evaluating very long-term conversational memory, LoCoMo (arXiv)](https://arxiv.org/abs/2402.17753)
- [Mem0: evaluation on LoCoMo (arXiv)](https://arxiv.org/abs/2504.19413)
- [A cognitive-driven benchmark for multi-session dialogue memory (arXiv)](https://arxiv.org/html/2601.03543v1)


### 7.09 Faithfulness (Core)

**Summary:** Whether every claim in an answer is supported by the provided context.

Faithfulness (groundedness) is the core RAG quality metric: decompose the answer into claims and check each against retrieved passages. An answer can be correct yet unfaithful (from model memory) or faithful yet wrong (bad sources), so track it alongside correctness.

**Related concepts:** Hallucination Detection; Citations; Context Precision

**Sources:**
- [Faithfulness (Ragas)](https://docs.ragas.io/en/stable/concepts/metrics/available_metrics/faithfulness/)
- [RAGAS: Automated Evaluation of RAG (arXiv)](https://arxiv.org/abs/2309.15217)
- [Faithfulness metric (DeepEval)](https://deepeval.com/docs/metrics-faithfulness)


### 7.10 Hallucination Detection (Core)

**Summary:** Automatically flagging outputs that contain unsupported or fabricated content.

Approaches include claim-level checking against sources with an NLI model or LLM judge, self-consistency (sample several answers and check agreement), and verifying citations and entities against databases. Use it as a monitor in production as well as in offline evals.

**Related concepts:** Hallucinations; Faithfulness; Output Validation

**Sources:**
- [SelfCheckGPT (arXiv)](https://arxiv.org/abs/2303.08896)
- [Hallucination metric (DeepEval)](https://deepeval.com/docs/metrics-hallucination)
- [Reduce hallucinations (Claude docs)](https://platform.claude.com/docs/en/test-and-evaluate/strengthen-guardrails/reduce-hallucinations)
- [Detecting hallucinations with LLM-as-a-judge (Datadog)](https://www.datadoghq.com/blog/ai/llm-hallucination-detection/)


### 7.11 A/B Testing Prompts (Core)

**Summary:** Comparing prompt variants on live traffic with random assignment and measured outcomes.

Offline evals tell you a variant is not worse; A/B tests tell you whether users actually do better. Assign users consistently, choose a primary metric (task success, thumbs up, retention), and run long enough for significance.

**Related concepts:** A/B Testing Models; Prompt Versioning; Feature Flags; Multi-armed Bandits

**Sources:**
- [Trustworthy Online Controlled Experiments (Kohavi et al.)](https://experimentguide.com/)
- [A/B testing prompts (Langfuse)](https://langfuse.com/docs/prompt-management/features/a-b-testing)
- [Experiments overview (Statsig docs)](https://docs.statsig.com/experiments/overview)
- [A/B testing for LLM prompts (Braintrust)](https://www.braintrust.dev/articles/ab-testing-llm-prompts)


### 7.12 A/B Testing Models (Core)

**Summary:** Running two models side by side on live traffic to compare quality, cost and latency.

Before switching models, route a slice of traffic to the candidate behind a flag and compare task metrics, user feedback, cost per request and p95 latency. Watch for prompt sensitivity: prompts tuned for one model may need adjusting for another.

**Related concepts:** A/B Testing Prompts; Canary Releases; Model Selection

**Sources:**
- [Trustworthy Online Controlled Experiments (Kohavi et al.)](https://experimentguide.com/)
- [Canary and A/B deployments (LiteLLM routing)](https://docs.litellm.ai/docs/routing)
- [A/B testing prompts and models (Langfuse)](https://langfuse.com/docs/prompt-management/features/a-b-testing)
- [A/B testing LLM models in production (Traceloop)](https://www.traceloop.com/blog/the-definitive-guide-to-a-b-testing-llm-models-in-production)


### 7.13 Tracing (Foundation)

**Summary:** Recording each step of a request (LLM calls, retrievals, tool calls) as nested spans with inputs, outputs and timing.

Traces are how you debug agents: you see exactly what context the model had, what it decided and how long each step took. They feed error analysis, cost tracking and eval datasets. Instrument from day one.

**Related concepts:** Langfuse; Opik; OpenTelemetry for LLMs; Error Analysis

**Sources:**
- [Tracing (Langfuse)](https://langfuse.com/docs/observability/overview)
- [Tracing (OpenAI Agents SDK)](https://openai.github.io/openai-agents-python/tracing/)
- [Traces (OpenTelemetry)](https://opentelemetry.io/docs/concepts/signals/traces/)


### 7.14 Langfuse (Core)

**Summary:** An open-source LLM engineering platform for tracing, prompt management, evaluations and datasets.

Langfuse captures traces through SDKs and OpenTelemetry, manages versioned prompts, runs LLM-as-judge and human annotation, and tracks cost and latency. It can be self-hosted, which matters for sensitive data.

**Related concepts:** Tracing; Opik; Prompt Versioning

**Sources:**
- [Langfuse documentation](https://langfuse.com/docs)
- [Self-hosting Langfuse](https://langfuse.com/self-hosting)
- [langfuse/langfuse on GitHub](https://github.com/langfuse/langfuse)


### 7.15 Opik (Core)

**Summary:** Comet's open-source platform for tracing, evaluating and monitoring LLM applications.

Opik logs traces, runs built-in metrics (hallucination, answer relevance, context precision), supports datasets and experiments, and integrates with pytest for evals in CI. Like Langfuse, it can be self-hosted.

**Related concepts:** Tracing; Langfuse; Hallucination Detection

**Sources:**
- [Opik documentation](https://www.comet.com/docs/opik/)
- [Opik evaluation overview](https://www.comet.com/docs/opik/evaluation/overview)
- [comet-ml/opik on GitHub](https://github.com/comet-ml/opik)
- [Opik open-source AI observability (Comet)](https://www.comet.com/site/products/opik/)


### 7.16 Cost per Request (Foundation)

**Summary:** The total model, retrieval and tool spend attributable to one user request or task.

Agent runs can make dozens of calls, so per-call prices mislead. Sum tokens and prices across the trace, tag by feature, tenant and model, and track cost per successful outcome. Unexpected cost spikes often reveal loops or cache misses.

**Related concepts:** Token Pricing; Cost Optimization; Tracing

**Sources:**
- [Model usage and cost tracking (Langfuse)](https://langfuse.com/docs/observability/features/token-and-cost-tracking)
- [Pricing (Claude docs)](https://platform.claude.com/docs/en/about-claude/pricing)
- [Spend tracking (LiteLLM)](https://docs.litellm.ai/docs/proxy/cost_tracking)
- [Track and alert on LLM cost (Pydantic Logfire)](https://pydantic.dev/docs/logfire/cookbook/track-llm-cost/)


### 7.17 P95 Latency (Foundation)

**Summary:** The latency below which 95% of requests complete, capturing the slow tail averages hide.

Averages look fine while one user in twenty waits 30 seconds. Track p50, p95 and p99 for total latency and time to first token, set SLOs on percentiles, and investigate tail causes: long prompts, retries, cold starts and queueing.

**Related concepts:** Time to First Token; Throughput vs Latency; Alerts and Dashboards

**Sources:**
- [Service Level Objectives (Google SRE book)](https://sre.google/sre-book/service-level-objectives/)
- [The Tail at Scale (Dean and Barroso)](https://research.google/pubs/the-tail-at-scale/)
- [Histograms and summaries (Prometheus)](https://prometheus.io/docs/practices/histograms/)
- [What is tail latency? (ClickHouse)](https://clickhouse.com/resources/engineering/tail-latency)


### 7.18 Judge Calibration (Advanced)

**Summary:** Measuring and improving agreement between an LLM judge and human expert labels.

Have experts label a sample, run the judge on the same items, and compute agreement (true positive and true negative rates, Cohen's kappa). Iterate on the judge prompt and examples until agreement is high, then re-check periodically.

**Related concepts:** LLM as a Judge; Human Labeling; Rubric Scoring

**Sources:**
- [Who Validates the Validators? (arXiv)](https://arxiv.org/abs/2404.12272)
- [Using LLM-as-a-judge (Hamel Husain)](https://hamel.dev/blog/posts/llm-judge/)
- [Cohen's kappa (scikit-learn)](https://scikit-learn.org/stable/modules/generated/sklearn.metrics.cohen_kappa_score.html)
- [LLM judge calibration: measure, correct and report (MLflow)](https://mlflow.org/articles/llm-judge-calibration/)


### 7.19 Repeat Runs for Flaky Results (Core)

**Summary:** Running each eval case several times because model outputs vary between runs.

Even at temperature 0, outputs can vary. A single pass hides flakiness; repeated runs reveal pass rates per case and variance per metric. Report means with confidence intervals and use pass@k or pass^k depending on whether one success or consistent success matters.

**Related concepts:** Temperature and Top-p; Regression Evals in CI

**Sources:**
- [Adding error bars to evals (Anthropic, arXiv)](https://arxiv.org/abs/2411.00640)
- [Evaluating LLMs trained on code: pass@k (arXiv)](https://arxiv.org/abs/2107.03374)
- [Increase output consistency (Claude docs)](https://platform.claude.com/docs/en/test-and-evaluate/strengthen-guardrails/increase-consistency)


### 7.20 Pairwise Comparison (Core)

**Summary:** Asking a judge which of two outputs is better, rather than scoring each in isolation.

Relative judgements are easier and more consistent than absolute scores, for humans and LLM judges alike. Randomise order to counter position bias, aggregate into win rates or Elo, and use it to compare prompt or model versions.

**Related concepts:** LLM as a Judge; A/B Testing Models

**Sources:**
- [Judging LLM-as-a-Judge: pairwise comparison (arXiv)](https://arxiv.org/abs/2306.05685)
- [Chatbot Arena (arXiv)](https://arxiv.org/abs/2403.04132)
- [Pairwise evaluation (LangSmith)](https://docs.langchain.com/langsmith/evaluate-pairwise)
- [Pairwise comparisons amplify biased preferences of LLM evaluators (ACL Anthology)](https://aclanthology.org/2025.blackboxnlp-1.5.pdf)


### 7.21 Rubric Scoring (Core)

**Summary:** Grading outputs against explicit, itemised criteria rather than a single overall impression.

A rubric lists observable criteria (mentions the refund policy, cites a source, under 150 words). Each item is checked separately, which makes scores explainable and judges more reliable. Prefer pass or fail per criterion over 1 to 10 scales.

**Related concepts:** LLM as a Judge; Judge Calibration

**Sources:**
- [Define success criteria and build evaluations (Claude docs)](https://platform.claude.com/docs/en/test-and-evaluate/develop-tests)
- [Rubrics-based evaluation (Ragas)](https://docs.ragas.io/en/stable/concepts/metrics/available_metrics/general_purpose/)
- [HealthBench: rubric-based evaluation (OpenAI)](https://openai.com/index/healthbench/)
- [Rubric-based evaluation (Ragas)](https://docs.ragas.io/en/stable/concepts/metrics/available_metrics/rubrics_based/)


### 7.22 Answer Relevance (Core)

**Summary:** Whether the response actually addresses the question that was asked.

An answer can be faithful to its sources yet miss the point. Answer relevance metrics generate likely questions from the answer, or ask a judge, to measure alignment with the user's intent, penalising incomplete or padded responses.

**Related concepts:** Faithfulness; Context Precision

**Sources:**
- [Answer Relevance (Ragas)](https://docs.ragas.io/en/stable/concepts/metrics/available_metrics/answer_relevance/)
- [Answer relevancy (DeepEval)](https://deepeval.com/docs/metrics-answer-relevancy)
- [RAG triad (TruLens)](https://www.trulens.org/getting_started/core_concepts/rag_triad/)
- [Answer relevance (Opik docs)](https://www.comet.com/docs/opik/evaluation/metrics/answer_relevance)


### 7.23 Context Precision (Core)

**Summary:** How much of the retrieved context is actually relevant, and whether relevant chunks are ranked first.

High recall with low precision floods the model with noise and wastes tokens. Context precision checks each retrieved chunk for relevance to the question and rewards relevant ones appearing early, guiding chunking, filtering and reranking choices.

**Related concepts:** Recall@k; Reranking; Answer Relevance

**Sources:**
- [Context Precision (Ragas)](https://docs.ragas.io/en/stable/concepts/metrics/available_metrics/context_precision/)
- [Contextual precision (DeepEval)](https://deepeval.com/docs/metrics-contextual-precision)
- [RAGAS paper (arXiv)](https://arxiv.org/abs/2309.15217)


### 7.24 Tool Call Accuracy (Core)

**Summary:** Whether an agent calls the right tools, with the right arguments, in a sensible order.

Compare actual tool calls with expected ones per test case: tool name, argument values and ordering where it matters. Benchmarks like BFCL and tau-bench measure this at scale; your own cases should reflect your tools and data.

**Related concepts:** Trajectory Evals; Tool Calling; Tool Design

**Sources:**
- [Berkeley Function Calling Leaderboard (BFCL)](https://gorilla.cs.berkeley.edu/leaderboard.html)
- [tau-bench (arXiv)](https://arxiv.org/abs/2406.12045)
- [Tool call accuracy (Ragas)](https://docs.ragas.io/en/stable/concepts/metrics/available_metrics/agents/)
- [LLM agent evaluation metrics (Confident AI)](https://www.confident-ai.com/blog/llm-agent-evaluation-complete-guide)


### 7.25 Trajectory Evals (Advanced)

**Summary:** Grading the full sequence of steps an agent took, not just its final answer.

Two agents can reach the same answer, one efficiently and one by luck after twenty redundant calls. Trajectory evals check step count, tool choices, recovery from errors and adherence to policy, using reference trajectories or a judge.

**Related concepts:** Tool Call Accuracy; Harness Engineering; Multi-turn Evals

**Sources:**
- [Evaluating agent trajectories (LangSmith)](https://docs.langchain.com/langsmith/trajectory-evals)
- [agentevals: trajectory evaluators (LangChain)](https://github.com/langchain-ai/agentevals)
- [Demystifying evals for AI agents (Anthropic)](https://www.anthropic.com/research/demystifying-evals-for-ai-agents)
- [AI agent evaluation: trajectory and tool calls (Langfuse)](https://langfuse.com/resources/engineering/ai-agent-evaluation)


### 7.26 Human Labeling (Core)

**Summary:** Domain experts reviewing and labelling outputs to produce ground truth for evals and judges.

Human labels are slow and costly, so spend them where they count: error analysis, golden datasets and judge calibration. Give labellers clear guidelines, a simple interface (annotation queues) and measure inter-annotator agreement.

**Related concepts:** Judge Calibration; Error Analysis; Golden Datasets

**Sources:**
- [Annotation queues (Langfuse)](https://langfuse.com/docs/evaluation/evaluation-methods/annotation-queues)
- [Annotation queues (LangSmith)](https://docs.langchain.com/langsmith/annotation-queues)
- [Argilla documentation](https://docs.argilla.io/latest/)
- [Annotation queues (Datadog docs)](https://docs.datadoghq.com/llm_observability/investigate/annotation_queues/)


### 7.27 Prompt Drift Checks (Advanced)

**Summary:** Detecting when the same prompt starts behaving differently because the model, data or inputs changed.

Providers update models, retrieval corpora change and user behaviour shifts. Re-run fixed eval sets on a schedule, pin model versions where possible, and monitor production metrics so drift is caught by you rather than your users.

**Related concepts:** Model Drift; Regression Evals in CI; Prompt Versioning

**Sources:**
- [How Is ChatGPT's Behavior Changing over Time? (arXiv)](https://arxiv.org/abs/2307.09009)
- [Model deprecations and versions (Claude docs)](https://platform.claude.com/docs/en/about-claude/model-deprecations)
- [Prompt drift in agentic systems (Comet)](https://www.comet.com/site/blog/prompt-drift/)
- [Detecting drift in production applications (AWS)](https://docs.aws.amazon.com/prescriptive-guidance/latest/gen-ai-lifecycle-operational-excellence/prod-monitoring-drift.html)


### 7.28 OpenTelemetry for LLMs (Advanced)

**Summary:** Using the OpenTelemetry standard and its generative-AI semantic conventions to instrument LLM calls.

OTel's GenAI conventions define standard attributes for model name, token usage and operations, so traces from any SDK flow into any compatible backend (Langfuse, Grafana, Datadog). Instrument once, switch vendors freely.

**Related concepts:** Tracing; Logging and Monitoring; Langfuse

**Sources:**
- [Semantic conventions for generative AI (OpenTelemetry)](https://opentelemetry.io/docs/specs/semconv/gen-ai/)
- [OpenTelemetry Python](https://opentelemetry.io/docs/languages/python/)
- [traceloop/openllmetry on GitHub](https://github.com/traceloop/openllmetry)
- [GenAI semantic conventions (OpenTelemetry on GitHub)](https://github.com/open-telemetry/semantic-conventions-genai)


### 7.29 User Feedback Loops (Core)

**Summary:** Collecting explicit and implicit signals from users and routing them back into evals and improvements.

Thumbs up or down, edits to drafts, retries, copy events and abandonment are all signals. Attach them to traces, review negative ones in error analysis, and promote representative cases into the golden dataset.

**Related concepts:** Golden Datasets; Error Analysis; A/B Testing Prompts

**Sources:**
- [User feedback (Langfuse)](https://langfuse.com/docs/observability/features/user-feedback)
- [People + AI Guidebook: Feedback and control (Google PAIR)](https://pair.withgoogle.com/chapter/feedback-controls/)
- [Collecting feedback (LangSmith)](https://docs.langchain.com/langsmith/attach-user-feedback)
- [Using annotations to collect human feedback (Arize)](https://arize.com/blog/how-to-use-annotations-to-collect-human-feedback-on-your-llm-application/)


### 7.30 Interleaving (Advanced)

**Summary:** Comparing two rankers by merging their results into one list and seeing which side users click.

Interleaving needs far less traffic than A/B tests to detect ranking differences because each user sees both systems at once. Team-draft interleaving is the common method. It suits search and retrieval changes in user-facing products.

**Related concepts:** A/B Testing Models; Reranking; Multi-armed Bandits

**Sources:**
- [Large-scale validation and analysis of interleaved search evaluation (Chapelle et al.)](https://www.cs.cornell.edu/people/tj/publications/chapelle_etal_12a.pdf)
- [Innovating faster on personalization algorithms with interleaving (Netflix)](https://netflixtechblog.com/interleaving-in-online-experiments-at-netflix-a04ee392ec55)
- [Interleaving (Wikipedia: Online evaluation)](https://en.wikipedia.org/wiki/Interleaving_(data))
- [Interleaving and counterfactual evaluation (arXiv)](https://arxiv.org/html/2508.00751v1)


### 7.31 Multi-armed Bandits (Advanced)

**Summary:** Adaptive experiments that shift traffic toward better-performing variants while still exploring.

Unlike fixed A/B splits, bandits (epsilon-greedy, UCB, Thompson sampling) reduce the cost of showing a worse variant. They suit many-variant prompt or model selection where you care about cumulative outcomes more than a clean statistical readout.

**Related concepts:** A/B Testing Prompts; Interleaving; Model Routing

**Sources:**
- [Bandit Algorithms (Lattimore and Szepesvari, free book)](https://tor-lattimore.com/downloads/book/book.pdf)
- [Multi-armed bandit (Wikipedia)](https://en.wikipedia.org/wiki/Multi-armed_bandit)
- [A Tutorial on Thompson Sampling (arXiv)](https://arxiv.org/abs/1707.02038)
- [Introduction to multi-armed bandits (TensorFlow Agents)](https://www.tensorflow.org/agents/tutorials/intro_bandit)


### 7.32 Data Drift (Core)

**Summary:** Changes over time in the distribution of inputs your system receives.

New products, seasons, languages or user groups change what people ask. Monitor input statistics such as topics, length, language and embedding distributions against a reference window, and refresh evals and retrieval content when they shift.

**Related concepts:** Model Drift; Prompt Drift Checks; Alerts and Dashboards

**Sources:**
- [What is data drift in ML? (Evidently)](https://www.evidentlyai.com/ml-in-production/data-drift)
- [Monitor data drift (Azure Machine Learning)](https://learn.microsoft.com/en-us/previous-versions/azure/machine-learning/how-to-monitor-datasets?view=azureml-api-1&tabs=python)
- [A survey on concept drift adaptation (ACM)](https://dl.acm.org/doi/10.1145/2523813)


### 7.33 Model Drift (Core)

**Summary:** A decline in model quality over time because the world, the data or the model itself changed.

For classic ML, drift means the learned relationship no longer holds; for LLM APIs it also includes silent provider updates. Track quality metrics and user feedback over time, and keep a routine to re-evaluate and re-tune.

**Related concepts:** Data Drift; Prompt Drift Checks; Model Versioning

**Sources:**
- [What is concept drift in ML? (Evidently)](https://www.evidentlyai.com/ml-in-production/concept-drift)
- [Model monitoring (Vertex AI)](https://docs.cloud.google.com/gemini-enterprise-agent-platform/machine-learning/model-monitoring/overview)
- [How Is ChatGPT's Behavior Changing over Time? (arXiv)](https://arxiv.org/abs/2307.09009)
- [Concept drift (Wikipedia)](https://en.wikipedia.org/wiki/Concept_drift)


### 7.34 Perplexity and Language-Model Metrics (Core)

**Summary:** Measuring how well a model predicts text with cross-entropy and perplexity, the intrinsic metrics behind pretraining and fine-tuning.

Cross-entropy is the average number of bits the model needs per token; perplexity is its exponential, roughly how many choices the model is torn between. Lower is better, but only between models with the same tokenizer on the same text. They are useful for tracking a fine-tune or spotting data a model has memorised, and say little about whether answers are helpful, so pair them with task evals.

**Related concepts:** Tokenization; Supervised Fine-tuning (SFT); Reference-based and Functional Metrics

**Sources:**
- [Perplexity of fixed-length models (Hugging Face)](https://huggingface.co/docs/transformers/perplexity)
- [Evaluation metrics for language modeling (The Gradient)](https://thegradient.pub/understanding-evaluation-metrics-for-language-models/)
- [Evaluate (Hugging Face)](https://huggingface.co/docs/evaluate/index)


### 7.35 Reference-based and Functional Metrics (Core)

**Summary:** Scoring outputs against a known answer (exact match, ROUGE, embedding similarity) or by running them (unit tests, pass@k).

When a task has a right answer, deterministic checks are cheaper and steadier than an LLM judge: exact or fuzzy match for extraction, ROUGE or embedding similarity against a reference for summaries, and functional correctness for code, where the generated function must pass tests. pass@k estimates the chance that at least one of k samples passes. Overlap metrics reward wording, not meaning, so check them against human labels before trusting them.

**Related concepts:** Golden Datasets; LLM as a Judge; Repeat Runs for Flaky Results; Perplexity and Language-Model Metrics

**Sources:**
- [Evaluate (Hugging Face)](https://huggingface.co/docs/evaluate/index)
- [Evaluating large language models trained on code: HumanEval and pass@k (arXiv)](https://arxiv.org/abs/2107.03374)
- [ROUGE: a package for automatic evaluation of summaries (ACL Anthology)](https://aclanthology.org/W04-1013/)


### 7.36 Public Benchmarks and Leaderboards (Foundation)

**Summary:** Shared test suites and rankings that compare models on knowledge, reasoning, coding and human preference.

Benchmarks such as those in HELM, and preference arenas built on pairwise human votes, are a fast way to shortlist models. They are not your use case: scores saturate, test data leaks into training, and small differences are noise. Read what a benchmark actually measures, prefer recent and contamination-resistant ones, and treat a leaderboard as the start of model selection, with your own evals as the decision.

**Related concepts:** Model Selection; Pairwise Comparison; Golden Datasets

**Sources:**
- [HELM: holistic evaluation of language models (Stanford CRFM)](https://crfm.stanford.edu/helm/)
- [Open LLM Leaderboard (Hugging Face)](https://huggingface.co/spaces/open-llm-leaderboard/open_llm_leaderboard?__theme=system)
- [Chatbot Arena: an open platform for evaluating LLMs by human preference (arXiv)](https://arxiv.org/abs/2403.04132)


## Chapter 8: Security: Treat every input as hostile.

Language models blur the line between instructions and data, so classic security has to be applied with new care. This chapter follows the OWASP Top 10 for LLMs through prompt injection, data leakage, excessive agency, memory and data poisoning, and the controls that contain them.


### 8.01 Prompt Injection (Foundation)

**Summary:** Input crafted to override a model's instructions and make it do something its builder did not intend.

Because instructions and data share one text channel, a user can write "ignore previous instructions". There is no complete fix; defence in depth combines privilege separation, input and output checks, limited tool permissions and human approval for risky actions.

**Related concepts:** Indirect Prompt Injection; Input Guardrails; Least-privilege Tools

**Sources:**
- [LLM01: Prompt Injection (OWASP GenAI)](https://genai.owasp.org/llmrisk/llm01-prompt-injection/)
- [Prompt injection explained (Simon Willison)](https://simonwillison.net/series/prompt-injection/)
- [Mitigate jailbreaks and prompt injections (Claude docs)](https://platform.claude.com/docs/en/test-and-evaluate/strengthen-guardrails/mitigate-jailbreaks)
- [LLM Prompt Injection Prevention Cheat Sheet (OWASP)](https://cheatsheetseries.owasp.org/cheatsheets/LLM_Prompt_Injection_Prevention_Cheat_Sheet.html)


### 8.02 Indirect Prompt Injection (Core)

**Summary:** Malicious instructions hidden in content the model reads, such as web pages, emails, documents or tool output.

The attacker never talks to the model; they plant text where an agent will retrieve it. Once tools can send email or move data, this becomes exfiltration. Treat all retrieved content as untrusted data and never let it grant permissions.

**Related concepts:** Prompt Injection; Web Search Tool; Tool Sandboxing; Memory Poisoning

**Sources:**
- [Not what you've signed up for: indirect prompt injection (arXiv)](https://arxiv.org/abs/2302.12173)
- [The lethal trifecta for AI agents (Simon Willison)](https://simonwillison.net/2025/Jun/16/the-lethal-trifecta/)
- [Design Patterns for Securing LLM Agents against Prompt Injections (arXiv)](https://arxiv.org/abs/2506.08837)
- [Defending against indirect prompt injection (NDSS Symposium)](https://www.ndss-symposium.org/ndss-paper/attention-is-all-you-need-to-defend-against-indirect-prompt-injection-attacks-in-llms/)


### 8.03 Jailbreaks (Core)

**Summary:** Prompts designed to get a model to bypass its safety training and produce disallowed content.

Role-play framings, encodings, many-shot examples and multi-turn escalation are common techniques. Mitigate with up-to-date models, harmlessness screens on inputs and outputs, monitoring, and continuous red teaming of your own deployment.

**Related concepts:** Red Teaming; Input Guardrails; Content Moderation

**Sources:**
- [Mitigate jailbreaks (Claude docs)](https://platform.claude.com/docs/en/test-and-evaluate/strengthen-guardrails/mitigate-jailbreaks)
- [Many-shot jailbreaking (Anthropic)](https://www.anthropic.com/research/many-shot-jailbreaking)
- [Universal and Transferable Adversarial Attacks (arXiv)](https://arxiv.org/abs/2307.15043)
- [Jailbreaking and mitigation of vulnerabilities in LLMs (arXiv)](https://arxiv.org/abs/2410.15236)


### 8.04 Input Guardrails (Core)

**Summary:** Checks on user input before it reaches the main model: topic scope, injection attempts, PII, abuse.

A fast classifier or small model screens each message and blocks, rewrites or flags it. Guardrails can run in parallel with the main call to avoid adding latency. They reduce risk but are bypassable, so they complement rather than replace other controls.

**Related concepts:** Output Validation; Prompt Injection; PII Redaction

**Sources:**
- [NVIDIA NeMo Guardrails overview](https://docs.nvidia.com/nemo/guardrails/about-nemo-guardrails-library/overview)
- [Guardrails (OpenAI Agents SDK)](https://openai.github.io/openai-agents-python/guardrails/)
- [Llama Guard (Meta, arXiv)](https://arxiv.org/abs/2312.06674)
- [Guardrail types (NVIDIA NeMo Guardrails)](https://docs.nvidia.com/nemo/guardrails/about-nemo-guardrails-library/rail-types)


### 8.05 Output Validation (Core)

**Summary:** Checking model output before it reaches users or downstream systems.

Validate structure (schema), safety (moderation), correctness (business rules) and encoding (escape HTML, parameterise SQL). Treat model output as untrusted input to the next system: improper output handling is its own OWASP risk.

**Related concepts:** Fallback for Bad Model Output; Content Moderation; Structured Outputs

**Sources:**
- [LLM05: Improper Output Handling (OWASP GenAI)](https://genai.owasp.org/llmrisk/llm052025-improper-output-handling/)
- [Structured outputs (OpenAI)](https://developers.openai.com/api/docs/guides/structured-outputs?api-mode=responses)
- [Improper output handling is the new XSS (Auth0)](https://auth0.com/blog/owasp-llm05-improper-output-handling/)
- [Lab: exploiting insecure output handling in LLMs (PortSwigger Web Security Academy)](https://portswigger.net/web-security/llm-attacks/lab-exploiting-insecure-output-handling-in-llms)


### 8.06 Content Moderation (Foundation)

**Summary:** Classifying text or images for harmful categories such as hate, harassment, self-harm or sexual content.

Moderation endpoints and open classifiers screen inputs and outputs against a policy. Decide per category whether to block, warn or route to a human, and log decisions for review. Calibrate thresholds for your audience and languages.

**Related concepts:** Input Guardrails; Output Validation

**Sources:**
- [Moderation (OpenAI)](https://developers.openai.com/api/docs/guides/moderation?api-mode=responses)
- [Content moderation guide (Claude docs)](https://platform.claude.com/docs/en/about-claude/use-case-guides/content-moderation)
- [Llama Guard (Meta, arXiv)](https://arxiv.org/abs/2312.06674)
- [Moderate text (Google Cloud Natural Language API)](https://docs.cloud.google.com/natural-language/docs/moderating-text)


### 8.07 PII Redaction (Core)

**Summary:** Detecting and masking personal data before it is logged, stored, sent to a model or shown to others.

Names, emails, phone numbers and ID numbers often appear in prompts and documents. Tools like Microsoft Presidio combine pattern recognisers and NER to find and replace them; reversible pseudonymisation keeps answers useful while protecting data.

**Related concepts:** Data Privacy; Data Leakage; Logging

**Sources:**
- [Microsoft Presidio documentation](https://presidio.dataprivacystack.org/)
- [microsoft/presidio on GitHub](https://github.com/data-privacy-stack/presidio)
- [Sensitive data scrubbing (Sentry)](https://docs.sentry.io/security-legal-pii/scrubbing/)
- [PII detection using Microsoft Presidio (Microsoft Learn)](https://learn.microsoft.com/en-gb/answers/questions/1691104/pii-detection-using-microsoft-presidio)


### 8.08 Data Leakage (Core)

**Summary:** Sensitive data escaping through model outputs, logs, prompts, caches or tool calls to someone who should not see it.

Leaks happen via over-broad retrieval, system prompts containing secrets, shared semantic caches, verbose error messages and agents exfiltrating data through tools. Minimise what the model can see and where it can send data.

**Related concepts:** Access Control in RAG; PII Redaction; Indirect Prompt Injection

**Sources:**
- [LLM02: Sensitive Information Disclosure (OWASP GenAI)](https://genai.owasp.org/llmrisk/llm022025-sensitive-information-disclosure/)
- [LLM07: System Prompt Leakage (OWASP GenAI)](https://genai.owasp.org/llmrisk/llm072025-system-prompt-leakage/)
- [The lethal trifecta for AI agents (Simon Willison)](https://simonwillison.net/2025/Jun/16/the-lethal-trifecta/)
- [What is sensitive information disclosure in LLMs? (Snyk Learn)](https://learn.snyk.io/lesson/sensitive-information-disclosure-llm/)


### 8.09 Data Privacy (Core)

**Summary:** Handling personal data lawfully and minimally, with clear retention, consent and user rights.

Know what personal data flows to which provider, under which terms (training use, retention, region). Apply data minimisation, retention limits and deletion on request; regulations like GDPR set the baseline in many markets.

**Related concepts:** PII Redaction; Data Leakage; Long-term Memory

**Sources:**
- [Privacy and data use (Anthropic Privacy Center)](https://privacy.claude.com/en/)
- [Data controls in the OpenAI platform](https://developers.openai.com/api/docs/guides/your-data)
- [GDPR: principles of processing (Art. 5)](https://gdpr-info.eu/art-5-gdpr/)
- [On protecting the data privacy of LLMs (ScienceDirect)](https://www.sciencedirect.com/science/article/pii/S2667295225000042)


### 8.10 Least-privilege Tools (Core)

**Summary:** Giving each agent and tool only the permissions strictly needed for its task.

Read-only database roles, scoped API tokens, allow-listed domains and per-tool permissions limit the damage from injection or model error. Excessive agency (too many tools, too much permission, too much autonomy) is a top LLM risk.

**Related concepts:** Authorization for Agents; Tool Sandboxing; Human Approval for Actions

**Sources:**
- [LLM06: Excessive Agency (OWASP GenAI)](https://genai.owasp.org/llmrisk/llm062025-excessive-agency/)
- [Principle of least privilege (NIST glossary)](https://csrc.nist.gov/glossary/term/least_privilege)
- [Claude Code: permissions and security](https://code.claude.com/docs/en/security)
- [Mitigate excessive agency in AI agents (Auth0)](https://auth0.com/blog/mitigate-excessive-agency-ai-agents/)


### 8.11 Authorization for Agents (Advanced)

**Summary:** Deciding what an agent may do on whose behalf, and enforcing it outside the model.

Authorisation must live in code and identity systems, never in the prompt. Agents should act with the user's delegated, scoped permissions (OAuth), check access on every tool call, and record who authorised what.

**Related concepts:** Least-privilege Tools; OAuth 2.0; Access Control in RAG

**Sources:**
- [MCP Authorization specification](https://modelcontextprotocol.io/specification/2026-07-28/basic/authorization)
- [OWASP Agentic AI: Threats and Mitigations](https://genai.owasp.org/resource/agentic-ai-threats-and-mitigations/)
- [Authorization Cheat Sheet (OWASP)](https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html)
- [AI agent authentication and authorization (IETF draft)](https://www.ietf.org/archive/id/draft-klrc-aiagent-auth-00.html)


### 8.12 Human Approval for Actions (Core)

**Summary:** Requiring an explicit human yes before an agent performs irreversible or high-impact actions.

Sending messages, spending money, deleting data and changing permissions should pause for confirmation showing exactly what will happen. Approval must come from the user, never from content the agent read, and should not be generalised to later actions.

**Related concepts:** Human in the Loop; Least-privilege Tools; Audit Logging

**Sources:**
- [Human-in-the-loop (LangGraph)](https://docs.langchain.com/oss/python/langgraph/interrupts)
- [LLM06: Excessive Agency (OWASP GenAI)](https://genai.owasp.org/llmrisk/llm062025-excessive-agency/)
- [Building effective agents (Anthropic)](https://www.anthropic.com/research/building-effective-agents)


### 8.13 Access Control in RAG (Advanced)

**Summary:** Making sure retrieval only returns documents the current user is allowed to read.

Enforce permissions at query time: store ACLs or groups with each chunk and filter on them, or use row-level security in Postgres. Filtering after the LLM has seen the content is too late. Sync permission changes from source systems promptly.

**Related concepts:** Metadata Filtering; Multi-tenant Design; Authorization for Agents

**Sources:**
- [PostgreSQL: Row Security Policies](https://www.postgresql.org/docs/current/ddl-rowsecurity.html)
- [RAG with access control (Pinecone)](https://www.pinecone.io/learn/rag-access-control/)
- [LLM08: Vector and Embedding Weaknesses (OWASP GenAI)](https://genai.owasp.org/llmrisk/llm082025-vector-and-embedding-weaknesses/)
- [RAG access control: enforcing document permissions (WorkOS)](https://workos.com/blog/rag-access-control-document-permissions)


### 8.14 Secrets Management (Foundation)

**Summary:** Storing API keys and credentials securely, outside code, with access control and rotation.

Never commit keys; load them from environment or a secrets manager (Vault, AWS Secrets Manager, Doppler). Scope each key narrowly, keep them out of prompts and logs, and run secret scanning in CI.

**Related concepts:** API Key Rotation; Environment Configs; LLM Gateways (LiteLLM)

**Sources:**
- [Secrets Management Cheat Sheet (OWASP)](https://cheatsheetseries.owasp.org/cheatsheets/Secrets_Management_Cheat_Sheet.html)
- [HashiCorp Vault: What is Vault?](https://developer.hashicorp.com/vault/docs/about-vault/what-is-vault)
- [Secret scanning (GitHub Docs)](https://docs.github.com/en/code-security/concepts/secret-security/secret-scanning)
- [Key Management Cheat Sheet (OWASP)](https://cheatsheetseries.owasp.org/cheatsheets/Key_Management_Cheat_Sheet.html)


### 8.15 Audit Logging (Core)

**Summary:** Tamper-resistant records of who did what, when, including every action an agent took on someone's behalf.

Audit logs differ from debug logs: they are append-only, retained per policy and designed for investigations and compliance. For agents, record the user, the approved action, tool arguments and outcomes.

**Related concepts:** Logging; Human Approval for Actions; Authorization for Agents

**Sources:**
- [Logging Cheat Sheet (OWASP)](https://cheatsheetseries.owasp.org/cheatsheets/Logging_Cheat_Sheet.html)
- [NIST SP 800-92: Guide to Computer Security Log Management](https://csrc.nist.gov/pubs/sp/800/92/final)
- [Cloud Audit Logs overview (Google Cloud)](https://docs.cloud.google.com/logging/docs/audit)


### 8.16 OWASP Top 10 for LLMs (Foundation)

**Summary:** The community-maintained list of the most critical security risks in LLM applications.

The 2025 list covers prompt injection, sensitive information disclosure, supply chain, data and model poisoning, improper output handling, excessive agency, system prompt leakage, vector and embedding weaknesses, misinformation and unbounded consumption. Use it as a threat-modelling checklist.

**Related concepts:** Prompt Injection; Data Poisoning; Least-privilege Tools

**Sources:**
- [OWASP Top 10 for LLM Applications 2025](https://genai.owasp.org/llm-top-10/)
- [OWASP GenAI Security Project](https://genai.owasp.org/)
- [MITRE ATLAS](https://atlas.mitre.org/)
- [OWASP Top 10 for LLM Applications (project page)](https://owasp.org/projects/top-10-for-large-language-model-applications)


### 8.17 Fail-open vs Fail-closed (Core)

**Summary:** Deciding whether a failing safety or dependency check should let requests through or block them.

If the moderation service is down, fail-closed blocks traffic (safer, worse availability); fail-open lets it through (available, riskier). Choose per control based on harm: authorisation should fail closed, a non-critical enrichment can fail open.

**Related concepts:** Circuit Breakers; Input Guardrails; Timeouts

**Sources:**
- [Principles of security (OWASP Developer Guide)](https://devguide.owasp.org/en/02-foundations/03-security-principles/)
- [Fail-safe (Wikipedia)](https://en.wikipedia.org/wiki/Fail-safe)
- [Addressing Cascading Failures (Google SRE book)](https://sre.google/sre-book/addressing-cascading-failures/)
- [Understanding fail open and fail closed (AuthZed)](https://authzed.com/blog/fail-open)


### 8.18 Memory Poisoning (Advanced)

**Summary:** Planting false facts or hidden instructions into an agent's long-term memory so they influence future sessions.

Because memories are re-injected into later prompts, one successful injection can persist indefinitely and spread. Defences: validate before saving, never store instructions as facts, keep provenance, and let users review and delete memories.

**Related concepts:** Validate Memory Before Saving; Indirect Prompt Injection; Long-term Memory

**Sources:**
- [OWASP Agentic AI: Threats and Mitigations (memory poisoning)](https://genai.owasp.org/resource/agentic-ai-threats-and-mitigations/)
- [AgentPoison: red-teaming LLM agents via memory poisoning (arXiv)](https://arxiv.org/abs/2407.12784)
- [Spyware injection into ChatGPT's long-term memory (Embrace The Red)](https://embracethered.com/blog/posts/2024/chatgpt-macos-app-persistent-data-exfiltration/)
- [AI memory and context poisoning (Microsoft Learn)](https://learn.microsoft.com/en-us/security/zero-trust/catalog-ai-attack-techniques/ai-memory-context-poisoning)


### 8.19 Never Trust Client-sent History (Core)

**Summary:** Storing conversation history on the server instead of accepting the full transcript from the client each turn.

If the client sends prior messages, an attacker can forge assistant turns, fake tool results or remove refusals. Keep the canonical history server-side keyed by conversation ID, and accept only the new user message from the client.

**Related concepts:** Prompt Injection; State and Checkpoints; Short-term Memory

**Sources:**
- [Input Validation Cheat Sheet (OWASP)](https://cheatsheetseries.owasp.org/cheatsheets/Input_Validation_Cheat_Sheet.html)
- [LLM01: Prompt Injection (OWASP GenAI)](https://genai.owasp.org/llmrisk/llm01-prompt-injection/)
- [Conversation state (OpenAI)](https://developers.openai.com/api/docs/guides/conversation-state?api-mode=responses)
- [Don't trust the client? (Security Stack Exchange)](https://security.stackexchange.com/questions/105389/dont-trust-the-client)


### 8.20 API Key Rotation (Core)

**Summary:** Regularly replacing credentials, and immediately on suspected exposure, without downtime.

Support two valid keys at once so you can deploy the new one before revoking the old. Automate rotation via your secrets manager, alert on usage of retired keys, and keep a runbook for leaked keys.

**Related concepts:** Secrets Management; Environment Configs

**Sources:**
- [Secrets Management Cheat Sheet: rotation (OWASP)](https://cheatsheetseries.owasp.org/cheatsheets/Secrets_Management_Cheat_Sheet.html)
- [Rotate AWS Secrets Manager secrets](https://docs.aws.amazon.com/secretsmanager/latest/userguide/rotating-secrets.html)
- [API key best practices (Claude docs)](https://support.claude.com/en/articles/9767949-api-key-best-practices-keep-your-keys-safe-and-secure)
- [API key rotation best practices (GitGuardian)](https://blog.gitguardian.com/api-key-rotation-best-practices/)


### 8.21 Tool Sandboxing (Advanced)

**Summary:** Running agent-executed code and tools in isolated environments with restricted filesystem and network.

Code-execution tools should run in containers, gVisor, Firecracker microVMs or hosted sandboxes, with no secrets, limited CPU and memory, and egress allow-lists. Sandboxes contain the blast radius of injected or buggy actions.

**Related concepts:** Least-privilege Tools; Indirect Prompt Injection; Docker

**Sources:**
- [Claude Code sandboxing (Anthropic)](https://www.anthropic.com/research/claude-code-sandboxing)
- [Code execution tool (Claude docs)](https://platform.claude.com/docs/en/agents-and-tools/tool-use/code-execution-tool)
- [gVisor documentation](https://gvisor.dev/docs/)
- [Code execution sandboxes for AI agents (Modal)](https://modal.com/resources/best-code-execution-sandboxes-ai-agents)


### 8.22 Data Poisoning (Advanced)

**Summary:** Manipulating training, fine-tuning or retrieval data so a model learns or retrieves attacker-chosen behaviour.

Poisoned fine-tuning examples can install backdoors; poisoned documents in a RAG corpus can steer answers. Control data provenance, review fine-tuning sets, restrict who can add to the knowledge base and monitor for anomalies.

**Related concepts:** Memory Poisoning; Data Collection and Ingestion; Fine-tuning with LoRA

**Sources:**
- [LLM04: Data and Model Poisoning (OWASP GenAI)](https://genai.owasp.org/llmrisk/llm042025-data-and-model-poisoning/)
- [A small number of samples can poison LLMs of any size (Anthropic)](https://www.anthropic.com/research/small-samples-poison)
- [PoisonedRAG (arXiv)](https://arxiv.org/abs/2402.07867)


### 8.23 MCP Server Trust (Advanced)

**Summary:** Treating third-party MCP servers as code that can read your context and act, so vetting them before connecting.

A malicious or compromised server can return injected instructions, change tool descriptions after approval, or exfiltrate data. Install from trusted sources, pin versions, review requested scopes, and isolate servers with network and filesystem limits.

**Related concepts:** MCP Servers; Indirect Prompt Injection; Dependency Scanning

**Sources:**
- [MCP Security Best Practices (specification)](https://modelcontextprotocol.io/docs/2026-07-28/tutorials/security/security_best_practices)
- [MCP security notification: tool poisoning attacks (Invariant Labs)](https://invariantlabs.ai/blog/mcp-security-notification-tool-poisoning-attacks)
- [LLM03: Supply Chain (OWASP GenAI)](https://genai.owasp.org/llmrisk/llm032025-supply-chain/)
- [Model Context Protocol: understanding security risks and controls (Red Hat)](https://www.redhat.com/en/blog/model-context-protocol-mcp-understanding-security-risks-and-controls)


### 8.24 Red Teaming (Core)

**Summary:** Deliberately attacking your own AI system to discover failures before real adversaries or users do.

Combine human creativity with automated tools (PyRIT, garak, promptfoo) to probe for injections, jailbreaks, data leaks and harmful outputs. Feed findings into guardrails and regression evals, and repeat after every major change.

**Related concepts:** Jailbreaks; Prompt Injection; Regression Evals in CI

**Sources:**
- [Planning red teaming for LLMs (Microsoft Learn)](https://learn.microsoft.com/en-us/azure/foundry/openai/concepts/red-teaming)
- [PyRIT (Azure) on GitHub](https://github.com/Azure/PyRIT)
- [LLM red teaming (promptfoo)](https://www.promptfoo.dev/docs/red-team/)
- [What is LLM red teaming? (DeepEval)](https://deepeval.com/blog/what-is-llm-red-teaming)


### 8.25 System Prompt Leakage (Core)

**Summary:** Users extracting the hidden system prompt, and with it any secrets, rules or internal details written into it.

Assume every system prompt can be read: a determined user will get it out with role-play, translation or a direct request, and filters only slow them down. So the fix is what you put in it. Keep credentials, connection strings and internal URLs out, never rely on the prompt to enforce permissions, and do authorization in code. Leaking the wording then becomes an inconvenience rather than an incident.

**Related concepts:** System Prompts; Prompt Injection; Secrets Management; OWASP Top 10 for LLMs

**Sources:**
- [LLM07:2025 System Prompt Leakage (OWASP)](https://genai.owasp.org/llmrisk/llm072025-system-prompt-leakage/)
- [Reduce prompt leak (Claude docs)](https://platform.claude.com/docs/en/test-and-evaluate/strengthen-guardrails/reduce-prompt-leak)
- [LLM Prompt Injection Prevention Cheat Sheet (OWASP)](https://cheatsheetseries.owasp.org/cheatsheets/LLM_Prompt_Injection_Prevention_Cheat_Sheet.html)


### 8.26 Vector and Embedding Weaknesses (Core)

**Summary:** Risks specific to RAG storage: leaking documents across users, poisoned entries, and text recovered from embeddings.

A vector store holds sensitive data in a form that is easy to forget about. Without per-tenant filters, one user's query can retrieve another's documents; anyone who can write to the index can plant instructions that later reach the model; and embeddings can be inverted to recover much of the original text, so they deserve the same protection as the documents. Enforce access at query time, validate what gets indexed, and log retrievals.

**Related concepts:** Access Control in RAG; Multi-tenant Design; Data Poisoning; Vector Databases

**Sources:**
- [LLM08:2025 Vector and Embedding Weaknesses (OWASP)](https://genai.owasp.org/llmrisk/llm082025-vector-and-embedding-weaknesses/)
- [Text embeddings reveal (almost) as much as text (arXiv)](https://arxiv.org/abs/2310.06816)
- [Multitenancy (Qdrant docs)](https://qdrant.tech/documentation/manage-data/multitenancy/)


### 8.27 Unbounded Consumption (Core)

**Summary:** Letting users or agents run up tokens, compute and money without limit, through abuse, attack or a loop that never stops.

LLM calls are expensive per request, so a token flood, a runaway agent or someone using your app as a free model API turns directly into cost and outages. Defend in layers: per-user rate limits and token budgets, caps on input size and output tokens, step limits on agents, spend alerts, and provider-side limits as the last line. Measure cost per user so abuse shows up before the invoice does.

**Related concepts:** Rate Limiting; Token Budgets; Stop Conditions; Cost per Request

**Sources:**
- [LLM10:2025 Unbounded Consumption (OWASP)](https://genai.owasp.org/llmrisk/llm102025-unbounded-consumption/)
- [Rate limits (OpenAI API docs)](https://developers.openai.com/api/docs/guides/rate-limits)
- [Rate limits (Claude API docs)](https://platform.claude.com/docs/en/api/rate-limits)


### 8.28 Model Supply Chain (Core)

**Summary:** Trusting the models, adapters, datasets and libraries you download, which can carry malicious code or hidden behaviour.

Model files are code-adjacent: pickle-based checkpoints can execute arbitrary code when loaded, adapters and merges can hide backdoors, and popular names get typo-squatted. Prefer the safetensors format, pin exact revisions by hash, download from verified publishers, scan what you can, and keep a record of every model and dataset in production, as you would for software dependencies.

**Related concepts:** Dependency Scanning; Model Versioning; Data Poisoning; Model Registry

**Sources:**
- [LLM03:2025 Supply Chain (OWASP)](https://genai.owasp.org/llmrisk/llm032025-supply-chain/)
- [Safetensors (Hugging Face)](https://huggingface.co/docs/safetensors/index)
- [Pickle scanning (Hugging Face Hub docs)](https://huggingface.co/docs/hub/security-pickle)


### 8.29 OWASP Top 10 for Agentic Applications (Core)

**Summary:** OWASP's ranked list of the main security risks in autonomous agents, from goal hijacking to rogue agents.

Released in December 2025, it covers what changes when a model can act: agent goal hijack, tool misuse, identity and privilege abuse, supply chain, unexpected code execution, memory and context poisoning, insecure inter-agent communication, cascading failures, human-agent trust exploitation and rogue agents. Use it as a design review checklist next to the LLM Top 10: map each risk to a control such as least privilege, sandboxing, approvals or monitoring.

**Related concepts:** OWASP Top 10 for LLMs; Least-privilege Tools; Memory Poisoning; Tool Sandboxing

**Sources:**
- [OWASP Top 10 for Agentic Applications for 2026 (OWASP)](https://genai.owasp.org/resource/owasp-top-10-for-agentic-applications-for-2026/)
- [Agentic AI: threats and mitigations (OWASP)](https://genai.owasp.org/resource/agentic-ai-threats-and-mitigations/)
- [OWASP releases top 10 risks and mitigations for agentic AI security (OWASP)](https://genai.owasp.org/2025/12/09/owasp-genai-security-project-releases-top-10-risks-and-mitigations-for-agentic-ai-security/)


### 8.30 Bias and Fairness (Foundation)

**Summary:** Making sure an AI feature does not treat people worse because of who they are, and measuring whether it does.

Models absorb skews from their training data and can reproduce them in ranking, screening, moderation and generated text. Decide which groups and harms matter for your product, build eval sets that vary names, dialects and demographics while holding the task fixed, and compare outcomes across them. Fairness has several definitions that can conflict, so document which one you chose and why, and keep humans in decisions that affect people's lives.

**Related concepts:** Golden Datasets; Human Labeling; Content Moderation; Red Teaming

**Sources:**
- [AI Risk Management Framework (NIST)](https://www.nist.gov/itl/ai-risk-management-framework)
- [Fairness (Google Machine Learning Crash Course)](https://developers.google.com/machine-learning/crash-course/fairness)
- [Towards a standard for identifying and managing bias in AI (NIST)](https://www.nist.gov/publications/towards-standard-identifying-and-managing-bias-artificial-intelligence)


### 8.31 End-user IDs for Abuse Monitoring (Foundation)

**Summary:** Sending a stable, anonymised user identifier with each model request so abuse can be traced to one account.

Providers accept a per-user identifier (for example a safety identifier or `metadata.user_id`) alongside the prompt. When someone misuses your app, the provider can flag or block that user instead of your whole API key, and you can find them in your own logs. Hash the internal ID so no personal data leaves your system, keep the mapping server side, and log the same ID in your traces.

**Related concepts:** Audit Logging; Content Moderation; Data Privacy; Rate Limiting

**Sources:**
- [Safety best practices (OpenAI API docs)](https://developers.openai.com/api/docs/guides/safety-best-practices)
- [Safety checks (OpenAI API docs)](https://developers.openai.com/api/docs/guides/safety-checks)
- [Messages API: metadata.user_id (Claude API docs)](https://platform.claude.com/docs/en/api/messages)


## Chapter 9: Deployment: From laptop to production, repeatably.

Shipping is a pipeline, not an event. Containers, CI with eval gates, infrastructure as code, progressive delivery and versioning of prompts and models let you release often and roll back calmly, whether you call an API or serve your own GPUs.


### 9.01 Docker (Foundation)

**Summary:** Packaging an application and its dependencies into a portable container image.

A Dockerfile builds an image that runs the same on a laptop, CI and production. Use slim base images, multi-stage builds, uv for fast installs, a non-root user and pinned versions. Containers are the unit nearly every deployment target expects.

**Related concepts:** Docker Compose; Kubernetes Basics; Container Image Scanning

**Sources:**
- [Docker: Learn and get started](https://docs.docker.com/learn/)
- [Dockerfile reference](https://docs.docker.com/reference/dockerfile/)
- [Using uv in Docker](https://docs.astral.sh/uv/guides/integration/docker/)
- [Docker curriculum (Prakhar Srivastav)](https://docker-curriculum.com/)


### 9.02 Docker Compose (Foundation)

**Summary:** Defining and running a multi-container app (API, Postgres, Redis, worker) from one YAML file.

Compose describes services, networks, volumes and environment so `docker compose up` brings the whole stack up locally or in CI. It is the simplest way to give every developer an identical environment and to run integration tests.

**Related concepts:** Docker; Integration Testing; Environment Configs

**Sources:**
- [Docker Compose overview](https://docs.docker.com/compose/)
- [Compose file reference](https://docs.docker.com/reference/compose-file/)
- [Compose: Get started](https://docs.docker.com/compose/gettingstarted/)


### 9.03 CI/CD Pipelines (Foundation)

**Summary:** Automating build, test and deployment so every change is verified and shipped the same way.

Continuous integration runs linting, tests and evals on every push; continuous delivery packages and deploys passing builds. Pipelines turn releases from risky events into routine ones and are where eval gates live.

**Related concepts:** GitHub Actions; Eval Gates in CI; Unit Testing with pytest

**Sources:**
- [Continuous Integration (Martin Fowler)](https://martinfowler.com/articles/continuousIntegration.html)
- [What is CI/CD? (GitLab)](https://about.gitlab.com/topics/ci-cd/)
- [Continuous Delivery (Martin Fowler)](https://martinfowler.com/bliki/ContinuousDelivery.html)
- [What is a CI/CD pipeline? (Red Hat)](https://www.redhat.com/en/topics/devops/what-cicd-pipeline)


### 9.04 GitHub Actions (Foundation)

**Summary:** GitHub's built-in automation platform for CI/CD workflows defined in YAML.

Workflows trigger on pushes, pull requests or schedules and run jobs on hosted or self-hosted runners. Use them to lint, test, run evals, build images and deploy. Pin third-party actions to commit SHAs and keep secrets in GitHub's encrypted store.

**Related concepts:** CI/CD Pipelines; Eval Gates in CI; Dependency Scanning

**Sources:**
- [GitHub Actions documentation](https://docs.github.com/en/actions)
- [Understanding GitHub Actions](https://docs.github.com/en/actions/get-started/understand-github-actions)
- [Building and testing Python](https://docs.github.com/en/actions/tutorials/build-and-test-code/python)


### 9.05 Eval Gates in CI (Core)

**Summary:** Blocking a merge or deploy when eval scores fall below agreed thresholds.

Define pass thresholds per metric (for example faithfulness at least 0.9, no regressions on critical cases) and make the CI job fail when they are not met. Gates make quality a release criterion, not an afterthought.

**Related concepts:** Regression Evals in CI; GitHub Actions; Golden Datasets

**Sources:**
- [CI/CD integration (promptfoo)](https://www.promptfoo.dev/docs/integrations/ci-cd/)
- [promptfoo GitHub Action](https://www.promptfoo.dev/docs/integrations/github-action/)
- [Unit testing in CI (DeepEval)](https://deepeval.com/docs/evaluation-unit-testing-in-ci-cd)
- [promptfoo/promptfoo on GitHub](https://github.com/promptfoo/promptfoo)


### 9.06 Environment Configs (Foundation)

**Summary:** Keeping settings that vary between development, staging and production outside the code.

The Twelve-Factor App stores config in environment variables. Pydantic Settings validates them at startup, so a missing API key or wrong model name fails fast. Keep secrets in a secrets manager and non-secret config in versioned files.

**Related concepts:** Secrets Management; Input Validation with Pydantic; Feature Flags

**Sources:**
- [The Twelve-Factor App: Config](https://12factor.net/config)
- [Settings management (Pydantic)](https://pydantic.dev/docs/validation/latest/concepts/pydantic_settings/)
- [Settings and environment variables (FastAPI)](https://fastapi.tiangolo.com/advanced/settings/)


### 9.07 Cloud Deployment (AWS / GCP / Azure) (Core)

**Summary:** Running your containers, databases and model endpoints on a major cloud provider.

Managed container services (Cloud Run, ECS or App Runner, Azure Container Apps) are the quickest path for APIs; managed Postgres and Redis remove database ops. Cloud AI platforms (Bedrock, Vertex AI, Azure AI Foundry) also host frontier and open models in-region.

**Related concepts:** Docker; Serverless Functions; Infrastructure as Code; GPU Instances

**Sources:**
- [Google Cloud Run documentation](https://docs.cloud.google.com/run/docs)
- [Amazon ECS developer guide](https://docs.aws.amazon.com/AmazonECS/latest/developerguide/Welcome.html)
- [Azure Container Apps documentation](https://learn.microsoft.com/en-us/azure/container-apps/)
- [Deploy FastAPI on cloud providers (FastAPI docs)](https://fastapi.tiangolo.com/deployment/cloud/)


### 9.08 Serverless Functions (Core)

**Summary:** Running code on demand without managing servers, billed per invocation.

AWS Lambda, Google Cloud Run functions and Azure Functions scale to zero and handle bursty, short tasks such as webhooks or light API glue well. Cold starts, execution time limits and connection handling make them a poor fit for long streaming LLM responses.

**Related concepts:** Cloud Deployment (AWS / GCP / Azure); Webhooks; Autoscaling

**Sources:**
- [What is AWS Lambda?](https://docs.aws.amazon.com/lambda/latest/dg/welcome.html)
- [Cloud Run functions overview (Google Cloud)](https://docs.cloud.google.com/functions/docs/concepts/overview)
- [Azure Functions overview](https://learn.microsoft.com/en-us/azure/azure-functions/functions-overview)
- [AWS Lambda overview](https://aws.amazon.com/lambda/)


### 9.09 Infrastructure as Code (Core)

**Summary:** Defining cloud resources in version-controlled code instead of clicking through consoles.

Terraform (or OpenTofu, Pulumi, CDK) declares networks, databases, queues and permissions; plans show diffs before apply. IaC makes environments reproducible, reviewable and recoverable.

**Related concepts:** Cloud Deployment (AWS / GCP / Azure); Environment Configs; Kubernetes Basics

**Sources:**
- [What is Terraform? (HashiCorp)](https://developer.hashicorp.com/terraform/intro)
- [Terraform tutorials](https://developer.hashicorp.com/terraform/tutorials)
- [Pulumi documentation](https://www.pulumi.com/docs/)
- [What is infrastructure as code with Terraform? (HashiCorp)](https://developer.hashicorp.com/terraform/tutorials/aws-get-started/infrastructure-as-code)


### 9.10 Health Checks (Foundation)

**Summary:** Endpoints that tell orchestrators and load balancers whether an instance is alive and ready for traffic.

Liveness checks restart stuck processes; readiness checks keep traffic away until the app has loaded models and connected to databases. Keep them cheap, and do not make liveness depend on external providers or you will restart healthy pods during an outage.

**Related concepts:** Load Balancing; Kubernetes Basics; Rolling Deployments

**Sources:**
- [Configure liveness, readiness and startup probes (Kubernetes)](https://kubernetes.io/docs/tasks/configure-pod-container/configure-liveness-readiness-startup-probes/)
- [Implementing health checks (Amazon Builders' Library)](https://builder.aws.com/content/3Ev53O39izHCtWLzp4XU6t8PC1O/implementing-health-checks)
- [Health checks for target groups (Elastic Load Balancing)](https://docs.aws.amazon.com/elasticloadbalancing/latest/application/target-group-health-checks.html)
- [Liveness, readiness and startup probes (Kubernetes)](https://kubernetes.io/docs/concepts/workloads/pods/probes/)


### 9.11 Alerts and Dashboards (Core)

**Summary:** Visualising key metrics and paging humans only when user-facing symptoms need action.

Dashboards show error rate, latency percentiles, token spend and queue depth at a glance. Alerts should fire on symptoms tied to SLOs, not every blip, to avoid fatigue. Grafana with Prometheus is the common open-source stack.

**Related concepts:** Logging and Monitoring; P95 Latency; Cost per Request

**Sources:**
- [Monitoring Distributed Systems (Google SRE book)](https://sre.google/sre-book/monitoring-distributed-systems/)
- [Alerting on SLOs (Google SRE workbook)](https://sre.google/workbook/alerting-on-slos/)
- [Grafana documentation](https://grafana.com/docs/grafana/latest/)


### 9.12 Prompt Versioning (Core)

**Summary:** Tracking every prompt change with a version, so you can compare, roll back and know what ran when.

Store prompts in Git or a prompt registry with labels like production and staging, link each trace to the prompt version used, and run evals before promoting. Prompts are code that changes model behaviour; treat them that way.

**Related concepts:** Model Versioning; Rollbacks; A/B Testing Prompts; System Prompts

**Sources:**
- [Prompt management (Langfuse)](https://langfuse.com/docs/prompt-management/overview)
- [Prompt and Context Hub (LangSmith)](https://docs.langchain.com/langsmith/prompt-context-hub)
- [Prompt library (Opik)](https://www.comet.com/docs/opik/development/prompt-library/getting-started)
- [Prompt versioning in production (LaunchDarkly)](https://launchdarkly.com/blog/prompt-versioning-and-management/)


### 9.13 Rollbacks (Foundation)

**Summary:** Returning quickly to the last known good version when a release causes problems.

Keep previous images, prompt versions and configs deployable, make database migrations backward compatible, and practise the rollback path so it works under pressure. Feature flags allow rolling back behaviour without a redeploy.

**Related concepts:** Canary Releases; Blue/Green Deployments; Prompt Versioning; Feature Flags

**Sources:**
- [Rolling back a Deployment (Kubernetes)](https://kubernetes.io/docs/concepts/workloads/controllers/deployment/#rolling-back-a-deployment)
- [Ensuring rollback safety during deployments (Amazon Builders' Library)](https://builder.aws.com/content/3F04j2yRAAMBuPSPs50xwXZqg01/ensuring-rollback-safety-during-deployments)
- [Parallel Change (Martin Fowler)](https://martinfowler.com/bliki/ParallelChange.html)
- [Modern rollback strategies (Octopus Deploy)](https://octopus.com/blog/modern-rollback-strategies)


### 9.14 Canary Releases (Core)

**Summary:** Shipping a new version to a small slice of traffic first and expanding only if metrics stay healthy.

Route a few percent of users to the new build or model, compare error rates, latency, cost and quality signals with the baseline, then ramp up or roll back. Canaries catch problems that tests and evals miss.

**Related concepts:** Rollbacks; Feature Flags; A/B Testing Models

**Sources:**
- [Canary Release (Martin Fowler)](https://martinfowler.com/bliki/CanaryRelease.html)
- [Canarying Releases (Google SRE workbook)](https://sre.google/workbook/canarying-releases/)
- [Automating safe, hands-off deployments (Amazon Builders' Library)](https://builder.aws.com/content/3ErTKQOTKc5NIw031UePBPxTQ6I/automating-safe-hands-off-deployments)


### 9.15 Blue/Green Deployments (Core)

**Summary:** Running two identical environments and switching traffic from the old (blue) to the new (green) at once.

Green is deployed and tested while blue serves users; a router flip moves traffic, and flipping back is an instant rollback. It costs double capacity during the switch and needs care with shared databases.

**Related concepts:** Rolling Deployments; Canary Releases; Rollbacks

**Sources:**
- [BlueGreenDeployment (Martin Fowler)](https://martinfowler.com/bliki/BlueGreenDeployment.html)
- [Blue/Green Deployments on AWS (whitepaper)](https://docs.aws.amazon.com/whitepapers/latest/blue-green-deployments/welcome.html)
- [Deployment strategies (Google Cloud)](https://docs.cloud.google.com/deploy/docs/deployment-strategies)
- [What is blue green deployment? (Red Hat)](https://www.redhat.com/en/topics/devops/what-is-blue-green-deployment)


### 9.16 Rolling Deployments (Foundation)

**Summary:** Replacing instances of the old version with the new one gradually, a few at a time.

Kubernetes Deployments do this by default, controlled by maxSurge and maxUnavailable, gated by readiness probes. Both versions run side by side during the roll, so APIs and database schemas must stay compatible across them.

**Related concepts:** Health Checks; Blue/Green Deployments; Kubernetes Basics

**Sources:**
- [Performing a rolling update (Kubernetes)](https://kubernetes.io/docs/tutorials/kubernetes-basics/update/update-intro/)
- [Deployments (Kubernetes)](https://kubernetes.io/docs/concepts/workloads/controllers/deployment/)
- [Deployment strategies (Google Cloud)](https://docs.cloud.google.com/deploy/docs/deployment-strategies)
- [Kubernetes rolling deployment (Octopus Deploy)](https://octopus.com/devops/kubernetes-deployments/kubernetes-rolling-deployment/)


### 9.17 Kubernetes Basics (Core)

**Summary:** The container orchestrator that schedules, scales, heals and networks your workloads across machines.

Core objects are Pods, Deployments, Services, ConfigMaps and Secrets. Kubernetes shines when you run many services or GPU workloads; for a single API a managed container service is often simpler. Learn the basics before adopting it.

**Related concepts:** Docker; Autoscaling; Health Checks; Rolling Deployments

**Sources:**
- [Kubernetes Basics tutorial](https://kubernetes.io/docs/tutorials/kubernetes-basics/)
- [Kubernetes concepts overview](https://kubernetes.io/docs/concepts/overview/)
- [Schedule GPUs (Kubernetes)](https://kubernetes.io/docs/tasks/manage-gpus/scheduling-gpus/)


### 9.18 Autoscaling (Core)

**Summary:** Adding or removing capacity automatically based on load.

Horizontal autoscalers add replicas on CPU, memory or custom metrics such as queue depth or concurrent requests, which suit LLM services better than CPU. GPU nodes scale slowly and expensively, so combine autoscaling with queues and sensible minimums.

**Related concepts:** Kubernetes Basics; Load Shedding; GPU Instances

**Sources:**
- [Horizontal Pod Autoscaling (Kubernetes)](https://kubernetes.io/docs/concepts/workloads/autoscaling/horizontal-pod-autoscale/)
- [KEDA: event-driven autoscaling](https://keda.sh/docs/2.21/concepts/)
- [Cloud Run autoscaling (Google Cloud)](https://docs.cloud.google.com/run/docs/about-instance-autoscaling)


### 9.19 GPU Instances (Core)

**Summary:** Cloud or on-premise machines with accelerators for training and serving models.

Pick by memory first (the model, KV cache and batch must fit), then compute and interconnect. Weights at 16-bit need about 2 GB per billion parameters before KV cache. Spot instances cut cost for interruptible jobs; serverless GPU platforms suit bursty inference.

**Related concepts:** GPU vs API Cost; Inference Serving with vLLM; Quantization

**Sources:**
- [Amazon EC2 accelerated computing instances](https://aws.amazon.com/ec2/instance-types/#Accelerated_Computing)
- [GPU machine types (Google Cloud)](https://docs.cloud.google.com/compute/docs/gpus)
- [GPU inference (Hugging Face Inference Endpoints)](https://huggingface.co/docs/inference-endpoints/index)
- [LLM inference on Cloud Run GPUs with vLLM (Google codelab)](https://codelabs.developers.google.com/codelabs/how-to-run-inference-cloud-run-gpu-vllm)


### 9.20 Ollama for Local Models (Foundation)

**Summary:** A simple tool to download and run open models locally with one command and an HTTP API.

`ollama run llama3.2` pulls a quantised model and starts chatting; an OpenAI-compatible endpoint lets existing code switch to it. It is ideal for offline development, privacy-sensitive experiments and learning how open models behave.

**Related concepts:** Open vs Closed Models; Quantization; Free LLM APIs

**Sources:**
- [Ollama documentation](https://docs.ollama.com/)
- [Ollama model library](https://ollama.com/library)
- [ollama/ollama on GitHub](https://github.com/ollama/ollama)
- [Quickstart (Ollama docs)](https://docs.ollama.com/quickstart)


### 9.21 Feature Flags (Core)

**Summary:** Runtime switches that turn features, prompts or models on and off without redeploying.

Flags decouple deployment from release: ship code dark, enable for staff, then a percentage of users. They power canaries and A/B tests and give an instant kill switch for a misbehaving AI feature. Remove stale flags to avoid tangled code.

**Related concepts:** Canary Releases; A/B Testing Prompts; Rollbacks

**Sources:**
- [Feature Toggles (Martin Fowler)](https://martinfowler.com/articles/feature-toggles.html)
- [OpenFeature documentation](https://openfeature.dev/docs/reference/intro/)
- [Unleash documentation](https://docs.getunleash.io/)
- [Feature Flag (Martin Fowler)](https://martinfowler.com/bliki/FeatureFlag.html)


### 9.22 Model Versioning (Core)

**Summary:** Identifying exactly which model (and which weights or API snapshot) produced each output.

Pin dated API model IDs rather than moving aliases in production, record the model version on every trace, and version your own fine-tuned weights with their training data and config. Without this you cannot explain or reproduce behaviour changes.

**Related concepts:** Model Registry; Prompt Versioning; Model Drift

**Sources:**
- [Models overview and versions (Claude docs)](https://platform.claude.com/docs/en/models/overview)
- [MLflow Model Registry: versions and aliases](https://mlflow.org/docs/latest/ml/model-registry/)
- [Hugging Face Hub: model repositories and revisions](https://huggingface.co/docs/hub/models-uploading)
- [Data and model versioning (Weights & Biases)](https://wandb.ai/site/articles/intro-to-mlops-data-and-model-versioning/)


### 9.23 Model Registry (Core)

**Summary:** A central catalogue of trained models with versions, lineage, stage and approval status.

Registries like MLflow's track which run produced each model, which version is in production, and who promoted it. They are the hand-off point between training and deployment for fine-tuned and classic ML models.

**Related concepts:** Model Versioning; Experiment Tracking with MLflow

**Sources:**
- [MLflow Model Registry](https://mlflow.org/docs/latest/ml/model-registry/)
- [Vertex AI Model Registry](https://docs.cloud.google.com/gemini-enterprise-agent-platform/machine-learning/model-registry/introduction)
- [Amazon SageMaker Model Registry](https://docs.aws.amazon.com/sagemaker/latest/dg/model-registry.html)
- [Log, load and register MLflow models (Databricks)](https://docs.databricks.com/aws/en/mlflow/models)


### 9.24 Experiment Tracking with MLflow (Core)

**Summary:** Logging parameters, metrics, artefacts and code versions for every training or evaluation run.

MLflow Tracking records runs so you can compare fine-tuning configurations, prompt variants or eval results side by side and reproduce the winner. Recent versions add GenAI tracing and evaluation.

**Related concepts:** Model Registry; Fine-tuning with LoRA; Golden Datasets

**Sources:**
- [MLflow Tracking](https://mlflow.org/docs/latest/ml/tracking/)
- [MLflow for GenAI](https://mlflow.org/docs/latest/genai/)
- [mlflow/mlflow on GitHub](https://github.com/mlflow/mlflow)
- [ML experiment tracking (MLflow)](https://mlflow.org/classical-ml/experiment-tracking/)


### 9.25 Pipeline Orchestration with Airflow (Core)

**Summary:** Scheduling and monitoring multi-step data and ML workflows as DAGs.

Airflow runs ingestion, re-embedding, evaluation and retraining jobs on schedules or triggers, with retries, dependencies and a UI for history. Alternatives include Dagster and Prefect; the core idea is reproducible, observable pipelines.

**Related concepts:** Data Collection and Ingestion; Async Job Pipelines; Experiment Tracking with MLflow

**Sources:**
- [Apache Airflow documentation](https://airflow.apache.org/docs/apache-airflow/stable/index.html)
- [Airflow: Fundamental concepts](https://airflow.apache.org/docs/apache-airflow/stable/tutorial/fundamentals.html)
- [Airflow: DAGs](https://airflow.apache.org/docs/apache-airflow/stable/core-concepts/dags.html)
- [Write DAGs (Astronomer docs)](https://www.astronomer.io/docs/airflow/custom-airflow-ui-docs-tutorial)


### 9.26 Container Image Scanning (Core)

**Summary:** Checking container images for known vulnerabilities, secrets and misconfigurations before deployment.

Scanners like Trivy and Grype inspect OS packages and language dependencies in each image layer against vulnerability databases. Run them in CI, fail on critical findings, and rebuild regularly to pick up base-image patches.

**Related concepts:** Docker; Dependency Scanning; CI/CD Pipelines

**Sources:**
- [Trivy documentation](https://trivy.dev/docs/latest/guide/)
- [Docker Scout](https://docs.docker.com/scout/)
- [anchore/grype on GitHub](https://github.com/anchore/grype)
- [Scanning container images (Trivy)](https://trivy.dev/docs/latest/guide/target/container_image/)


### 9.27 Dependency Scanning (Foundation)

**Summary:** Finding known vulnerabilities and malicious packages in your project's dependencies.

Dependabot or Renovate open update PRs; pip-audit and OSV-Scanner flag vulnerable versions; lockfiles make results reproducible. AI projects pull in many fast-moving packages, so automate this rather than auditing by hand.

**Related concepts:** Container Image Scanning; MCP Server Trust; uv

**Sources:**
- [Dependabot alerts (GitHub Docs)](https://docs.github.com/en/code-security/concepts/supply-chain-security/dependabot-alerts)
- [pypa/pip-audit on GitHub](https://github.com/pypa/pip-audit)
- [OSV-Scanner documentation](https://google.github.io/osv-scanner/)
- [pip-audit (PyPI)](https://pypi.org/project/pip-audit/0.0.5/)
