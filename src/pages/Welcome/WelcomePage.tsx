import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useProperties } from '../../hooks/useProperties';
import { PropertyCard } from '../../components/PropertyCard/PropertyCard';
import { searchFilterParams } from '../../utils/searchIntent';
import { BUDGETS, HOUSE_CHOICES, TIMEFRAMES, finishOnboarding } from '../../utils/onboarding';
import styles from './Welcome.module.css';

type Position = { lat: number; lng: number };

const FEATURES = [
  { title: 'Verified by Roost', text: 'Listings that pass phone, on-site and photo checks carry a Verified badge.' },
  { title: 'Chat with Landlords', text: 'Reach property owners directly and get answers fast.' },
  { title: 'See Exactly Where It Is', text: 'Find the exact spot — not just the area.' },
];

// welcome, location, home type, budget, timeframe, matches
const LAST = 5;

function Choices({ options, chosen, onChoose }: { options: { title: string; desc: string; badge?: string }[]; chosen: number; onChoose: (i: number) => void }) {
  return (
    <div className={styles.choices}>
      {options.map((o, i) => (
        <button key={o.title} type="button" aria-pressed={i === chosen} className={`${styles.choice} ${i === chosen ? styles.chosen : ''}`} onClick={() => onChoose(i)}>
          <strong>{o.title}{o.badge && <em>{o.badge}</em>}</strong>
          <span>{o.desc}</span>
        </button>
      ))}
    </div>
  );
}

function Matches({ query, position }: { query: string; position: Position | null }) {
  const { properties, isLoading, error } = useProperties({ ...searchFilterParams(query), ...(position ?? {}), size: 10 });
  if (isLoading) return <p role="status">Loading…</p>;
  if (error) return <p className={styles.muted}>We couldn’t load listings just now. You can still carry on.</p>;
  const count = properties.length;
  return (
    <>
      <h1>{count === 0 ? 'No exact matches yet' : `We found ${count === 10 ? '10+ homes' : count === 1 ? '1 home' : `${count} homes`}\nfor you`}</h1>
      <p className={styles.muted}>
        {count === 0 ? 'Try a wider budget, or browse everything.' : 'Matching your budget and style.'}
      </p>
      <div className={styles.cards}>
        {properties.slice(0, 3).map(p => <PropertyCard key={p.id} property={p} />)}
      </div>
    </>
  );
}

export function WelcomePage() {
  const navigate = useNavigate();
  const [step, setStep] = useState(0);
  const [house, setHouse] = useState(2);
  const [budget, setBudget] = useState(1);
  const [timeframe, setTimeframe] = useState(2);
  const [position, setPosition] = useState<Position | null>(null);
  const [locating, setLocating] = useState(false);

  const query = [HOUSE_CHOICES[house].search, BUDGETS[budget].search].filter(Boolean).join(' ');
  const results = `/search?q=${encodeURIComponent(query)}`;

  const leave = (to: string, state?: unknown) => {
    finishOnboarding();
    navigate(to, { replace: true, state });
  };

  const allowLocation = () => {
    const carryOn = () => { setLocating(false); setStep(2); };
    if (!navigator.geolocation) { carryOn(); return; }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      found => { setPosition({ lat: found.coords.latitude, lng: found.coords.longitude }); carryOn(); },
      carryOn,
      { timeout: 10_000 },
    );
  };

  return (
    <div className={styles.page}>
      <div className={styles.top}>
        {step > 0 && <button type="button" className={styles.plain} onClick={() => setStep(step - 1)}>Back</button>}
        {step > 0 && <progress value={step} max={LAST} aria-label={`Onboarding step ${step + 1} of ${LAST + 1}`} />}
        <button type="button" className={styles.plain} onClick={() => leave('/')}>Skip</button>
      </div>

      <main className={styles.body}>
        {step === 0 && (
          <>
            <img src="/roost_logo.png" alt="" className={styles.logo} />
            <p className={styles.brand}>ROOST · FIND. LIVE. THRIVE.</p>
            <h1>{'Find a place that\nfeels like yours.'}</h1>
            {FEATURES.map(f => (
              <div key={f.title} className={styles.feature}><strong>{f.title}</strong><span>{f.text}</span></div>
            ))}
          </>
        )}
        {step === 1 && (
          <>
            <h1>{'See what’s\naround you'}</h1>
            <p className={styles.muted}>See the homes nearest you first.</p>
            <p className={styles.muted}>Only used for search. Your location is never shared with landlords or other users.</p>
          </>
        )}
        {step === 2 && (<><h1>{'What type of home\nare you looking for?'}</h1><Choices options={HOUSE_CHOICES} chosen={house} onChoose={setHouse} /></>)}
        {step === 3 && (<><h1>{'What’s your\nmonthly budget?'}</h1><Choices options={BUDGETS} chosen={budget} onChoose={setBudget} /></>)}
        {step === 4 && (<><h1>{'When are you planning\nto move in?'}</h1><Choices options={TIMEFRAMES} chosen={timeframe} onChoose={setTimeframe} /></>)}
        {step === LAST && <Matches query={query} position={position} />}
      </main>

      <div className={styles.footer}>
        {step === 0 && (
          <>
            <button type="button" className={styles.primary} onClick={() => setStep(1)}>Get Started</button>
            <button type="button" className={styles.plain} onClick={() => leave('/login')}>Log In</button>
          </>
        )}
        {step === 1 && (
          <>
            <button type="button" className={styles.primary} onClick={allowLocation} disabled={locating}>
              {locating ? 'Requesting Access...' : 'Allow Location Access'}
            </button>
            <button type="button" className={styles.plain} onClick={() => setStep(2)} disabled={locating}>Skip for now</button>
          </>
        )}
        {step > 1 && step < LAST && <button type="button" className={styles.primary} onClick={() => setStep(step + 1)}>Continue</button>}
        {step === LAST && (
          <>
            <button type="button" className={styles.primary} onClick={() => leave(results, position ? { position } : undefined)}>Show My Homes</button>
            <button type="button" className={styles.plain} onClick={() => leave('/login', { mode: 'signup', from: results })}>Create Account</button>
          </>
        )}
      </div>
    </div>
  );
}
