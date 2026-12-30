import bcrypt from "bcrypt";
import { today, reportRanges } from "./domain.js";
export async function seedDemo(db, { email = "demo@sweety.test", password = "SweetyDemo123!" } = {}) {
  const hash = await bcrypt.hash(password, 12);
  const { rows } = await db.query(
    "INSERT INTO users(name,email,password_hash) VALUES($1,$2,$3) ON CONFLICT(email) DO UPDATE SET password_hash=EXCLUDED.password_hash RETURNING id",
    ["Alex Morgan", email, hash],
  );
  const id = rows[0].id,
    date = today(),
    { monthly } = reportRanges(date);
  const days = [
    ...new Set([
      date,
      ...Array.from({ length: 8 }, (_, i) => {
        const d = new Date(date + "T00:00:00Z");
        d.setUTCDate(d.getUTCDate() - i);
        return d.toISOString().slice(0, 10);
      }),
      monthly.start,
      monthly.end,
    ]),
  ];
  const params = [], placeholders = [];
  for (const [i, day] of days.entries()) {
    const values = [
      98 + ((i * 7) % 18),
      134 + ((i * 5) % 18),
      121 + ((i * 11) % 25),
      112 + ((i * 9) % 19),
    ];
    for (const [j, slot] of [
      "morning",
      "breakfast",
      "lunch",
      "dinner",
    ].entries()) {
      if (i === 0 && j === 3) continue;
      const n = params.length;
      params.push(id, day, slot, values[j]);
      placeholders.push(`($${n + 1},$${n + 2},$${n + 3},$${n + 4})`);
    }
  }
  await db.query(
    "INSERT INTO readings(user_id,date,slot,value) VALUES " + placeholders.join(",") + " ON CONFLICT(user_id,date,slot) DO NOTHING",
    params,
  );
  return { id, email, password };
}
