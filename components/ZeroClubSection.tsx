export function ZeroClubSection() {
  return (
<section className="zc-section" id="zero-club" aria-labelledby="zc-title">
  <div className="zc-wrap">

    <div className="zc-hero">
      <div>
        <span className="zc-eyebrow"><i></i>Where you'll learn</span>
        <h2 className="zc-title" id="zc-title">Your Vigency bootcamp lives on <span>Zero&nbsp;Club</span>.</h2>
        <p className="zc-lead">
          Every Vigency bootcamp runs on Zero Club, a learning platform built for people who learn by doing.
          Your live classes, your cohort, your tutors and the projects you build are all in one place, on your phone or your laptop.
        </p>
        <div className="zc-actions">
          <a className="zc-btn zc-btn-primary" href="https://www.zeroclubs.xyz/signup">Create your free account</a>
          <a className="zc-btn zc-btn-ghost" href="https://www.zeroclubs.xyz">Explore Zero Club</a>
        </div>
        <p className="zc-note">Free to join. You only pay for the bootcamp you choose.</p>
      </div>

      <div className="zc-preview" aria-hidden="true">
        <div className="zc-card">
          <div className="zc-camp-banner">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/assets/zero-club-live-class.svg" alt="" className="zc-camp-art" />
            <span className="zc-live"><i></i>Live class</span>
            <b>VIGENCY BOOTCAMP</b>
          </div>
          <div className="zc-camp-row">
            <div>
              <h4>Your bootcamp</h4>
              <p>Week 5 · Today's session starts at 6:00 PM</p>
            </div>
            <span className="zc-pill">Enrolled</span>
          </div>
          <div className="zc-progress"><span></span></div>
        </div>
        <div className="zc-mini">
          <div className="zc-card">
            <div className="zc-mini-icon">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>
            </div>
            <h5>Your cohort</h5>
            <p>Chat, files and announcements</p>
            <div className="zc-avatars">
              <span style={{ background: "#E91EAE" }}>🦊</span><span style={{ background: "#F9C80E" }}>🐼</span><span style={{ background: "#B05CFF" }}>🦄</span><span style={{ background: "#FF6A2A" }}>🐙</span>
            </div>
          </div>
          <div className="zc-card">
            <div className="zc-mini-icon">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 2 3 7l9 5 9-5-9-5z"/><path d="m3 17 9 5 9-5"/><path d="m3 12 9 5 9-5"/></svg>
            </div>
            <h5>Your portfolio</h5>
            <p>Every project you ship, in one link</p>
          </div>
        </div>
      </div>
    </div>

    <div className="zc-features">
      <h3 className="zc-h3">Everything your bootcamp needs, in one place.</h3>
      <p className="zc-sub">No juggling five apps for one course. Zero Club brings classes, community and your progress together, so you can focus on learning.</p>
      <div className="zc-grid">
        <article className="zc-feature">
          <div className="zc-mini-icon"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m23 7-7 5 7 5V7z"/><rect x="1" y="5" width="15" height="14" rx="2"/></svg></div>
          <h4>Live classes and calls</h4>
          <p>Join sessions with your tutors and classmates from anywhere, on mobile or desktop.</p>
        </article>
        <article className="zc-feature">
          <div className="zc-mini-icon"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg></div>
          <h4>A private space for your cohort</h4>
          <p>Group chat, announcements, files and pictures, so questions get answered and nobody misses an update.</p>
        </article>
        <article className="zc-feature">
          <div className="zc-mini-icon"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m16 18 6-6-6-6"/><path d="m8 6-6 6 6 6"/></svg></div>
          <h4>Learn by shipping</h4>
          <p>Build real projects as you go and publish them to your Zero Club portfolio to show what you can do.</p>
        </article>
        <article className="zc-feature">
          <div className="zc-mini-icon"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="8" r="6"/><path d="M15.5 13 17 22l-5-3-5 3 1.5-9"/></svg></div>
          <h4>A record that goes with you</h4>
          <p>Your learning, projects and achievements live on your profile, ready to share with employers.</p>
        </article>
        <article className="zc-feature">
          <div className="zc-mini-icon"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M20 6 9 17l-5-5"/></svg></div>
          <h4>Enrol in one step</h4>
          <p>Register and pay through Vigency's Zero Form. Once you've paid, you're placed in your bootcamp automatically.</p>
        </article>
        <article className="zc-feature">
          <div className="zc-mini-icon"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M13 2 3 14h9l-1 8 10-12h-9l1-8z"/></svg></div>
          <h4>Stay motivated</h4>
          <p>Earn XP, climb the leaderboard and grow alongside a community of builders who are learning too.</p>
        </article>
      </div>
    </div>

    <div className="zc-steps">
      <h3 className="zc-h3">Start your bootcamp in three steps.</h3>
      <p className="zc-sub">It takes a few minutes. Your place is ready the moment your payment goes through.</p>
      <div className="zc-steps-grid">
        <div className="zc-step">
          <span className="zc-step-n">1</span>
          <h4>Pick your bootcamp</h4>
          <p>Choose a Vigency bootcamp and open its registration form.</p>
        </div>
        <div className="zc-step">
          <span className="zc-step-n">2</span>
          <h4>Create your Zero Club account</h4>
          <p>Sign up for free. Your answers are saved and you'll return to the form to finish paying.</p>
        </div>
        <div className="zc-step">
          <span className="zc-step-n">3</span>
          <h4>Start learning</h4>
          <p>Open Zero Club and find your bootcamp waiting, with your cohort, classes and tutors.</p>
        </div>
      </div>
      <div className="zc-actions" style={{ marginTop: 32 }}>
        <a className="zc-btn zc-btn-primary" href="https://www.zeroclubs.xyz/signup">Create your free account</a>
        <a className="zc-btn zc-btn-ghost" href="https://www.zeroclubs.xyz">Learn more about Zero Club</a>
      </div>
    </div>

  </div>
</section>
  );
}
