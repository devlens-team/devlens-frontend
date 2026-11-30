/*
 * Backend'in henuz sunmadigi islevler tek yerden okunur. Uc nokta hazir olunca ilgili deger acilir,
 * bilesene veri ve eylem verilir; ekran yerlesimi degismez. Kapali olan hicbir eylem tiklanamaz.
 */
export const CAPABILITIES = {
  /** AI sozlesmesinde POST /v1/patch tanimli, kodda yok. */
  patch: false,
  /** Test uretimi ve sandbox dogrulamasi sozlesmede sonraki haftaya birakildi. */
  validation: false,
  /** Onay ve commit icin uc nokta yok. */
  approval: false,
  /** POST /analyses yalnizca local profilinde ve diff ister; arayuzden tekrar calistirilamaz. */
  rerun: false,
  /** Saglayici backend ayarindan gelir; secim ucu yok. */
  modelSelection: false,
} as const
