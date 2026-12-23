# Pantry — Recipe Library

Read-only static build of the Pantry recipe collection, served with GitHub Pages.

**Live:** https://tejasnavada.github.io/pantry/

This is the recipes page only. There is no stock checking, nothing is decremented when you
cook, and edits or substitutions are not saved — those live in the local app.

## Rebuild

From the local `pantry/` project:

    python tools/build_pages.py

Then copy `pagebuild/` over this repository and push to `main`. Pages deploys the branch root.
