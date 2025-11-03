#!/usr/bin/env node
/**
 * create-cstarter CLI (JavaScript) - defaults branch to create-c-starter
 * Usage:
 *   TEMPLATE_REPO=ozahid7/C-starter node bin/cli.js <project-name> [--template basic] [--branch create-c-starter] [--no-install] [--no-git]
 */

const path = require("path")
const fs = require("fs-extra")
const { execSync } = require("child_process")
const minimist = require("minimist")
const validate = require("validate-npm-package-name")
const degit = require("degit")

const DEFAULT_TEMPLATE = "basic"
// default branch changed to create-c-starter; can be overridden via --branch or env TEMPLATE_BRANCH
const DEFAULT_BRANCH = process.env.TEMPLATE_BRANCH || "feat/create-c-starter"
// default repo can be overridden via env TEMPLATE_REPO
const TEMPLATE_REPO = process.env.TEMPLATE_REPO || "ozahid7/C-starter"

function tryCommand(cmd) {
	try {
		execSync(cmd, { stdio: "ignore" })
		return true
	} catch {
		return false
	}
}

async function copyLocalTemplateIfExists(templateName, targetDir) {
	const localTemplate = path.resolve(
		__dirname,
		"..",
		"templates",
		templateName
	)
	if (await fs.pathExists(localTemplate)) {
		console.log(`Falling back to local template at ${localTemplate}`)
		await fs.copy(localTemplate, targetDir)
		return true
	}
	return false
}

async function updatePackageName(targetDir, projectName) {
	const pkgPath = path.join(targetDir, "package.json")
	if (await fs.pathExists(pkgPath)) {
		try {
			const pkg = await fs.readJSON(pkgPath)
			pkg.name = projectName
			await fs.writeJSON(pkgPath, pkg, { spaces: 2 })
		} catch (err) {
			console.warn(
				"Could not update package.json name:",
				err.message || err
			)
		}
	}
}

async function initGit(targetDir) {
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
			err.message || err
		)
	}
}

async function installDeps(targetDir) {
	try {
		const usePnpm = tryCommand("pnpm --version")
		const useYarn = !usePnpm && tryCommand("yarn --version")
		if (usePnpm) {
			console.log("Using pnpm to install dependencies...")
			execSync("pnpm install", { cwd: targetDir, stdio: "inherit" })
		} else if (useYarn) {
			console.log("Using yarn to install dependencies...")
			execSync("yarn install", { cwd: targetDir, stdio: "inherit" })
		} else {
			console.log("Using npm to install dependencies...")
			execSync("npm install", { cwd: targetDir, stdio: "inherit" })
		}
	} catch (err) {
		console.warn(
			"Dependency install failed. Run the install command manually inside the project folder.",
			err.message || err
		)
	}
}

async function main() {
	const argv = minimist(process.argv.slice(2), {
		boolean: ["install", "git"],
		alias: { i: "install", g: "git" },
		default: {
			install: true,
			git: true,
			template: DEFAULT_TEMPLATE,
			branch: DEFAULT_BRANCH,
		},
	})

	const projectName = argv._[0]
	if (!projectName) {
		console.error(
			"Usage: create-cstarter <project-name> [--template basic] [--branch <branch>] [--no-install] [--no-git]"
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

	if (!TEMPLATE_REPO || TEMPLATE_REPO.indexOf("/") === -1) {
		console.error(
			'TEMPLATE_REPO is not set correctly. It must be "owner/repo" (e.g. "ozahid7/C-starter").'
		)
		console.error("Current TEMPLATE_REPO:", TEMPLATE_REPO)
		process.exit(1)
	}

	const sourcePath = `templates/${templateName}`
	const source = `${TEMPLATE_REPO}/${sourcePath}#${branch}`

	console.log(`Creating a new C'starter project in Your folder ...`)

	let degitFailed = false
	try {
		const emitter = degit(source, {
			cache: false,
			force: true,
			verbose: false,
		})
		await emitter.clone(targetDir)
	} catch (err) {
		degitFailed = true
		console.error(
			"Failed to download template from GitHub:",
			err && err.message ? err.message : err
		)
		console.error(
			"Likely causes: wrong owner/repo, missing templates/<name> path, wrong branch, or private repo."
		)
		console.error("")
		console.error("Try these diagnostics:")
		console.error(
			`  1) Confirm URL in browser: https://github.com/${TEMPLATE_REPO}/tree/${branch}/${sourcePath}`
		)
		console.error(
			`  2) Try degit manually: npx degit '${TEMPLATE_REPO}/${sourcePath}#${branch}' ./tmp-template`
		)
		console.error("  3) If private repo: export GITHUB_TOKEN=ghp_xxx")
	}

	if (degitFailed) {
		const copied = await copyLocalTemplateIfExists(templateName, targetDir)
		if (!copied) {
			console.error(
				"No local template to fall back to. Ensure your templates repo exists and try the diagnostic steps above."
			)
			process.exit(1)
		}
	}

	await updatePackageName(targetDir, projectName)

	if (argv.git) {
		await initGit(targetDir)
	} else {
		console.log("Skipping git initialization (--no-git).")
	}

	if (argv.install) {
		await installDeps(targetDir)
	} else {
		console.log("Skipping dependency installation (--no-install).")
	}

	console.log("\nDone.\nNext steps:")
	console.log(`  cd ${projectName}`)
	if (!argv.install) console.log("  npm install   # or pnpm install / yarn")
	console.log("  npm run dev")
	process.exit(0)
}

main().catch((err) => {
	console.error(err && err.message ? err.message : err)
	process.exit(1)
})
