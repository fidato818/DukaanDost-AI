import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  AlertTriangle,
  Camera,
  CheckCircle2,
  Cpu,
  FileText,
  Mic,
  Send,
  Square,
  Trash2,
  Volume2,
  X,
} from 'lucide-react';
import { useLanguage } from '../hooks/useLanguage';
import { TRANSLATIONS } from '../i18n/translations';
import type { AgentMessage } from '../store/slices/agentSlice';
import type { PendingAgentAction } from '../types/domain';

export interface AttachedImage {
  base64: string;
  mimeType: string;
  previewUrl: string;
  label: string;
}

export interface ChatInterfaceProps {
  messages: AgentMessage[];
  busy: boolean;
  quickPrompts?: string[];
  committingActionId?: string | null;
  onSendMessage: (text: string, image?: AttachedImage | null) => Promise<void> | void;
  onTranscribeAudio: (audioBase64: string, mimeType: string) => Promise<string>;
  onConfirmAction: (messageId: string, action: PendingAgentAction) => Promise<void> | void;
  onCancelAction: (messageId: string, actionId: string) => void;
  onSpeakText?: (text: string) => Promise<string>;
  onLoadSampleInvoice?: () => Promise<AttachedImage | null>;
  onClearChat?: () => void;
}

export const ChatInterface: React.FC<ChatInterfaceProps> = ({
  messages,
  busy,
  quickPrompts,
  committingActionId = null,
  onSendMessage,
  onTranscribeAudio,
  onConfirmAction,
  onCancelAction,
  onSpeakText,
  onLoadSampleInvoice,
  onClearChat,
}) => {
  const { lang, dir } = useLanguage();
  const t = TRANSLATIONS[lang];
  const resolvedQuickPrompts = quickPrompts ?? t.chat.quickPrompts;

  const [inputText, setInputText] = useState('');
  const [attachedImage, setAttachedImage] = useState<AttachedImage | null>(null);
  const [isRecording, setIsRecording] = useState(false);
  const [transcribing, setTranscribing] = useState(false);
  const [autoSendVoice, setAutoSendVoice] = useState(true);
  const [speakingMsgId, setSpeakingMsgId] = useState<string | null>(null);
  const [uiError, setUiError] = useState<string | null>(null);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const chatEndRef = useRef<HTMLDivElement | null>(null);
  const audioPlayerRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length, busy]);

  const handleSubmit = async (overrideText?: string) => {
    const textToSend = (overrideText !== undefined ? overrideText : inputText).trim();
    if ((!textToSend && !attachedImage) || busy) return;

    setUiError(null);
    const imageToSend = attachedImage;
    if (overrideText === undefined) {
      setInputText('');
    }
    setAttachedImage(null);
    await onSendMessage(
      textToSend || 'Is supplier invoice ko read karke purchase inventory mein add kar do.',
      imageToSend
    );
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setUiError('Please upload an image file (JPG, PNG, or WEBP) of your invoice or receipt.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const originalDataUrl = String(reader.result || '');
      // Keep small images untouched; compress large smartphone photos so Vercel serverless stays under 4.5MB
      if (file.size <= 1_400_000) {
        const base64 = originalDataUrl.split(',')[1] || '';
        setAttachedImage({
          base64,
          mimeType: file.type,
          previewUrl: originalDataUrl,
          label: file.name,
        });
        return;
      }

      const img = new Image();
      img.onload = () => {
        const maxDim = 1600;
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        const width = Math.max(1, Math.round(img.width * scale));
        const height = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          const base64 = originalDataUrl.split(',')[1] || '';
          setAttachedImage({
            base64,
            mimeType: file.type,
            previewUrl: originalDataUrl,
            label: file.name,
          });
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        const compressedUrl = canvas.toDataURL('image/jpeg', 0.82);
        const compressedBase64 = compressedUrl.split(',')[1] || '';
        setAttachedImage({
          base64: compressedBase64,
          mimeType: 'image/jpeg',
          previewUrl: compressedUrl,
          label: file.name,
        });
      };
      img.onerror = () => {
        const base64 = originalDataUrl.split(',')[1] || '';
        setAttachedImage({
          base64,
          mimeType: file.type,
          previewUrl: originalDataUrl,
          label: file.name,
        });
      };
      img.src = originalDataUrl;
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleSampleInvoiceClick = async () => {
    if (!onLoadSampleInvoice) return;
    setUiError(null);
    try {
      const sample = await onLoadSampleInvoice();
      if (sample) {
        setAttachedImage(sample);
        if (!inputText.trim()) {
          setInputText('Is invoice ko read karke purchase inventory mein add kar do.');
        }
      }
    } catch {
      setUiError('Could not load sample invoice image.');
    }
  };

  const handleVoiceToggle = async () => {
    setUiError(null);
    if (isRecording && mediaRecorderRef.current) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
      return;
    }

    if (!navigator.mediaDevices?.getUserMedia) {
      setUiError('Microphone is not supported in this browser. Please type your command.');
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mimeType = MediaRecorder.isTypeSupported('audio/webm') ? 'audio/webm' : 'audio/mp4';
      const recorder = new MediaRecorder(stream, { mimeType });
      audioChunksRef.current = [];

      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) {
          audioChunksRef.current.push(ev.data);
        }
      };

      recorder.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        const blob = new Blob(audioChunksRef.current, { type: mimeType });
        if (blob.size < 400) {
          setUiError('Voice clip was too short. Please tap Speak and speak clearly.');
          return;
        }
        setTranscribing(true);
        const reader = new FileReader();
        reader.onload = async () => {
          const dataUrl = String(reader.result || '');
          const base64 = dataUrl.split(',')[1] || '';
          try {
            const transcript = (await onTranscribeAudio(base64, mimeType)).trim();
            if (!transcript) {
              setUiError('Could not hear clear words. Please try speaking again.');
              return;
            }
            if (autoSendVoice) {
              await handleSubmit(transcript);
            } else {
              setInputText(transcript);
            }
          } catch (err) {
            setUiError(err instanceof Error ? err.message : 'Voice transcription error.');
          } finally {
            setTranscribing(false);
          }
        };
        reader.readAsDataURL(blob);
      };

      mediaRecorderRef.current = recorder;
      recorder.start();
      setIsRecording(true);
    } catch {
      setUiError('Microphone permission denied. Please allow mic access or type below.');
    }
  };

  const handleSpeakReply = async (msgId: string, text: string) => {
    if (!onSpeakText) return;
    if (speakingMsgId === msgId) {
      audioPlayerRef.current?.pause();
      setSpeakingMsgId(null);
      return;
    }
    setSpeakingMsgId(msgId);
    try {
      const audioSrc = await onSpeakText(text);
      const audio = new Audio(audioSrc);
      audioPlayerRef.current = audio;
      audio.onended = () => setSpeakingMsgId(null);
      audio.onerror = () => setSpeakingMsgId(null);
      await audio.play();
    } catch {
      setSpeakingMsgId(null);
    }
  };
  // console.log(process.env);
 

  return (
    <div className="flex h-[calc(100vh-8.5rem)] md:h-[calc(100vh-5.5rem)] flex-col rounded-2xl border border-slate-200 bg-white overflow-hidden">
      {/* Header Bar */}
      <div
        dir={dir}
        className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-5 py-3.5 bg-slate-50/70"
      >
        <div>
          <h2 className="text-base font-semibold text-slate-900">{t.chat.title}</h2>
          <p className="text-xs text-slate-500">{t.chat.subtitle}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setAutoSendVoice((v) => !v)}
            className={`rounded-lg border px-3 py-2 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
              autoSendVoice
                ? 'border-emerald-700 bg-emerald-50 text-emerald-900'
                : 'border-slate-200 bg-white text-slate-600'
            }`}
          >
            {t.chat.voiceAutoSend}: {autoSendVoice ? t.chat.on : t.chat.off}
          </button>
          {onLoadSampleInvoice && (
            <button
              type="button"
              onClick={handleSampleInvoiceClick}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer whitespace-nowrap"
            >
              <FileText className="h-3.5 w-3.5 text-emerald-800" />
              {t.chat.trySampleInvoice}
            </button>
          )}
          {onClearChat && messages.length > 1 && (
            <button
              type="button"
              onClick={onClearChat}
              disabled={busy}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-600 hover:bg-slate-50 disabled:opacity-50 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Trash2 className="h-3.5 w-3.5" />
              {t.chat.newChat}
            </button>
          )}
        </div>
      </div>

      {/* Scrollable Messages List */}
      <div
        role="log"
        dir={dir}
        aria-live="polite"
        aria-label="Agent conversation messages"
        className="flex-1 overflow-y-auto px-4 py-5 sm:px-6 space-y-5"
      >
        {messages.map((msg) => (
          <motion.div
            key={msg.id}
            initial={{ opacity: 0, y: 10, scale: 0.99 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}
          >
            <div
              className={`max-w-2xl rounded-2xl px-4 py-3.5 text-sm leading-relaxed ${
                msg.role === 'user'
                  ? 'bg-emerald-800 text-white'
                  : 'border border-slate-200 bg-slate-50 text-slate-900'
              }`}
            >
              {msg.imagePreviewUrl && (
                <div className="mb-3 overflow-hidden rounded-xl border border-white/20 bg-black/10">
                  <img
                    src={msg.imagePreviewUrl}
                    alt="Uploaded supplier invoice"
                    referrerPolicy="no-referrer"
                    className="max-h-56 w-auto object-contain"
                  />
                </div>
              )}

              <p className="whitespace-pre-wrap">{msg.text}</p>

              {msg.role === 'assistant' && msg.id !== 'welcome_msg' && (onSpeakText || msg.routedIntent) && (
                <div className="mt-2.5 flex flex-wrap items-center gap-3 border-t border-slate-200/80 pt-2 text-xs text-slate-500">
                  {onSpeakText && (
                    <button
                      type="button"
                      onClick={() => handleSpeakReply(msg.id, msg.text)}
                      className="inline-flex items-center gap-1.5 font-medium text-emerald-800 hover:text-emerald-950 cursor-pointer"
                    >
                      <Volume2 className="h-3.5 w-3.5" />
                      {speakingMsgId === msg.id ? t.chat.stopAudio : t.chat.listenReply}
                    </button>
                  )}
                  {msg.routedDomains && msg.routedDomains.length > 0 && (
                    <span>
                      {onSpeakText ? '· ' : ''}
                      Routed:{' '}
                      {msg.routedDomains
                        .map((d) => d.charAt(0).toUpperCase() + d.slice(1))
                        .join(' & ')}
                    </span>
                  )}
                </div>
              )}
            </div>

            {/* Real Backend Tool Execution Trace */}
            {msg.toolTrace && msg.toolTrace.length > 0 && (
              <div dir="ltr" className="mt-2 max-w-2xl w-full space-y-1.5">
                {msg.toolTrace.map((trace) => (
                  <div
                    key={trace.id}
                    className="flex items-center justify-between gap-3 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-600"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <Cpu className="h-3.5 w-3.5 shrink-0 text-emerald-700" />
                      <span className="font-mono font-medium text-slate-800 shrink-0">
                        {trace.toolName}()
                      </span>
                      <span className="truncate">{trace.resultSummary}</span>
                    </div>
                    <span
                      className={`shrink-0 font-medium ${
                        trace.status === 'executed' || trace.status === 'committed'
                          ? 'text-emerald-700'
                          : trace.status === 'validation_warning'
                          ? 'text-amber-700'
                          : trace.status === 'rejected'
                          ? 'text-slate-500'
                          : 'text-sky-700'
                      }`}
                    >
                      {trace.status === 'executed'
                        ? 'Verified'
                        : trace.status === 'committed'
                        ? 'Saved'
                        : trace.status === 'validation_warning'
                        ? 'Needs Review'
                        : trace.status === 'rejected'
                        ? 'Cancelled'
                        : 'Pending'}
                    </span>
                  </div>
                ))}
              </div>
            )}

            {/* Confirmation Cards */}
            {msg.pendingActions && msg.pendingActions.length > 0 && (
              <div className="mt-2.5 max-w-2xl w-full space-y-3">
                {msg.pendingActions.map((action) => (
                  <div
                    key={action.id}
                    className="rounded-xl border border-slate-200 bg-white p-4"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="text-xs font-medium text-slate-500">
                          Action Confirmation · {action.toolName}
                        </p>
                        <h4 className="mt-0.5 text-sm font-semibold text-slate-900">
                          {action.title}
                        </h4>
                        <p className="mt-1 text-xs text-slate-600">{action.description}</p>
                      </div>
                      {action.status === 'committed' && (
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
                          <CheckCircle2 className="h-4 w-4" />
                          Committed
                        </span>
                      )}
                    </div>

                    {Array.isArray(action.payload.items) &&
                      (action.payload.items as Array<Record<string, unknown>>).length > 0 && (
                        <div className="mt-3 overflow-x-auto rounded-lg border border-slate-100 bg-slate-50 p-2.5">
                          <table className="w-full text-left text-xs">
                            <thead>
                              <tr className="text-slate-500 border-b border-slate-200">
                                <th className="pb-1.5 font-medium">Item</th>
                                <th className="pb-1.5 font-medium text-right">Qty</th>
                                <th className="pb-1.5 font-medium text-right">Rate (PKR)</th>
                                <th className="pb-1.5 font-medium text-right">Total</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100 tabular-nums">
                              {(action.payload.items as Array<Record<string, unknown>>).map(
                                (item, i) => (
                                  <tr key={i}>
                                    <td className="py-1.5 text-slate-800 font-medium">
                                      {String(item.productName || '')}
                                      {item.isNewProduct ? ' (New Item)' : ''}
                                    </td>
                                    <td className="py-1.5 text-right text-slate-700">
                                      {String(item.quantity || 0)} {String(item.unit || '')}
                                    </td>
                                    <td className="py-1.5 text-right text-slate-700">
                                      Rs{' '}
                                      {Number(
                                        item.unitPricePkr ?? item.unitCostPkr ?? 0
                                      ).toLocaleString()}
                                    </td>
                                    <td className="py-1.5 text-right font-semibold text-slate-900">
                                      Rs {Number(item.lineTotalPkr || 0).toLocaleString()}
                                    </td>
                                  </tr>
                                )
                              )}
                            </tbody>
                          </table>
                        </div>
                      )}

                    {action.warnings.length > 0 && (
                      <div className="mt-3 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900 space-y-1">
                        {action.warnings.map((w, idx) => (
                          <div key={idx} className="flex items-start gap-2">
                            <AlertTriangle className="h-3.5 w-3.5 shrink-0 mt-0.5 text-amber-700" />
                            <span>{w}</span>
                          </div>
                        ))}
                      </div>
                    )}

                    {action.status === 'error' && action.errorMessage && (
                      <div className="mt-3 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800">
                        {action.errorMessage}
                      </div>
                    )}

                    {action.status === 'committed' && action.committedRecordId && (
                      <div className="mt-3 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-900 font-mono">
                        Verified Receipt / Doc ID: {action.committedRecordId}
                      </div>
                    )}

                    {action.status === 'pending' && (
                      <div className="mt-3.5 flex flex-wrap items-center gap-2.5">
                        <button
                          type="button"
                          disabled={committingActionId === action.id}
                          onClick={() => onConfirmAction(msg.id, action)}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-800 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-900 disabled:opacity-50 transition-colors cursor-pointer min-h-[40px]"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          {committingActionId === action.id
                            ? t.chat.savingDb
                            : t.chat.confirmSave}
                        </button>
                        <button
                          type="button"
                          onClick={() => onCancelAction(msg.id, action.id)}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer min-h-[40px]"
                        >
                          {t.chat.cancel}
                        </button>
                      </div>
                    )}

                    {action.status === 'cancelled' && (
                      <p className="mt-2.5 text-xs text-slate-500">
                        {t.chat.cancelledNote}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </motion.div>
        ))}

        <AnimatePresence>
          {busy && (
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.18 }}
              className="flex items-start"
            >
              <div className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-600">
                <span className="flex items-center gap-1" aria-hidden="true">
                  {[0, 1, 2].map((dot) => (
                    <motion.span
                      key={dot}
                      animate={{ opacity: [0.3, 1, 0.3], scale: [0.85, 1.15, 0.85] }}
                      transition={{
                        duration: 1,
                        repeat: Infinity,
                        delay: dot * 0.18,
                      }}
                      className="h-1.5 w-1.5 rounded-full bg-emerald-700"
                    />
                  ))}
                </span>
                <span>{t.chat.busyThinking}</span>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
        <div ref={chatEndRef} />
      </div>

      {/* Bottom Input Bar: Quick Prompts + Image Preview + Voice & Text Form */}
      <div dir={dir} className="border-t border-slate-200 bg-slate-50/70 px-4 py-3 sm:px-5 space-y-2.5">
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          {resolvedQuickPrompts.map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => handleSubmit(p)}
              disabled={busy}
              className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:border-emerald-700 hover:text-emerald-900 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {p}
            </button>
          ))}
        </div>

        <AnimatePresence>
          {attachedImage && (
            <motion.div
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 6 }}
              transition={{ duration: 0.16 }}
              className="flex items-center justify-between gap-3 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-900"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <img
                  src={attachedImage.previewUrl}
                  alt="Attached invoice preview"
                  className="h-9 w-9 rounded object-cover border border-emerald-200 shrink-0"
                />
                <span className="truncate font-medium">{attachedImage.label}</span>
              </div>
              <button
                type="button"
                onClick={() => setAttachedImage(null)}
                aria-label="Remove attached invoice"
                className="p-1 text-emerald-800 hover:text-emerald-950 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </motion.div>
          )}
        </AnimatePresence>

        {uiError && (
          <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800">
            {uiError}
          </div>
        )}

        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSubmit();
          }}
          className="flex items-center gap-2"
        >
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            capture="environment"
            onChange={handleFileChange}
            className="hidden"
          />

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            title="Upload or capture invoice photo"
            aria-label="Upload or capture invoice photo"
            className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
          >
            <Camera className="h-5 w-5" />
          </button>

          <button
            type="button"
            onClick={handleVoiceToggle}
            disabled={transcribing || busy}
            aria-pressed={isRecording}
            aria-label={isRecording ? 'Stop voice recording' : 'Start voice recording'}
            title={isRecording ? 'Stop recording and send to AI' : 'Speak in Urdu, Roman Urdu, or English'}
            className={`inline-flex h-11 shrink-0 items-center justify-center gap-1.5 rounded-xl px-3.5 text-xs font-semibold transition-colors cursor-pointer ${
              isRecording
                ? 'bg-rose-600 text-white hover:bg-rose-700'
                : 'border border-slate-200 bg-white text-slate-800 hover:bg-slate-100'
            }`}
          >
            {isRecording ? (
              <>
                <Square className="h-4 w-4" />
                <span>{t.chat.stop}</span>
              </>
            ) : (
              <>
                <Mic className="h-4 w-4 text-emerald-800" />
                <span className="hidden sm:inline">
                  {transcribing ? t.chat.transcribing : t.chat.speak}
                </span>
              </>
            )}
          </button>

          <input
            type="text"
            dir={dir}
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            aria-label="Message DukaanDost AI Assistant"
            placeholder={
              isRecording
                ? t.chat.placeholderListening
                : transcribing
                ? t.chat.placeholderTranscribing
                : t.chat.placeholderIdle
            }
            className="h-11 flex-1 min-w-0 rounded-xl border border-slate-200 bg-white px-4 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-700 focus:outline-none"
          />

          <button
            type="submit"
            disabled={busy || (!inputText.trim() && !attachedImage)}
            className="inline-flex h-11 shrink-0 items-center justify-center gap-1.5 rounded-xl bg-emerald-800 px-4 text-sm font-medium text-white hover:bg-emerald-900 disabled:opacity-50 transition-colors cursor-pointer"
          >
            <Send className="h-4 w-4" />
            <span className="hidden sm:inline">{t.chat.send}</span>
          </button>
        </form>
      </div>
    </div>
  );
};
