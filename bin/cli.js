#!/usr/bin/env node
/**
 * create-cstarter CLI (JavaScript)
 *
 * Approach A: templates are hosted on GitHub and copied with degit.
 *
 * Edit TEMPLATE_REPO to point to your templates repository, e.g. 'ozahid7/cstarter-templates'.
 *
 * Usage:
 *   create-cstarter <project-name> [--template basic] [--branch main] [--no-install] [--no-git] [--yes]
 */

const path = require("path")
const fs = require("fs-extra")
const { execSync } = require("child_process")
const minimist = require("minimist")
const validate = require("validate-npm-package-name")
const degit = require("degit")
const execa = require("execa")

const TEMPLATE_REPO = "ozahid7/C-starter" // <<< REPLACE with your GitHub templates repo
const DEFAULT_TEMPLATE = "basic"
const DEFAULT_BRANCH = "create-c-starter"

async function main() {
	const argv = minimist(process.argv.slice(2), {
		boolean: ["install", "git", "yes", "help"],
		alias: { i: "install", g: "git", y: "yes", h: "help" },
		default: {
			install: true,
			git: true,
			yes: false,
			template: DEFAULT_TEMPLATE,
			branch: DEFAULT_BRANCH,
		},
	})

	if (argv.help) {
		printHelp()
		process.exit(0)
	}

	const projectName = argv._[0]
	if (!projectName) {
		console.error(
			"Usage: create-cstarter <project-name> [--template basic] [--branch main] [--no-install] [--no-git] [--yes]"
		)
		process.exit(1)
	}

	if (!validate(projectName).validForNewPackages) {
		console.error("Invalid project name:", projectName)
		process.exit(1)
	}

	const templateName = String(argv.template || DEFAULT_TEMPLATE)
	const branch = String(argv.branch || DEFAULT_BRANCH)

	const targetDir = path.resolve(process.cwd(), projectName)
	if (fs.existsSync(targetDir) && fs.readdirSync(targetDir).length > 0) {
		console.error("Target directory exists and is not empty:", targetDir)
		process.exit(1)
	}

	const sourcePath = `templates/${templateName}`
	const source = `${TEMPLATE_REPO}/${sourcePath}#${branch}`

	console.log(`Scaffolding '${projectName}' from ${source} into ${targetDir}`)

	try {
		const emitter = degit(source, {
			cache: false,
			force: true,
			verbose: false,
		})
		await emitter.clone(targetDir)
	} catch (err) {
		console.error(
			"Failed to download template from GitHub:",
			err && err.message ? err.message : err
		)
		console.error(
			"Ensure TEMPLATE_REPO is set correctly and the template path exists: templates/<name>"
		)
		process.exit(1)
	}

	// Update package.json name if present
	const pkgPath = path.join(targetDir, "package.json")
	if (await fs.pathExists(pkgPath)) {
		try {
			const pkg = await fs.readJson(pkgPath)
			pkg.name = projectName
			await fs.writeJson(pkgPath, pkg, { spaces: 2 })
		} catch (err) {
			console.warn(
				"Warning: failed to update package.json name:",
				err && err.message ? err.message : err
			)
		}
	}

	// Initialize git
	if (argv.git) {
		try {
			execSync("git init", { cwd: targetDir, stdio: "ignore" })
			execSync("git add -A", { cwd: targetDir, stdio: "ignore" })
			execSync(
				'git commit -m "Initial commit from create-cstarter template"',
				{ cwd: targetDir, stdio: "ignore" }
			)
			console.log("Initialized git repository.")
		} catch (err) {
			console.warn(
				"Git initialization failed (is git installed?):",
				err && err.message ? err.message : err
			)
		}
	} else {
		console.log("Skipping git initialization (--no-git).")
	}

	// Install dependencies unless disabled
	if (argv.install) {
		try {
			const usePnpm = tryCommand("pnpm --version")
			const useYarn = !usePnpm && tryCommand("yarn --version")

			if (usePnpm) {
				console.log("Using pnpm to install dependencies...")
				await execa("pnpm", ["install"], {
					cwd: targetDir,
					stdio: "inherit",
				})
			} else if (useYarn) {
				console.log("Using yarn to install dependencies...")
				await execa("yarn", { cwd: targetDir, stdio: "inherit" })
			} else {
				console.log("Using npm to install dependencies...")
				await execa("npm", ["install"], {
					cwd: targetDir,
					stdio: "inherit",
				})
			}
		} catch (err) {
			console.warn(
				"Dependency installation failed. You can run the install command manually inside the project folder.",
				err && err.message ? err.message : err
			)
		}
	} else {
		console.log("Skipping dependency installation (--no-install).")
	}

	console.log("\nDone.\nNext steps:")
	console.log(`  cd ${projectName}`)
	if (!argv.install) console.log("  npm install   # or pnpm install / yarn")
	console.log("  npm run dev")
}

function tryCommand(cmd) {
	try {
		execSync(cmd, { stdio: "ignore" })
		return true
	} catch {
		return false
	}
}

function printHelp() {
	console.log(`
create-cstarter

Scaffold a new plain Vite (JS) project from GitHub-hosted templates (degit).

Usage:
  create-cstarter <project-name> [--template basic] [--branch main] [--no-install] [--no-git] [--yes]

Options:
  --template <name>  choose template folder under templates/ in the templates repo (default: "basic")
  --branch <branch>  choose branch in templates repo (default: "main")
  --no-install       skip installing dependencies
  --no-git           skip initializing a git repository
  --yes              skip prompts (reserved)
  -h, --help         show help

Important:
  Edit bin/cli.js TEMPLATE_REPO to point to your templates repo, e.g. 'ozahid7/cstarter-templates'.
`)
}

main().catch((err) => {
	console.error(err)
	process.exit(1)
})
