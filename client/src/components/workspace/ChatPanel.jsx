import { useState, useEffect, useRef } from 'react';
import { Send, MessageCircleOff, Info } from 'lucide-react';
import { useSocket } from '../../hooks/useSocket';
import { useAuth } from '../../contexts/AuthContext';
import { Avatar, Spinner } from '../ui/index';
import { formatRelativeTime, getRoleBadge, getTtlLabel } from '../../lib/utils';
import { cn } from '../../lib/utils';

export default function ChatPanel({ project }) {
  const { user } = useAuth();
  const { joinProjectRoom, leaveProjectRoom, sendMessage, onChatMessage, onChatHistory, onChatSettings, onChatCleared } = useSocket();
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [settings, setSettings] = useState(null);
  const [loading, setLoading] = useState(true);
  const bottomRef = useRef(null);

  useEffect(() => {
    joinProjectRoom(project.id);

    const offMsg = onChatMessage((msg) => {
      setMessages((prev) => [...prev, msg]);
    });
    const offHistory = onChatHistory((history) => {
      setMessages(history);
      setLoading(false);
    });
    const offSettings = onChatSettings((s) => {
      setSettings(s);
      if (!s.chatEnabled) setLoading(false);
    });
    const offCleared = onChatCleared(() => {
      setMessages([]);
    });

    // Fallback nếu không nhận được history
    const timer = setTimeout(() => setLoading(false), 3000);

    return () => {
      leaveProjectRoom(project.id);
      offMsg();
      offHistory();
      offSettings();
      offCleared();
      clearTimeout(timer);
    };
  }, [project.id]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSend = (e) => {
    e.preventDefault();
    if (!input.trim()) return;
    sendMessage(project.id, input.trim());
    setInput('');
  };

  if (settings && !settings.chatEnabled) {
    return (
      <div className="flex flex-col items-center justify-center h-64 gap-3">
        <MessageCircleOff size={32} className="text-text-muted" />
        <p className="text-text-muted text-sm">Chat đã bị tắt cho dự án này</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-[calc(100vh-280px)] bg-background-secondary border border-border rounded-xl overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-border flex-shrink-0">
        <h3 className="font-medium text-text-primary text-sm">Chat nhóm</h3>
        {settings && (
          <div className="flex items-center gap-1.5 text-xs text-text-muted">
            <Info size={12} />
            Tin nhắn tự xoá sau {getTtlLabel(settings.ttlSeconds)}
          </div>
        )}
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto px-4 py-4 space-y-3">
        {loading ? (
          <div className="flex justify-center py-8"><Spinner /></div>
        ) : messages.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full gap-2 text-center">
            <p className="text-text-muted text-sm">Chưa có tin nhắn nào</p>
            <p className="text-text-muted text-xs">Hãy bắt đầu cuộc trò chuyện!</p>
          </div>
        ) : (
          messages.map((msg) => {
            const isMe = msg.senderId === user?.id;
            const role = getRoleBadge(msg.senderRole, msg.customRoleName);
            return (
              <div
                key={msg.id}
                className={cn('flex gap-2.5 animate-fade-in', isMe && 'flex-row-reverse')}
              >
                <Avatar name={msg.senderName} src={msg.senderAvatar} size="sm" className="flex-shrink-0 mt-0.5" />
                <div className={cn('flex flex-col gap-1 max-w-xs sm:max-w-sm', isMe && 'items-end')}>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-medium text-text-secondary">{msg.senderName}</span>
                    <span className={`text-[10px] px-1 py-0.5 rounded border ${role.color}`}>{role.label}</span>
                    <span className="text-[10px] text-text-muted">{formatRelativeTime(msg.timestamp)}</span>
                  </div>
                  <div
                    className={cn(
                      'rounded-xl px-3 py-2 text-sm break-words',
                      isMe
                        ? 'bg-primary text-white rounded-tr-sm'
                        : 'bg-surface text-text-primary border border-border rounded-tl-sm'
                    )}
                  >
                    {/* Auto-linkify URLs */}
                    {msg.content.split(/(https?:\/\/[^\s]+)/g).map((part, i) =>
                      /^https?:\/\//.test(part)
                        ? <a key={i} href={part} target="_blank" rel="noopener noreferrer" className="underline opacity-90 hover:opacity-100">{part}</a>
                        : part
                    )}
                  </div>
                </div>
              </div>
            );
          })
        )}
        <div ref={bottomRef} />
      </div>

      {/* Input */}
      <form onSubmit={handleSend} className="flex items-center gap-2 px-4 py-3 border-t border-border flex-shrink-0">
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Nhập tin nhắn..."
          className="flex-1 h-8 rounded-md border border-border bg-surface px-3 text-sm text-text-primary placeholder:text-text-muted focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
          onKeyDown={(e) => e.key === 'Enter' && !e.shiftKey && handleSend(e)}
        />
        <button
          type="submit"
          disabled={!input.trim()}
          className="h-8 w-8 rounded-md bg-primary flex items-center justify-center text-white hover:bg-primary/90 disabled:opacity-40 disabled:cursor-not-allowed transition-colors flex-shrink-0"
        >
          <Send size={14} />
        </button>
      </form>
    </div>
  );
}
