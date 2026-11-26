import { useEffect, useState } from 'react';
import { Globe, Keyboard, ShieldCheck, User, Wifi, WifiOff } from 'lucide-react';
import type { PrivacySettings } from '../../engine/types';
import { useSimulationStore } from '../../store';
import { Win10Spinner } from '../common/Win10Spinner';

const REGIONS = [
  'United States',
  'Indonesia',
  'United Kingdom',
  'Singapore',
  'Australia',
  'Canada',
  'Germany',
  'Japan',
];

const KEYBOARDS = ['US', 'United Kingdom', 'US-International', 'Indonesian', 'German', 'Japanese'];

const PRIVACY_ITEMS: Array<{
  key: keyof PrivacySettings;
  title: string;
  desc: string;
}> = [
  {
    key: 'location',
    title: 'Location',
    desc: 'Let Windows and apps request your location, including location history.',
  },
  {
    key: 'findMyDevice',
    title: 'Find My Device',
    desc: 'Use device location data to help you find your PC if it gets lost.',
  },
  {
    key: 'diagnosticData',
    title: 'Diagnostic Data',
    desc: 'Send required and optional diagnostic telemetry to help improve Windows.',
  },
  {
    key: 'tailoredExperiences',
    title: 'Tailored Experiences',
    desc: 'Let Microsoft offer personalized tips, ads, and recommendations using diagnostic data.',
  },
  {
    key: 'advertisingId',
    title: 'Advertising ID',
    desc: 'Let apps use your advertising ID to make ads more interesting across apps.',
  },
  {
    key: 'speechRecognition',
    title: 'Speech Recognition',
    desc: 'Use online speech recognition for dictation and voice-supported apps.',
  },
];

const FINALIZE_MESSAGES = [
  'Hi',
  "We're getting everything ready for you",
  'This might take several minutes',
  'Leave everything to us',
  'Almost there...',
];

export function OobeScreens() {
  const simState = useSimulationStore((s) => s.state);
  const oobe = useSimulationStore((s) => s.oobe);
  const bios = useSimulationStore((s) => s.bios);
  const hardware = useSimulationStore((s) => s.hardware);
  const simulationSpeed = useSimulationStore((s) => s.simulationSpeed);

  const transitionTo = useSimulationStore((s) => s.transitionTo);
  const updateOobe = useSimulationStore((s) => s.updateOobe);
  const updatePrivacy = useSimulationStore((s) => s.updatePrivacy);
  const completeOobeSetup = useSimulationStore((s) => s.completeOobeSetup);

  // Sub-steps inside Keyboard & Account
  const [keyboardSubStep, setKeyboardSubStep] = useState<'PRIMARY' | 'SECOND_ASK' | 'SECOND_PICK'>(
    'PRIMARY'
  );
  const [accountStep, setAccountStep] = useState<'MODE' | 'USERNAME' | 'PASSWORD'>('MODE');
  const [accountError, setAccountError] = useState('');
  const [confirmPassword, setConfirmPassword] = useState(oobe.password);
  const [finalMsgIdx, setFinalMsgIdx] = useState(0);

  // Animate OOBE_FINALIZATION
  useEffect(() => {
    if (simState !== 'OOBE_FINALIZATION') return;
    setFinalMsgIdx(0);
    const stepMs = simulationSpeed === 2 ? 550 : 1100;
    let idx = 0;

    const interval = window.setInterval(() => {
      idx += 1;
      if (idx >= FINALIZE_MESSAGES.length) {
        window.clearInterval(interval);
        completeOobeSetup();
      } else {
        setFinalMsgIdx(idx);
      }
    }, stepMs);

    return () => window.clearInterval(interval);
  }, [completeOobeSetup, simState, simulationSpeed]);

  // ArrowUp / ArrowDown list selection across Region, Keyboard, and Network OOBE screens
  useEffect(() => {
    if (
      simState !== 'OOBE_REGION' &&
      simState !== 'OOBE_KEYBOARD' &&
      simState !== 'OOBE_NETWORK'
    ) {
      return;
    }

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
      const delta = e.key === 'ArrowDown' ? 1 : -1;

      if (simState === 'OOBE_REGION') {
        e.preventDefault();
        const curr = Math.max(0, REGIONS.indexOf(oobe.region));
        updateOobe({ region: REGIONS[(curr + delta + REGIONS.length) % REGIONS.length] });
        return;
      }

      if (simState === 'OOBE_KEYBOARD' && keyboardSubStep === 'PRIMARY') {
        e.preventDefault();
        const curr = Math.max(0, KEYBOARDS.indexOf(oobe.keyboardLayout));
        updateOobe({
          keyboardLayout: KEYBOARDS[(curr + delta + KEYBOARDS.length) % KEYBOARDS.length],
        });
        return;
      }

      if (simState === 'OOBE_KEYBOARD' && keyboardSubStep === 'SECOND_PICK') {
        e.preventDefault();
        const secondList = KEYBOARDS.filter((k) => k !== oobe.keyboardLayout);
        const curr = Math.max(0, secondList.indexOf(oobe.secondKeyboardLayout ?? secondList[0]));
        updateOobe({
          secondKeyboardLayout:
            secondList[(curr + delta + secondList.length) % secondList.length],
        });
        return;
      }

      if (simState === 'OOBE_NETWORK') {
        e.preventDefault();
        const ethName = `Ethernet (${hardware.networkAdapter})`;
        const nets = bios.onboardLan
          ? [ethName, 'Home-WiFi-5G', 'Lab-Network']
          : ['Home-WiFi-5G', 'Lab-Network'];
        const curr = oobe.networkConnected ? Math.max(0, nets.indexOf(oobe.networkName)) : 0;
        const picked = nets[(curr + delta + nets.length) % nets.length];
        updateOobe({ networkConnected: true, networkName: picked });
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    bios.onboardLan,
    hardware.networkAdapter,
    keyboardSubStep,
    oobe.keyboardLayout,
    oobe.networkConnected,
    oobe.networkName,
    oobe.region,
    oobe.secondKeyboardLayout,
    simState,
    updateOobe,
  ]);

  // 6. OOBE_FINALIZATION
  if (simState === 'OOBE_FINALIZATION') {
    return (
      <div
        className="w-full h-full win-ui flex flex-col items-center justify-center p-8 text-white text-center transition-colors duration-700"
        style={{
          background:
            finalMsgIdx % 2 === 0
              ? 'radial-gradient(circle at 50% 45%, #0067b8 0%, #004578 100%)'
              : 'radial-gradient(circle at 50% 45%, #0078d7 0%, #003b66 100%)',
        }}
        data-testid="oobe-finalization-screen"
      >
        <div className="space-y-4 max-w-lg">
          <h1 className="text-3xl sm:text-4xl font-light tracking-tight">
            {FINALIZE_MESSAGES[finalMsgIdx]}
          </h1>
          <p className="text-sm text-white/75">Don&apos;t turn off your PC</p>
        </div>
        <div className="mt-10">
          <Win10Spinner size={34} />
        </div>
      </div>
    );
  }

  return (
    <div
      className="w-full h-full win-ui bg-[#005a9e] text-white flex flex-col justify-between p-6 sm:p-10 overflow-y-auto"
      data-testid={`oobe-screen-${simState.toLowerCase()}`}
    >
      {/* Top OOBE step badge */}
      <div className="flex items-center justify-between text-xs text-white/75">
        <span>Windows 10 Setup — Out-Of-Box Experience</span>
        <span>
          {simState === 'OOBE_REGION' && 'Step 1 of 5 • Region'}
          {simState === 'OOBE_KEYBOARD' && 'Step 2 of 5 • Keyboard'}
          {simState === 'OOBE_NETWORK' && 'Step 3 of 5 • Network'}
          {simState === 'OOBE_ACCOUNT' && 'Step 4 of 5 • Account'}
          {simState === 'OOBE_PRIVACY' && 'Step 5 of 5 • Privacy'}
        </span>
      </div>

      {/* Main Content Area */}
      <div className="my-auto py-4 max-w-2xl w-full mx-auto">
        {/* 1. OOBE_REGION */}
        {simState === 'OOBE_REGION' && (
          <div className="space-y-5">
            <div className="flex items-center gap-3">
              <Globe className="w-8 h-8 text-white/90" />
              <h1 className="text-2xl sm:text-3xl font-light">
                Let&apos;s start with region. Is this right?
              </h1>
            </div>

            <div className="border border-white/30 bg-[#004578] max-h-60 overflow-y-auto win-scroll">
              {REGIONS.map((region) => {
                const selected = oobe.region === region;
                return (
                  <button
                    key={region}
                    type="button"
                    onClick={() => updateOobe({ region })}
                    className={`w-full text-left px-4 py-2.5 text-sm cursor-pointer border-b border-white/10 ${
                      selected
                        ? 'bg-white text-[#005a9e] font-semibold'
                        : 'hover:bg-white/10 text-white'
                    }`}
                  >
                    {region}
                  </button>
                );
              })}
            </div>

            <div className="flex justify-end pt-2">
              <button
                type="button"
                onClick={() => {
                  setKeyboardSubStep('PRIMARY');
                  transitionTo('OOBE_KEYBOARD');
                }}
                data-testid="oobe-region-next"
                data-kbd-autofocus="true"
                className="px-8 py-2 bg-white text-[#005a9e] hover:bg-[#e6f2fa] text-sm font-semibold cursor-pointer"
              >
                Yes
              </button>
            </div>
          </div>
        )}

        {/* 2. OOBE_KEYBOARD */}
        {simState === 'OOBE_KEYBOARD' && (
          <div className="space-y-5">
            <div className="flex items-center gap-3">
              <Keyboard className="w-8 h-8 text-white/90" />
              <h1 className="text-2xl sm:text-3xl font-light">
                {keyboardSubStep === 'PRIMARY' && 'Is this the right keyboard layout?'}
                {keyboardSubStep === 'SECOND_ASK' && 'Want to add a second keyboard layout?'}
                {keyboardSubStep === 'SECOND_PICK' && 'Choose a second keyboard layout'}
              </h1>
            </div>

            {keyboardSubStep === 'PRIMARY' && (
              <>
                <div className="border border-white/30 bg-[#004578] max-h-56 overflow-y-auto win-scroll">
                  {KEYBOARDS.map((kb) => {
                    const selected = oobe.keyboardLayout === kb;
                    return (
                      <button
                        key={kb}
                        type="button"
                        onClick={() => updateOobe({ keyboardLayout: kb })}
                        className={`w-full text-left px-4 py-2.5 text-sm cursor-pointer border-b border-white/10 ${
                          selected
                            ? 'bg-white text-[#005a9e] font-semibold'
                            : 'hover:bg-white/10 text-white'
                        }`}
                      >
                        {kb}
                      </button>
                    );
                  })}
                </div>
                <div className="flex justify-between pt-2">
                  <button
                    type="button"
                    onClick={() => transitionTo('OOBE_REGION')}
                    className="px-5 py-2 border border-white/50 hover:bg-white/10 text-sm cursor-pointer"
                  >
                    Back
                  </button>
                  <button
                    type="button"
                    onClick={() => setKeyboardSubStep('SECOND_ASK')}
                    data-testid="oobe-keyboard-yes"
                    data-kbd-autofocus="true"
                    className="px-8 py-2 bg-white text-[#005a9e] hover:bg-[#e6f2fa] text-sm font-semibold cursor-pointer"
                  >
                    Yes
                  </button>
                </div>
              </>
            )}

            {keyboardSubStep === 'SECOND_ASK' && (
              <>
                <p className="text-sm text-white/85">
                  Primary keyboard selected: <strong>{oobe.keyboardLayout}</strong>. If you also
                  use another keyboard layout, you can add it now or skip this step.
                </p>
                <div className="flex justify-between pt-4">
                  <button
                    type="button"
                    onClick={() => setKeyboardSubStep('PRIMARY')}
                    className="px-5 py-2 border border-white/50 hover:bg-white/10 text-sm cursor-pointer"
                  >
                    Back
                  </button>
                  <div className="flex gap-3">
                    <button
                      type="button"
                      onClick={() => {
                        updateOobe({ secondKeyboardLayout: null });
                        transitionTo('OOBE_NETWORK');
                      }}
                      data-testid="oobe-second-kb-skip"
                      data-kbd-autofocus="true"
                      className="px-6 py-2 border border-white/60 hover:bg-white/10 text-sm cursor-pointer"
                    >
                      Skip
                    </button>
                    <button
                      type="button"
                      onClick={() => setKeyboardSubStep('SECOND_PICK')}
                      className="px-6 py-2 bg-white text-[#005a9e] hover:bg-[#e6f2fa] text-sm font-semibold cursor-pointer"
                    >
                      Add layout
                    </button>
                  </div>
                </div>
              </>
            )}

            {keyboardSubStep === 'SECOND_PICK' && (
              <>
                <div className="border border-white/30 bg-[#004578] max-h-52 overflow-y-auto win-scroll">
                  {KEYBOARDS.filter((k) => k !== oobe.keyboardLayout).map((kb) => {
                    const selected = oobe.secondKeyboardLayout === kb;
                    return (
                      <button
                        key={kb}
                        type="button"
                        onClick={() => updateOobe({ secondKeyboardLayout: kb })}
                        className={`w-full text-left px-4 py-2.5 text-sm cursor-pointer border-b border-white/10 ${
                          selected
                            ? 'bg-white text-[#005a9e] font-semibold'
                            : 'hover:bg-white/10 text-white'
                        }`}
                      >
                        {kb}
                      </button>
                    );
                  })}
                </div>
                <div className="flex justify-between pt-2">
                  <button
                    type="button"
                    onClick={() => setKeyboardSubStep('SECOND_ASK')}
                    className="px-5 py-2 border border-white/50 hover:bg-white/10 text-sm cursor-pointer"
                  >
                    Back
                  </button>
                  <button
                    type="button"
                    onClick={() => transitionTo('OOBE_NETWORK')}
                    data-kbd-autofocus="true"
                    className="px-8 py-2 bg-white text-[#005a9e] hover:bg-[#e6f2fa] text-sm font-semibold cursor-pointer"
                  >
                    Next
                  </button>
                </div>
              </>
            )}
          </div>
        )}

        {/* 3. OOBE_NETWORK */}
        {simState === 'OOBE_NETWORK' && (
          <div className="space-y-5">
            <div className="flex items-center gap-3">
              {bios.onboardLan ? (
                <Wifi className="w-8 h-8 text-white/90" />
              ) : (
                <WifiOff className="w-8 h-8 text-white/75" />
              )}
              <h1 className="text-2xl sm:text-3xl font-light">
                Let&apos;s connect you to a network
              </h1>
            </div>

            <div className="border border-white/30 bg-[#004578] divide-y divide-white/15">
              {bios.onboardLan ? (
                <button
                  type="button"
                  onClick={() =>
                    updateOobe({
                      networkConnected: true,
                      networkName: `Ethernet (${hardware.networkAdapter})`,
                    })
                  }
                  className={`w-full text-left px-4 py-3 flex items-center justify-between cursor-pointer ${
                    oobe.networkConnected && oobe.networkName.startsWith('Ethernet')
                      ? 'bg-white text-[#005a9e]'
                      : 'hover:bg-white/10'
                  }`}
                >
                  <div>
                    <div className="text-sm font-semibold">
                      Ethernet — {hardware.networkAdapter}
                    </div>
                    <div className="text-xs opacity-80">1.0 Gbps • Connected</div>
                  </div>
                  <span className="text-xs font-semibold">Connected</span>
                </button>
              ) : (
                <div className="px-4 py-3 text-xs text-white/80">
                  Realtek Ethernet Controller is disabled in BIOS Setup (Advanced → Onboard
                  Devices).
                </div>
              )}

              {['Home-WiFi-5G', 'Lab-Network'].map((ssid) => {
                const selected = oobe.networkConnected && oobe.networkName === ssid;
                return (
                  <button
                    key={ssid}
                    type="button"
                    onClick={() => updateOobe({ networkConnected: true, networkName: ssid })}
                    className={`w-full text-left px-4 py-3 flex items-center justify-between cursor-pointer ${
                      selected ? 'bg-white text-[#005a9e]' : 'hover:bg-white/10'
                    }`}
                  >
                    <div>
                      <div className="text-sm font-medium">{ssid}</div>
                      <div className="text-xs opacity-75">Secured • WPA2</div>
                    </div>
                    <span className="text-xs">{selected ? 'Connected' : 'Connect'}</span>
                  </button>
                );
              })}
            </div>

            <div className="flex justify-between items-center pt-2">
              <button
                type="button"
                onClick={() => {
                  updateOobe({ networkConnected: false, networkName: 'Not connected' });
                  setAccountStep('MODE');
                  transitionTo('OOBE_ACCOUNT');
                }}
                data-testid="oobe-no-internet"
                className="text-xs text-white/85 hover:underline cursor-pointer"
              >
                I don&apos;t have internet
              </button>

              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={() => transitionTo('OOBE_KEYBOARD')}
                  className="px-5 py-2 border border-white/50 hover:bg-white/10 text-sm cursor-pointer"
                >
                  Back
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAccountStep('MODE');
                    transitionTo('OOBE_ACCOUNT');
                  }}
                  data-testid="oobe-network-next"
                  data-kbd-autofocus="true"
                  className="px-8 py-2 bg-white text-[#005a9e] hover:bg-[#e6f2fa] text-sm font-semibold cursor-pointer"
                >
                  Next
                </button>
              </div>
            </div>
          </div>
        )}

        {/* 4. OOBE_ACCOUNT */}
        {simState === 'OOBE_ACCOUNT' && (
          <div className="space-y-5">
            <div className="flex items-center gap-3">
              <User className="w-8 h-8 text-white/90" />
              <h1 className="text-2xl sm:text-3xl font-light">
                {accountStep === 'MODE' && 'Sign in with Microsoft or use a local account'}
                {accountStep === 'USERNAME' && "Who's going to use this PC?"}
                {accountStep === 'PASSWORD' && 'Create a super memorable password'}
              </h1>
            </div>

            {accountStep === 'MODE' && (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      updateOobe({ accountType: 'LOCAL' });
                      setAccountStep('USERNAME');
                      setAccountError('');
                    }}
                    data-testid="oobe-account-local"
                    data-kbd-autofocus="true"
                    className={`p-4 border text-left space-y-1 cursor-pointer ${
                      oobe.accountType === 'LOCAL'
                        ? 'bg-white text-[#005a9e] border-white'
                        : 'bg-[#004578] border-white/40 hover:bg-white/10'
                    }`}
                  >
                    <div className="font-semibold text-sm">Offline / Local Account</div>
                    <div className="text-xs opacity-85">
                      Create a local Windows 10 username and optional password directly on this PC.
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      updateOobe({ accountType: 'MICROSOFT' });
                      setAccountStep('USERNAME');
                      setAccountError('');
                    }}
                    data-testid="oobe-account-microsoft"
                    className={`p-4 border text-left space-y-1 cursor-pointer ${
                      oobe.accountType === 'MICROSOFT'
                        ? 'bg-white text-[#005a9e] border-white'
                        : 'bg-[#004578] border-white/40 hover:bg-white/10'
                    }`}
                  >
                    <div className="font-semibold text-sm">Microsoft Account</div>
                    <div className="text-xs opacity-85">
                      Sign in with an email address to link your simulated profile.
                    </div>
                  </button>
                </div>

                <div className="flex justify-between pt-2">
                  <button
                    type="button"
                    onClick={() => transitionTo('OOBE_NETWORK')}
                    className="px-5 py-2 border border-white/50 hover:bg-white/10 text-sm cursor-pointer"
                  >
                    Back
                  </button>
                </div>
              </>
            )}

            {accountStep === 'USERNAME' && (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (oobe.accountType === 'MICROSOFT' && !oobe.microsoftEmail.includes('@')) {
                    setAccountError('Enter a valid Microsoft email address (e.g., user@outlook.com).');
                    return;
                  }
                  if (!oobe.username.trim()) {
                    setAccountError('Please enter a username for your PC account.');
                    return;
                  }
                  setAccountError('');
                  setAccountStep('PASSWORD');
                }}
                className="space-y-4"
              >
                {oobe.accountType === 'MICROSOFT' && (
                  <label className="block space-y-1">
                    <span className="text-xs text-white/85">Microsoft account email</span>
                    <input
                      type="email"
                      value={oobe.microsoftEmail}
                      onChange={(e) => {
                        const email = e.target.value;
                        updateOobe({
                          microsoftEmail: email,
                          username: oobe.username || email.split('@')[0] || '',
                        });
                        setAccountError('');
                      }}
                      placeholder="name@outlook.com"
                      className="w-full max-w-md bg-white text-black px-3 py-2 text-sm focus:outline-none"
                    />
                  </label>
                )}

                <label className="block space-y-1">
                  <span className="text-xs text-white/85">Name</span>
                  <input
                    type="text"
                    autoFocus
                    value={oobe.username}
                    onChange={(e) => {
                      updateOobe({ username: e.target.value });
                      setAccountError('');
                    }}
                    placeholder="e.g. Admin"
                    data-testid="oobe-username-input"
                    data-kbd-autofocus="true"
                    className="w-full max-w-md bg-white text-black px-3 py-2 text-sm focus:outline-none"
                  />
                </label>

                {accountError && <p className="text-xs text-[#fde047]">{accountError}</p>}

                <div className="flex justify-between pt-2">
                  <button
                    type="button"
                    onClick={() => setAccountStep('MODE')}
                    className="px-5 py-2 border border-white/50 hover:bg-white/10 text-sm cursor-pointer"
                  >
                    Back
                  </button>
                  <button
                    type="submit"
                    data-testid="oobe-username-next"
                    className="px-8 py-2 bg-white text-[#005a9e] hover:bg-[#e6f2fa] text-sm font-semibold cursor-pointer"
                  >
                    Next
                  </button>
                </div>
              </form>
            )}

            {accountStep === 'PASSWORD' && (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (oobe.password && oobe.password !== confirmPassword) {
                    setAccountError("Passwords don't match. Try entering them again.");
                    return;
                  }
                  setAccountError('');
                  transitionTo('OOBE_PRIVACY');
                }}
                className="space-y-3"
              >
                <p className="text-xs text-white/85">
                  Leave the password blank if you don&apos;t want to require a password at login.
                </p>

                <label className="block space-y-1">
                  <span className="text-xs text-white/85">Password (optional)</span>
                  <input
                    type="password"
                    autoFocus
                    value={oobe.password}
                    onChange={(e) => {
                      updateOobe({ password: e.target.value });
                      setAccountError('');
                    }}
                    data-testid="oobe-password-input"
                    data-kbd-autofocus="true"
                    className="w-full max-w-md bg-white text-black px-3 py-2 text-sm focus:outline-none"
                  />
                </label>

                {oobe.password && (
                  <>
                    <label className="block space-y-1">
                      <span className="text-xs text-white/85">Confirm password</span>
                      <input
                        type="password"
                        value={confirmPassword}
                        onChange={(e) => {
                          setConfirmPassword(e.target.value);
                          setAccountError('');
                        }}
                        data-testid="oobe-password-confirm-input"
                        className="w-full max-w-md bg-white text-black px-3 py-2 text-sm focus:outline-none"
                      />
                    </label>
                    <label className="block space-y-1">
                      <span className="text-xs text-white/85">Password hint (optional)</span>
                      <input
                        type="text"
                        value={oobe.passwordHint}
                        onChange={(e) => updateOobe({ passwordHint: e.target.value })}
                        className="w-full max-w-md bg-white text-black px-3 py-2 text-sm focus:outline-none"
                      />
                    </label>
                  </>
                )}

                {accountError && <p className="text-xs text-[#fde047]">{accountError}</p>}

                <div className="flex justify-between pt-2">
                  <button
                    type="button"
                    onClick={() => setAccountStep('USERNAME')}
                    className="px-5 py-2 border border-white/50 hover:bg-white/10 text-sm cursor-pointer"
                  >
                    Back
                  </button>
                  <button
                    type="submit"
                    data-testid="oobe-password-next"
                    className="px-8 py-2 bg-white text-[#005a9e] hover:bg-[#e6f2fa] text-sm font-semibold cursor-pointer"
                  >
                    Next
                  </button>
                </div>
              </form>
            )}
          </div>
        )}

        {/* 5. OOBE_PRIVACY */}
        {simState === 'OOBE_PRIVACY' && (
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <ShieldCheck className="w-8 h-8 text-white/90" />
              <h1 className="text-2xl sm:text-3xl font-light">
                Choose privacy settings for your device
              </h1>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-h-[420px] overflow-y-auto win-scroll pr-1">
              {PRIVACY_ITEMS.map((item) => {
                const enabled = oobe.privacy[item.key];
                return (
                  <div
                    key={item.key}
                    className="bg-[#004578] border border-white/25 p-3 flex flex-col justify-between gap-2"
                  >
                    <div>
                      <div className="text-sm font-semibold">{item.title}</div>
                      <p className="text-[11.5px] text-white/80 leading-snug mt-0.5">
                        {item.desc}
                      </p>
                    </div>
                    <div className="flex items-center justify-between pt-1">
                      <span className="text-xs font-medium">{enabled ? 'Yes' : 'No'}</span>
                      <button
                        type="button"
                        role="switch"
                        aria-checked={enabled}
                        aria-label={item.title}
                        onClick={() => updatePrivacy({ [item.key]: !enabled })}
                        data-testid={`privacy-toggle-${item.key}`}
                        className={`w-11 h-5 rounded-full border transition-colors relative cursor-pointer ${
                          enabled ? 'bg-white border-white' : 'bg-transparent border-white/70'
                        }`}
                      >
                        <span
                          className={`block w-3.5 h-3.5 rounded-full transition-transform ${
                            enabled
                              ? 'translate-x-6 bg-[#005a9e]'
                              : 'translate-x-0.5 bg-white'
                          }`}
                        />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="flex justify-between pt-2">
              <button
                type="button"
                onClick={() => transitionTo('OOBE_ACCOUNT')}
                className="px-5 py-2 border border-white/50 hover:bg-white/10 text-sm cursor-pointer"
              >
                Back
              </button>
              <button
                type="button"
                onClick={() => transitionTo('OOBE_FINALIZATION')}
                data-testid="oobe-privacy-accept"
                data-kbd-autofocus="true"
                className="px-8 py-2 bg-white text-[#005a9e] hover:bg-[#e6f2fa] text-sm font-semibold cursor-pointer"
              >
                Accept
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Bottom accessibility/region info */}
      <div className="flex items-center justify-between text-[11px] text-white/65">
        <span>Region: {oobe.region} • Keyboard: {oobe.keyboardLayout}</span>
        <span>Privacy selections are saved to your Windows profile</span>
      </div>
    </div>
  );
}
