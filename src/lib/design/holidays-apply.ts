import type { FormModel } from "./engine";
import { holidayByKey, normalizeFx } from "./fx";

/** Apply a holiday theme to a form: colours, font, corners, page texture and background animation.
 *  Questions, text and artwork are left alone. Unknown keys do nothing. */
export function applyHoliday(d: FormModel, key: string) {
  const h = holidayByKey(key);
  if (!h) return;
  Object.assign(d.design.theme, { page: h.theme.page, card: h.theme.card, text: h.theme.text, accent: h.theme.accent, accentText: h.theme.accentText, font: h.theme.font }, h.theme.radius ? { radius: h.theme.radius } : {});
  d.design.page = h.page ? { ...h.page } : { tex: "none", texColor: "#FFFFFF", texOp: 12, texScale: 18 };
  d.design.fx = normalizeFx(h.fx);
}
