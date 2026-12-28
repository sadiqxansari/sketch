// Runs first in every HTML page Sketch serves (sketch/html_page.py). It is a convenience for the page, not a
// guard: the sandbox and the content policy are the guard, and the page may undo anything here.
;(() => {
	const params = new URLSearchParams(location.search)
	const root = document.documentElement
	const framed = parent !== window

	// The page's origin is opaque, so the real storage throws and takes the whole script down with it. These
	// stand-ins last as long as the page is open.
	const memory = () => {
		const kept = new Map()
		return {
			getItem: (key) => kept.get(String(key)) ?? null,
			setItem: (key, value) => void kept.set(String(key), String(value)),
			removeItem: (key) => void kept.delete(String(key)),
			clear: () => kept.clear(),
			key: (index) => [...kept.keys()][index] ?? null,
			get length() {
				return kept.size
			},
		}
	}
	for (const name of ['localStorage', 'sessionStorage'])
		Object.defineProperty(window, name, { value: memory(), configurable: true, enumerable: true })

	// A page written for Claude asks for its features through `claude.use` and is meant to carry on without one.
	window.claude ??= { use: async () => null }

	const systemDark = matchMedia('(prefers-color-scheme: dark)')
	const paint = (theme) => (root.dataset.theme = theme === 'light' || theme === 'dark' ? theme : systemDark.matches ? 'dark' : 'light')
	paint(params.get('theme') ?? params.get('pref'))
	addEventListener('message', (e) => {
		if (framed && e.source === parent && e.data?.channel === 'sketch-shell' && e.data.type === 'theme:set') paint(e.data.data?.theme)
	})

	// The viewer refuses to show another site in its frame, so a plain outside link would replace the page with an error.
	addEventListener('click', (e) => {
		const link = e.target instanceof Element && e.target.closest('a[href]')
		if (link && /^https?:$/.test(link.protocol) && link.host !== location.host) {
			link.target = '_blank'
			link.rel = 'noopener noreferrer'
		}
	})

	// What sketch-checkd reads (checkd/check-lib.mjs), in the shape boot.js reports for a prototype.
	const errors = []
	const failed = (message) => errors.push({ kind: 'runtime', message: String(message) })
	addEventListener('error', (e) => e.message && failed(e.message))
	addEventListener('unhandledrejection', (e) => failed(e.reason?.message ?? e.reason))
	document.addEventListener('securitypolicyviolation', (e) => failed(`Blocked by the page policy: ${e.effectiveDirective} ${e.blockedURI}`))
	window.__sketchGoto = async () => {}

	addEventListener('load', async () => {
		window.__sketch = { status: errors.length ? 'errors' : 'ok', errors, warnings: [], consoleErrors: [], routes: ['/'] }
		if (!framed) return

		// The prototype's own frame agent, so notes and comments pin to elements here too. Each file is one route.
		const file = location.pathname.split('/').pop()
		const path = file === 'index.html' ? '/' : `/${file}`
		const router = {
			currentRoute: { value: { fullPath: path, path, query: {}, matched: [] } },
			afterEach() {},
			getRoutes: () => [{ path }],
			push: async (to) => void (location.href = to === '/' ? 'index.html' : to.slice(1)),
		}
		const { startAgent } = await import('sketch:agent')
		startAgent({ status: 'ok', routes: [path], router, files: {}, repaint() {} })
	})
})()
