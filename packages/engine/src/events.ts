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
      speed: number // kecepatan awal bola
      idealSpeed: number // kecepatan yang pas untuk jarak itu (bobot ideal)
      stance: number // 0..1, sudut badan terhadap arah operan
      through: boolean // dibidik ke ruang di depan penerima
      pressed: boolean // lawan dalam 1,8 m dari pengoper
      clearance: number // jarak lawan terdekat ke jalur bola sebenarnya (m), gerak lawan dihitung
      from: Vec // posisi bola saat dilepas
      aim: Vec // titik yang dibidik
      players: Vec[] // posisi semua pemain saat dilepas
      react: number[] // detik sampai tiap pemain mengubah keputusan geraknya setelah operan, diisi `Recorder`
      closest: number[] // jarak terdekat tiap pemain ke bola selama meluncur, diisi `Recorder`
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
      speed: number // kecepatan awal bola
      charge: number // 0..1, muatan tenaga
      stance: number // 0..1, sudut badan terhadap arah tembakan
    }
  | { type: 'tekel'; by: number; menang: boolean }
  | { type: 'tipuan'; by: number; bersih: boolean }
  | { type: 'tekelMulai'; by: number; terhalang: boolean } // menerjang walau badan lawan menghalangi
  | { type: 'penguasaan'; by: number; hilang: boolean } // akhir satu penguasaan, diisi `Recorder`
  | { type: 'pilihanOperan'; by: number; ada: boolean } // cuplikan, diisi `Recorder`
  | { type: 'penutupTerakhir'; by: number; jarak: number } // cuplikan, diisi `Recorder`
  | { type: 'tenaga'; by: number; energi: number } // cuplikan berkala, diisi `Recorder`
  | { type: 'tekanMulai'; by: number; carrier: number }
  | { type: 'rebut'; by: number; carrier: number }
  | { type: 'kontrol'; by: number; bersih: boolean }

export type EventLog = GameEvent[]
