export function areResultsVisible(exam, now = new Date()) {
  if (!exam) return false;
  if (exam.resultsPublished === true || exam.resultRelease === 'immediate') return true;
  if (exam.resultRelease === 'scheduled' && exam.endAt && new Date(exam.endAt) <= now) return true;
  return false;
}
