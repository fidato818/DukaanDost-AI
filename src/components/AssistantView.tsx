import React from 'react';
import { useLanguage } from '../hooks/useLanguage';
import {
  synthesizeAgentSpeech,
  transcribeShopAudio,
} from '../services/agentApi';
import { useAppDispatch, useAppSelector } from '../store';
import {
  cancelPendingAction,
  clearConversationHistory,
  commitPendingAgentAction,
  dispatchAgentInteraction,
} from '../store/slices/agentSlice';
import type { PendingAgentAction } from '../types/domain';
import { ChatInterface, type AttachedImage } from './ChatInterface';

export const AssistantView: React.FC = () => {
  const dispatch = useAppDispatch();
  const { lang } = useLanguage();
  const profile = useAppSelector((s) => s.auth.profile);
  const { messages, busy, committingActionId } = useAppSelector((s) => s.agent);

  const handleSendMessage = async (text: string, image?: AttachedImage | null) => {
    if (busy) return;
    await dispatch(
      dispatchAgentInteraction({
        text,
        imageBase64: image?.base64,
        imageMimeType: image?.mimeType,
        imagePreviewUrl: image?.previewUrl,
      })
    );
  };

  const handleLoadSampleInvoice = async (): Promise<AttachedImage | null> => {
    const url = '/src/assets/images/sample_wholesale_invoice_1796026520869.jpg';
    const resp = await fetch(url);
    const blob = await resp.blob();
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        const dataUrl = String(reader.result || '');
        const base64 = dataUrl.split(',')[1] || '';
        resolve({
          base64,
          mimeType: 'image/jpeg',
          previewUrl: dataUrl,
          label: 'Abid Brothers Wholesale Bill (#4532)',
        });
      };
      reader.onerror = () => reject(new Error('Failed to read sample invoice'));
      reader.readAsDataURL(blob);
    });
  };

  const handleConfirmAction = async (
    messageId: string,
    action: PendingAgentAction
  ) => {
    if (committingActionId) return;
    await dispatch(commitPendingAgentAction({ messageId, action }));
  };

  const handleCancelAction = (messageId: string, actionId: string) => {
    dispatch(cancelPendingAction({ messageId, actionId }));
  };

  const handleClearChat = () => {
    dispatch(
      clearConversationHistory({
        shopName: profile?.shopName,
        languagePreference: lang,
      })
    );
  };

  const handleWebSpeechSpeak = async (text: string): Promise<string> => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      const synth = window.speechSynthesis;
      if (synth.speaking) {
        synth.cancel();
        return '';
      }
      const cleanText = text.replace(/[*#_~`\[\]]/g, '');
      const utter = new SpeechSynthesisUtterance(cleanText);
      utter.rate = 0.95;
      utter.lang = lang === 'urdu' ? 'ur-PK' : lang === 'english' ? 'en-US' : 'en-GB';
      synth.speak(utter);
      return '';
    }
    return synthesizeAgentSpeech(text);
  };

  return (
    <ChatInterface
      messages={messages}
      busy={busy}
      committingActionId={committingActionId}
      onSendMessage={handleSendMessage}
      onTranscribeAudio={transcribeShopAudio}
      onConfirmAction={handleConfirmAction}
      onCancelAction={handleCancelAction}
      onSpeakText={handleWebSpeechSpeak}
      onLoadSampleInvoice={handleLoadSampleInvoice}
      onClearChat={handleClearChat}
    />
  );
};
