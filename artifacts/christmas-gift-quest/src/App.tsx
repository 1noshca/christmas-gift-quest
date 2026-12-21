import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties, type PointerEvent } from 'react';
import { MAPS, POKEMON, SEARCH_SPOTS, type PokemonId, type WorldMap } from './game-data';
import { GameWorld } from './components/game-world';

type SaveData = {
  version: 2;
  map: WorldMap;
  position: { x: number; z: number };
  facing: string;
  moving: boolean;
  caught: PokemonId[];
  attempts: Partial<Record<PokemonId, number>>;
  hp: Partial<Record<PokemonId, number>>;
  locations: Partial<Record<PokemonId, { x: number; z: number }>>;
  started: boolean;
  revealed: boolean;
  ended: boolean;
};
type Modal = 'welcome' | 'settings' | 'catch' | 'reveal' | 'dialogue' | 'end' | null;
type CatchStatus = 'ready' | 'caught' | 'fled';
type Encounter = Omit<typeof POKEMON[number], 'image'> & { image: string };

const asset = (path: string) => `${import.meta.env.BASE_URL}${path}`;
const boyArt = asset('game-art/boy-sprite-sheet.webp');
const throwerArt = asset('game-art/trainer-capture-strip.webp');
const captureBallFlightArt = asset('game-art/capture-ball-flight.webp');
const captureBallWobbleArt = asset('game-art/capture-ball-wobble.webp');
const captureBallPopArt = asset('game-art/capture-ball-pop.webp');
const girlArt = asset('game-art/girl-sprite-sheet.webp');
const groundArt = asset('game-art/snow-field.webp');
const defaultRecipient = 'Inoshca';
const defaultEndingMessage = 'merry christmas my love, i hope you liked this little game';
const MAX_POKEMON_HP = 100;
const HP_LOSS_PER_MISSED_BALL = 20;
const encounters: Encounter[] = POKEMON.map((pokemon) => ({ ...pokemon, image: asset(pokemon.image) }));
const defaultSave: SaveData = {
  version: 2, map: 'village', position: { x: 0, z: 4 }, facing: 'down', moving: false,
  caught: [], attempts: {}, hp: {}, locations: {}, started: false, revealed: false, ended: false,
};
const freshSave = (): SaveData => ({
  ...defaultSave,
  position: { ...defaultSave.position },
  caught: [],
  attempts: {},
  hp: {},
  locations: {},
});
const readSharedValue = (key: string, limit: number) => new URLSearchParams(window.location.search).get(key)?.slice(0, limit) ?? null;
const validMap = (map: unknown): map is WorldMap => map === 'village' || map === 'lake' || map === 'forest';
const safeCoordinate = (value: unknown, fallback: number) => {
  const coordinate = Number(value);
  return Number.isFinite(coordinate) ? Math.max(-13.4, Math.min(13.4, coordinate)) : fallback;
};

function readSave(): SaveData {
  try {
    const parsed = JSON.parse(localStorage.getItem('christmas-quest-save') || 'null') as Record<string, unknown> | null;
    if (!parsed || typeof parsed !== 'object' || parsed.version !== 2) return freshSave();
    const positionRaw = parsed.position && typeof parsed.position === 'object' ? parsed.position as Record<string, unknown> : {};
    const caught = Array.isArray(parsed.caught)
      ? [...new Set(parsed.caught.filter((id): id is PokemonId => POKEMON.some((pokemon) => pokemon.id === id)))]
      : [];
    const attemptsRaw = parsed.attempts && typeof parsed.attempts === 'object' ? parsed.attempts as Record<string, unknown> : {};
    const hpRaw = parsed.hp && typeof parsed.hp === 'object' ? parsed.hp as Record<string, unknown> : {};
    const locationsRaw = parsed.locations && typeof parsed.locations === 'object' ? parsed.locations as Record<string, unknown> : {};
    const attempts: SaveData['attempts'] = {};
    const hp: SaveData['hp'] = {};
    const locations: SaveData['locations'] = {};
    for (const pokemon of POKEMON) {
      const count = Number(attemptsRaw[pokemon.id]);
      if (Number.isFinite(count) && count > 0) attempts[pokemon.id] = Math.min(3, Math.floor(count));
      const currentHp = Number(hpRaw[pokemon.id]);
      if (Number.isFinite(currentHp) && currentHp >= 1) hp[pokemon.id] = Math.min(MAX_POKEMON_HP, Math.floor(currentHp));
      const spot = locationsRaw[pokemon.id];
      if (spot && typeof spot === 'object') {
        const coords = spot as Record<string, unknown>;
        const x = Number(coords.x);
        const z = Number(coords.z);
        if (Number.isFinite(x) && Number.isFinite(z)) {
          locations[pokemon.id] = { x: Math.max(-13.4, Math.min(13.4, x)), z: Math.max(-13.4, Math.min(13.4, z)) };
        }
      }
    }
    const rawMap = validMap(parsed.map) ? parsed.map : 'village';
    return {
      ...defaultSave,
      map: rawMap,
      position: { x: safeCoordinate(positionRaw.x, 0), z: safeCoordinate(positionRaw.z, 4) },
      facing: 'down',
      moving: false,
      caught,
      attempts,
      hp,
      locations,
      started: Boolean(parsed.started || caught.length),
      revealed: Boolean(parsed.revealed),
      ended: Boolean(parsed.ended),
    };
  } catch {
    return freshSave();
  }
}

function App() {
  const [save, setSave] = useState<SaveData>(readSave);
  const [recipient, setRecipient] = useState(() => readSharedValue('recipient', 48) ?? defaultRecipient);
  const [message, setMessage] = useState(() => readSharedValue('message', 420) ?? defaultEndingMessage);
  const [shareUrl, setShareUrl] = useState('');
  const [modal, setModal] = useState<Modal>(() => {
    const initialSave = readSave();
    if (initialSave.ended) return 'end';
    if (initialSave.revealed) return 'reveal';
    return initialSave.started ? null : 'welcome';
  });
  const [encounterId, setEncounterId] = useState<PokemonId | null>(null);
  const [catchStatus, setCatchStatus] = useState<CatchStatus>('ready');
  const [catchText, setCatchText] = useState('');
  const [isThrowing, setIsThrowing] = useState(false);
  const [ballPhase, setBallPhase] = useState<'hidden' | 'throwing' | 'wobbling'>('hidden');
  const [ballWobbles, setBallWobbles] = useState(1);
  const [visibleCatchText, setVisibleCatchText] = useState('');
  const [toast, setToast] = useState('');
  const [heldDirection, setHeldDirection] = useState<string | null>(null);
  const [dialogue, setDialogue] = useState({ title: '', body: '' });
  const walkingTimer = useRef<number | undefined>(undefined);
  const throwTimer = useRef<number | undefined>(undefined);
  const pressedDirections = useRef(new Set<string>());
  const activeEncounter = encounters.find((entry) => entry.id === encounterId);
  const caughtCount = save.caught.length;
  const encounterHp = activeEncounter ? save.hp[activeEncounter.id] ?? MAX_POKEMON_HP : MAX_POKEMON_HP;
  const specialPerson = recipient.trim() || defaultRecipient;
  const endingUnlocked = caughtCount === POKEMON.length;

  useEffect(() => { localStorage.setItem('christmas-quest-save', JSON.stringify(save)); }, [save]);
  useEffect(() => { localStorage.setItem('christmas-quest-recipient', recipient); }, [recipient]);
  useEffect(() => { localStorage.setItem('christmas-quest-message', message); }, [message]);
  useEffect(() => {
    setVisibleCatchText('');
    if (!catchText) return;
    let shown = 0;
    const timer = window.setInterval(() => {
      shown += 1;
      setVisibleCatchText(catchText.slice(0, shown));
      if (shown >= catchText.length) window.clearInterval(timer);
    }, 22);
    return () => window.clearInterval(timer);
  }, [catchText]);

  const announce = useCallback((text: string) => {
    setToast(text);
    window.setTimeout(() => setToast(''), 2400);
  }, []);
  const candidates = useMemo(() => {
    const spots: { kind: string; x: number; z: number; name: string }[] = [];
    SEARCH_SPOTS.filter((spot) => spot.map === save.map && (!spot.pokemonId || !save.caught.includes(spot.pokemonId))).forEach((spot) => {
      const rustling = spot.pokemonId && POKEMON.some((pokemon) => {
        if (pokemon.id !== spot.pokemonId || pokemon.map !== save.map || save.caught.includes(pokemon.id)) return false;
        const location = save.locations[pokemon.id] ?? pokemon;
        return Math.hypot(location.x - spot.x, location.z - spot.z) < 0.1;
      });
      spots.push({ kind: `search-${spot.id}`, x: spot.x, z: spot.z, name: rustling ? 'something rustling' : 'snowy brush' });
    });
    if (save.map === 'village') {
      if (endingUnlocked) spots.push({ kind: 'girl', x: -2, z: -5.2, name: specialPerson });
      else spots.push({ kind: 'tree', x: 0, z: -7, name: 'the village tree' });
    }
    const exits = MAPS[save.map].exits.map((exit, index) => ({
      kind: `exit-${index}`,
      x: exit.x,
      z: exit.z,
      name: MAPS[exit.to].name,
    }));
    return [...spots, ...exits];
  }, [save.map, save.caught, save.locations, endingUnlocked, specialPerson]);
  const nearby = useMemo(() => candidates.find((spot) => Math.hypot(save.position.x - spot.x, save.position.z - spot.z) < 2.2), [candidates, save.position]);

  const changeMap = useCallback((map: WorldMap, x: number, z: number) => {
    setSave((old) => ({ ...old, map, position: { x, z } }));
    announce(`${MAPS[map].name} · a new snowy path.`);
  }, [announce]);

  const move = useCallback((direction: string) => {
    if (modal) return;
    const vectors: Record<string, { dx: number; dz: number; facing: string }> = {
      up: { dx: 0, dz: -1, facing: 'up' }, down: { dx: 0, dz: 1, facing: 'down' },
      left: { dx: -1, dz: 0, facing: 'left' }, right: { dx: 1, dz: 0, facing: 'right' },
    };
    const vector = vectors[direction];
    if (!vector) return;
    setSave((old) => {
      const nx = Math.max(-14, Math.min(14, old.position.x + vector.dx * 0.8));
      const nz = Math.max(-14, Math.min(14, old.position.z + vector.dz * 0.8));
      let x = nx, z = nz;
      const blockers = old.map === 'village'
        ? [...MAPS.village.houses.map(({ x: houseX, z: houseZ }) => ({ x: houseX, z: houseZ, r: 2.4 })), { x: 0, z: -7, r: 1.4 }]
        : old.map === 'lake' ? [{ x: -3, z: 0, r: 3.3 }] : [{ x: 7, z: -7, r: 1.7 }];
      if (blockers.some((obstacle) => Math.hypot(nx - obstacle.x, nz - obstacle.z) < obstacle.r)) { x = old.position.x; z = old.position.z; }
      const reachedExit = MAPS[old.map].exits.find((exit) =>
        Math.abs(z - exit.z) < 2.3 && (exit.x < 0 ? x <= exit.x + 0.25 : x >= exit.x - 0.25),
      );
      if (reachedExit) {
        window.setTimeout(() => changeMap(reachedExit.to, reachedExit.spawn[0], reachedExit.spawn[1]), 0);
        return old;
      }
      window.clearTimeout(walkingTimer.current);
      walkingTimer.current = window.setTimeout(() => setSave((current) => ({ ...current, moving: false })), 150);
      return { ...old, position: { x, z }, facing: vector.facing, moving: true };
    });
  }, [modal, changeMap]);

  const openEncounter = (id: PokemonId) => {
    const encounter = encounters.find((entry) => entry.id === id);
    if (!encounter) return;
    setEncounterId(id);
    setCatchStatus('ready');
    setCatchText(`A wild ${encounter.name} appeared!`);
    setIsThrowing(false);
    setBallPhase('hidden');
    setModal('catch');
  };

  const searchBush = (id: string) => {
    const spot = SEARCH_SPOTS.find((entry) => entry.id === id && entry.map === save.map);
    if (!spot) return;
    const pokemon = POKEMON.find((entry) => {
      if (entry.map !== save.map || save.caught.includes(entry.id)) return false;
      const location = save.locations[entry.id] ?? entry;
      return Math.hypot(location.x - spot.x, location.z - spot.z) < 0.1;
    });
    if (pokemon) openEncounter(pokemon.id);
    else announce('Nothing here... just snow.');
  };

  const showDialogue = (title: string, body: string) => {
    setDialogue({ title, body });
    setModal('dialogue');
  };
  const talk = (kind: string) => {
    if (kind === 'tree') {
      if (endingUnlocked) {
        setModal('reveal');
        setSave((old) => ({ ...old, revealed: true }));
      } else showDialogue('The village tree', 'Snowberry Village is quiet. Pokémon are hiding across the snowy maps.');
      return;
    }
    if (kind === 'girl' && endingUnlocked) {
      setModal('reveal');
      setSave((old) => ({ ...old, revealed: true }));
      return;
    }
    if (encounters.some((pokemon) => pokemon.id === kind)) openEncounter(kind as PokemonId);
  };

  const interact = () => {
    if (modal === 'dialogue') { setModal(null); return; }
    if (!nearby) { announce('No Pokémon nearby. Explore this map and check the paths to other areas.'); return; }
    if (nearby.kind.startsWith('exit-')) {
      const exitIndex = Number(nearby.kind.slice('exit-'.length));
      const exit = MAPS[save.map].exits[exitIndex];
      if (exit) changeMap(exit.to, exit.spawn[0], exit.spawn[1]);
      return;
    }
    if (nearby.kind.startsWith('search-')) {
      searchBush(nearby.kind.slice('search-'.length));
      return;
    }
    talk(nearby.kind);
  };

  useEffect(() => {
    const directionCodes = new Set(['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'KeyW', 'KeyA', 'KeyS', 'KeyD']);
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (target?.matches('input, textarea, select, [contenteditable="true"]')) return;
      const directions: Record<string, string> = { ArrowUp: 'up', w: 'up', W: 'up', ArrowDown: 'down', s: 'down', S: 'down', ArrowLeft: 'left', a: 'left', A: 'left', ArrowRight: 'right', d: 'right', D: 'right' };
      if (directions[event.key]) {
        event.preventDefault();
        if (!modal) {
          pressedDirections.current.add(event.code);
          move(directions[event.key]);
        }
      }
      if ((event.key === 'Enter' || event.key === ' ' || event.key === 'e' || event.key === 'E') && !modal) { event.preventDefault(); interact(); }
      if (event.key === 'Escape' && (modal === 'settings' || modal === 'dialogue')) setModal(null);
    };
    const onKeyUp = (event: KeyboardEvent) => {
      if (!directionCodes.has(event.code)) return;
      pressedDirections.current.delete(event.code);
      if (!pressedDirections.current.size && !heldDirection) {
        window.clearTimeout(walkingTimer.current);
        setSave((old) => old.moving ? { ...old, moving: false } : old);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [move, modal, nearby, save, heldDirection]);
  useEffect(() => {
    if (!heldDirection || modal) return;
    const timer = window.setInterval(() => move(heldDirection), 145);
    return () => window.clearInterval(timer);
  }, [heldDirection, move, modal]);

  const attemptCatch = () => {
    if (!activeEncounter || isThrowing || catchStatus !== 'ready') return;
    setIsThrowing(true);
    setBallPhase('throwing');
    throwTimer.current = window.setTimeout(() => {
      const nextAttempt = (save.attempts[activeEncounter.id] ?? 0) + 1;
      const currentHp = save.hp[activeEncounter.id] ?? MAX_POKEMON_HP;
      const hpFactor = (3 * MAX_POKEMON_HP - 2 * currentHp) / (3 * MAX_POKEMON_HP);
      const chance = Math.min(0.94, activeEncounter.catchRate * hpFactor);
      const caught = Math.random() < chance;
      const nextHp = Math.max(1, currentHp - HP_LOSS_PER_MISSED_BALL);
      const wobbles = caught ? 3 : 1 + Math.floor(Math.random() * 2);
      setBallWobbles(wobbles);
      setBallPhase('wobbling');
      throwTimer.current = window.setTimeout(() => {
        setBallPhase('hidden');
        setIsThrowing(false);
        if (caught) {
          setCatchStatus('caught');
          setCatchText(`Gotcha! ${activeEncounter.name} was caught!`);
          setSave((old) => ({
            ...old,
            caught: old.caught.includes(activeEncounter.id) ? old.caught : [...old.caught, activeEncounter.id],
            attempts: { ...old.attempts, [activeEncounter.id]: nextAttempt },
          }));
        } else if (nextAttempt >= 3) {
          const currentLocation = save.locations[activeEncounter.id];
          const hide = activeEncounter.hideLocation;
          const moved = currentLocation?.x === hide.x && currentLocation.z === hide.z
            ? { x: activeEncounter.x, z: activeEncounter.z }
            : hide;
          setCatchStatus('fled');
          setCatchText(`${activeEncounter.name} broke free and ran away! HP is now ${nextHp}. Search this map to find it again.`);
          setSave((old) => ({
            ...old,
            attempts: { ...old.attempts, [activeEncounter.id]: 0 },
            hp: { ...old.hp, [activeEncounter.id]: nextHp },
            locations: { ...old.locations, [activeEncounter.id]: moved },
          }));
        } else {
          setCatchText(`${activeEncounter.name} broke free! HP fell to ${nextHp}. Try another Poké Ball.`);
          setSave((old) => ({
            ...old,
            attempts: { ...old.attempts, [activeEncounter.id]: nextAttempt },
            hp: { ...old.hp, [activeEncounter.id]: nextHp },
          }));
        }
      }, wobbles * 480);
    }, 720);
  };
  const leaveEncounter = () => {
    if (isThrowing) return;
    setModal(null);
    setEncounterId(null);
    setCatchStatus('ready');
    setCatchText('');
    setBallPhase('hidden');
  };

  const copyShareLink = async () => {
    const url = new URL(window.location.href);
    url.searchParams.set('recipient', recipient); url.searchParams.set('message', message);
    const next = url.toString(); setShareUrl(next);
    try { await navigator.clipboard.writeText(next); announce('Share link copied.'); }
    catch { announce('Your share link is ready below. Select and copy it.'); }
  };
  const startAdventure = () => { setSave((old) => ({ ...old, started: true })); setModal(null); };
  const playAgain = () => {
    window.clearTimeout(walkingTimer.current);
    window.clearTimeout(throwTimer.current);
    localStorage.removeItem('christmas-quest-save');
    setSave(freshSave());
    setEncounterId(null);
    setCatchStatus('ready');
    setCatchText('');
    setIsThrowing(false);
    setBallPhase('hidden');
    setHeldDirection(null);
    setDialogue({ title: '', body: '' });
    setShareUrl('');
    setToast('');
    setModal('welcome');
  };
  const setHeld = (direction: string | null) => (event: PointerEvent<HTMLButtonElement>) => {
    event.preventDefault();
    if (direction) move(direction);
    else if (!pressedDirections.current.size) {
      window.clearTimeout(walkingTimer.current);
      setSave((old) => old.moving ? { ...old, moving: false } : old);
    }
    setHeldDirection(direction);
  };
  const objective = endingUnlocked
    ? `Meet ${specialPerson} beneath the village tree`
    : 'Search snowy bushes for Pokémon';

  return <main className="game-shell">
    <section className="game-screen" aria-label={`${MAPS[save.map].name} Pokémon search map`}>
      <div className="world-banner"><span>DECEMBER 24</span><strong>{MAPS[save.map].name}</strong><span>LIGHT SNOW · 4:12 PM</span></div>
      <div className="world-viewport" role="group" aria-label="Explore snowy maps with the arrow keys or W A S D. Search the snowy bushes to find Pokémon.">
        <GameWorld map={save.map} player={{ ...save.position, facing: save.facing, moving: save.moving }} caught={save.caught} locations={save.locations} endingUnlocked={endingUnlocked} />
        <div className="world-vignette" aria-hidden="true" />
        {nearby && !modal && <div className="map-toast">E / ENTER · {nearby.name.toUpperCase()}</div>}
      </div>
      <div className="game-footer">
        <div className="objective"><span className="objective-icon" aria-hidden="true">◉</span><div><small>POKÉDEX · {caughtCount} / {POKEMON.length} CAUGHT</small><strong>{objective}</strong></div></div>
        <div className="control-hint"><span className="key-cluster" aria-hidden="true"><i>W</i><i>A</i><i>S</i><i>D</i></span><span>Move</span><span className="keycap">ENTER</span><span>Interact</span></div>
        <div className="touch-controls" aria-label="Touch movement controls">
          <button className="pad-up" onPointerDown={setHeld('up')} onPointerUp={setHeld(null)} onPointerCancel={setHeld(null)} onPointerLeave={() => setHeldDirection(null)} aria-label="Move up">▲</button>
          <button className="pad-left" onPointerDown={setHeld('left')} onPointerUp={setHeld(null)} onPointerCancel={setHeld(null)} onPointerLeave={() => setHeldDirection(null)} aria-label="Move left">◀</button>
          <button className="pad-down" onPointerDown={setHeld('down')} onPointerUp={setHeld(null)} onPointerCancel={setHeld(null)} onPointerLeave={() => setHeldDirection(null)} aria-label="Move down">▼</button>
          <button className="pad-right" onPointerDown={setHeld('right')} onPointerUp={setHeld(null)} onPointerCancel={setHeld(null)} onPointerLeave={() => setHeldDirection(null)} aria-label="Move right">▶</button>
        </div>
        <button className="interact-button" onClick={interact}><span className="keycap">A</span>{nearby ? nearby.kind.startsWith('exit-') ? `Enter ${nearby.name}` : nearby.kind.startsWith('search-') ? 'Search brush' : `Meet ${nearby.name}` : 'Search'}</button>
      </div>
    </section>
    <footer className="save-note"><span>PROGRESS SAVES ON THIS DEVICE</span></footer>
    {toast && <div className="toast-message" role="status">{toast}</div>}

    {modal === 'welcome' && <div className="overlay"><section className="dialog welcome-dialog" style={{ '--boy-art': `url("${boyArt}")` } as CSSProperties} role="dialog" aria-modal="true" aria-labelledby="welcome-title">
      <div className="welcome-art" style={{ backgroundImage: `url("${groundArt}")` }} aria-hidden="true"><span className="welcome-hero" /></div>
      <div className="dialog-kicker">SNOWBERRY VILLAGE · CHRISTMAS EVE</div>
      <h1 id="welcome-title">Christmas Adventure</h1>
      <p className="dialog-copy">Search the snowy bushes to find and catch four Pokémon, then meet {specialPerson} beneath the Christmas tree.</p>
      <div className="welcome-controls"><span><b>W A S D</b> or arrows to walk</span><span><b>ENTER</b> to interact</span></div>
      <button className="primary-btn" onClick={startAdventure}>Step into the snow <span>→</span></button>
      <button className="text-button" onClick={() => setModal('settings')}>Personalize the Christmas message</button>
    </section></div>}

    {modal === 'settings' && <div className="overlay" onMouseDown={(event) => event.target === event.currentTarget && setModal(null)}><section className="dialog settings-dialog" role="dialog" aria-modal="true" aria-labelledby="settings-title">
      <div className="dialog-heading"><div><div className="dialog-kicker">MAKE IT PERSONAL</div><h2 id="settings-title">The final surprise</h2></div><button className="dialog-close" onClick={() => setModal(null)} aria-label="Close settings">×</button></div>
      <p className="dialog-copy">Add a name and a note. They will be waiting beneath the big tree after you catch all four Pokémon.</p>
      <label className="field-label" htmlFor="recipient">Girl’s name</label><input id="recipient" className="field-input" value={recipient} maxLength={48} onChange={(event) => setRecipient(event.target.value)} placeholder="Inoshca" />
      <label className="field-label" htmlFor="message">Christmas message</label><textarea id="message" className="field-input" value={message} maxLength={420} rows={4} onChange={(event) => setMessage(event.target.value)} placeholder="Write something from the heart..." />
      <div className="share-box"><p>The name and message travel with your share link.</p><button className="secondary-btn" onClick={() => void copyShareLink()}>Copy share link</button>{shareUrl && <input className="field-input share-url" aria-label="Share link" readOnly value={shareUrl} onFocus={(event) => event.currentTarget.select()} />}</div>
      <div className="dialog-actions"><button className="secondary-btn" onClick={() => setModal(null)}>Cancel</button><button className="primary-btn" onClick={() => { setModal(null); announce('Your message is tucked safely away.'); }}>Save message</button></div>
    </section></div>}

    {modal === 'dialogue' && <div className="overlay" onMouseDown={(event) => event.target === event.currentTarget && setModal(null)}><section className="dialog dialogue-dialog" role="dialog" aria-modal="true" aria-labelledby="dialogue-title">
      <div className="dialog-heading"><div><div className="dialog-kicker">A SNOWY HELLO</div><h2 id="dialogue-title">{dialogue.title}</h2></div><button className="dialog-close" onClick={() => setModal(null)} aria-label="Close conversation">×</button></div>
      <p className="dialog-copy">{dialogue.body}</p><div className="dialog-actions"><button className="primary-btn" onClick={() => setModal(null)}>Back to exploring</button></div>
    </section></div>}

    {modal === 'catch' && activeEncounter && <div className="overlay"><section className="dialog catch-dialog" style={{
      '--boy-art': `url("${boyArt}")`,
      '--thrower-art': `url("${throwerArt}")`,
      '--capture-ball-flight-art': `url("${captureBallFlightArt}")`,
      '--capture-ball-wobble-art': `url("${captureBallWobbleArt}")`,
      '--capture-ball-pop-art': `url("${captureBallPopArt}")`,
    } as CSSProperties} role="dialog" aria-modal="true" aria-labelledby="catch-title">
      <div className="dialog-heading"><div><div className="dialog-kicker">POKÉMON FOUND · {MAPS[save.map].name.toUpperCase()}</div><h2 id="catch-title">{activeEncounter.name}</h2></div><button className="dialog-close" onClick={leaveEncounter} disabled={isThrowing} aria-label="Leave encounter">×</button></div>
      <div className="battle-scene catch-scene">
        <div className="arena-platform enemy-platform" aria-hidden="true" />
        <div className="arena-platform hero-platform" aria-hidden="true" />
        <div className={`battle-creature ${isThrowing ? 'creature-shake' : ''} ${catchStatus === 'caught' || ballPhase === 'wobbling' ? 'creature-captured' : ''}`}><img className={`creature-sprite ${activeEncounter.id}`} src={activeEncounter.image} alt={activeEncounter.name} /></div>
        <div className="battle-hero"><span className={`battle-boy ${ballPhase === 'throwing' ? 'trainer-throwing' : ''}`} /></div>
        <span
          className={`pokeball pokeball-${ballPhase} ${catchStatus === 'caught' ? 'pokeball-captured' : ''}`}
          style={{ '--wobble-count': ballWobbles } as CSSProperties}
          aria-hidden="true"
        />
        <div className="battle-log" role="status" aria-live="polite">{visibleCatchText}</div>
      </div>
      <div className="hp-wrap catch-hp-wrap">
        <div className="hp-label"><span>{activeEncounter.name} HP · LOWER HP → UP TO 3× CATCH ODDS</span><span>{encounterHp} / {MAX_POKEMON_HP}</span></div>
        <div
          className="hp-track"
          role="progressbar"
          aria-label={`${activeEncounter.name} hit points`}
          aria-valuemin={1}
          aria-valuemax={MAX_POKEMON_HP}
          aria-valuenow={encounterHp}
        >
          <div
            className="hp-bar"
            style={{
              width: `${encounterHp}%`,
              backgroundColor: encounterHp > 55 ? '#64a958' : encounterHp > 25 ? '#d5a33d' : '#c44c43',
            }}
          />
        </div>
      </div>
      <div className="battle-type">{activeEncounter.type.split(' · ')[0]}</div>
      <div className="catch-actions">
        {catchStatus === 'ready' && <button className="primary-btn" disabled={isThrowing} onClick={attemptCatch}>{isThrowing ? 'Throwing Poké Ball…' : 'Throw Poké Ball'}</button>}
        {catchStatus === 'caught' && <button className="primary-btn" onClick={leaveEncounter}>Continue</button>}
        {catchStatus === 'fled' && <button className="primary-btn" onClick={leaveEncounter}>Search again</button>}
        {catchStatus === 'ready' && <button className="secondary-btn" disabled={isThrowing} onClick={leaveEncounter}>Leave</button>}
      </div>
    </section></div>}

    {modal === 'reveal' && <div className="overlay"><section className="dialog reveal-dialog" style={{ '--girl-art': `url("${girlArt}")`, '--snow-art': `url("${groundArt}")` } as CSSProperties} role="dialog" aria-modal="true" aria-labelledby="reveal-title">
      <div className="dialog-kicker">CHRISTMAS SURPRISE</div><div className="reveal-art"><span className="reveal-girl" /></div><h2 id="reveal-title">For {recipient.trim() || defaultRecipient}</h2><p className="dialog-copy">You found and caught every Pokémon. Now, one last Christmas surprise.</p><div className="reveal-message">{message.trim() || defaultEndingMessage}</div><button className="primary-btn" onClick={() => { setSave((old) => ({ ...old, ended: true })); setModal('end'); }}>Continue</button>
    </section></div>}

    {modal === 'end' && <div className="overlay"><section className="dialog ending-dialog" role="dialog" aria-modal="true" aria-labelledby="ending-title">
      <div className="ending-star" aria-hidden="true">✦</div>
      <div className="dialog-kicker">SNOWBERRY VILLAGE · STORY COMPLETE</div>
      <h1 id="ending-title">THE END</h1>
      <p className="dialog-copy">Merry Christmas, {specialPerson}. Thank you for playing.</p>
      <div className="ending-loading" aria-hidden="true"><span /></div>
      <div className="ending-caption">THANK YOU FOR PLAYING</div>
      <button className="primary-btn" onClick={playAgain}>Play Again <span aria-hidden="true">↻</span></button>
    </section></div>}
  </main>;
}

export default App;
