// BP-051 Session Rest, thumb zone (390). Changed parts only: "Up next" moves under the timer (no top border),
// the two actions move to a bottom bar. Timer block unchanged: session-rest-sound-mobile.
<>
  <div layer-name="Up next" style={{ display: 'flex', flexDirection: 'column', gap: '12px', paddingInline: '20px', paddingTop: '40px' }}>
    {/* kicker "Up next", then thumb 96×72 + name 17/600 + info 14 muted, as before */}
  </div>
  <div style={{ flexGrow: 1 }} />
  <div layer-name="Rest actions" style={{ borderTop: '1px solid #F2F0EA14', display: 'flex', gap: '12px', paddingBottom: '28px', paddingInline: '20px', paddingTop: '16px' }}>
    <div layer-name="+15s" style={{ alignItems: 'center', border: '1px solid #F2F0EA2E', borderRadius: '14px', display: 'flex', flexGrow: 1, height: '60px', justifyContent: 'center' }}>
      <div style={{ color: '#F2F0EA', fontFamily: '"Inter"', fontSize: '17px', fontWeight: 600, lineHeight: '22px' }}>+15s</div>
    </div>
    <div layer-name="Skip rest" style={{ alignItems: 'center', backgroundColor: '#C6F432', borderRadius: '14px', display: 'flex', flexGrow: 2, height: '60px', justifyContent: 'center' }}>
      <div style={{ color: '#121417', fontFamily: '"Inter"', fontSize: '17px', fontWeight: 700, lineHeight: '22px' }}>Skip rest</div>
    </div>
  </div>
</>
