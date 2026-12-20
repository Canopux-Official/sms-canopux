import './ShowcaseSection.css';
import { DEMOS } from '../../data/videoManifest';
import { ConnectedDemo } from './ConnectedDemo';

export default function ShowcaseSection() {
  return (
    <section className="lp-showcase" id="solutions">
      <div className="lp-container">
        <div className="showcase-header">
          <div className="section-tag glow-tag">Product Showcase</div>
          <h2 className="section-headline">Everything connected. Nothing scattered.</h2>
          <p className="section-sub center">
            Work done in the admin panel shows up in the student portal. Watch both sides of the same task.
          </p>
        </div>
        <div className="showcase-items">
          <ConnectedDemo
            title="Attendance in seconds, not hours"
            desc="Mark an entire class in one click, correct anyone who is absent, and save the day."
            steps={[
              { video: DEMOS.adminAttendance, who: 'Admin', text: 'Marks the class and saves' },
              { video: DEMOS.studentAttendance, who: 'Student', text: 'Sees it on their yearly calendar' },
            ]}
          />
          <ConnectedDemo
            reverse
            title="Post once. The right students see it."
            desc="Send a notice to everyone, or only to one class, stream or target exam. No more notices lost in group chats."
            steps={[
              { video: DEMOS.adminNotices, who: 'Admin', text: 'Posts a holiday notice' },
              { video: DEMOS.studentNotices, who: 'Student', text: 'Finds it on the notice board' },
            ]}
          />
          <ConnectedDemo
            title="Study material, sorted by class"
            desc="Organise folders by class, exam, stream and subject. Students open only what belongs to them."
            steps={[
              { video: DEMOS.adminMaterials, who: 'Admin', text: 'Creates a class and its folders' },
              { video: DEMOS.studentMaterials, who: 'Student', text: 'Opens the assignment and its due date' },
            ]}
          />
          <ConnectedDemo
            reverse
            title="Academics & results, end-to-end"
            desc="From creating tests to entering marks and publishing results, the entire academic cycle is handled within one clean interface."
            steps={[{ video: DEMOS.adminMarks, who: 'Admin', text: 'Creates a test and enters marks' }]}
          />
        </div>
      </div>
    </section>
  );
}
