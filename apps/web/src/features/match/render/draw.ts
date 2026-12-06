import {
  awarenessOf,
  isAware,
  type MatchState,
  mouthsOf,
  type Player,
  pressProgress,
  type Team,
  TUNING,
  type Vec,
} from '@bola/engine'

/** Ruang di kiri-kanan lapangan untuk gawang, dalam meter. */
export const MARGIN = 1.5
export const VIEW = {
  width: TUNING.pitch.length + MARGIN * 2,
  height: TUNING.pitch.width + MARGIN * 2,
}

/** Pemain dan bola digambar sedikit lebih besar dari ukuran aslinya agar terbaca di lapangan besar. */
const SHOW = { player: 1.2, ball: 2, ballMin: 0.22 }

const circle = (ctx: CanvasRenderingContext2D, x: number, y: number, r: number) => {
  ctx.beginPath()
  ctx.arc(x, y, r, 0, Math.PI * 2)
}

const COLORS: Record<Team, { base: string; shield: string }> = {
  home: { base: '#3b82f6', shield: '#1d4ed8' },
  away: { base: '#ef4444', shield: '#b91c1c' },
}

/** Warna cincin pemain manusia: [tombol utama, tombol orang kedua]. */
const RINGS = ['#ffffff', '#facc15']

const drawPlayer = (ctx: CanvasRenderingContext2D, player: Player, ring: string | null) => {
  const r = TUNING.player.radius * SHOW.player
  const { x, y } = player.position
  ctx.strokeStyle = '#ffffff'
  ctx.lineWidth = 0.06

  // cincin menandai pemain yang sedang dikendalikan manusia
  if (ring) {
    ctx.strokeStyle = ring
    circle(ctx, x, y, r + 0.18)
    ctx.stroke()
    ctx.strokeStyle = '#ffffff'
  }

  ctx.save()
  ctx.translate(x, y)
  ctx.rotate(player.facing)
  ctx.globalAlpha = player.state === 'stunned' ? 0.5 : 1
  if (player.state === 'tackle') {
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(r - 0.1, -0.1, TUNING.tackle.footDistance - r + 0.35, 0.2)
  }
  const color = COLORS[player.team]
  ctx.fillStyle = player.state === 'shield' ? color.shield : color.base
  circle(ctx, 0, 0, r)
  ctx.fill()
  if (player.state === 'shield') ctx.stroke()
  ctx.fillStyle = '#ffffff'
  ctx.beginPath()
  ctx.moveTo(r + 0.18, 0)
  ctx.lineTo(r - 0.08, -0.17)
  ctx.lineTo(r - 0.08, 0.17)
  ctx.fill()
  ctx.restore()

  // nomor pemain dalam tim, selalu tegak
  ctx.fillStyle = '#ffffff'
  ctx.font = 'bold 0.34px sans-serif'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText(String(player.slot + 1), x, y + 0.02)

  // batang tenaga di bawah pemain
  ctx.fillStyle = '#00000066'
  ctx.fillRect(x - 0.5, y + 0.68, 1, 0.12)
  ctx.fillStyle = player.exhausted ? '#f87171' : player.energy < 0.3 ? '#fb923c' : '#a3e635'
  ctx.fillRect(x - 0.5, y + 0.68, player.energy, 0.12)

  if (player.charging) {
    ctx.fillStyle = '#00000066'
    ctx.fillRect(x - 0.5, y - 0.85, 1, 0.14)
    ctx.fillStyle = '#facc15'
    ctx.fillRect(x - 0.5, y - 0.85, player.charge, 0.14)
  }
}

const drawAwareness = (ctx: CanvasRenderingContext2D, player: Player, opponent: Player) => {
  const { radius, angle } = awarenessOf(player, opponent.position)
  const { x, y } = player.position
  ctx.save()
  ctx.beginPath()
  ctx.rect(0, 0, TUNING.pitch.length, TUNING.pitch.width)
  ctx.clip()
  ctx.beginPath()
  ctx.moveTo(x, y)
  ctx.arc(x, y, radius, player.facing - angle / 2, player.facing + angle / 2)
  ctx.closePath()
  ctx.globalAlpha = isAware(player, opponent.position) ? 0.25 : 0.1
  ctx.fillStyle = COLORS[player.team].base
  ctx.fill()
  ctx.restore()
}

/** Busur yang terisi selama press, penuh berarti bola direbut. */
const drawPress = (ctx: CanvasRenderingContext2D, player: Player, carrier: Player) => {
  const progress = pressProgress(player, carrier)
  if (progress === 0) return
  ctx.strokeStyle = '#facc15'
  ctx.lineWidth = 0.1
  ctx.beginPath()
  const start = -Math.PI / 2
  const { x, y } = player.position
  ctx.arc(x, y, TUNING.player.radius * SHOW.player + 0.32, start, start + progress * Math.PI * 2)
  ctx.stroke()
}

const nearestOpponent = (players: readonly Player[], player: Player): Player | null => {
  let best: Player | null = null
  let bestGap = Number.POSITIVE_INFINITY
  for (const rival of players) {
    if (rival.team === player.team) continue
    const gap = Math.hypot(
      rival.position.x - player.position.x,
      rival.position.y - player.position.y,
    )
    if (gap < bestGap) {
      best = rival
      bestGap = gap
    }
  }
  return best
}

export const draw = (
  ctx: CanvasRenderingContext2D,
  state: MatchState,
  scale: number,
  options: {
    controlled: readonly number[] // indeks pemain manusia, urut: tombol utama, orang kedua
    passLines: readonly { from: Vec; to: Vec; safe: boolean; through: boolean }[]
    showAwareness: boolean
  },
) => {
  const { length, width } = TUNING.pitch
  const { ball } = state

  ctx.setTransform(scale, 0, 0, scale, 0, 0)
  ctx.clearRect(0, 0, VIEW.width, VIEW.height)
  ctx.translate(MARGIN, MARGIN) // setelah ini semua koordinat dalam meter

  ctx.fillStyle = '#2f6b34'
  ctx.fillRect(0, 0, length, width)
  ctx.strokeStyle = '#d8ead0'
  ctx.lineWidth = 0.06
  ctx.strokeRect(0, 0, length, width)
  // garis tengah ada di tepi kiri (x = 0): hanya separuh lingkaran tengah yang terlihat
  ctx.beginPath()
  ctx.arc(0, width / 2, 9.15, -Math.PI / 2, Math.PI / 2)
  ctx.stroke()
  // kotak penalti (40,32 x 16,5 m), kotak 6 yard (18,32 x 5,5 m), titik dan busur penalti di gawang besar
  const box = (depth: number, span: number) => {
    ctx.strokeRect(length - depth, (width - span) / 2, depth, span)
  }
  box(16.5, 40.32)
  box(5.5, 18.32)
  circle(ctx, length - 11, width / 2, 0.15)
  ctx.fill()
  ctx.beginPath()
  const arcAngle = Math.acos((16.5 - 11) / 9.15)
  ctx.arc(length - 11, width / 2, 9.15, Math.PI - arcAngle, Math.PI + arcAngle)
  ctx.stroke()

  // gawang besar (milik merah, diserang biru) dan dua gawang kecil di garis tengah (diserang merah)
  for (const team of ['home', 'away'] as const) {
    for (const mouth of mouthsOf(team)) {
      const depth = team === 'home' ? 1.2 : 0.8
      const x = team === 'home' ? mouth.x : mouth.x - depth
      ctx.fillStyle = team === 'home' ? '#ffffff22' : '#ef444433'
      ctx.fillRect(x, mouth.low, depth, mouth.high - mouth.low)
      ctx.strokeStyle = team === 'home' ? '#d8ead0' : '#ef4444'
      ctx.strokeRect(x, mouth.low, depth, mouth.high - mouth.low)
    }
  }
  ctx.strokeStyle = '#d8ead0'

  if (options.showAwareness) {
    for (const player of state.players) {
      const opponent = nearestOpponent(state.players, player)
      if (opponent) drawAwareness(ctx, player, opponent)
    }
  }
  ctx.save()
  ctx.setLineDash([0.25, 0.2])
  ctx.strokeStyle = '#ffffff88'
  ctx.lineWidth = 0.05
  for (const { from, to, safe, through } of options.passLines) {
    ctx.strokeStyle = safe ? '#ffffff88' : '#f8717199'
    ctx.beginPath()
    ctx.moveTo(from.x, from.y)
    ctx.lineTo(to.x, to.y)
    ctx.stroke()
    // terobosan: titik tujuan di ruang kosong ditandai
    if (through) {
      ctx.setLineDash([])
      ctx.beginPath()
      ctx.arc(to.x, to.y, 0.35, 0, Math.PI * 2)
      ctx.stroke()
      ctx.setLineDash([0.25, 0.2])
    }
  }
  ctx.restore()

  for (const [index, player] of state.players.entries()) {
    const human = options.controlled.indexOf(index)
    drawPlayer(ctx, player, RINGS[human] ?? null)
  }
  const carrier = state.controller !== null ? state.players[state.controller] : undefined
  if (carrier) {
    for (const player of state.players) {
      if (player !== carrier && player.team !== carrier.team) drawPress(ctx, player, carrier)
    }
  }

  ctx.fillStyle = '#fbbf24'
  circle(
    ctx,
    ball.position.x,
    ball.position.y,
    Math.max(SHOW.ballMin, TUNING.ball.radius * SHOW.ball),
  )
  ctx.fill()
}
