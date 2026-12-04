/**
 * Catatan kejadian untuk mengukur atribut dari apa yang terjadi saat aksi dilakukan, bukan dari
 * skor akhir. `step` hanya menulis jika diberi daftar `log`; perilaku permainan tidak berubah.
 * Semua pemain disebut dengan indeksnya di `MatchState.players`.
 */
import type { Vec } from './math'

export type PassResult = 'sampai' | 'dipotong' | 'kembali' | 'lepas'

export type GameEvent =
  | {
      type: 'operan'
      by: number
      to: number // rekan yang dituju
      ideal: number // arah ke sasaran (radian)
      actual: number // arah bola sebenarnya, sudah dengan galat
      distance: number
      through: boolean // dibidik ke ruang di depan penerima
      pressed: boolean // lawan dalam 1,8 m dari pengoper
      result: PassResult | null // diisi `Recorder` setelah operan selesai
      receiver: number | null // pemain yang menguasai bola sesudahnya
    }
  | {
      type: 'tembak'
      by: number
      from: Vec
      velocity: Vec
      ideal: number
      actual: number
      pressure: number // 0..1, ditekan lawan
    }
  | { type: 'tekel'; by: number; menang: boolean }
  | { type: 'tekanMulai'; by: number; carrier: number }
  | { type: 'rebut'; by: number; carrier: number }
  | { type: 'kontrol'; by: number; bersih: boolean }

export type EventLog = GameEvent[]
