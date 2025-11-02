```markdown
# create-cstarter

Scaffold a plain Vite (JavaScript) project from GitHub-hosted templates using degit.

Quick start (after publish):
  npx create-cstarter my-app
  npx create-cstarter my-app --template basic --branch main

Options:
  --template <name>  choose template folder under templates/ in the templates repo (default: "basic")
  --branch <branch>  choose branch in templates repo (default: "main")
  --no-install       skip installing dependencies
  --no-git           skip initializing a git repository
  --yes              skip prompts (reserved)
  -h, --help         show help

Templates repo:
  The CLI downloads templates from a GitHub repository you host. By default the CLI expects templates to live at:
    github.com/<your-username>/cstarter-templates
  with a structure like:
    templates/basic/

Example:
  npx create-cstarter my-app --template basic

Development & testing locally:
  # install deps
  npm install

  # link globally for local testing
  npm link
  # then in any other folder:
  npx create-cstarter my-test-app --template basic

Publishing:
  - Ensure TEMPLATE_REPO in bin/cli.js points to your templates repo (e.g. 'ozahid7/cstarter-templates').
  - npm login
  - npm publish --access public

Notes:
  - Because templates live on GitHub, updating templates does NOT require republishing the CLI.
  - Ensure the templates repo and path templates/<name> exist and are public (or accessible).
```