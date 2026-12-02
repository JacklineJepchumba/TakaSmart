/**
 * Message templates (docs section 8). One English and one Swahili version each, with
 * {placeholders}, so they can later be submitted for WhatsApp approval.
 * The Swahili text is a draft for native-speaker review.
 */
export type Lang = "en" | "sw";

export const TEMPLATES = {
  welcome: {
    en: "Welcome to TakaSmart, {name}! Scan your green liner QR any time to ask what goes where.",
    sw: "Karibu TakaSmart, {name}! Changanua QR ya mfuko wako wa kijani wakati wowote kuuliza kitu kinaenda wapi.",
  },
  reminder_evening: {
    en: "Green liner collection is tomorrow at {time}. Please put your liner out tonight.",
    sw: "Mfuko wa kijani utachukuliwa kesho saa {time}. Tafadhali uweke nje usiku huu.",
  },
  reminder_morning: {
    en: "Collection is today at {time}. Your green liner is ready?",
    sw: "Ukusanyaji ni leo saa {time}. Mfuko wako wa kijani uko tayari?",
  },
  nudge_inactive: {
    en: "We have not seen organics from you in two weeks. Want a quick sorting guide? Reply GUIDE.",
    sw: "Hatujapokea mabaki ya kikaboni kutoka kwako kwa wiki mbili. Unataka mwongozo mfupi? Jibu MWONGOZO.",
  },
  impact_after_pickup: {
    en: "Thank you! Your household helped divert {kg} kg of organics this month. Your estate diverted {estate_kg} kg. Estimated compost after processing: roughly {low} to {high} kg.",
    sw: "Asante! Kaya yako imesaidia kuelekeza kilo {kg} za mabaki ya kikaboni mwezi huu. Mtaa wenu umeelekeza kilo {estate_kg}. Mboji inayokadiriwa baada ya usindikaji: takriban kilo {low} hadi {high}.",
  },
  contamination_first: {
    en: "Your green liner today had {item}. {item_cap} does not go in green; please use {stream}. No problem, this is just a tip!",
    sw: "Mfuko wako wa kijani leo ulikuwa na {item}. {item_cap} haiendi kwenye kijani; tafadhali tumia {stream}. Usijali, ni ushauri tu!",
  },
  contamination_warning: {
    en: "Warning: your green liner had contamination again ({item}). Please check the sorting guide so your organics can count.",
    sw: "Onyo: mfuko wako wa kijani ulikuwa na uchafu tena ({item}). Tafadhali angalia mwongozo ili mabaki yako yahesabiwe.",
  },
  credit_earned: {
    en: "Compost credits added: KES {amount}. Your balance is KES {balance}.",
    sw: "Mikopo ya mboji imeongezwa: KES {amount}. Salio lako ni KES {balance}.",
  },
  redemption_approved: {
    en: "Your request for {reward} is approved. We will arrange delivery.",
    sw: "Ombi lako la {reward} limekubaliwa. Tutapanga kukuletea.",
  },
  redemption_rejected: {
    en: "Your request for {reward} could not be approved this time. Your credits have not been used.",
    sw: "Ombi lako la {reward} halikuweza kukubaliwa safari hii. Mikopo yako haijatumika.",
  },
  otp: {
    en: "Your TakaSmart code is {code}. It expires in 10 minutes. Don't share it.",
    sw: "Nambari yako ya TakaSmart ni {code}. Itaisha baada ya dakika 10. Usiishiriki.",
  },
} as const satisfies Record<string, Record<Lang, string>>;

export type TemplateKey = keyof typeof TEMPLATES;

/** Fills {placeholders}. Unknown placeholders are left visible so a missing value is easy to spot. */
export function render(key: TemplateKey, lang: Lang, vars: Record<string, string | number> = {}): string {
  return TEMPLATES[key][lang].replace(/\{(\w+)\}/g, (m, name: string) => (name in vars ? String(vars[name]) : m));
}

/** Names of the liners as used inside messages. */
export const STREAM_NAMES: Record<string, Record<Lang, string>> = {
  green: { en: "the green liner", sw: "mfuko wa kijani" },
  blue: { en: "the blue liner", sw: "mfuko wa bluu" },
  black: { en: "the black liner", sw: "mfuko mweusi" },
  hazardous: { en: "the hazardous drop-off", sw: "mahali pa taka hatari" },
};
