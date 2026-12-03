// Exported from Paper ("BarPath — App · Exercise detail Pull-up · Mobile"), 390px. Status bar omitted.
// Step images are the 3D figure's stills (rendered in the browser by /_figure.js).
export default function ExerciseDetailMobile() {
  const step = (n, title, text, img) => (
    <div style={{ display: 'flex', flexDirection: 'column', flexShrink: 0, gap: '10px', width: '168px' }}>
      <div style={{ backgroundImage: `url(${img})`, backgroundPosition: '50%', backgroundSize: 'cover', height: '331px', width: '168px' }} />
      <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
        <div style={{ alignItems: 'baseline', display: 'flex', gap: '8px' }}>
          <div style={{ color: '#FF7A1A', fontFamily: '"Big Shoulders", system-ui, sans-serif', fontFeatureSettings: '"tnum"', fontSize: '32px', fontWeight: 800, lineHeight: '30px' }}>{n}</div>
          <div style={{ color: '#F2F0EA', fontFamily: '"Big Shoulders", system-ui, sans-serif', fontSize: '22px', fontWeight: 800, lineHeight: '24px', textTransform: 'uppercase' }}>{title}</div>
        </div>
        <div style={{ color: '#A3A9B1', fontFamily: '"Inter", system-ui, sans-serif', fontSize: '14px', lineHeight: '20px' }}>{text}</div>
      </div>
    </div>
  );
  const mistake = (text, last) => (
    <div style={{ borderTop: '1px solid #F2F0EA14', borderBottom: last ? '1px solid #F2F0EA14' : undefined, display: 'flex', gap: '14px', paddingBlock: '14px' }}>
      <div style={{ color: '#FF7A1A', flexShrink: 0, fontFamily: '"Big Shoulders", system-ui, sans-serif', fontSize: '20px', fontWeight: 800, lineHeight: '20px', width: '20px' }}>×</div>
      <div style={{ color: '#F2F0EA', fontFamily: '"Inter", system-ui, sans-serif', fontSize: '15px', lineHeight: '21px' }}>{text}</div>
    </div>
  );
  const dot = (color, text) => (
    <div style={{ alignItems: 'center', display: 'flex', gap: '6px' }}>
      <div style={{ backgroundColor: color, borderRadius: '50%', height: '10px', width: '10px' }} />
      <div style={{ color: '#A3A9B1', fontFamily: '"Inter", system-ui, sans-serif', fontSize: '13px', lineHeight: '18px' }}>{text}</div>
    </div>
  );
  return (
    <div style={{ backgroundColor: '#121417', display: 'flex', flexDirection: 'column', width: '390px' }}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', paddingInline: '20px', paddingTop: '4px' }}>
        <div style={{ alignItems: 'center', display: 'flex', gap: '6px', height: '44px', marginLeft: '-4px' }}>
          <svg width="20" height="20" viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7" fill="none" stroke="#F2F0EA" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
          <div style={{ color: '#F2F0EA', fontFamily: '"Inter", system-ui, sans-serif', fontSize: '15px', fontWeight: 500, lineHeight: '18px' }}>Exercises</div>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
          <div style={{ color: '#A3A9B1', fontFamily: '"Inter", system-ui, sans-serif', fontSize: '12px', fontWeight: 600, letterSpacing: '0.14em', lineHeight: '16px', textTransform: 'uppercase' }}>Pull chain · Link 4 of 6</div>
          <div style={{ color: '#F2F0EA', fontFamily: '"Big Shoulders", system-ui, sans-serif', fontSize: '56px', fontWeight: 800, lineHeight: '52px', textTransform: 'uppercase' }}>Pull-up</div>
        </div>
        <div style={{ alignItems: 'center', display: 'flex', gap: '16px' }}>
          {dot('#FF7A1A', 'Lats, biceps')}
          {dot('#FFB27A', 'Grip, upper back')}
          <div style={{ color: '#A3A9B1', fontFamily: '"Inter", system-ui, sans-serif', fontFeatureSettings: '"tnum"', fontSize: '13px', lineHeight: '18px' }}>1s up · 3s down</div>
        </div>
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', paddingInline: '20px', paddingTop: '36px' }}>
        <div style={{ alignItems: 'baseline', display: 'flex', justifyContent: 'space-between' }}>
          <div style={{ color: '#F2F0EA', fontFamily: '"Big Shoulders", system-ui, sans-serif', fontSize: '28px', fontWeight: 800, lineHeight: '28px', textTransform: 'uppercase' }}>How to</div>
          <div style={{ color: '#A3A9B1', fontFamily: '"Inter", system-ui, sans-serif', fontSize: '13px', lineHeight: '16px' }}>4 steps</div>
        </div>
        <div style={{ columnGap: '14px', display: 'flex', flexWrap: 'wrap', paddingTop: '16px', rowGap: '28px' }}>
          {step(1, 'Dead hang', 'Hands just wider than shoulders. Arms long, shoulders down.', 'step-1.webp')}
          {step(2, 'Pull', 'Drive your elbows down to your ribs. Legs stay quiet.', 'step-2.webp')}
          {step(3, 'Chin over', 'Chin clears the bar, chest comes to it. Pause for a beat.', 'step-3.webp')}
          {step(4, 'Lower slow', 'Three seconds down, all the way to a dead hang.', 'step-4.webp')}
        </div>
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '14px', paddingBottom: '32px', paddingInline: '20px', paddingTop: '40px' }}>
        <div style={{ color: '#F2F0EA', fontFamily: '"Big Shoulders", system-ui, sans-serif', fontSize: '28px', fontWeight: 800, lineHeight: '28px', textTransform: 'uppercase' }}>Watch out</div>
        <div style={{ display: 'flex', flexDirection: 'column' }}>
          {mistake('Half reps. Start every rep from straight arms.')}
          {mistake('Kicking. If the legs swing, the set is over.')}
          {mistake('Dropping fast. The 3-second lower builds the strength.', true)}
        </div>
      </div>
    </div>
  );
}
