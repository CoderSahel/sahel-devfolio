// Smooth scrolling starts after loading, so a link straight to a project opens there at once.
addEventListener('load', () => setTimeout(() => document.documentElement.classList.add('ready'), 300))

const main = document.querySelector('main'), rail = document.querySelector('.rail'), dot = document.querySelector('.dot'), behind = document.querySelector('.behind')
const now = document.querySelector('.now b'), project = document.querySelector('.now strong'), steps = [...document.querySelectorAll('.step')], stops = [...document.querySelectorAll('.stop')]
const trips = [...document.querySelectorAll('.trip')]
let points = [], doors = [], gates = []

// The line runs down the middle of every scene, and beside the text in a lane of its own.
function lay() {
  const base = main.getBoundingClientRect(), phone = innerWidth <= 860
  const box = el => { const r = el.getBoundingClientRect(); return { left: r.left - base.left, right: r.right - base.left, top: r.top - base.top, bottom: r.bottom - base.top, width: r.width, height: r.height } }
  const period = el => { const r = box(el); return [r.left + r.width / 2, r.bottom - r.height * .245] }
  const lane = phone ? 24 : base.width - parseFloat(getComputedStyle(document.querySelector('.start')).paddingRight) - 24
  points = [period(stops[0])]
  for (const el of main.querySelectorAll('.lane, .scene')) {
    const r = box(el), x = phone ? 24 : el.matches('.lane') ? lane : r.left + r.width / 2
    points.push([x, r.top], [x, r.bottom])
    if (el.parentElement.matches('footer')) points.splice(-2)
  }
  // Come in from the right, under the first line of the closing words. On a phone, cross over above them first.
  const stop = period(stops[1]), words = box(stops[1].parentElement)
  if (phone) points.push([24, words.top - 110], [base.width - 16, words.top - 10])
  points.push([phone ? base.width - 16 : lane, stop[1] - parseFloat(getComputedStyle(stops[1]).fontSize) * .45], stop)
  points = points.filter((p, i) => !i || p[1] > points[i - 1][1])
  gates = trips.map(trip => box(trip).top)
  doors = steps.map(step => box(step.querySelector('.scene')).top)
  const d = points.map(([x, y], i) => {
    if (!i) return `M${x} ${y}`
    const [px, py] = points[i - 1], half = (y - py) / 2
    return `C${px} ${py + half} ${x} ${y - half} ${x} ${y}`
  }).join('')
  rail.querySelectorAll('path').forEach(path => path.setAttribute('d', d))
  move()
}

// Where the line is at height y. Each piece only ever goes down, so halving the search always finds it.
function across(y) {
  const i = Math.max(1, points.findIndex(p => p[1] >= y)), [px, py] = points[i - 1], [x, ny] = points[i], half = (ny - py) / 2
  const curve = (a, b, c, d, t) => (1 - t) ** 3 * a + 3 * (1 - t) ** 2 * t * b + 3 * (1 - t) * t * t * c + t ** 3 * d
  let low = 0, high = 1
  for (let n = 0; n < 18; n++) { const t = (low + high) / 2; curve(py, py + half, ny - half, ny, t) < y ? low = t : high = t }
  return curve(px, px, x, x, low)
}

let here = null
function move() {
  const first = points[0][1], last = points.at(-1)[1], end = document.documentElement.scrollHeight - innerHeight
  const line = scrollY - main.offsetTop + innerHeight * .58, ease = Math.min(1, scrollY / 500), rest = Math.min(1, Math.max(0, (end - scrollY) / 500))
  let y = first + (line - first) * ease
  y = Math.min(last, Math.max(first, last + (y - last) * rest))
  dot.style.transform = `translate(${across(y)}px, ${y}px)`
  behind.style.clipPath = `inset(0 0 calc(100% - ${y}px) 0)`
  let at = -1
  doors.forEach((top, i) => { const inside = y >= top; steps[i].classList.toggle('here', inside); if (inside) at = i })
  // Inside a scene you are the green thing in it, so the dot steps aside.
  const scene = steps[at]?.querySelector('.scene'), hidden = scene && y > doors[at] + 4 && y < doors[at] + scene.offsetHeight - 4
  dot.style.opacity = hidden ? 0 : 1
  const trip = gates.findLastIndex(top => y >= top), begun = steps[at]?.closest('.trip') === trips[trip]
  const text = y >= last ? 'yourself again' : trip < 0 ? 'the data' : begun ? steps[at].dataset.now : trips[trip].querySelector('.you b').textContent
  if (text !== here) now.textContent = here = text
  project.textContent = trip < 0 || y >= last ? '' : trips[trip].querySelector('h2').textContent
}

if (points.findLastIndex && CSS.supports('clip-path', 'inset(0)')) {
  document.documentElement.classList.add('on')
  lay()
  new ResizeObserver(lay).observe(main)
  document.fonts.ready.then(lay)
  addEventListener('resize', lay)
  addEventListener('scroll', move, { passive: true })
}
