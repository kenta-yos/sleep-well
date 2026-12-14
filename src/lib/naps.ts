// 仮眠の時刻は日本時間 0時からの分（0-1439）。終了が開始より小さければ日付をまたいでいる。

export function napMinutes(start: number, end: number) {
  return (end - start + 1440) % 1440;
}

export function clock(minutes: number) {
  return `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`;
}

/** 25 → "25分", 95 → "1時間35分" */
export function napLength(minutes: number) {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return h === 0 ? `${m}分` : `${h}時間${m}分`;
}
