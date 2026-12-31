// Example 30-day plan shown by the widget. Edit this file to use your own plan.
// Each day: { headline, result, blocks: [{ start, end, kind, project, task }] }
// kind: focus | admin | review | meal | break | exercise | rest    project: learn | build | share | health | none
const PLAN30 = (() => {
  const b = (start, end, kind, project, task) => ({ start, end, kind, project, task });
  const titles = ['Set up your desk', 'Learn the basics', 'Plan a small project', 'Build the first screen', 'Fix and improve', 'Share what you made', 'Rest day'];
  const results = ['Workspace ready.', 'Notes on the basics written.', 'One-page plan done.', 'First version runs.', 'Known problems fixed.', 'One update published.', 'Recharged.'];
  const day = (i) => {
    const t = i % 7, rest = t === 6;
    return { headline: titles[t], result: results[t], blocks: rest
      ? [b('09:00', '13:00', 'rest', 'none', 'Rest.'), b('13:00', '14:00', 'meal', 'none', 'Lunch.'), b('14:00', '19:00', 'rest', 'none', 'Time off.'), b('19:00', '20:00', 'meal', 'none', 'Dinner.'), b('20:00', '21:00', 'review', 'none', 'Look at next week.')]
      : [b('09:00', '11:00', 'focus', 'learn', 'Study one topic.'), b('11:00', '11:15', 'break', 'none', 'Short break.'), b('11:15', '13:00', 'focus', 'build', 'Work on your project.'), b('13:00', '14:00', 'meal', 'none', 'Lunch.'),
         b('14:00', '16:00', 'focus', 'build', 'Keep building.'), b('16:00', '16:15', 'break', 'none', 'Short break.'), b('16:15', '17:00', 'exercise', 'health', 'Walk.'), b('17:00', '19:00', 'admin', 'share', 'Write up and share progress.'), b('19:00', '20:00', 'meal', 'none', 'Dinner.'), b('20:00', '21:00', 'review', 'none', 'Review the day.')] };
  };
  return { days: Array.from({ length: 30 }, (_, i) => day(i)) };
})();
