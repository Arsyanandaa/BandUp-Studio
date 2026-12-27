import {
  fetchLessonDetail,
  fetchLessonsBySkill,
  fetchLessonsBySkillPromise,
} from "@/services/lessonApi";

export type { ApiLessonDetail as LessonDetail, ApiLessonSummary as LessonSummary } from "@/lib/api";

export const fetchReadingLessons = () => fetchLessonsBySkill("reading");
export const fetchReadingLessonsPromise = () => fetchLessonsBySkillPromise("reading");
export const fetchReadingLesson = fetchLessonDetail;
