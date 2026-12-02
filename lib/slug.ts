/**
 * Slug descriptivo de una ficha: nombre-marca-referencia.
 *
 * Minúsculas, sin tildes ni caracteres especiales; la arroba de MAK@RENA se
 * resuelve como "a". La referencia queda dentro del slug y el identificador
 * interno del producto no cambia, así que los datos, el carrito y el mensaje
 * de WhatsApp siguen funcionando igual.
 *
 * Sin dependencias a propósito: `next.config.ts` lo importa para generar las
 * redirecciones 301 y allí no hay alias de rutas ni importación de JSON.
 */
export function slugify(s: string): string {
  return s
    .replace(/@/g, "a")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/ñ/g, "n")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .replace(/-{2,}/g, "-");
}

export function productSlug(name: string, brandName: string, reference: string | null | undefined): string {
  return [slugify(name), slugify(brandName), reference ? slugify(reference) : ""].filter(Boolean).join("-");
}
