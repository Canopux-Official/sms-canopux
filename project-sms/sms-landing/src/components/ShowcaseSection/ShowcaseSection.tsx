import './ShowcaseSection.css';
import { DEMOS } from '../../data/videoManifest';
import { ConnectedDemo } from './ConnectedDemo';

export default function ShowcaseSection() {
  return (
    <section className="flow band" id="students">
      <div className="wrap">
        <div className="showcase-header">
          <h2>You do it once. Your students can see it.</h2>
          <p className="lede">
            What you save in the admin panel appears in the student portal. Watch both sides of the same job.
          </p>
        </div>
        <div className="showcase-items">
          <ConnectedDemo
            title="Attendance"
            desc="Mark the whole class present in one click, change anyone who is absent and save the day."
            steps={[
              { video: DEMOS.adminAttendance, who: 'Admin', text: 'Marks the class and saves' },
              { video: DEMOS.studentAttendance, who: 'Student', text: 'Sees it on their yearly calendar' },
            ]}
          />
          <ConnectedDemo
            reverse
            title="Notices"
            desc="Send a notice to everyone, or only to one class, stream or target exam."
            steps={[
              { video: DEMOS.adminNotices, who: 'Admin', text: 'Posts a holiday notice' },
              { video: DEMOS.studentNotices, who: 'Student', text: 'Finds it on the notice board' },
            ]}
          />
          <ConnectedDemo
            title="Study material"
            desc="Keep folders by class, exam, stream and subject. Students open only what belongs to them."
            steps={[
              { video: DEMOS.adminMaterials, who: 'Admin', text: 'Creates a class and its folders' },
              { video: DEMOS.studentMaterials, who: 'Student', text: 'Opens the assignment and its due date' },
            ]}
          />
          <ConnectedDemo
            reverse
            title="Tests and results"
            desc="Create a test, enter marks and publish. Percentage and rank are worked out for you, and students see the result once you publish it."
            steps={[{ video: DEMOS.adminMarks, who: 'Admin', text: 'Creates a test and enters marks' }]}
          />
        </div>
      </div>
    </section>
  );
}
