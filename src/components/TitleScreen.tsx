import { useState } from 'react';
import { ShieldCheck, Sparkles, UserPlus, LogIn } from 'lucide-react';
import { api } from '../utils/api.ts';
import type { PlayerProfile } from '../game/types.ts';
import { soundFx } from '../utils/audio.ts';

interface TitleScreenProps {
  existingProfile: PlayerProfile | null;
  onAuthenticated: (profile: PlayerProfile) => void;
  onResumeGame: () => void;
}

export function TitleScreen({
  existingProfile,
  onAuthenticated,
  onResumeGame,
}: TitleScreenProps) {
  const [mode, setMode] = useState<'login' | 'register'>('register');
  const [username, setUsername] = useState('');
  const [callsign, setCallsign] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);
    soundFx.playClick();
    try {
      if (mode === 'register') {
        const res = await api.register(username.trim(), callsign.trim(), password);
        onAuthenticated(res.profile);
      } else {
        const res = await api.login(username.trim(), password);
        onAuthenticated(res.profile);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Anmeldung fehlgeschlagen.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="relative min-h-screen w-full overflow-hidden bg-[#0B0E14] text-[#F4F6FA] flex items-center">
      {/* Hintergrundbild */}
      <div className="absolute inset-0">
        <img
          src="/src/assets/images/title_last_city_1796994833363.jpg"
          alt="Die Letzte Stadt unter dem orbitalen Licht-Artefakt"
          referrerPolicy="no-referrer"
          className="h-full w-full object-cover object-center opacity-85"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#0B0E14] via-[#0B0E14]/82 to-[#0B0E14]/25" />
      </div>

      {/* Linke Negativraum-Spalte für Titel & Konto */}
      <div className="relative z-10 w-full max-w-6xl mx-auto px-6 py-10 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
        <div className="lg:col-span-6 space-y-6">
          {/* Custom Inline SVG Crest */}
          <div className="flex items-center gap-3">
            <svg width="42" height="42" viewBox="0 0 42 42" fill="none" aria-hidden="true">
              <polygon
                points="21,3 37,12 37,30 21,39 5,30 5,12"
                stroke="#E2B659"
                strokeWidth="1.8"
                fill="rgba(226,182,89,0.08)"
              />
              <polygon points="21,9 30,21 21,33 12,21" stroke="#F4F6FA" strokeWidth="1.4" />
              <circle cx="21" cy="21" r="3.5" fill="#E2B659" />
            </svg>
            <span className="text-xs tracking-[0.22em] text-[#E2B659] uppercase font-semibold">
              Sci-Fi-Fantasy Rollenspiel
            </span>
          </div>

          <h1 className="text-4xl sm:text-5xl font-bold tracking-tight text-[#F4F6FA] text-balance leading-[1.12]">
            Sternenwacht: Erwachen
          </h1>

          <p className="text-base text-[#C4CDDF] max-w-xl leading-relaxed">
            Erwache an der Seite deines Geistes William auf der zerstörten Orbitalstation Aegis-7,
            baue dein Raumschiff mit eigenen Händen neu auf und erobere ein unendliches Universum
            voller Lebensformen, Umweltkatastrophen und über 120 schmiedbarer Waffen.
          </p>

          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-[#9AA6BE]">
            <span>Lokale Server-Konten</span>
            <span aria-hidden="true">·</span>
            <span>Über 120 Waffen</span>
            <span aria-hidden="true">·</span>
            <span>Unendliche Galaxie-Stufen</span>
            <span aria-hidden="true">·</span>
            <span>Herstellung & Handel</span>
          </div>
        </div>

        {/* Rechtes Konto-Panel */}
        <div className="lg:col-span-5 lg:col-start-8">
          <div className="scifi-panel-gold p-6 sm:p-7">
            {existingProfile ? (
              <div className="space-y-5">
                <div className="space-y-1">
                  <div className="text-xs text-[#7DD3FC] font-medium">Aktive Hüter-Sitzung</div>
                  <h2 className="text-2xl font-bold text-[#F4F6FA]">
                    {existingProfile.callsign}
                  </h2>
                  <div className="text-sm text-[#9AA6BE] font-mono-nums">
                    Konto: {existingProfile.username} · Stufe {existingProfile.level} ·{' '}
                    {existingProfile.astralMark} Glimmer
                  </div>
                </div>

                <button
                  type="button"
                  data-start="true"
                  onClick={() => {
                    soundFx.playClick();
                    onResumeGame();
                  }}
                  className="w-full py-3 px-5 scifi-btn-primary font-semibold text-sm flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Sparkles className="w-4 h-4" />
                  <span>
                    {existingProfile.awakeningDone
                      ? 'Zur Letzten Stadt aufbrechen'
                      : 'Prolog „Erwachen“ fortsetzen'}
                  </span>
                </button>

                <div className="pt-3 border-t border-white/10 flex items-center justify-between text-xs text-[#9AA6BE]">
                  <span>Anderes Konto verwenden?</span>
                  <button
                    type="button"
                    onClick={async () => {
                      await api.logout();
                      window.location.reload();
                    }}
                    className="text-[#E2B659] hover:underline cursor-pointer"
                  >
                    Abmelden
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-5">
                <div className="grid grid-cols-2 gap-1 p-1 scifi-subpanel">
                  <button
                    type="button"
                    onClick={() => {
                      setMode('register');
                      setError('');
                    }}
                    className={`py-2 px-3 text-xs font-semibold transition-colors cursor-pointer flex items-center justify-center gap-1.5 whitespace-nowrap ${
                      mode === 'register'
                        ? 'scifi-btn-primary'
                        : 'text-[#9AA6BE] hover:text-[#F4F6FA]'
                    }`}
                  >
                    <UserPlus className="w-3.5 h-3.5" />
                    <span>Registrieren</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setMode('login');
                      setError('');
                    }}
                    className={`py-2 px-3 text-xs font-semibold transition-colors cursor-pointer flex items-center justify-center gap-1.5 whitespace-nowrap ${
                      mode === 'login'
                        ? 'scifi-btn-primary'
                        : 'text-[#9AA6BE] hover:text-[#F4F6FA]'
                    }`}
                  >
                    <LogIn className="w-3.5 h-3.5" />
                    <span>Anmelden</span>
                  </button>
                </div>

                <form onSubmit={handleSubmit} className="space-y-4">
                  <div>
                    <label
                      htmlFor="auth-username"
                      className="block text-xs font-medium text-[#C4CDDF] mb-1.5"
                    >
                      Benutzername (Konto-ID)
                    </label>
                    <input
                      id="auth-username"
                      type="text"
                      required
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      placeholder="z. B. Sternenjaeger"
                      className="w-full px-3.5 py-2.5 scifi-subpanel text-sm text-[#F4F6FA] focus:outline-none focus:border-[#E2B659]"
                    />
                  </div>

                  {mode === 'register' && (
                    <div>
                      <label
                        htmlFor="auth-callsign"
                        className="block text-xs font-medium text-[#C4CDDF] mb-1.5"
                      >
                        Hüter-Rufzeichen (Anzeigename)
                      </label>
                      <input
                        id="auth-callsign"
                        type="text"
                        required
                        value={callsign}
                        onChange={(e) => setCallsign(e.target.value)}
                        placeholder="z. B. Kael der Lichtbringer"
                        className="w-full px-3.5 py-2.5 scifi-subpanel text-sm text-[#F4F6FA] focus:outline-none focus:border-[#E2B659]"
                      />
                    </div>
                  )}

                  <div>
                    <label
                      htmlFor="auth-password"
                      className="block text-xs font-medium text-[#C4CDDF] mb-1.5"
                    >
                      Passwort
                    </label>
                    <input
                      id="auth-password"
                      type="password"
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Mindestens 6 Zeichen"
                      className="w-full px-3.5 py-2.5 scifi-subpanel text-sm text-[#F4F6FA] focus:outline-none focus:border-[#E2B659]"
                    />
                  </div>

                  {error && (
                    <div
                      role="alert"
                      className="text-xs text-[#FCA5A5] bg-[#7F1D1D]/35 border border-[#F87171]/35 px-3 py-2"
                    >
                      {error}
                    </div>
                  )}

                  <button
                    type="submit"
                    data-start="true"
                    disabled={loading}
                    className="w-full py-3 px-5 scifi-btn-primary font-semibold text-sm disabled:opacity-60 cursor-pointer"
                  >
                    {loading
                      ? 'Verbindung zum Server …'
                      : mode === 'register'
                      ? 'Charakter erstellen & Erwachen'
                      : 'Anmelden & Spielen'}
                  </button>
                </form>

                <div className="pt-3 border-t border-white/10 flex items-center gap-2 text-xs text-[#9AA6BE]">
                  <ShieldCheck className="w-4 h-4 text-[#E2B659] shrink-0" />
                  <span>
                    Speicherung erfolgt sicher und lokal auf dem Spielserver.
                  </span>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Unauffällige Bedienhinweise unten */}
      <div className="absolute bottom-4 left-6 z-10 text-xs text-[#9AA6BE]/80 hidden sm:block">
        Eingabetaste zum Starten · Alle Fortschritte werden automatisch auf dem Server gesichert
      </div>
    </main>
  );
}
