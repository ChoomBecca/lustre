# Lustre

A small mineral database: 96 minerals with flashcards, a searchable list, a periodic table and a tool to identify unknown samples.

**https://choombecca.github.io/lustre/**

<p>
  <img src="docs/1.png" width="49%" alt="Flashcard decks">
  <img src="docs/2.png" width="49%" alt="Mineral list">
  <img src="docs/3.png" width="49%" alt="Periodic table">
  <img src="docs/4.png" width="49%" alt="Mineral identification">
</p>

Every mineral has its own link, e.g. [`#/list/quartz`](https://choombecca.github.io/lustre/#/list/quartz).

## Tools

| Command | What it does |
| --- | --- |
| `python3 tools/serve.py` | Local preview at http://localhost:8080 |
| `python3 tools/photos.py` | Fetches missing photos from Wikimedia Commons, with author and license |
| `python3 tools/hires.py beryl` | Collects previews of other photos for a mineral in `_new/` |

Photos are from Wikimedia Commons. Author, license and changes are listed in [`data/minerals.csv`](data/minerals.csv).
