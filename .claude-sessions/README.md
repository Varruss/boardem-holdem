# Session logs

These are the Claude Code session transcripts from building Board'em Hold'em, from October to December 2026. Each `.jsonl` file is one session, one JSON record per line: my messages, Claude's replies, and the commands and tools Claude ran. Together they are the record of how the game was built by directing Claude Code.

## Cleaned before publication

The logs were cleaned before they were made public. Each removed item was replaced by a short placeholder in square brackets that says what was there, and nothing else was changed. Every line is still valid JSON. What was removed:

- `[Firebase API key]`: the game's Firebase web key
- `[CS 124 reporting token]`, `[CS 124 lesson token]`: private links from the course the game started in
- `[home folder]`, `[username]`: my home folder path and computer username
- `[email address]`: every email address
- `[my name]`, `[classmate's name]`, `[instructor's name]`, `[course]`: people's names, and a course from an earlier idea
- `[personal detail removed]`, and `[reply removed: it repeated a personal detail]` where a reply echoed one: personal things I mentioned in passing
- `[CS 124 course text removed]`, `[CS 124 lesson text removed]`, `[classmate's feedback removed]`, `[pasted Firebase config removed]`: text pasted or fetched from elsewhere
- `[image removed]`, `[image data removed]`: screenshots and attached images

One session, an early prototype for a different app built from a real course syllabus, was left out entirely.
