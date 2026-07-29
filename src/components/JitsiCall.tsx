import React, { useEffect, useRef, useState } from 'react';
import { Video, VideoOff, Mic, MicOff, PhoneOff, Maximize2, Minimize2, Sparkles } from 'lucide-react';

interface JitsiCallProps {
  campaignId: string;
  campaignName: string;
  userDisplayName: string;
  onClose: () => void;
}

declare global {
  interface Window {
    JitsiMeetExternalAPI: any;
  }
}

export default function JitsiCall({ campaignId, campaignName, userDisplayName, onClose }: JitsiCallProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [loading, setLoading] = useState(true);
  const [isMinimized, setIsMinimized] = useState(false);
  const jitsiApiRef = useRef<any>(null);

  useEffect(() => {
    let active = true;
    const jitsiDomain = import.meta.env.VITE_JITSI_DOMAIN || 'meet.jit.si';
    const scriptId = 'jitsi-external-api-script';
    let script = document.getElementById(scriptId) as HTMLScriptElement;

    const initJitsi = () => {
      if (!active || !containerRef.current) return;

      // Clean up any existing instance first
      if (jitsiApiRef.current) {
        try {
          jitsiApiRef.current.dispose();
        } catch (e) {
          console.error('Error disposing existing Jitsi API', e);
        }
      }

      // Format room name as requested: Tavernaculos-Campanha-${campaignId}
      const roomName = `Tavernaculos-Campanha-${campaignId}`;

      const options = {
        roomName,
        width: '100%',
        height: '100%',
        parentNode: containerRef.current,
        configOverwrite: {
          startWithAudioMuted: true,
          startWithVideoMuted: true,
          prejoinPageEnabled: false,
          disableInviteFunctions: true,
          disableSelfView: false,
          enableWelcomePage: false,
          enableNoisyMicDetection: true,
          // Hide redundant/unwanted toolbar buttons
          toolbarButtons: [
            'microphone',
            'camera',
            'desktop',
            'fullscreen',
            'fodeviceselection',
            'hangup',
            'profile',
            'settings',
            'raisehand',
            'videoquality',
            'filmstrip',
            'tileview',
            'shareaudio'
          ]
        },
        interfaceConfigOverwrite: {
          SHOW_JITSI_WATERMARK: false,
          SHOW_BRAND_WATERMARK: false,
          SHOW_WATERMARK_FOR_GUESTS: false,
          DEFAULT_BACKGROUND: '#0f172a',
          TOOLBAR_BUTTONS: [
            'microphone',
            'camera',
            'desktop',
            'fullscreen',
            'fodeviceselection',
            'hangup',
            'profile',
            'settings',
            'raisehand',
            'videoquality',
            'filmstrip',
            'tileview'
          ]
        },
        userInfo: {
          displayName: userDisplayName || 'Explorador da Taverna'
        }
      };

      try {
        const api = new window.JitsiMeetExternalAPI(jitsiDomain, options);
        jitsiApiRef.current = api;
        setLoading(false);

        // Add event listeners if needed
        api.addEventListener('readyToClose', () => {
          onClose();
        });
      } catch (err) {
        console.error('Failed to initialize Jitsi Meet API:', err);
        setLoading(false);
      }
    };

    if (!script) {
      script = document.createElement('script');
      script.id = scriptId;
      script.src = `https://${jitsiDomain}/external_api.js`;
      script.async = true;
      script.onload = () => {
        initJitsi();
      };
      document.body.appendChild(script);
    } else {
      // Script already exists in document
      if (window.JitsiMeetExternalAPI) {
        initJitsi();
      } else {
        script.addEventListener('load', initJitsi);
      }
    }

    return () => {
      active = false;
      if (jitsiApiRef.current) {
        try {
          jitsiApiRef.current.dispose();
        } catch (e) {
          console.warn('Error disposing Jitsi API on cleanup:', e);
        }
        jitsiApiRef.current = null;
      }
    };
  }, [campaignId, userDisplayName, onClose]);

  return (
    <div className={`w-full bg-[#0f172a] border border-[#fbbf24]/30 rounded-xl overflow-hidden transition-all duration-300 shadow-xl flex flex-col font-sans ${isMinimized ? 'h-14' : 'h-[320px] md:h-[380px]'}`}>
      {/* Call Header Controls */}
      <div className="bg-[#1e293b] border-b border-slate-800 px-4 py-3 flex items-center justify-between shrink-0 select-none">
        <div className="flex items-center gap-2">
          <div className="w-2.5 h-2.5 rounded-full bg-red-500 animate-pulse"></div>
          <span className="text-[11px] font-extrabold text-[#fbbf24] uppercase tracking-wider">
            {isMinimized ? 'Conexão de Áudio Ativa' : 'Videoconferência da Campanha'}
          </span>
          <span className="text-[10px] text-slate-400 hidden sm:inline">• {campaignName}</span>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setIsMinimized(!isMinimized)}
            className="p-1.5 hover:bg-slate-800 text-slate-400 hover:text-white rounded transition-all cursor-pointer"
            title={isMinimized ? "Maximizar Vídeo" : "Minimizar Vídeo (Apenas Áudio)"}
          >
            {isMinimized ? <Maximize2 className="w-3.5 h-3.5" /> : <Minimize2 className="w-3.5 h-3.5" />}
          </button>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 bg-red-950/40 hover:bg-red-900 border border-red-900/30 text-red-400 rounded transition-all cursor-pointer flex items-center gap-1 text-[10px] font-bold uppercase tracking-wide"
            title="Sair da Chamada"
          >
            <PhoneOff className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Desconectar</span>
          </button>
        </div>
      </div>

      {/* Embedded Iframe Container */}
      <div className={`relative flex-1 bg-slate-950 ${isMinimized ? 'hidden' : 'block'}`}>
        {loading && (
          <div className="absolute inset-0 flex flex-col items-center justify-center space-y-3 bg-[#0f172a] z-10">
            <div className="w-8 h-8 border-4 border-[#fbbf24]/20 border-t-[#fbbf24] rounded-full animate-spin"></div>
            <p className="text-xs text-slate-400 italic">Invocando canais arcanos de áudio e vídeo...</p>
          </div>
        )}
        <div ref={containerRef} className="w-full h-full" id="jitsi-container"></div>
      </div>
    </div>
  );
}
