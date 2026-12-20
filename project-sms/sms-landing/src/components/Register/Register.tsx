import { useEffect, useState } from 'react';
import './Register.css';

type Mark = 'P' | 'A' | '';

/** The week shown in the register: Monday 5 to Saturday 10 October 2026. */
const WEEK: [string, number][] = [['Mon', 5], ['Tue', 6], ['Wed', 7], ['Thu', 8], ['Fri', 9], ['Sat', 10]];
const TODAY = WEEK.length - 1;
/** Class days earlier in the month, so the student's calendar is not empty. */
const EARLIER = [1, 3];
const FIRST_WEEKDAY = 3; // 1 October 2026 is a Thursday, in a week that starts on Monday.

/** Made-up names. Eight marks each: the two earlier days, then the week. */
const CLASS: [string, string][] = [
  ['Ananya Das', 'PPPPPPP'],
  ['Rohan Gupta', 'PAPPAPP'],
  ['Meera Nayak', 'PPPAPPP'],
  ['Imran Ali', 'APPPPPA'],
  ['Kavya Reddy', 'PPPPPAP'],
];

const WORDS: Record<Mark, string> = { P: 'present', A: 'absent', '': 'not marked' };
const startMarks = () => CLASS.map(([, marks]) => [...(marks.slice(EARLIER.length) as unknown as Mark[]), '' as Mark]);

export default function Register() {
  const [marks, setMarks] = useState<Mark[][]>(startMarks);
  const [selected, setSelected] = useState(1);

  const markAll = () => setMarks((all) => all.map((row) => row.map((m, d) => (d === TODAY ? 'P' : m))));

  // The one moment of motion on load: today's column gets filled in.
  useEffect(() => {
    const id = setTimeout(markAll, 900);
    return () => clearTimeout(id);
  }, []);

  const toggle = (row: number, day: number) => {
    setSelected(row);
    setMarks((all) => all.map((r, i) => (i === row ? r.map((m, d) => (d === day ? (m === 'P' ? 'A' : 'P') : m)) : r)));
  };

  const [name, history] = CLASS[selected];
  const byDate = new Map<number, Mark>();
  EARLIER.forEach((date, i) => byDate.set(date, history[i] as Mark));
  WEEK.forEach(([, date], i) => byDate.set(date, marks[selected][i]));
  const held = [...byDate.values()].filter(Boolean);
  const present = held.filter((m) => m === 'P').length;

  return (
    <div className="reg">
      <div className="reg-sheet">
        <div className="reg-top">
          <div>
            <h2>Class 12 attendance</h2>
            <p>October 2026. Tap a mark to change it.</p>
          </div>
          <button type="button" onClick={markAll}>Mark all present</button>
        </div>
        <table>
          <thead>
            <tr>
              <th scope="col">Student</th>
              {WEEK.map(([day, date], d) => (
                <th key={date} scope="col" className={d === TODAY ? 'is-today' : ''}>
                  <span>{day}</span> {date}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {CLASS.map(([student], r) => (
              <tr key={student} className={r === selected ? 'is-selected' : ''}>
                <th scope="row">
                  <button type="button" aria-pressed={r === selected} onClick={() => setSelected(r)}>{student}</button>
                </th>
                {marks[r].map((m, d) => (
                  <td key={d} className={d === TODAY ? 'is-today' : ''}>
                    <button
                      type="button"
                      aria-label={`${student}, ${WEEK[d][0]} ${WEEK[d][1]}: ${WORDS[m]}`}
                      onClick={() => toggle(r, d)}
                    >
                      <span key={m} className={`pen pen-${m || 'none'}`} style={{ animationDelay: `${d === TODAY ? r * 90 : 0}ms` }}>
                        {m}
                      </span>
                    </button>
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="slip" aria-live="polite">
        <p className="slip-who">What {name.split(' ')[0]} sees</p>
        <p className="slip-total">
          <strong>{Math.round((present / held.length) * 100)}%</strong> attendance
        </p>
        <ol className="slip-month" aria-hidden="true">
          {Array.from({ length: 31 }, (_, i) => (
            <li key={i} className={`day-${byDate.get(i + 1) || 'none'}`} style={i ? undefined : { gridColumnStart: FIRST_WEEKDAY + 1 }}>
              {i + 1}
            </li>
          ))}
        </ol>
        <p className="slip-count">
          {present} present, {held.length - present} absent
        </p>
      </div>
      <p className="reg-note">A working sample with made-up names. The real screens are in the recordings below.</p>
    </div>
  );
}
