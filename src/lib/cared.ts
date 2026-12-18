/**
 * ポジティブ・データ・ログ (Padesky, 1994): 「自分は相手にとって優先度が低い」と
 * いう思い込みに合わない出来事は素通りしやすいので、毎晩いくつか拾って貯める。
 * 書いた理由を忘れても読めるよう、趣旨は画面に毎回出す。
 */
export const CARED_LABEL = "大切にされたこと";
export const CARED_QUESTION = "今日、人から受け取ったものは？";
/** Cues for when nothing comes to mind. They jog memory; they do not limit what to write. */
export const CARED_HINTS = ["言葉", "時間", "誘い", "手助け", "笑い", "気づかい", "連絡"];
export const CARED_WHY =
  "断られたことは強く残るのに、来てくれた人や声をかけてくれた人はすぐ忘れてしまう。忘れやすいほうを毎日拾って、「自分を大事にしてくれる人はちゃんといる」という材料を貯めていくための記録。";
export const CARED_EXAMPLES = ["例）店長から技のコツ", "例）はやとくんから連絡", "例）みんなと長もので笑った"];

/** Several items live in one text column, one per line. */
export function splitCared(cared: string | null | undefined): string[] {
  return (cared ?? "").split("\n").map((s) => s.trim()).filter(Boolean);
}
export function joinCared(items: string[]): string {
  return items.map((s) => s.trim()).filter(Boolean).join("\n");
}
