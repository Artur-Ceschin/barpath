// Paper export: "BarPath — Email · Login code · Mobile" (approved 2026-12-07). Same shell as
// email-reset-password-mobile.jsx (header, "not you" note, footer); only the body differs.
// Subject: "481920 is your BarPath code" (code first, readable from the notification).
// Sign-up variant: headline "Confirm your email", text "Enter this code in BarPath to finish your account.",
// note "Didn't sign up? Ignore this email; no account is created without the code."
(
      <div style={{ boxSizing: 'border-box', display: 'flex', flexDirection: 'column', gap: '20px', paddingBottom: '32px', paddingInline: '28px', paddingTop: '40px' }}>
        <div style={{ boxSizing: 'border-box', color: '#121417', fontFamily: '"Big Shoulders", system-ui, sans-serif', fontSize: '44px', fontWeight: 800, lineHeight: '42px', textTransform: 'uppercase', whiteSpace: 'pre-wrap' }}>
          Your login<br />code
        </div>
        <div style={{ boxSizing: 'border-box', color: '#3D4148', fontFamily: '"Inter", system-ui, sans-serif', fontSize: '16px', lineHeight: '25px' }}>
          Enter this code in BarPath to log in as <span style={{ color: '#121417', fontWeight: 600 }}>maya.r@fastmail.com</span>. It works for 10 minutes.
        </div>
        <div style={{ alignItems: 'center', backgroundColor: '#121417', borderRadius: '14px', boxSizing: 'border-box', display: 'flex', gap: '14px', justifyContent: 'center', paddingBlock: '22px' }}>
          <div style={{ boxSizing: 'border-box', color: '#C6F432', fontFamily: '"Big Shoulders", system-ui, sans-serif', fontSize: '56px', fontWeight: 800, letterSpacing: '0.12em', lineHeight: '56px' }}>481</div>
          <div style={{ boxSizing: 'border-box', color: '#C6F432', fontFamily: '"Big Shoulders", system-ui, sans-serif', fontSize: '56px', fontWeight: 800, letterSpacing: '0.12em', lineHeight: '56px' }}>920</div>
        </div>
        <div style={{ boxSizing: 'border-box', display: 'flex', flexDirection: 'column', gap: '2px' }}>
          <div style={{ boxSizing: 'border-box', color: '#5D6068', fontFamily: '"Inter", system-ui, sans-serif', fontSize: '14px', lineHeight: '20px' }}>
            Requested from <span style={{ color: '#121417', fontWeight: 600 }}>Safari on iPhone</span>
          </div>
          <div style={{ boxSizing: 'border-box', color: '#5D6068', fontFamily: '"Inter", system-ui, sans-serif', fontSize: '14px', lineHeight: '20px' }}>Dec 7, 2026 at 3:42 PM</div>
        </div>
      </div>
      /* Note: "Wasn't you?" / "Someone has your password. <u>Reset it now</u>, and don't share this code with anyone."
         Footer second line: "You got this because someone logged in with this address. BarPath never asks for this
         code by phone or chat." */
)
