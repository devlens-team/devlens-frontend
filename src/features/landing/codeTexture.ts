/*
 * Mercegin arkasindaki kod, tuvale cizilip doku olarak kullanilir.
 * Kanallar renk degil anlam tasir: kirmizi = duz kod, mavi = anahtar sozcuk, yesil = hatali satir.
 * Gercek renkleri shader verir.
 */

const FLAGGED = '+     sql = f"SELECT * FROM users WHERE id={uid}"'
/** Mercegin ortasina gelecek parca. */
const FOCUS_TEXT = 'WHERE id={uid}"'

const ABOVE = [
  'def get_user(conn, uid):',
  '      # uid comes straight from the request',
  '-     sql = "SELECT * FROM users WHERE id=?"',
]
const BELOW = [
  '      return conn.execute(sql).fetchone()',
  '',
  'def count_users(conn):',
  '      row = conn.execute(COUNT).fetchone()',
  '      return row[0]',
]
const FILLER = [
  'from app.db import connect, transaction',
  'from app.models import User, Session',
  '',
  'def list_sessions(conn, user_id):',
  '      query = SESSIONS_BY_USER',
  '      return conn.execute(query, (user_id,))',
  '',
  'class UserRepository:',
  '      def __init__(self, conn):',
  '          self.conn = conn',
  '',
  '      def find(self, uid):',
  '          return get_user(self.conn, uid)',
  '',
  '@router.get("/users/{uid}")',
  'def read_user(uid: str, conn=Depends(connect)):',
  '      user = get_user(conn, uid)',
  '      if user is None:',
  '          raise NotFound(uid)',
  '      return user',
]

const KEYWORDS = /(\b(?:def|return|from|import|class|if|is|None|raise|self)\b)/

export const FONT_SIZE = 0.108
export const LINE_HEIGHT = 0.19

export interface CodeRect {
  /** Sol kenar, ust kenar, genislik, yukseklik; mercek yaricapi biriminde. */
  x: number
  top: number
  width: number
  height: number
}

const FADE_ROWS = 8

export const WIDE_RECT: CodeRect = { x: -4.8, top: 2.4, width: 9.6, height: 4.8 }
export const FOCUS_RECT: CodeRect = { x: -1.6, top: 1.0, width: 3.2, height: 2.0 }

export function drawCode(rect: CodeRect, pixelWidth: number): HTMLCanvasElement {
  const canvas = document.createElement('canvas')
  canvas.width = pixelWidth
  canvas.height = Math.round((pixelWidth * rect.height) / rect.width)
  const context = canvas.getContext('2d')
  if (!context) return canvas

  const scale = pixelWidth / rect.width
  context.fillStyle = '#000'
  context.fillRect(0, 0, canvas.width, canvas.height)
  context.globalCompositeOperation = 'lighter'
  context.textBaseline = 'middle'
  context.font = `400 ${FONT_SIZE * scale}px "JetBrains Mono", Consolas, monospace`

  const charWidth = context.measureText('0').width / scale
  const focusIndex = FLAGGED.indexOf(FOCUS_TEXT) + FOCUS_TEXT.length / 2
  const startX = -focusIndex * charWidth

  function write(text: string, x: number, y: number, color: string) {
    context!.fillStyle = color
    context!.fillText(text, (x - rect.x) * scale, (rect.top - y) * scale)
  }

  function writeCode(text: string, x: number, y: number, strength: number) {
    let offset = 0
    for (const part of text.split(KEYWORDS)) {
      const keyword = KEYWORDS.test(part)
      const level = Math.round(255 * strength)
      write(part, x + offset * charWidth, y, keyword ? `rgb(0,0,${level})` : `rgb(${level},0,0)`)
      offset += part.length
    }
  }

  // Tek bir dosya parcasi: hatali satir, cevresi ve uzaklastikca sonen birkac satir.
  // Arka planda baska sutun yoktur; derinligi isik tasir.
  for (let row = -FADE_ROWS; row <= FADE_ROWS; row++) {
    const y = row * LINE_HEIGHT
    if (row === 0) {
      write(FLAGGED, startX, y, 'rgb(0,255,0)')
      continue
    }
    const near = row > 0 ? ABOVE[ABOVE.length - row] : BELOW[-row - 1]
    const line = near ?? FILLER[(((row * 7) % FILLER.length) + FILLER.length) % FILLER.length]
    writeCode(line, startX, y, 0.95 * (1 - Math.abs(row) / (FADE_ROWS + 1)))
  }

  return canvas
}
