import React, { useId, useState, useEffect } from "react";
import {
  X,
  Mic,
  Video,
  Volume2,
  Cpu,
  Sliders,
  Sun,
  Moon,
  Sparkles,
  Check,
  AudioLines,
  Rocket,
  Bell,
  Headphones,
} from "lucide-react";
import { UserPreferences } from "../types";
import { MicProcessor, MicLevelInfo, MIC_DB_MIN, MIC_DB_MAX } from "../utils/micProcessor";
import { ModoDesempenho, setModoDesempenho, useModoDesempenho } from "../utils/desempenho";
import { SONS_ENTRADA, SomEntradaId, getSomEntrada, setSomEntrada, tocarSomEntrada } from "../utils/audioChimes";

const sections = [
  { id: "geral", label: "Geral", description: "Tema e preferências do app", icon: Sliders },
  { id: "audio", label: "Áudio", description: "Microfone, saída e limpeza da sua voz", icon: Mic },
  { id: "video", label: "Vídeo", description: "Escolha a câmera usada nas chamadas", icon: Video },
  { id: "desempenho", label: "Desempenho", description: "Reduza o impacto da chamada no desempenho do jogo", icon: Rocket },
  { id: "sons", label: "Sons", description: "Personalize o som de entrada na sala", icon: Bell },
] as const;

const panelClass = "rounded-xl border border-[#2A2D35] bg-[#191B21] p-3.5 sm:p-4";
const fieldClass = "w-full min-w-0 rounded-lg border border-[#2A2D35] bg-[#121419] px-3 py-2.5 text-sm text-[#ECECEC] focus-visible:outline-2 focus-visible:outline-[#5EEAD4]";
const actionClass = "shrink-0 cursor-pointer rounded-lg border border-[#2A2D35] px-3 py-2 text-xs font-semibold text-[#ECECEC] hover:border-[#5EEAD4]/60 focus-visible:outline-2 focus-visible:outline-[#5EEAD4]";

function SettingSwitch({ label, checked, onChange }: {
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <label className="relative block h-6 w-10 shrink-0 cursor-pointer">
      <input
        type="checkbox"
        role="switch"
        aria-label={label}
        checked={checked}
        onChange={(event) => onChange(event.target.checked)}
        className="peer sr-only"
      />
      <span className="absolute inset-0 rounded-full bg-[#343942] transition-colors peer-checked:bg-[#5EEAD4] peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-[#5EEAD4]" />
      <span className="absolute top-1 left-1 size-4 rounded-full bg-[#B3BAC3] transition-[translate,background-color] peer-checked:translate-x-4 peer-checked:bg-[#152724]" />
    </label>
  );
}

function DeviceSelect({ label, deviceName, icon: Icon, devices, value, onChange }: {
  label: string;
  deviceName: string;
  icon: typeof Mic;
  devices: MediaDeviceInfo[];
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <label className="block min-w-0 space-y-1.5">
      <span className="flex items-center gap-2 font-semibold">
        <Icon className="size-4 text-[#5EEAD4]" aria-hidden="true" />
        {label}
      </span>
      <select className={fieldClass} value={value} onChange={(event) => onChange(event.target.value)}>
        <option value="">Padrão do Sistema</option>
        {devices.map((device, index) => (
          <option key={device.deviceId || index} value={device.deviceId}>
            {device.label || `${deviceName} ${index + 1}`}
          </option>
        ))}
      </select>
    </label>
  );
}

const dbToPct = (db: number) =>
  Math.max(0, Math.min(100, ((db - MIC_DB_MIN) / (MIC_DB_MAX - MIC_DB_MIN)) * 100));

// Medidor + slider de sensibilidade (estilo Discord): a barra mostra o volume da sua voz
// e o marcador mostra onde está o limite. Abaixo dele o microfone fica mudo.
const SensibilidadeMicrofone: React.FC<{
  micProcessor: MicProcessor | null;
  preferences: UserPreferences;
  onUpdatePreferences: (updates: Partial<UserPreferences>) => void;
}> = ({ micProcessor, preferences, onUpdatePreferences }) => {
  const [info, setInfo] = useState<MicLevelInfo | null>(() => (micProcessor ? micProcessor.level : null));

  useEffect(() => {
    if (!micProcessor) {
      setInfo(null);
      return;
    }
    return micProcessor.subscribe(setInfo);
  }, [micProcessor]);

  const auto = preferences.autoSensitivity;
  const thresholdDb = auto ? info?.thresholdDb ?? -55 : preferences.sensitivityDb;
  const levelPct = info ? dbToPct(info.levelDb) : 0;
  const thrPct = dbToPct(thresholdDb);
  const passando = !!info && info.open;

  return (
    <div className="space-y-2.5">
      <div className="flex items-center justify-between gap-3">
        <div>
          <span className="font-semibold text-[#ECECEC] block">Sensibilidade automática</span>
          <span className="text-[11px] text-[#8B8F98]">O eco decide sozinho quando é a sua voz</span>
        </div>
        <SettingSwitch
          label="Sensibilidade automática"
          checked={auto}
          onChange={(checked) => onUpdatePreferences({ autoSensitivity: checked })}
        />
      </div>

      <div className="space-y-1.5">
        <div className="flex items-center justify-between text-[11px] text-[#8B8F98]">
          <span>Sensibilidade do microfone</span>
          <span className="font-mono text-[#C4B5FD]">{Math.round(thresholdDb)} dB{auto ? " (auto)" : ""}</span>
        </div>

        {/* Medidor ao vivo com o limite marcado */}
        <div className="relative w-full h-2.5 rounded-full overflow-hidden bg-[#2A2D35]">
          <div
            className="absolute inset-y-0 left-0 bg-[#F5C76B]/25"
            style={{ width: `${thrPct}%` }}
          />
          <div
            className={`absolute inset-y-0 left-0 transition-[width] duration-75 ${passando ? "bg-[#5EEAD4]" : "bg-[#F5C76B]"}`}
            style={{ width: `${levelPct}%` }}
          />
          <div
            className="absolute inset-y-[-2px] w-[2px] bg-[#ECECEC] shadow-[0_0_4px_rgba(255,255,255,0.8)]"
            style={{ left: `calc(${thrPct}% - 1px)` }}
          />
        </div>

        <input
          type="range"
          aria-label="Sensibilidade do microfone"
          min={MIC_DB_MIN}
          max={MIC_DB_MAX}
          step={1}
          value={Math.round(thresholdDb)}
          disabled={auto}
          onChange={(e) => onUpdatePreferences({ sensitivityDb: Number(e.target.value) })}
          className={`w-full accent-[#C4B5FD] ${auto ? "opacity-40 cursor-not-allowed" : "cursor-pointer"}`}
        />

        <div className="flex items-center justify-between text-[10px] text-[#8B8F98]">
          <span>-100 dB</span>
          <span className={passando ? "text-[#5EEAD4] font-semibold" : ""}>
            {!micProcessor
              ? "Medidor disponível durante a call"
              : passando
              ? "Sua voz está passando"
              : "Silenciado (abaixo da sensibilidade)"}
          </span>
          <span>0 dB</span>
        </div>
        {!auto && (
          <span className="text-[10px] text-[#8B8F98] block">
            Fale normalmente e deixe o marcador branco logo abaixo da barra verde da sua voz.
          </span>
        )}
      </div>
    </div>
  );
};

interface SettingsModalProps {
  isOpen: boolean;
  preferences: UserPreferences;
  audioTestLevel: number;
  onClose: () => void;
  onUpdatePreferences: (updates: Partial<UserPreferences>) => void;
  isDarkTheme?: boolean;
  onToggleTheme?: () => void;
  isMockupDemoActive?: boolean;
  onToggleMockupDemo?: () => void;
  micProcessor?: MicProcessor | null;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  isOpen,
  preferences,
  audioTestLevel,
  onClose,
  onUpdatePreferences,
  isDarkTheme = true,
  onToggleTheme,
  isMockupDemoActive = false,
  onToggleMockupDemo,
  micProcessor = null,
}) => {
  const [audioInputs, setAudioInputs] = useState<MediaDeviceInfo[]>([]);
  const [audioOutputs, setAudioOutputs] = useState<MediaDeviceInfo[]>([]);
  const [videoInputs, setVideoInputs] = useState<MediaDeviceInfo[]>([]);
  const [recordingKey, setRecordingKey] = useState(false);
  const [section, setSection] = useState<(typeof sections)[number]>(sections[1]);
  const titleId = useId();
  const contentId = useId();

  useEffect(() => {
    if (!isOpen) return;

    const getDevices = async () => {
      try {
        const devices = await navigator.mediaDevices.enumerateDevices();
        setAudioInputs(devices.filter((d) => d.kind === "audioinput"));
        setAudioOutputs(devices.filter((d) => d.kind === "audiooutput"));
        setVideoInputs(devices.filter((d) => d.kind === "videoinput"));
      } catch (err) {
        console.warn("Could not enumerate media devices:", err);
      }
    };

    getDevices();
  }, [isOpen]);

  useEffect(() => {
    if (!recordingKey) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      e.preventDefault();
      onUpdatePreferences({ pushToTalkKey: e.code });
      setRecordingKey(false);
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [recordingKey, onUpdatePreferences]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#111318]/75 p-2 backdrop-blur-sm sm:p-5">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="relative grid h-[min(39rem,calc(100dvh-1rem))] w-full max-w-[48rem] grid-rows-[auto_minmax(0,1fr)] overflow-hidden rounded-2xl border border-[#2A2D35] bg-[#16181D] text-[#ECECEC] shadow-2xl sm:h-[min(39rem,calc(100dvh-2.5rem))] sm:grid-cols-[10.75rem_minmax(0,1fr)] sm:grid-rows-1"
      >
        <aside className="min-w-0 border-b border-[#2A2D35] bg-[#111318] px-3 pt-3 sm:border-r sm:border-b-0 sm:p-3.5 sm:pt-5">
          <h2 id={titleId} className="flex items-center gap-2 pr-9 text-sm font-bold sm:pr-0">
            <Sliders className="size-4 text-[#5EEAD4]" aria-hidden="true" />
            Configurações
          </h2>
          <nav aria-label="Seções de Configurações" className="mt-2 flex gap-1 overflow-x-auto pb-2 sm:mt-5 sm:flex-col sm:pb-0">
            {sections.map((item) => {
              const Icon = item.icon;
              const active = item.id === section.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  aria-current={active ? "true" : undefined}
                  aria-controls={contentId}
                  onClick={() => setSection(item)}
                  className={`flex shrink-0 cursor-pointer items-center gap-2 rounded-lg px-2.5 py-2 text-left text-xs font-semibold outline-offset-[-2px] focus-visible:outline-2 focus-visible:outline-[#5EEAD4] sm:py-2.5 ${
                    active ? "bg-[#1B3433] text-[#5EEAD4]" : "text-[#A3AAB5] hover:bg-[#20242C] hover:text-[#ECECEC]"
                  }`}
                >
                  <Icon className="size-4 shrink-0" aria-hidden="true" />
                  {item.label}
                </button>
              );
            })}
          </nav>
        </aside>

        <button
          type="button"
          aria-label="Fechar configurações"
          onClick={onClose}
          className="absolute top-2 right-2 cursor-pointer rounded-lg p-2 text-[#A3AAB5] hover:bg-[#262A32] hover:text-[#ECECEC] focus-visible:outline-2 focus-visible:outline-[#5EEAD4] sm:top-4 sm:right-4"
        >
          <X className="size-4" aria-hidden="true" />
        </button>

        <div className="flex min-h-0 min-w-0 flex-col">
          <section
            id={contentId}
            key={section.id}
            aria-label={section.label}
            className="min-h-0 flex-1 space-y-3.5 overflow-y-auto px-3.5 py-4 text-xs sm:px-5 sm:py-5"
          >
            <header className="pr-8">
              <h3 className="text-xl leading-tight font-bold">{section.label}</h3>
              <p className="mt-0.5 text-sm text-[#A3AAB5]">{section.description}</p>
            </header>

            {section.id === "geral" && (
              <div className={panelClass}>
                {onToggleTheme && (
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5">
                      {isDarkTheme ? <Moon className="size-4 shrink-0 text-[#C4B5FD]" /> : <Sun className="size-4 shrink-0 text-[#5EEAD4]" />}
                      <div>
                        <span className="block font-semibold">Tema do App</span>
                        <span className="text-[#A3AAB5]">{isDarkTheme ? "Tema escuro ativo" : "Tema claro ativo"}</span>
                      </div>
                    </div>
                    <button type="button" onClick={onToggleTheme} className={actionClass}>
                      {isDarkTheme ? "Mudar para Claro" : "Mudar para Escuro"}
                    </button>
                  </div>
                )}
                {onToggleMockupDemo && (
                  <div className={`flex items-center justify-between gap-3 ${onToggleTheme ? "mt-3 border-t border-[#2A2D35] pt-3" : ""}`}>
                    <div className="flex items-center gap-2.5">
                      <Sparkles className="size-4 shrink-0 text-[#C4B5FD]" />
                      <div>
                        <span className="block font-semibold">Visualização de Mockup</span>
                        <span className="text-[#A3AAB5]">
                          {isMockupDemoActive ? "Mockup de demonstração ativo" : "Exibir cards e dados de demonstração"}
                        </span>
                      </div>
                    </div>
                    <button type="button" onClick={onToggleMockupDemo} aria-pressed={isMockupDemoActive} className={actionClass}>
                      {isMockupDemoActive ? "Desativar" : "Ver Mockup"}
                    </button>
                  </div>
                )}
              </div>
            )}

            {section.id === "audio" && (
              <>
                <div className={`${panelClass} space-y-3`}>
                  <h4 className="text-[11px] font-bold tracking-wide text-[#A3AAB5] uppercase">Dispositivos</h4>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <DeviceSelect
                      label="Microfone"
                      deviceName="Microfone"
                      icon={Mic}
                      devices={audioInputs}
                      value={preferences.selectedAudioInput}
                      onChange={(value) => onUpdatePreferences({ selectedAudioInput: value })}
                    />
                    <DeviceSelect
                      label="Alto-falante / Fone"
                      deviceName="Saída"
                      icon={Headphones}
                      devices={audioOutputs}
                      value={preferences.selectedAudioOutput}
                      onChange={(value) => onUpdatePreferences({ selectedAudioOutput: value })}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2 text-[11px] text-[#A3AAB5]">
                      <span>Nível de captação do microfone</span>
                      <span className="font-mono text-[#5EEAD4]">{Math.round(audioTestLevel)}%</span>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#2A2D35]">
                      <div
                        className="h-full bg-[#5EEAD4] transition-[width] duration-75"
                        style={{ width: `${Math.min(100, audioTestLevel)}%` }}
                      />
                    </div>
                  </div>
                </div>

                <div className={`${panelClass} space-y-2.5`}>
                  <div className="flex items-center justify-between gap-2">
                    <h4 className="text-[11px] font-bold tracking-wide text-[#A3AAB5] uppercase">Limpeza da voz</h4>
                    <button
                      type="button"
                      onClick={() => window.dispatchEvent(new Event("eco:diag"))}
                      className="cursor-pointer rounded-sm px-1 py-1 text-xs font-semibold text-[#5EEAD4] hover:underline focus-visible:outline-2 focus-visible:outline-[#5EEAD4]"
                      title="Atalho: Ctrl+Shift+D"
                    >
                      Diagnóstico de áudio
                    </button>
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5">
                      <AudioLines className="size-4 shrink-0 text-[#5EEAD4]" />
                      <div>
                        <span className="block font-semibold">Supressão de ruído (IA)</span>
                        <span className="text-[#A3AAB5]">Remove barulhos de fundo e deixa só a sua voz</span>
                        {preferences.aiNoiseSuppression && micProcessor && !micProcessor.aiAvailable && (
                          <span className="block text-[10px] text-[#F5C76B]">IA indisponível neste navegador — usando o filtro básico.</span>
                        )}
                      </div>
                    </div>
                    <SettingSwitch
                      label="Supressão de ruído (IA)"
                      checked={preferences.aiNoiseSuppression}
                      onChange={(checked) => onUpdatePreferences({ aiNoiseSuppression: checked })}
                    />
                  </div>
                  <div className="border-t border-[#2A2D35] pt-2.5">
                    <SensibilidadeMicrofone
                      micProcessor={micProcessor}
                      preferences={preferences}
                      onUpdatePreferences={onUpdatePreferences}
                    />
                  </div>
                  <div className="flex items-center justify-between gap-3 border-t border-[#2A2D35] pt-2.5">
                    <div>
                      <span className="block font-semibold">Supressão de ruído do navegador</span>
                      <span className="text-[#A3AAB5]">Filtro básico, funciona junto com a IA</span>
                    </div>
                    <SettingSwitch
                      label="Supressão de ruído do navegador"
                      checked={preferences.noiseSuppression}
                      onChange={(checked) => onUpdatePreferences({ noiseSuppression: checked })}
                    />
                  </div>
                  <div className="flex items-center justify-between gap-3 border-t border-[#2A2D35] pt-2.5">
                    <div>
                      <span className="block font-semibold">Cancelamento de eco</span>
                      <span className="text-[#A3AAB5]">Evita retorno do áudio dos alto-falantes</span>
                    </div>
                    <SettingSwitch
                      label="Cancelamento de eco"
                      checked={preferences.echoCancellation}
                      onChange={(checked) => onUpdatePreferences({ echoCancellation: checked })}
                    />
                  </div>
                </div>
              </>
            )}

            {section.id === "video" && (
              <div className={panelClass}>
                <DeviceSelect
                  label="Câmera"
                  deviceName="Câmera"
                  icon={Video}
                  devices={videoInputs}
                  value={preferences.selectedVideoInput}
                  onChange={(value) => onUpdatePreferences({ selectedVideoInput: value })}
                />
              </div>
            )}

            {section.id === "desempenho" && (
              <>
                <ModoDesempenhoSeletor />
                <div className={`${panelClass} flex items-center justify-between gap-3`}>
                  <div className="flex items-center gap-2.5">
                    <Cpu className="size-4 shrink-0 text-[#5EEAD4]" />
                    <div>
                      <span className="block font-semibold">Modo Gamer / Baixo Consumo</span>
                      <span className="text-[#A3AAB5]">Otimiza áudio e reduz uso de CPU e GPU</span>
                    </div>
                  </div>
                  <SettingSwitch
                    label="Modo Gamer / Baixo Consumo"
                    checked={preferences.lowResourceMode}
                    onChange={(checked) => onUpdatePreferences({ lowResourceMode: checked })}
                  />
                </div>
              </>
            )}

            {section.id === "sons" && (
              <div className={panelClass}>
                <SomEntradaSeletor />
              </div>
            )}
          </section>

          <footer className="flex shrink-0 justify-end border-t border-[#2A2D35] bg-[#14161B] px-3.5 py-2.5 sm:px-5">
            <button
              type="button"
              onClick={onClose}
              className="cursor-pointer rounded-lg bg-[#5EEAD4] px-4 py-2 text-xs font-bold text-[#132522] hover:bg-[#79F5E1] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#5EEAD4]"
            >
              Salvar e fechar
            </button>
          </footer>
        </div>
      </div>
    </div>
  );
};

function ModoDesempenhoSeletor() {
  const modo = useModoDesempenho();
  const opcoes: Array<[ModoDesempenho, string, string]> = [
    ["auto", "Automático", "Liga sozinho quando você marca \"Estou jogando\""],
    ["on", "Sempre ligado", "Bom pra PC mais fraco"],
    ["off", "Desligado", "Tudo com animação e qualidade máxima"],
  ];
  return (
    <div className={`${panelClass} space-y-3`}>
      <div className="flex items-center justify-between gap-2">
        <span className="font-semibold text-[#ECECEC] flex items-center gap-2">
          <Rocket className="w-4 h-4 text-[#C4B5FD]" />
          Modo Desempenho
        </span>
        <span className="text-[10px] text-[#8B8F98]">pro jogo não travar</span>
      </div>
      <div className="grid grid-cols-3 gap-1 rounded-lg border border-[#2A2D35] bg-[#121419] p-1">
        {opcoes.map(([id, nome]) => (
          <button
            key={id}
            type="button"
            onClick={() => setModoDesempenho(id)}
            aria-pressed={modo === id}
            className={`cursor-pointer rounded-md px-1 py-2 text-xs font-bold transition-colors focus-visible:outline-2 focus-visible:outline-[#5EEAD4] ${
              modo === id ? "bg-[#5EEAD4] text-[#132522]" : "text-[#A3AAB5] hover:bg-[#20242C] hover:text-[#ECECEC]"
            }`}
          >
            {nome}
          </button>
        ))}
      </div>
      <p className="text-[11px] text-[#8B8F98]">{opcoes.find((o) => o[0] === modo)?.[2]}</p>
      <ul className="text-[11px] text-[#ECECEC] space-y-1">
        <li className="flex items-center gap-1.5"><Check className="w-3.5 h-3.5 text-[#5EEAD4]" />Pausa animações (auras, anéis, chuva de moedas)</li>
        <li className="flex items-center gap-1.5"><Check className="w-3.5 h-3.5 text-[#5EEAD4]" />Esconde o fundo animado da sala</li>
        <li className="flex items-center gap-1.5"><Check className="w-3.5 h-3.5 text-[#5EEAD4]" />Tela compartilhada dos outros chega a 15 FPS e ~540p</li>
      </ul>
    </div>
  );
}

function SomEntradaSeletor() {
  const [som, setSom] = React.useState<SomEntradaId>(() => getSomEntrada());
  const soundId = useId();
  return (
    <div className="space-y-2">
      <label htmlFor={soundId} className="font-semibold text-[#ECECEC] flex items-center gap-2">
        <Volume2 className="w-4 h-4 text-[#5EEAD4]" />
        Som quando alguém entra
      </label>
      <div className="flex gap-2">
        <select
          id={soundId}
          value={som}
          onChange={(e) => {
            const v = e.target.value as SomEntradaId;
            setSom(v);
            setSomEntrada(v);
            tocarSomEntrada(v);
          }}
          className={`${fieldClass} flex-1`}
        >
          {SONS_ENTRADA.map((s) => (
            <option key={s.id} value={s.id}>{s.nome}</option>
          ))}
        </select>
        <button
          type="button"
          onClick={() => tocarSomEntrada(som)}
          className={actionClass}
        >
          Testar
        </button>
      </div>
    </div>
  );
}
