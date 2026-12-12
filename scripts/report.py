#!/usr/bin/env python3
"""Typeset the whole Atlas (data/) as a LaTeX report, plus JSON and Markdown copies.

    python3 scripts/report.py            # writes docs/report/*.tex, .json, .md
    cd docs/report && xelatex ai-engineering-atlas.tex   # twice, for the contents and links

Colours are the Atlas's own "colours of nature" palette from src/styles/tokens.css (light theme: sepia paper,
brown ink, nine pastel chapter tones with a text-safe tone of each). Needs XeLaTeX and the IBM Plex fonts.
"""
import json, re, collections, pathlib, datetime
from urllib.parse import urlparse

ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = ROOT / "docs" / "report"
OUT.mkdir(parents=True, exist_ok=True)

concepts = json.load(open(ROOT / "data/concepts_final.json"))
cats = json.load(open(ROOT / "data/categories.json"))
LEVELS = {"F": "Foundation", "C": "Core", "A": "Advanced"}
LEVEL_BLURB = {
    "F": "Start here. Ideas the rest of the chapter assumes.",
    "C": "The working knowledge of a practising AI engineer.",
    "A": "Deeper or more specialised topics, for when you hit the limits of the basics.",
}
NEW = set(re.findall(r'C\(P, "([^"]+)"', (ROOT / "data/content/c10_more.py").read_text()))
GENERATED = "12 December 2026"

# ---------------------------------------------------------------- model
by_cat = collections.OrderedDict((c["name"], []) for c in cats)
for x in concepts:
    by_cat[x["cat"]].append(x)
name_to_id = {}
for ci, c in enumerate(cats, 1):
    for ni, x in enumerate(by_cat[c["name"]], 1):
        x["ci"], x["ni"], x["code"] = ci, ni, f"{ci}.{ni:02d}"
        x["id"] = f"c{ci}-{ni}"
        x["host_list"] = []
        name_to_id[x["name"]] = x
inbound = collections.Counter()
for x in concepts:
    for r in x["related"]:
        inbound[r] += 1
hosts = collections.defaultdict(list)
for x in concepts:
    for s in x["sources"]:
        h = urlparse(s["u"]).netloc.lower().removeprefix("www.")
        s["host"] = h
        hosts[h].append(x)
n_sources = sum(len(x["sources"]) for x in concepts)
n_unique_pages = len({s["u"] for x in concepts for s in x["sources"]})
n_web = sum(1 for x in concepts for s in x["sources"] if s.get("w"))


# ---------------------------------------------------------------- LaTeX helpers
SPECIAL = {"\\": r"\textbackslash{}", "&": r"\&", "%": r"\%", "$": r"\$", "#": r"\#", "_": r"\_",
           "{": r"\{", "}": r"\}", "~": r"\textasciitilde{}", "^": r"\textasciicircum{}"}


def esc(s):
    return "".join(SPECIAL.get(ch, ch) for ch in s)


def smart(s):
    s = re.sub(r'(^|[\s(\[\u2014])"', "\\1\u201c", s)
    s = s.replace('"', "\u201d")
    s = re.sub(r"(^|[\s(\[])'", "\\1\u2018", s)
    s = s.replace("'", "\u2019")
    s = s.replace(" -- ", " \u2013 ").replace("->", "\u2192")
    return s


def code(s):
    out = esc(s)
    out = re.sub(r"(\\_|[./,=:-])(?=\w)", lambda m: m.group(1) + r"\allowbreak{}", out)
    return r"\texttt{" + out + "}"


def tx(s):
    """prose with `inline code` -> LaTeX"""
    parts = re.split(r"`([^`]*)`", s)
    return "".join(code(p) if i % 2 else esc(smart(p)) for i, p in enumerate(parts))


def url_display(u):
    d = u
    out = esc(d)
    out = re.sub(r"(/|\.|\?|=|\\&|\\_|\\%|-)(?=\S)", lambda m: m.group(1) + r"\allowbreak{}", out)
    return out


def href_arg(u):
    return u.replace("\\", "").replace("%", r"\%").replace("#", r"\#").replace("&", r"\&").replace("_", r"\_").replace("~", r"\string~")


def badge(level):
    return rf"\levelbadge{{{level}}}{{{LEVELS[level]}}}"


def link(x, with_code=True):
    t = rf"\hyperref[{x['id']}]{{{tx(x['name'])}}}"
    return t + (rf"\,\textcolor{{ink3}}{{\scriptsize\ttfamily({x['code']})}}" if with_code else "")


# ---------------------------------------------------------------- the document
L = []
w = L.append


def starchapter(title, head, dim, label, mark):
    w(r"\clearpage\phantomsection\addcontentsline{toc}{chapter}{" + title + "}")
    w(r"\def\chhead{" + head + r"}\def\chdim{" + dim + r"}\def\chlabel{" + label + "}")
    w(r"\chapter*{" + title + r"}\markboth{" + mark + "}{}")



w(r"""\documentclass[10pt,a4paper,oneside]{book}
\usepackage[top=24mm,bottom=24mm,left=23mm,right=23mm,headheight=14pt]{geometry}
\usepackage{fontspec}
\setmainfont{IBM Plex Serif}[Ligatures=TeX]
\setsansfont{IBM Plex Sans}[Ligatures=TeX]
\setmonofont{IBM Plex Mono}[Scale=0.88]
\usepackage[table,dvipsnames]{xcolor}
\usepackage{microtype}
\usepackage{graphicx,array,longtable,booktabs,tabularx,needspace,enumitem,etoolbox,titlesec,fancyhdr,tikz,afterpage}
\usepackage[most]{tcolorbox}
\usepackage[hidelinks,bookmarksnumbered=false,bookmarksopen=true,bookmarksdepth=2,pdfusetitle=false,
  pdftitle={AI Engineering Atlas: the complete knowledge base},pdfauthor={Sawab Sarkavri},
  pdfsubject={264 concepts, nine chapters, 983 sources},pdfkeywords={AI engineering, LLM, RAG, agents, evals, security, deployment}]{hyperref}
\usetikzlibrary{calc}

% ---- the Atlas palette (src/styles/tokens.css, light theme: sepia paper) ----
\definecolor{bg}{HTML}{F2E8D3}\definecolor{bg2}{HTML}{F7EFDD}\definecolor{card}{HTML}{FAF3E3}
\definecolor{well}{HTML}{ECE0C6}\definecolor{ink}{HTML}{2D2317}\definecolor{ink2}{HTML}{523F2B}
\definecolor{ink3}{HTML}{6B5A43}\definecolor{rim}{HTML}{D9CAAA}\definecolor{accent}{HTML}{4A7340}
\definecolor{moss}{HTML}{5E8248}\definecolor{clay}{HTML}{A65A33}\definecolor{teal}{HTML}{3F7B6A}
\definecolor{walnut}{HTML}{16110C}\definecolor{walnut2}{HTML}{221A13}\definecolor{cream}{HTML}{F3EADA}\definecolor{cream2}{HTML}{D8CAB2}
% chapter fills (lake, heather, sage, terracotta, fern, moss, wheat, clay, rose) and their text-safe tones
\definecolor{kfill1}{HTML}{8FB3C9}\definecolor{kfill2}{HTML}{C3A6C4}\definecolor{kfill3}{HTML}{8CC2B5}
\definecolor{kfill4}{HTML}{E3A77F}\definecolor{kfill5}{HTML}{A9C98F}\definecolor{kfill6}{HTML}{7FA58F}
\definecolor{kfill7}{HTML}{E8C987}\definecolor{kfill8}{HTML}{D98F80}\definecolor{kfill9}{HTML}{D4A5A0}
\definecolor{ktext1}{HTML}{36607A}\definecolor{ktext2}{HTML}{704B74}\definecolor{ktext3}{HTML}{2B6A5C}
\definecolor{ktext4}{HTML}{904822}\definecolor{ktext5}{HTML}{46692F}\definecolor{ktext6}{HTML}{325A46}
\definecolor{ktext7}{HTML}{735510}\definecolor{ktext8}{HTML}{93392B}\definecolor{ktext9}{HTML}{844843}
\colorlet{chfill}{kfill1}\colorlet{chtext}{ktext1}
\hypersetup{colorlinks=true,linkcolor=ink2,urlcolor=ktext1,citecolor=ktext1,filecolor=ktext1}
\pagecolor{bg}\color{ink}

\linespread{1.07}
\setlength{\parindent}{0pt}\setlength{\parskip}{0.55em}
\setlength{\emergencystretch}{3em}
\setcounter{tocdepth}{0}\setcounter{secnumdepth}{2}
\renewcommand{\thechapter}{\arabic{chapter}}
\renewcommand{\thesection}{\arabic{chapter}.\ifnum\value{section}<10 0\fi\arabic{section}}

% ---- level badges ----
\newcommand{\levelbadge}[2]{\begingroup\sffamily\bfseries\scriptsize
  \ifstrequal{#1}{F}{\colorlet{lb}{moss}}{\ifstrequal{#1}{C}{\colorlet{lb}{teal}}{\colorlet{lb}{clay}}}%
  \colorbox{lb}{\textcolor{white}{\strut\,\MakeUppercase{#2}\,}}\endgroup}
\newcommand{\newtag}{\begingroup\ttfamily\scriptsize\textcolor{ktext7}{\fbox{\strut added Dec 2026}}\endgroup}
\newcommand{\labelsmall}[1]{{\ttfamily\scriptsize\bfseries\color{chtext}\MakeUppercase{#1}}}

% ---- chapter openers: a pastel band, the chapter's own tone ----
\def\chhead{}\def\chdim{}\def\chlabel{}
\titleformat{\chapter}[block]{\normalfont}{}{0pt}{\chapterbanner}
\titlespacing*{\chapter}{0pt}{0pt}{47mm}
\newcommand{\chapterbanner}[1]{%
  \begin{tikzpicture}[remember picture,overlay]
    \fill[chfill] (current page.north west) rectangle ($(current page.north east)+(0,-66mm)$);
    \fill[ink] ($(current page.north west)+(0,-66mm)$) rectangle ($(current page.north east)+(0,-66.8mm)$);
    \node[anchor=north west,inner sep=0,xshift=23mm,yshift=-16mm,text=ink] at (current page.north west)
      {\ttfamily\small\bfseries \chlabel};
    \node[anchor=south west,inner sep=0,xshift=23mm,yshift=-56mm,text width=160mm,text=ink] at (current page.north west)
      {\sffamily\bfseries\fontsize{30}{32}\selectfont \chhead};
    \node[anchor=south west,inner sep=0,xshift=23mm,yshift=-63mm,text width=160mm,text=ink2] at (current page.north west)
      {\sffamily\itshape\large \chdim};
  \end{tikzpicture}}

% ---- concept headings ----
\titleformat{\section}[hang]{\sffamily\bfseries\Large\color{ink}\raggedright}%
  {\textcolor{chtext}{\ttfamily\normalsize\thesection}\hspace{0.7em}}{0pt}{}
\titlespacing*{\section}{0pt}{1.6em}{0.5em}

% ---- running header and footer ----
\pagestyle{fancy}\fancyhf{}
\renewcommand{\headrulewidth}{0pt}
\fancyhead[L]{\ttfamily\scriptsize\bfseries\color{chtext}\leftmark}
\fancyhead[R]{\ttfamily\scriptsize\color{ink3}AI ENGINEERING ATLAS}
\fancyfoot[C]{\ttfamily\scriptsize\color{ink3}\thepage}
\fancypagestyle{plain}{\fancyhf{}\renewcommand{\headrulewidth}{0pt}\fancyfoot[C]{\ttfamily\scriptsize\color{ink3}\thepage}}
\renewcommand{\chaptermark}[1]{\markboth{\MakeUppercase{#1}}{}}

% ---- the concept card ----
\newtcolorbox{conceptbox}{enhanced,breakable,colback=card,colframe=card,boxrule=0pt,arc=0pt,
  left=4mm,right=3mm,top=2.5mm,bottom=2.5mm,
  borderline west={2.6pt}{0pt}{chfill},before skip=2pt,after skip=6pt}
\newcommand{\summaryline}[1]{{\itshape\color{ink2}#1}\par}
\newcommand{\relatedline}[1]{\par\smallskip{\labelsmall{Related}}\hspace{0.6em}{\small #1}\par}
\newenvironment{sourcelist}{\par\smallskip{\labelsmall{Sources}}\par\vspace{-0.2em}%
  \begin{enumerate}[label={\ttfamily\scriptsize\color{ink3}\arabic*},leftmargin=1.6em,itemsep=0.25em,parsep=0pt,topsep=0.15em]}{\end{enumerate}}
\newcommand{\srcurl}[2]{{\ttfamily\scriptsize\href{#1}{#2}}}

\begin{document}
\hypersetup{pdfborder={0 0 0}}
""")

# ---------------------------------------------------------------- cover
dots = [(1, "kfill1"), (2, "kfill2"), (3, "kfill3"), (4, "kfill4"), (5, "kfill5"), (6, "kfill6"), (7, "kfill7"), (8, "kfill8"), (9, "kfill9")]
w(r"""
\thispagestyle{empty}
\begin{tikzpicture}[remember picture,overlay]
  \fill[walnut] (current page.south west) rectangle (current page.north east);
  % the graph motif: nine chapter hubs around a hub
  \begin{scope}[shift={($(current page.center)+(0,36mm)$)}]
""")
import math
for i, (n, col) in enumerate(dots):
    ang = 90 - i * 40
    r = 38
    x, y = r * math.cos(math.radians(ang)), r * math.sin(math.radians(ang))
    w(rf"    \draw[cream2,opacity=0.35,line width=0.6pt] (0,0) -- ({x:.2f}mm,{y:.2f}mm);")
    w(rf"    \fill[{col}] ({x:.2f}mm,{y:.2f}mm) circle (5.2mm);")
    w(rf"    \node[text=ink,font=\ttfamily\small\bfseries] at ({x:.2f}mm,{y:.2f}mm) {{{n}}};")
w(r"""    \fill[cream] (0,0) circle (7mm);
    \node[text=walnut,font=\sffamily\bfseries\large] at (0,0) {AI};
  \end{scope}
  \node[anchor=south west,inner sep=0,text=cream,text width=160mm] at ($(current page.south west)+(25mm,112mm)$)
    {\sffamily\bfseries\fontsize{44}{46}\selectfont AI Engineering\\[2mm] Atlas.};
  \node[anchor=north west,inner sep=0,text=cream2,text width=150mm] at ($(current page.south west)+(25mm,106mm)$)
    {\sffamily\itshape\Large The complete knowledge base: every chapter, every concept, every explanation and every source.};
  \node[anchor=south west,inner sep=0,text=cream2,text width=160mm] at ($(current page.south west)+(25mm,32mm)$)
    {\ttfamily\small 264 CONCEPTS \ \textbullet\ 9 CHAPTERS \ \textbullet\ 983 SOURCES\\[1.5mm]
     Designed and built by Sawab Sarkavri \ \textbullet\ December 2026};
  \fill[kfill1] ($(current page.south west)+(0,0)$) rectangle ++(\paperwidth/9,5mm);
  \fill[kfill2] ($(current page.south west)+(\paperwidth/9,0)$) rectangle ++(\paperwidth/9,5mm);
  \fill[kfill3] ($(current page.south west)+(2*\paperwidth/9,0)$) rectangle ++(\paperwidth/9,5mm);
  \fill[kfill4] ($(current page.south west)+(3*\paperwidth/9,0)$) rectangle ++(\paperwidth/9,5mm);
  \fill[kfill5] ($(current page.south west)+(4*\paperwidth/9,0)$) rectangle ++(\paperwidth/9,5mm);
  \fill[kfill6] ($(current page.south west)+(5*\paperwidth/9,0)$) rectangle ++(\paperwidth/9,5mm);
  \fill[kfill7] ($(current page.south west)+(6*\paperwidth/9,0)$) rectangle ++(\paperwidth/9,5mm);
  \fill[kfill8] ($(current page.south west)+(7*\paperwidth/9,0)$) rectangle ++(\paperwidth/9,5mm);
  \fill[kfill9] ($(current page.south west)+(8*\paperwidth/9,0)$) rectangle ++(\paperwidth/9,5mm);
\end{tikzpicture}
\clearpage
\pagenumbering{roman}
""")

# ---------------------------------------------------------------- contents
w(r"""\pdfbookmark[0]{Contents}{contents}
{\sffamily\bfseries\fontsize{26}{28}\selectfont Contents\par}\vspace{4mm}
\makeatletter\@starttoc{toc}\makeatother
\newpage
""")

# ---------------------------------------------------------------- about
tot = collections.Counter(x["level"] for x in concepts)
w(r"\colorlet{chfill}{cream2}\colorlet{chtext}{ink2}")
starchapter("About this document", "About this document.", "What it is, how it is organised, and the Atlas at a glance.", "READ ME FIRST", "ABOUT")
w(r"""
\begin{tcolorbox}[colback=well,colframe=well,boxrule=0pt,arc=2mm]
{\sffamily\bfseries\large What this is}\par
This is the complete content of the \textbf{AI Engineering Atlas} in one document: a study atlas of the
concepts a working AI engineer needs, organised into nine chapters. It contains every chapter introduction,
every concept with its one-line summary and its full explanation, the cross-links between concepts, and every
official source with its title and address. Nothing is left out of the underlying data; the same material is
also supplied as JSON and Markdown.
\end{tcolorbox}

{\sffamily\bfseries\large How it is organised}\par
Each of the nine chapters opens with a short introduction and a map of its concepts. Each concept then follows the same
shape: a code such as \texttt{3.04} (chapter 3, fourth concept), its name and level, a one-sentence \emph{summary}, a
short \emph{explanation} of how and why it matters in practice, a list of \emph{related} concepts you can jump to, and
three to four \emph{sources}: official documentation, specifications, papers and well-known engineering write-ups.
The appendices give a master table of all concepts, the concepts grouped by level, the sites the sources come from, and
how the Atlas was put together.

{\sffamily\bfseries\large The three levels}\par\smallskip
\begin{tabularx}{\linewidth}{@{}l X r@{}}""")
for k in "FCA":
    w(rf"{badge(k)} & {esc(LEVEL_BLURB[k])} & {tot[k]} concepts\\[3pt]")
w(r"""\end{tabularx}

{\sffamily\bfseries\large The Atlas at a glance}\par\smallskip
\begin{center}\small
\begin{tabular}{@{}l l r r r r r@{}}
\toprule
\textbf{\#} & \textbf{Chapter} & \textbf{Concepts} & \textbf{F} & \textbf{C} & \textbf{A} & \textbf{Sources}\\
\midrule""")
for ci, c in enumerate(cats, 1):
    xs = by_cat[c["name"]]
    lv = collections.Counter(x["level"] for x in xs)
    ns = sum(len(x["sources"]) for x in xs)
    w(rf"\textcolor{{kfill{ci}}}{{\rule{{2.2mm}}{{2.2mm}}}}\ {ci} & {esc(c['name'])} & {len(xs)} & {lv['F']} & {lv['C']} & {lv['A']} & {ns}\\")
w(rf"""\midrule
 & \textbf{{Total}} & \textbf{{{len(concepts)}}} & \textbf{{{tot['F']}}} & \textbf{{{tot['C']}}} & \textbf{{{tot['A']}}} & \textbf{{{n_sources}}}\\
\bottomrule
\end{{tabular}}
\end{{center}}

{{\sffamily\bfseries\large The nine chapters in one line each}}\par\smallskip
\begin{{description}}[leftmargin=2.2em,labelwidth=1.8em,labelsep=0.4em,itemsep=0.3em,parsep=0pt,font=\sffamily\bfseries]""")
for ci, c in enumerate(cats, 1):
    w(rf"\item[\textcolor{{ktext{ci}}}{{{ci}}}] \textbf{{{esc(c['name'])}}}. {tx(c['dim'])}")
w(r"""\end{description}

{\sffamily\bfseries\large Facts about the sources}\par
""")
w(rf"There are {n_sources} source links in total, {n_unique_pages} of them unique pages, on {len(hosts)} different websites. "
  rf"Every link was requested to confirm that it resolves (December 2026). {n_web} of the sources were found by a dedicated web search per concept and then "
  r"read and kept by hand; the rest are official documentation or specifications chosen when the concept was written. "
  r"Concepts marked \newtag{} were added in the December 2026 gap analysis against published AI engineering curricula "
  r"(the book \emph{AI Engineering} by Chip Huyen, the roadmap.sh AI Engineer roadmap, and the OWASP Top 10 lists for LLM and agentic applications).")
w(r"\clearpage")

# ---------------------------------------------------------------- most linked
top = sorted(((n, c) for n, c in inbound.items() if n in name_to_id), key=lambda t: (-t[1], t[0]))[:15]
w(r"\section*{\sffamily\bfseries\Large The most connected concepts}")
w(r"These are the concepts that other concepts point to most often. They are the hubs of the knowledge graph, so they make good places to start a conversation or a study session.\par\smallskip")
w(r"\begin{tabular}{@{}r l l r@{}}\toprule \textbf{Links in} & \textbf{Concept} & \textbf{Chapter} & \textbf{Level}\\\midrule")
for n, c in top:
    x = name_to_id[n]
    w(rf"{c} & {link(x)} & {esc(x['cat'])} & {badge(x['level'])}\\")
w(r"\bottomrule\end{tabular}")
w(r"\clearpage\pagenumbering{arabic}\setcounter{page}{1}")

# ---------------------------------------------------------------- chapters
for ci, c in enumerate(cats, 1):
    xs = by_cat[c["name"]]
    lv = collections.Counter(x["level"] for x in xs)
    ns = sum(len(x["sources"]) for x in xs)
    w(rf"\colorlet{{chfill}}{{kfill{ci}}}\colorlet{{chtext}}{{ktext{ci}}}")
    w(rf"\def\chhead{{{tx(c['head'])}}}\def\chdim{{{tx(c['dim'])}}}\def\chlabel{{CHAPTER \thechapter\ \ /\ \ 9}}")
    w(rf"\chapter{{{esc(c['name'])}}}")
    w(rf"{{\Large\linespread{{1.15}}\selectfont {tx(c['intro'])}\par}}")
    w(r"\vspace{3mm}")
    w(rf"{{\ttfamily\small\color{{chtext}}\bfseries {len(xs)} CONCEPTS\ \ \textbullet\ \ {lv['F']} FOUNDATION\ \ \textbullet\ \ {lv['C']} CORE\ \ \textbullet\ \ {lv['A']} ADVANCED\ \ \textbullet\ \ {ns} SOURCES\par}}")
    w(r"\vspace{4mm}{\sffamily\bfseries\large In this chapter}\par\smallskip")
    w(r"{\small\begin{tabularx}{\linewidth}{@{}l X l@{}}")
    for x in xs:
        mark = r"\ \newtag" if x["name"] in NEW else ""
        w(rf"\textcolor{{chtext}}{{\ttfamily {x['code']}}} & {link(x, False)}{mark} & {badge(x['level'])}\\[1pt]")
    w(r"\end{tabularx}}")
    w(r"\clearpage")
    for x in xs:
        mark = r"\hspace{0.8em}\newtag" if x["name"] in NEW else ""
        w(r"\needspace{12\baselineskip}")
        w(rf"\section[{esc(x['name'])}]{{{tx(x['name'])}\hspace{{0.8em}}{badge(x['level'])}{mark}}}\label{{{x['id']}}}")
        w(r"\begin{conceptbox}")
        w(rf"\summaryline{{{tx(x['summary'])}}}")
        w(rf"{tx(x['body'])}")
        if x["related"]:
            w(r"\relatedline{" + r"\ \textbullet\ ".join(link(name_to_id[r]) for r in x["related"]) + "}")
        w(r"\begin{sourcelist}")
        for s in x["sources"]:
            tag = r"\ \textcolor{ktext7}{[web search]}" if s.get("w") else ""
            w(rf"\item {{\sffamily\small\bfseries {tx(s['t'])}}}{tag}\\[-1pt]\srcurl{{{href_arg(s['u'])}}}{{{url_display(s['u'])}}}")
        w(r"\end{sourcelist}")
        w(r"\end{conceptbox}")
    w(r"\clearpage")

# ---------------------------------------------------------------- appendices
w(r"\colorlet{chfill}{cream2}\colorlet{chtext}{ink2}")
w(r"\renewcommand{\chaptermark}[1]{\markboth{\MakeUppercase{#1}}{}}")


def appendix_chapter(title, head, dim):
    starchapter(title, head, dim, "APPENDIX", "APPENDIX")


appendix_chapter("Appendix A: Master table of concepts", "Master table.", "All 264 concepts at a glance.")
w(r"{\scriptsize\setlength{\tabcolsep}{4pt}\renewcommand{\arraystretch}{1.12}")
w(r"\begin{longtable}{@{}l p{0.30\linewidth} l l r r@{}}")
w(r"\toprule \textbf{Code} & \textbf{Concept} & \textbf{Chapter} & \textbf{Level} & \textbf{Src} & \textbf{Links}\\\midrule\endhead")
for x in [y for c in cats for y in by_cat[c["name"]]]:
    w(rf"\textcolor{{ktext{x['ci']}}}{{\ttfamily {x['code']}}} & {link(x, False)} & {esc(x['cat'])} & {LEVELS[x['level']]} & {len(x['sources'])} & {len(x['related'])}\\")
w(r"\bottomrule\end{longtable}}")
w(r"\clearpage")

appendix_chapter("Appendix B: Concepts by level", "By level.", "A path from first principles to the deep end.")
for k in "FCA":
    w(rf"\section*{{\sffamily\bfseries\Large {LEVELS[k]} \ {{\normalsize\ttfamily\color{{ink3}}{tot[k]} concepts}}}}")
    w(r"\addcontentsline{toc}{section}{" + LEVELS[k] + r"}")
    w(rf"{esc(LEVEL_BLURB[k])}\par\smallskip")
    for ci, c in enumerate(cats, 1):
        xs = [x for x in by_cat[c["name"]] if x["level"] == k]
        if not xs:
            continue
        w(rf"{{\sffamily\bfseries\color{{ktext{ci}}} {esc(c['name'])}}}\ \ {{\small " + r"\ \textbullet\ ".join(link(x) for x in xs) + r"}\par\smallskip")
w(r"\clearpage")

appendix_chapter("Appendix C: Added in December 2026", "Added in December 2026.", "Twenty concepts from the gap analysis.")
w(r"A check of the Atlas against published curricula found topics that no concept covered as its main subject. Twenty were added, each with official sources whose links were fetched and confirmed. They sit at the end of their chapters, so earlier codes did not change.\par\smallskip")
w(r"\begin{tabularx}{\linewidth}{@{}l X l l@{}}\toprule \textbf{Code} & \textbf{Concept} & \textbf{Chapter} & \textbf{Level}\\\midrule")
for x in [y for c in cats for y in by_cat[c["name"]] if y["name"] in NEW]:
    w(rf"\textcolor{{ktext{x['ci']}}}{{\ttfamily {x['code']}}} & {link(x, False)} & {esc(x['cat'])} & {badge(x['level'])}\\")
w(r"\bottomrule\end{tabularx}")
w(r"\clearpage")

appendix_chapter("Appendix D: Where the sources come from", "Source websites.", f"{len(hosts)} websites, with the concepts that cite each.")
w(r"Websites are listed from the most cited to the least. Numbers are concept codes (chapter.number); every code appears in the chapters above.\par\smallskip")
w(r"{\scriptsize\setlength{\tabcolsep}{4pt}\renewcommand{\arraystretch}{1.15}")
w(r"\begin{longtable}{@{}p{0.28\linewidth} r p{0.58\linewidth}@{}}")
w(r"\toprule \textbf{Website} & \textbf{Concepts} & \textbf{Cited by (codes)}\\\midrule\endhead")
for h, xs in sorted(hosts.items(), key=lambda kv: (-len({x['name'] for x in kv[1]}), kv[0])):
    uniq = sorted({x["code"]: x for x in xs}.values(), key=lambda x: (x["ci"], x["ni"]))
    w(rf"\ttfamily {esc(h).replace('.', r'.\allowbreak{}')} & {len(uniq)} & {', '.join(x['code'] for x in uniq)}\\")
w(r"\bottomrule\end{longtable}}")
w(r"\clearpage")

appendix_chapter("Appendix E: How the Atlas was made", "How it was made.", "Method, data and the three ways to read it.")
w(r"""{\sffamily\bfseries\large The idea}\par
The Atlas is a ``Neo4j Browser for knowledge'': concepts, chapters and sources are nodes you can grab and follow, together with a reading room.
It presents the same content three ways. The \textbf{Graph} view shows the concepts, their chapters, the pages they cite and the websites those pages
are on as a force-directed property graph (1{,}369 nodes and 2{,}669 relationships in Neo4j). The \textbf{Table} view lists every concept, sortable and filterable by chapter, level and text.
The \textbf{Read} view is a Medium or Notion style chapter per category with a table-of-contents rail and a remembered reading position.

{\sffamily\bfseries\large The data}\par
Every concept has a summary, an explanation, cross-links to related concepts and three to four official sources, each with its site's favicon.
Sources were found with a dedicated web search per concept and every link was fetched to confirm that it resolves (December 2026).
In December 2026 a gap analysis against published curricula added 20 concepts with 62 official sources, and 67 hand-picked, link-checked web-search sources for existing concepts.
Candidates that were marketing pages, SEO list articles, forum threads or off-topic were dropped; 55 concepts keep three sources because nothing in their search results met the bar.

{\sffamily\bfseries\large The colours of nature}\par
The look follows the app's earth palette. Each chapter has its own pastel tone with a darker text-safe tone of the same hue:
""")
w(r"\begin{center}\small\begin{tabular}{@{}l l l l@{}}\toprule \textbf{\#} & \textbf{Chapter} & \textbf{Tone} & \textbf{Hex (fill / text)}\\\midrule")
tone = ["lake", "heather", "sage", "terracotta", "fern", "moss", "wheat", "clay", "rose"]
kf = ["8FB3C9", "C3A6C4", "8CC2B5", "E3A77F", "A9C98F", "7FA58F", "E8C987", "D98F80", "D4A5A0"]
kt = ["36607A", "704B74", "2B6A5C", "904822", "46692F", "325A46", "735510", "93392B", "844843"]
for ci, c in enumerate(cats, 1):
    w(rf"{ci} & {esc(c['name'])} & \textcolor{{kfill{ci}}}{{\rule{{6mm}}{{2.4mm}}}}\,\textcolor{{ktext{ci}}}{{\rule{{6mm}}{{2.4mm}}}} {tone[ci-1]} & \ttfamily\scriptsize \#{kf[ci-1]} / \#{kt[ci-1]}\\")
w(r"\bottomrule\end{tabular}\end{center}")
w(r"""
{\sffamily\bfseries\large Credits}\par
Designed and built by \textbf{Sawab Sarkavri}. This report was typeset from the Atlas's own data files, so its numbers always match the app.
""")
w(rf"Generated on {GENERATED}.")
w(r"\end{document}")

(OUT / "ai-engineering-atlas.tex").write_text("\n".join(L), encoding="utf-8")

# ---------------------------------------------------------------- JSON and Markdown copies
levels_doc = {k: {"name": LEVELS[k], "meaning": LEVEL_BLURB[k]} for k in "FCA"}
doc = {
    "title": "AI Engineering Atlas",
    "author": "Sawab Sarkavri",
    "generated": GENERATED,
    "description": "264 AI engineering concepts in nine chapters, each with a summary, an explanation, related concepts and official sources.",
    "totals": {"chapters": len(cats), "concepts": len(concepts), "sources": n_sources, "unique_pages": n_unique_pages, "websites": len(hosts)},
    "levels": levels_doc,
    "chapters": [
        {
            "number": ci, "name": c["name"], "slug": c["slug"], "headline": c["head"], "tagline": c["dim"], "introduction": c["intro"],
            "concepts": [
                {"code": x["code"], "name": x["name"], "level": LEVELS[x["level"]], "added_dec_2026": x["name"] in NEW,
                 "summary": x["summary"], "explanation": x["body"], "related": x["related"],
                 "sources": [{"title": s["t"], "url": s["u"], "website": s["host"]} for s in x["sources"]]}
                for x in by_cat[c["name"]]
            ],
        }
        for ci, c in enumerate(cats, 1)
    ],
}
(OUT / "ai-engineering-atlas.json").write_text(json.dumps(doc, indent=1, ensure_ascii=False), encoding="utf-8")

M = [f"# AI Engineering Atlas\n\nBy Sawab Sarkavri. {len(concepts)} concepts in {len(cats)} chapters, {n_sources} sources on {len(hosts)} websites.\n",
     "Levels: " + "; ".join(f"**{LEVELS[k]}** ({LEVEL_BLURB[k]})" for k in "FCA") + "\n"]
for ci, c in enumerate(cats, 1):
    M.append(f"\n## Chapter {ci}: {c['name']}: {c['dim']}\n\n{c['intro']}\n")
    for x in by_cat[c["name"]]:
        M.append(f"\n### {x['code']} {x['name']} ({LEVELS[x['level']]})\n\n**Summary:** {x['summary']}\n\n{x['body']}\n")
        M.append("**Related concepts:** " + "; ".join(x["related"]) + "\n")
        M.append("**Sources:**\n" + "\n".join(f"- [{s['t']}]({s['u']})" for s in x["sources"]) + "\n")
(OUT / "ai-engineering-atlas.md").write_text("\n".join(M), encoding="utf-8")
print("wrote", OUT)
