import { useEffect, useState } from 'react';
import { ArrowRight, Power, RotateCw, User, Wifi, WifiOff } from 'lucide-react';
import { useSimulationStore } from '../../store';

export function WindowsLoginScreen() {
  const oobe = useSimulationStore((s) => s.oobe);
  const bios = useSimulationStore((s) => s.bios);
  const attemptLogin = useSimulationStore((s) => s.attemptLogin);
  const shutdownWindows = useSimulationStore((s) => s.shutdownWindows);
  const restartFromWindows = useSimulationStore((s) => s.restartFromWindows);

  const [passwordInput, setPasswordInput] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [powerMenuOpen, setPowerMenuOpen] = useState(false);

  useEffect(() => {
    if (!powerMenuOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        setPowerMenuOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [powerMenuOpen]);

  const hasPassword = Boolean(oobe.password);
  const displayName = oobe.username || 'Admin';

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const res = attemptLogin(passwordInput);
    if (!res.ok) {
      setErrorMsg(res.error ?? 'The password is incorrect. Try again.');
      setPasswordInput('');
    } else {
      setErrorMsg('');
    }
  };

  return (
    <div
      className="w-full h-full win-ui relative flex flex-col items-center justify-center text-white overflow-hidden"
      style={{
        background:
          'radial-gradient(ellipse at 65% 45%, #1d70b8 0%, #0b3c73 42%, #04172e 100%)',
      }}
      data-testid="windows-login-screen"
    >
      {/* Subtle Windows 10 Hero light rays backdrop */}
      <div
        className="pointer-events-none absolute inset-0 opacity-35"
        style={{
          background:
            'linear-gradient(125deg, transparent 35%, rgba(56, 189, 248, 0.35) 52%, transparent 68%)',
        }}
      />

      {/* Centered Account & Sign-in Form */}
      <form
        onSubmit={handleSubmit}
        className="relative z-10 flex flex-col items-center gap-4 w-full max-w-xs px-4"
      >
        <div className="w-28 h-28 rounded-full bg-white/15 border-2 border-white/30 flex items-center justify-center backdrop-blur-sm">
          <User className="w-16 h-16 text-white/90" strokeWidth={1.4} />
        </div>

        <div className="text-center">
          <h1 className="text-2xl font-normal tracking-wide">{displayName}</h1>
          {oobe.accountType === 'MICROSOFT' && oobe.microsoftEmail && (
            <p className="text-xs text-white/75 mt-0.5">{oobe.microsoftEmail}</p>
          )}
        </div>

        {hasPassword ? (
          <div className="w-full space-y-2">
            <div className="flex w-full bg-black/45 border-2 border-white/60 focus-within:border-white">
              <input
                type="password"
                autoFocus
                placeholder="Password"
                value={passwordInput}
                onChange={(e) => {
                  setPasswordInput(e.target.value);
                  setErrorMsg('');
                }}
                data-testid="login-password-input"
                data-kbd-autofocus="true"
                className="flex-1 bg-transparent px-3 py-2 text-sm text-white placeholder:text-white/60 focus:outline-none"
              />
              <button
                type="submit"
                aria-label="Sign in"
                data-testid="login-submit-btn"
                className="px-3 bg-white/15 hover:bg-white/30 text-white cursor-pointer flex items-center justify-center"
              >
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>

            {errorMsg && (
              <div className="text-center space-y-1">
                <p className="text-xs text-[#fecaca]" data-testid="login-error-msg">
                  {errorMsg}
                </p>
                {oobe.passwordHint && (
                  <p className="text-[11px] text-white/75">
                    Password hint: {oobe.passwordHint}
                  </p>
                )}
              </div>
            )}
          </div>
        ) : (
          <button
            type="submit"
            data-testid="login-submit-btn"
            data-kbd-autofocus="true"
            className="mt-1 px-8 py-2 bg-white/20 hover:bg-white/30 border border-white/60 text-sm font-medium cursor-pointer"
          >
            Sign in
          </button>
        )}
      </form>

      {/* Bottom Right Utility Icons (Network + Power) */}
      <div className="absolute bottom-5 right-6 z-20 flex items-center gap-4">
        <div
          className="text-white/85 flex items-center gap-1.5 text-xs"
          title={oobe.networkConnected && bios.onboardLan ? oobe.networkName : 'Not connected'}
        >
          {oobe.networkConnected && bios.onboardLan ? (
            <Wifi className="w-4 h-4" />
          ) : (
            <WifiOff className="w-4 h-4 opacity-70" />
          )}
        </div>

        <div className="relative">
          <button
            type="button"
            onClick={() => setPowerMenuOpen((v) => !v)}
            aria-label="Power options"
            data-testid="login-power-btn"
            className="p-2 hover:bg-white/15 rounded cursor-pointer"
          >
            <Power className="w-4 h-4" />
          </button>

          {powerMenuOpen && (
            <div
              className="absolute bottom-10 right-0 w-40 bg-[#1f1f1f] border border-[#444444] shadow-xl py-1 text-xs"
              data-kbd-modal="true"
            >
              <button
                type="button"
                onClick={() => {
                  setPowerMenuOpen(false);
                  shutdownWindows();
                }}
                data-kbd-autofocus="true"
                className="w-full text-left px-3 py-2 hover:bg-[#333333] flex items-center gap-2 cursor-pointer"
              >
                <Power className="w-3.5 h-3.5" /> Shut down
              </button>
              <button
                type="button"
                onClick={() => {
                  setPowerMenuOpen(false);
                  restartFromWindows();
                }}
                className="w-full text-left px-3 py-2 hover:bg-[#333333] flex items-center gap-2 cursor-pointer"
              >
                <RotateCw className="w-3.5 h-3.5" /> Restart
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
