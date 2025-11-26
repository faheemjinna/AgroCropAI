import React, { useState } from 'react';
import { FiMessageSquare, FiSend, FiX } from 'react-icons/fi';
import { useAuth } from '../context/AuthContext';
import api from '../utils/api';
import '../App.css';

const AgrobotChat = () => {
  const { user } = useAuth();
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState([
    {
      role: 'assistant',
      text: 'Hi, I am Agrobot. I can help you with crops, soil metrics, and yield decisions. What would you like to discuss today?',
      time: new Date().toISOString(),
    },
  ]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);

  const handleToggle = () => {
    setIsOpen((prev) => !prev);
  };

  const handleSend = async (e) => {
    e.preventDefault();
    const trimmed = input.trim();
    if (!trimmed || sending) return;

    const userMessage = {
      role: 'user',
      text: trimmed,
      time: new Date().toISOString(),
    };

    setMessages((prev) => [...prev, userMessage]);
    setInput('');
    setSending(true);

    try {
      const response = await api.post('/chat/agrobot', { message: trimmed });
      const reply = response.data.reply || 'Sorry, I could not understand that.';
      const botMessage = {
        role: 'assistant',
        text: reply,
        time: new Date().toISOString(),
      };
      setMessages((prev) => [...prev, botMessage]);
    } catch (error) {
      const errorText =
        error.response?.data?.message || 'Agrobot is currently unavailable. Please try again.';
      const botMessage = {
        role: 'assistant',
        text: errorText,
        time: new Date().toISOString(),
      };
      setMessages((prev) => [...prev, botMessage]);
    } finally {
      setSending(false);
    }
  };

  if (!user) {
    return null;
  }

  return (
    <>
      {/* Floating toggle button */}
      <button
        type="button"
        className="agrobot-toggle-button"
        onClick={handleToggle}
      >
        <FiMessageSquare size={20} />
        <span className="agrobot-toggle-label">Agrobot</span>
      </button>

      {/* Chat panel */}
      {isOpen && (
        <div className="agrobot-chat-panel">
          <div className="agrobot-chat-header">
            <div className="agrobot-chat-title">
              <div className="agrobot-avatar">
                <span>AG</span>
              </div>
              <div>
                <div className="agrobot-name">Agrobot</div>
                <div className="agrobot-subtitle">Your smart farming assistant</div>
              </div>
            </div>
            <button
              type="button"
              className="agrobot-close-button"
              onClick={handleToggle}
            >
              <FiX size={18} />
            </button>
          </div>

          <div className="agrobot-chat-body">
            {messages.map((msg, index) => (
              <div
                key={index}
                className={`agrobot-message agrobot-message-${msg.role}`}
              >
                <div className="agrobot-message-bubble">
                  {msg.text}
                </div>
              </div>
            ))}
            {sending && (
              <div className="agrobot-message agrobot-message-assistant">
                <div className="agrobot-message-bubble agrobot-typing">
                  Agrobot is thinking...
                </div>
              </div>
            )}
          </div>

          <form className="agrobot-chat-input" onSubmit={handleSend}>
            <input
              type="text"
              placeholder="Ask Agrobot about crops, soil, or yield..."
              value={input}
              onChange={(e) => setInput(e.target.value)}
            />
            <button
              type="submit"
              disabled={sending || !input.trim()}
            >
              <FiSend size={18} />
            </button>
          </form>
        </div>
      )}
    </>
  );
};

export default AgrobotChat;



