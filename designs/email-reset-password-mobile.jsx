// Paper export: "BarPath — Email · Reset password · Mobile" (approved 2026-12-07). Shared shell for every account
// email (see email-login-code-mobile.jsx). Email clients: build with tables and inline styles, max width ~560px;
// Big Shoulders won't load in most clients, so fall back to "Arial Narrow", Arial, sans-serif.
// Subject: "Reset your BarPath password".
(
    <div style={{ backgroundColor: '#FFFFFF', boxSizing: 'border-box', display: 'flex', flexDirection: 'column', fontSize: '12px', fontSynthesis: 'none', height: 'fit-content', lineHeight: '16px', MozOsxFontSmoothing: 'grayscale', overflow: 'clip', overflowWrap: 'anywhere', WebkitFontSmoothing: 'antialiased', width: '390px' }}>
      <div style={{ alignItems: 'center', backgroundColor: '#121417', borderBottomColor: '#C6F432', borderBottomStyle: 'solid', borderBottomWidth: '4px', boxSizing: 'border-box', display: 'flex', justifyContent: 'space-between', paddingBottom: '26px', paddingInline: '28px', paddingTop: '28px' }}>
        <div style={{ alignItems: 'center', boxSizing: 'border-box', display: 'flex', gap: '8px' }}>
          <svg width="22" height="22" viewBox="0 0 26 26" xmlns="http://www.w3.org/2000/svg" style={{ display: 'inline-block', flexShrink: 0 }}>
            <path d="M3 6h20" fill="none" stroke="#F2F0EA" strokeWidth="2.5" strokeLinecap="round" />
            <path d="M8 6v15M18 6v15" fill="none" stroke="#F2F0EA" strokeWidth="2" strokeLinecap="round" />
            <circle cx="13" cy="15" r="2.5" fill="#C6F432" />
          </svg>
          <div style={{ boxSizing: 'border-box', color: '#F2F0EA', display: 'inline-block', fontFamily: '"Big Shoulders", system-ui, sans-serif', fontSize: '22px', fontWeight: 800, lineHeight: '28px', textTransform: 'uppercase' }}>BarPath</div>
        </div>
        <div style={{ boxSizing: 'border-box', color: '#A3A9B1', fontFamily: '"Inter", system-ui, sans-serif', fontSize: '12px', fontWeight: 600, letterSpacing: '0.12em', lineHeight: '16px', textTransform: 'uppercase' }}>Account</div>
      </div>
      <div style={{ boxSizing: 'border-box', display: 'flex', flexDirection: 'column', gap: '20px', paddingBottom: '32px', paddingInline: '28px', paddingTop: '40px' }}>
        <div style={{ boxSizing: 'border-box', color: '#121417', fontFamily: '"Big Shoulders", system-ui, sans-serif', fontSize: '44px', fontWeight: 800, lineHeight: '42px', textTransform: 'uppercase', whiteSpace: 'pre-wrap' }}>
          Set a new<br />password
        </div>
        <div style={{ boxSizing: 'border-box', color: '#3D4148', fontFamily: '"Inter", system-ui, sans-serif', fontSize: '16px', lineHeight: '25px' }}>
          Someone asked to reset the password for <span style={{ color: '#121417', fontWeight: 600 }}>maya.r@fastmail.com</span>. If it was you, tap the button. The link works once, for 30 minutes.
        </div>
        <div style={{ alignItems: 'center', backgroundColor: '#121417', borderRadius: '12px', boxSizing: 'border-box', display: 'flex', flexShrink: 0, height: '56px', justifyContent: 'center' }}>
          <div style={{ boxSizing: 'border-box', color: '#C6F432', fontFamily: '"Inter", system-ui, sans-serif', fontSize: '17px', fontWeight: 700, lineHeight: '22px' }}>Set a new password</div>
        </div>
        <div style={{ boxSizing: 'border-box', display: 'flex', flexDirection: 'column', gap: '6px' }}>
          <div style={{ boxSizing: 'border-box', color: '#5D6068', fontFamily: '"Inter", system-ui, sans-serif', fontSize: '14px', lineHeight: '20px' }}>Button not working? Paste this into your browser:</div>
          <div style={{ boxSizing: 'border-box', color: '#121417', fontFamily: '"Menlo", monospace', fontSize: '13px', lineHeight: '19px', textDecoration: 'underline 1px' }}>barpath.app/reset#k7Qe2…vX9m</div>
        </div>
      </div>
      <div style={{ alignSelf: 'center', backgroundColor: '#F4F3F0', borderBottomRightRadius: '10px', borderLeftColor: '#FF7A1A', borderLeftStyle: 'solid', borderLeftWidth: '3px', borderTopRightRadius: '10px', boxSizing: 'border-box', display: 'flex', flexDirection: 'column', gap: '4px', paddingBlock: '16px', paddingInline: '18px', width: '334px' }}>
        <div style={{ boxSizing: 'border-box', color: '#121417', fontFamily: '"Inter", system-ui, sans-serif', fontSize: '15px', fontWeight: 600, lineHeight: '20px' }}>Didn't ask for this?</div>
        <div style={{ boxSizing: 'border-box', color: '#3D4148', fontFamily: '"Inter", system-ui, sans-serif', fontSize: '15px', lineHeight: '22px' }}>
          Ignore this email. Your password stays the same and nobody gets in without this link.
        </div>
      </div>
      <div style={{ boxSizing: 'border-box', display: 'flex', flexDirection: 'column', gap: '6px', paddingBottom: '36px', paddingInline: '28px', paddingTop: '28px' }}>
        <div style={{ backgroundColor: '#E4E3DF', boxSizing: 'border-box', flexShrink: 0, height: '1px' }} />
        <div style={{ boxSizing: 'border-box', paddingTop: '14px', color: '#5D6068', fontFamily: '"Inter", system-ui, sans-serif', fontSize: '13px', lineHeight: '19px' }}>
          BarPath · Calisthenics coaching that moves you up.
        </div>
        <div style={{ boxSizing: 'border-box', color: '#5D6068', fontFamily: '"Inter", system-ui, sans-serif', fontSize: '13px', lineHeight: '19px' }}>
          You got this because a reset was requested for this address. We never ask for your password by email.
        </div>
      </div>
    </div>
)
