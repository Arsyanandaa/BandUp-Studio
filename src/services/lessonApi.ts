import { getLesson, getLessons, type ApiLessonDetail, type ApiLessonSummary } from "@/lib/api";

export async function fetchLessonsBySkill(skill: string): Promise<ApiLessonSummary[]> {
  const lessons = await getLessons();
  return lessons.filter((lesson) => lesson.skill === skill);
}

export function fetchLessonsBySkillPromise(skill: string): Promise<ApiLessonSummary[]> {
  return new Promise((resolve, reject) => {
    getLessons()
      .then((lessons) => resolve(lessons.filter((lesson) => lesson.skill === skill)))
      .catch(reject);
  });
}

export async function fetchLessonDetail(id: number): Promise<ApiLessonDetail> {
  return getLesson(id);
}
