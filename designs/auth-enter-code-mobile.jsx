// Paper export: "BarPath — Auth · 6 Enter code · Mobile" (approved 2026-12-07). States: auth-confirm-email-mobile.png
// (sign-up: no trust checkbox, "Confirm and start", "Wrong address? Change email") and auth-wrong-code-mobile.png
// (boxes border #EA8B8C, error line with icon in place of the checkbox, "Send a new one" active).
(
    <div style={{ backgroundColor: '#08090B', boxSizing: 'border-box', display: 'flex', flexDirection: 'column', fontSize: '12px', fontSynthesis: 'none', height: '844px', justifyContent: 'center', lineHeight: '16px', MozOsxFontSmoothing: 'grayscale', overflow: 'clip', overflowWrap: 'anywhere', padding: '20px', WebkitFontSmoothing: 'antialiased', width: '390px' }}>
      <div style={{ backgroundColor: '#1C1F24', borderColor: '#F2F0EA14', borderRadius: '20px', borderStyle: 'solid', borderWidth: '1px', boxSizing: 'border-box', display: 'flex', flexDirection: 'column', gap: '16px', paddingBottom: '28px', paddingInline: '32px', paddingTop: '32px', position: 'relative' }}>
        <div style={{ boxSizing: 'border-box', display: 'flex', flexDirection: 'column', gap: '6px', position: 'relative' }}>
          <div style={{ boxSizing: 'border-box', color: '#F2F0EA', fontFamily: '"Big Shoulders", system-ui, sans-serif', fontSize: '40px', fontWeight: 800, lineHeight: '40px', paddingRight: '40px', textTransform: 'uppercase' }}>
            Check your email
          </div>
          <div style={{ boxSizing: 'border-box', paddingRight: '24px' }}>
            <div style={{ boxSizing: 'border-box', color: '#A3A9B1', fontFamily: '"Inter", system-ui, sans-serif', fontSize: '15px', lineHeight: '22px' }}>
              We sent a 6-digit code to <span style={{ color: '#F2F0EA', fontWeight: 600 }}>maya.r@fastmail.com</span>. It works for 10 minutes.
            </div>
          </div>
        </div>
        <div style={{ alignItems: 'center', boxSizing: 'border-box', display: 'flex', height: '24px', justifyContent: 'center', position: 'absolute', right: '24px', top: '24px', width: '24px' }}>
          <svg width="20" height="20" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" style={{ display: 'inline-block', flexShrink: 0 }}>
            <path d="M6 6l12 12M18 6L6 18" fill="none" stroke="#F2F0EA" strokeWidth="2" strokeLinecap="round" />
          </svg>
        </div>
        <div style={{ boxSizing: 'border-box', display: 'flex', flexDirection: 'column', gap: '14px', position: 'relative' }}>
          <div style={{ boxSizing: 'border-box', display: 'flex', gap: '8px', paddingTop: '4px' }}>
            {/* One box per digit: filled */}
            <div style={{ alignItems: 'center', backgroundColor: '#121417', borderColor: '#F2F0EA2E', borderRadius: '12px', borderStyle: 'solid', borderWidth: '1px', boxSizing: 'border-box', display: 'flex', flexBasis: '0%', flexGrow: '1', height: '60px', justifyContent: 'center' }}>
              <div style={{ boxSizing: 'border-box', color: '#F2F0EA', fontFamily: '"Big Shoulders", system-ui, sans-serif', fontSize: '34px', fontWeight: 800, lineHeight: '34px' }}>4</div>
            </div>
            {/* … 8, 1, 9 the same … */}
            {/* Focused (caret) */}
            <div style={{ alignItems: 'center', backgroundColor: '#121417', borderColor: '#C6F432', borderRadius: '12px', borderStyle: 'solid', borderWidth: '2px', boxSizing: 'border-box', display: 'flex', flexBasis: '0%', flexGrow: '1', height: '60px', justifyContent: 'center' }}>
              <div style={{ backgroundColor: '#C6F432', boxSizing: 'border-box', flexShrink: 0, height: '28px', width: '2px' }} />
            </div>
            {/* Empty */}
            <div style={{ alignItems: 'center', backgroundColor: '#121417', borderColor: '#F2F0EA2E', borderRadius: '12px', borderStyle: 'solid', borderWidth: '1px', boxSizing: 'border-box', display: 'flex', flexBasis: '0%', flexGrow: '1', height: '60px', justifyContent: 'center' }} />
          </div>
          <div style={{ alignItems: 'center', boxSizing: 'border-box', display: 'flex', gap: '12px', minHeight: '44px' }}>
            <div style={{ alignItems: 'center', backgroundColor: '#C6F432', borderRadius: '6px', boxSizing: 'border-box', display: 'flex', flexShrink: '0', height: '22px', justifyContent: 'center', width: '22px' }}>
              <svg width="14" height="14" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" style={{ display: 'inline-block', flexShrink: 0 }}>
                <path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="#121417" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </div>
            <div style={{ boxSizing: 'border-box', color: '#F2F0EA', fontFamily: '"Inter", system-ui, sans-serif', fontSize: '15px', lineHeight: '20px' }}>
              Trust this device for 30 days
            </div>
          </div>
        </div>
        <div style={{ boxSizing: 'border-box', display: 'flex', flexDirection: 'column', gap: '16px', position: 'relative' }}>
          <div style={{ alignItems: 'center', backgroundColor: '#C6F432', borderRadius: '12px', boxSizing: 'border-box', display: 'flex', flexShrink: 0, height: '52px', justifyContent: 'center' }}>
            <div style={{ boxSizing: 'border-box', color: '#121417', fontFamily: '"Inter", system-ui, sans-serif', fontSize: '17px', fontWeight: 700, lineHeight: '22px' }}>Log in</div>
          </div>
          <div style={{ boxSizing: 'border-box', color: '#A3A9B1', fontFamily: '"Inter", system-ui, sans-serif', fontSize: '15px', lineHeight: '20px' }}>
            No code? You can ask for a new one in <span style={{ color: '#F2F0EA', fontWeight: 600 }}>0:42</span>
          </div>
        </div>
      </div>
    </div>
)
