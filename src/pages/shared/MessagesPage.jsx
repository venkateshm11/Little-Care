import { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowLeft, Check, CheckCheck, Clock, Heart, Send } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useData } from '../../context/DataContext';
import { BUBU_QUICK_MESSAGES, DUDU_QUICK_MESSAGES } from '../../constants/messages';
import { CharacterSlot } from '../../components/common/CharacterSlot';
import { formatTimeIST } from '../../utils/dateIST';

export function MessagesPage() {
  const navigate = useNavigate();
  const { role, user, partnerUid } = useAuth();
  const { messages, messagesError, sendMessage, readMessage, preferences } = useData();
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const endRef = useRef(null);
  const markingReadRef = useRef(new Set());

  const isDudu = role === 'dudu';
  const presets = isDudu ? DUDU_QUICK_MESSAGES : BUBU_QUICK_MESSAGES;

  // Mark incoming messages as read exactly once per message
  useEffect(() => {
    messages.forEach((m) => {
      if (m.receiverUid === user?.uid && !m.readAt && !m._pending && !markingReadRef.current.has(m.messageId)) {
        markingReadRef.current.add(m.messageId);
        readMessage(m.messageId);
      }
    });
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, user?.uid, readMessage]);

  const handleSend = async (text, kind = 'text') => {
    const trimmed = String(text || '').trim();
    if (!trimmed) return;
    setError('');
    // Clear input immediately so it feels instant (message appears optimistically in the chat box)
    if (kind === 'text') setDraft('');
    setSending(true);
    try {
      await sendMessage(trimmed, kind);
    } catch (err) {
      if (kind === 'text') setDraft(trimmed);
      setError(err?.message || 'Could not send message right now.');
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="flex flex-col h-[calc(100dvh-7.5rem)] lg:h-[calc(100dvh-3.5rem)]">
      {/* Header */}
      <div className="care-card p-3.5 mb-3 flex items-center justify-between shrink-0">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => navigate(isDudu ? '/dudu' : '/bubu')}
            className="p-2 rounded-full bg-care-bg text-care-text lg:hidden"
            aria-label="Back"
          >
            <ArrowLeft size={18} />
          </button>
          <CharacterSlot
            pose={isDudu ? 'bubu-idle' : 'dudu-love'}
            size={42}
            showLabel={false}
          />
          <div>
            <h1 className="font-display font-bold text-base text-care-text">
              {isDudu ? 'Notes to Bubu' : 'Notes from Dudu'}
            </h1>
            <p className="text-[11px] text-care-muted">
              {partnerUid ? 'Private couple notes · live' : 'Waiting for partner to pair'}
            </p>
          </div>
        </div>
        <button
          type="button"
          disabled={!partnerUid}
          onClick={() => handleSend(isDudu ? 'Sending you a big heart! 🤎' : 'Sending you a big heart! 🤍', 'heart')}
          aria-label="Send a heart"
          className="p-2.5 rounded-full bg-care-soft text-care-button active:scale-90 transition-transform disabled:opacity-50"
        >
          <Heart size={20} fill="currentColor" />
        </button>
      </div>

      {/* Message List */}
      <div className="flex-1 overflow-y-auto space-y-2.5 pr-1 pb-2">
        {messages.length === 0 ? (
          <div className="care-card p-6 text-center my-6">
            <CharacterSlot
              pose="dudu-love"
              size={64}
              showLabel={preferences.showPlaceholderLabels}
              className="mb-2"
            />
            <p className="font-display font-bold text-sm text-care-text">
              No little notes yet
            </p>
            <p className="text-xs text-care-muted mt-1">
              Tap one of the sweet messages below to say hi!
            </p>
          </div>
        ) : (
          messages.map((m) => {
            const mine = m.senderUid === user?.uid;
            return (
              <motion.div
                key={m.messageId}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                className={`flex ${mine ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[82%] rounded-3xl px-4 py-2.5 text-sm shadow-sm ${
                    mine
                      ? isDudu
                        ? 'bg-[#A67C63] text-white rounded-br-md'
                        : 'bg-care-button text-white rounded-br-md'
                      : 'bg-white text-care-text border border-care-primary/25 rounded-bl-md'
                  }`}
                >
                  <p className="leading-relaxed break-words">{m.message}</p>
                  <div
                    className={`mt-1 flex items-center justify-end gap-1 text-[10px] ${
                      mine ? 'text-white/80' : 'text-care-muted'
                    }`}
                  >
                    <span>{formatTimeIST(m.createdAt || m.clientCreatedAt)}</span>
                    {mine && (
                      m._pending ? (
                        <Clock size={11} aria-label="Sending" />
                      ) : m.readAt ? (
                        <CheckCheck size={12} aria-label="Read" />
                      ) : (
                        <Check size={12} aria-label="Sent" />
                      )
                    )}
                  </div>
                </div>
              </motion.div>
            );
          })
        )}
        <div ref={endRef} />
      </div>

      {/* Quick Presets */}
      <div className="flex gap-2 overflow-x-auto py-2 shrink-0 no-scrollbar">
        {presets.map((line) => (
          <button
            key={line}
            type="button"
            disabled={!partnerUid}
            onClick={() => handleSend(line, 'preset')}
            className="shrink-0 px-3 py-1.5 rounded-full bg-white border border-care-primary/30 text-[11px] font-bold text-care-text hover:bg-care-soft transition-colors disabled:opacity-50"
          >
            {line}
          </button>
        ))}
      </div>

      {(error || messagesError) && (
        <p className="text-[11px] font-semibold text-[#BD4F73] bg-[#FFE7EE] px-3 py-1.5 rounded-xl mb-1.5">
          {error || messagesError}
        </p>
      )}

      {/* Composer */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          handleSend(draft, 'text');
        }}
        className="flex items-center gap-2 shrink-0 pt-1"
      >
        <input
          type="text"
          maxLength={500}
          disabled={!partnerUid}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder={partnerUid ? 'Write a short sweet note...' : 'Pair with partner first'}
          className="care-input rounded-full py-2.5 text-sm"
        />
        <button
          type="submit"
          disabled={!partnerUid || !draft.trim()}
          aria-label="Send message"
          className={`p-3 rounded-full text-white shrink-0 shadow-sm active:scale-95 transition-transform disabled:opacity-50 ${
            isDudu ? 'bg-[#A67C63]' : 'bg-care-button'
          }`}
        >
          <Send size={18} />
        </button>
      </form>
    </div>
  );
}
