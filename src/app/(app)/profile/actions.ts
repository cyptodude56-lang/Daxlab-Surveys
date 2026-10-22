"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getDb, schema } from "@/db";
import { PROFILE_QUESTIONS } from "@/lib/profileQuestions";
import { getSession } from "@/lib/session";

/** Saves the profile questions form. Only known questions and listed options are accepted. */
export async function saveProfileAnswers(formData: FormData) {
  const session = await getSession();
  if (!session) redirect("/login");

  const rows = PROFILE_QUESTIONS.flatMap((q) => {
    const answer = String(formData.get(q.key) ?? "");
    return q.options.includes(answer) ? [{ userId: session.user.id, questionKey: q.key, answer }] : [];
  });

  if (rows.length) {
    const db = getDb();
    for (const row of rows) {
      await db
        .insert(schema.profileAnswer)
        .values(row)
        .onConflictDoUpdate({
          target: [schema.profileAnswer.userId, schema.profileAnswer.questionKey],
          set: { answer: row.answer, updatedAt: new Date() },
        });
    }
  }

  revalidatePath("/profile");
  revalidatePath("/earn");
  redirect("/profile?tab=questions&saved=1");
}
