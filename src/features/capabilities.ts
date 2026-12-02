/*
 * Backend'in henuz sunmadigi islevler tek yerden okunur. Uc nokta hazir olunca ilgili deger acilir,
 * bilesene veri ve eylem verilir; ekran yerlesimi degismez. Kapali olan hicbir eylem tiklanamaz.
 */
export const CAPABILITIES = {
  /** Backend: POST /api/v1/findings/{id}/patch. */
  patch: true,
  /** Backend: POST /api/v1/patches/{id}/validate (Docker sandbox, pytest). */
  validation: true,
  /** Backend: POST /api/v1/patches/{id}/approve (PR'a oneri olarak yazar). */
  approval: true,
  /** Backend: GET/PUT /api/v1/settings/model (Model experiments sayfasi). */
  modelSelection: true,
} as const
