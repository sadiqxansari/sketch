import { label } from './label.js'
const rows = await (await fetch('members.json')).json()
members.innerHTML = rows.map((r) => `<li>${label(r)}</li>`).join('')
