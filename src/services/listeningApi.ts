import {
  fetchLessonDetail,
  fetchLessonsBySkill,
  fetchLessonsBySkillPromise,
} from "@/services/lessonApi";

export type { ApiLessonDetail as LessonDetail, ApiLessonSummary as LessonSummary } from "@/lib/api";

export const fetchListeningLessons = () => fetchLessonsBySkill("listening");
export const fetchListeningLessonsPromise = () => fetchLessonsBySkillPromise("listening");
export const fetchListeningLesson = fetchLessonDetail;
