import { useState, useRef, useEffect } from 'react';
import { useCustomerStore } from '../stores/customerStore';
import { useChatStore, type ChatMessage } from '../stores/chatStore';
import { useProductStore } from '../stores/productStore';
import { apiClient } from '../lib/api';

export function AssistantPage() {
  const customer = useCustomerStore((state) => state.customer);
  const conversations = useChatStore((state) => state.conversations);
  const activeConversationId = useChatStore((state) => state.activeConversationId);
  const addConversation = useChatStore((state) => state.addConversation);
  const setActiveConversation = useChatStore((state) => state.setActiveConversation);
  const addMessage = useChatStore((state) => state.addMessage);
  const products = useProductStore((state) => state.products);

  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const messagesEnd = useRef<HTMLDivElement>(null);

  const activeConversation = conversations.find((c) => c.id === activeConversationId);

  useEffect(() => {
    messagesEnd.current?.scrollIntoView({ behavior: 'smooth' });
  }, [activeConversation?.messages]);

  const handleSendMessage = async () => {
    if (!input.trim() || !customer) return;

    let convId = activeConversationId;
    const isNewConversation = !convId;
    
    // Generate temporary ID if starting a new conversation
    if (isNewConversation) {
      convId = `conv_${Date.now()}`;
    }

    const currentInput = input;
    setInput('');
    setLoading(true);

    // 1. Add user message locally
    const userMsg: ChatMessage = {
      role: 'user',
      content: currentInput,
      timestamp: new Date().toISOString(),
    };

    if (isNewConversation) {
      const newConv = {
        id: convId,
        title: currentInput.substring(0, 30),
        messages: [userMsg],
        createdAt: new Date().toISOString(),
      };
      addConversation(newConv);
    } else {
      addMessage(convId, userMsg);
    }

    try {
      // 2. Call the chat endpoint
      const res = await apiClient.sendChatMessage(customer.id, currentInput, convId);
      
      // Update with the actual conversation_id from server
      const serverConvId = res.conversation_id || convId;

      // 3. Add assistant response to store
      const assistantMsg: ChatMessage = {
        role: 'assistant',
        content: res.reply,
        timestamp: new Date().toISOString(),
        referencedProductIds: res.referenced_product_ids,
      };
      
      addMessage(serverConvId, assistantMsg);
    } catch (error) {
      console.error('Error sending message to assistant:', error);
      
      // Add error fallback locally
      const errorMsg: ChatMessage = {
        role: 'assistant',
        content: "I'm having trouble connecting to our AI server. Please make sure the backend is running and try again.",
        timestamp: new Date().toISOString(),
      };
      addMessage(convId, errorMsg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FFFDF7] pb-12">
      <div className="max-w-7xl mx-auto px-6 py-12">
        <div className="grid md:grid-cols-4 gap-6" style={{ height: 'calc(100vh - 180px)' }}>
          
          {/* Sidebar */}
          <div className="neo-card p-6 flex flex-col bg-white h-full shadow-[5px_5px_0_#1A1A1A] animate-slide-in">
            <h2 className="text-lg font-black uppercase tracking-wider text-[#1A1A1A] mb-4 pb-2 border-b-3 border-[#1A1A1A]">
              Conversations
            </h2>
            <button
              onClick={() => {
                const newConv = {
                  id: `conv_${Date.now()}`,
                  title: 'New Chat',
                  messages: [],
                  createdAt: new Date().toISOString(),
                };
                addConversation(newConv);
              }}
              className="w-full neo-btn neo-btn-pink py-3 text-sm shadow-[3px_3px_0_#1A1A1A] mb-4 cursor-pointer"
            >
              + New Chat
            </button>
            <div className="space-y-2 flex-grow overflow-y-auto custom-scrollbar">
              {conversations.map((conv) => {
                const isActive = conv.id === activeConversationId;
                return (
                  <button
                    key={conv.id}
                    onClick={() => setActiveConversation(conv.id)}
                    className={`w-full text-left px-4 py-3 border-3 text-sm truncate font-black transition-all ${
                      isActive
                        ? 'bg-[#FFE566] text-[#1A1A1A] border-[#1A1A1A] shadow-[2.5px_2.5px_0_#1A1A1A] translate-y-[-1px]'
                        : 'bg-white text-[#2D3748] border-transparent hover:border-[#1A1A1A] hover:bg-[#F7F4EB] hover:shadow-[2.5px_2.5px_0_#1A1A1A] hover:translate-y-[-1px]'
                    } cursor-pointer`}
                  >
                    💬 {conv.title}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Main Chat Area */}
          <div className="md:col-span-3 neo-card flex flex-col bg-white overflow-hidden h-full shadow-[5px_5px_0_#1A1A1A] animate-slide-in">
            {/* Messages */}
            <div className="flex-grow overflow-y-auto p-6 md:p-8 space-y-6 custom-scrollbar">
              {!activeConversation?.messages.length && !loading && (
                <div className="h-full flex items-center justify-center">
                  <div className="text-center bg-[#F7F4EB] border-3 border-[#1A1A1A] p-8 shadow-[4px_4px_0_#1A1A1A] max-w-sm rounded">
                    <div className="text-5xl mb-4">🤖</div>
                    <p className="text-lg font-black uppercase text-[#1A1A1A] mb-1">
                      Shopping AI Assistant
                    </p>
                    <p className="text-xs font-bold text-[#6B7280]">
                      Start a chat to receive real-time, personalized recommendations.
                    </p>
                  </div>
                </div>
              )}
              
              {activeConversation?.messages.map((msg, idx) => (
                <div
                  key={idx}
                  className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-lg px-5 py-3.5 border-3 border-[#1A1A1A] shadow-[3px_3px_0_#1A1A1A] rounded-lg text-sm font-semibold leading-relaxed ${
                      msg.role === 'user'
                        ? 'bg-[#FFE566] text-[#1A1A1A] rounded-br-none'
                        : 'bg-[#FFFDF7] text-[#1A1A1A] rounded-bl-none'
                    }`}
                  >
                    <div>{msg.content}</div>
                    
                    {msg.referencedProductIds && msg.referencedProductIds.length > 0 && (
                      <div className="mt-3 pt-3 border-t-2 border-dashed border-[#1A1A1A]/20">
                        <span className="text-[10px] font-black uppercase text-[#6B7280]">AI Grounding Context Products:</span>
                        <div className="grid grid-cols-1 gap-2 mt-1.5">
                          {msg.referencedProductIds.map(pid => {
                            const prod = products.find(p => p.id === pid);
                            if (!prod) return null;
                            return (
                              <div key={pid} className="text-xs bg-[#F7F4EB] border-2 border-[#1A1A1A] p-2 flex items-center gap-2 rounded">
                                <span className="text-lg">💻</span>
                                <div className="min-w-0">
                                  <p className="font-black text-[#1A1A1A] truncate">{prod.name}</p>
                                  <p className="text-[10px] font-bold text-[#6B7280]">${prod.price} | ★ {prod.rating}</p>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              ))}
              
              {loading && (
                <div className="flex justify-start">
                  <div className="bg-[#FFFDF7] border-3 border-[#1A1A1A] rounded-lg rounded-bl-none px-4 py-2 text-xs font-black uppercase shadow-[2.5px_2.5px_0_#1A1A1A] flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-[#FF6B9D] animate-ping" />
                    Assistant is typing...
                  </div>
                </div>
              )}
              <div ref={messagesEnd} />
            </div>

            {/* Input Footer Area */}
            <div className="p-5 border-t-3 border-[#1A1A1A] bg-[#F7F4EB]">
              <div className="flex gap-4">
                <input
                  type="text"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyPress={(e) => e.key === 'Enter' && handleSendMessage()}
                  placeholder="Ask me anything about laptops, specs, EMI options..."
                  className="flex-grow neo-input py-3 text-sm"
                  disabled={loading}
                />
                <button
                  onClick={handleSendMessage}
                  disabled={loading || !input.trim()}
                  className={`px-6 text-sm ${
                    loading || !input.trim()
                      ? 'neo-btn-disabled'
                      : 'neo-btn neo-btn-pink shadow-[3px_3px_0_#1A1A1A]'
                  }`}
                >
                  Send
                </button>
              </div>
            </div>
          </div>

        </div>
      </div>
    </div>
  );
}
